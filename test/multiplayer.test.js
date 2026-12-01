const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

function waitFor(socket, type, timeout = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.removeEventListener('message', handler); reject(new Error(`Timed out waiting for ${type}`)); }, timeout);
    const handler = event => {
      const message = JSON.parse(event.data);
      if (message.type !== type) return;
      clearTimeout(timer);
      socket.removeEventListener('message', handler);
      resolve(message);
    };
    socket.addEventListener('message', handler);
  });
}

async function connect(port) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  return socket;
}

async function startServer(extraEnv = {}) {
  const port = await freePort();
  const server = spawn(process.execPath, ['server.js'], {
    cwd: __dirname + '/..',
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ...extraEnv },
    stdio: 'ignore'
  });
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try { const response = await fetch(`http://127.0.0.1:${port}/api/health`); ready = response.ok; if (ready) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(ready, true, 'server started');
  return { port, server };
}

test('two clients can create, join and relay actions while guests cannot replace host state', async () => {
  const { port, server } = await startServer({ HOST_DISCONNECT_GRACE_MS: '150', GUEST_DISCONNECT_GRACE_MS: '100' });
  const sockets = [];
  try {
    const host = await connect(port); sockets.push(host);
    const guest = await connect(port); sockets.push(guest);
    const outsider = await connect(port); sockets.push(outsider);
    const room = { code: 'ABC234', hostId: 'u_host123456', players: [{ id: 'u_host123456', name: 'Host', faction: 'player', isHost: true }], maxPlayers: 4, phase: 'lobby', settings: { mapId: 'world_adm0', mode: 'skill' } };
    const created = waitFor(host, 'ROOM_CREATED');
    host.send(JSON.stringify({ type: 'CREATE_ROOM', senderId: room.hostId, payload: { room } }));
    assert.equal((await created).payload.code, room.code);

    // Invalid room code format returns JOIN_ERROR immediately instead of hanging
    const badCodeErr = waitFor(outsider, 'JOIN_ERROR', 1000);
    outsider.send(JSON.stringify({ type: 'JOIN_ROOM', senderId: 'u_other12345', payload: { code: '00000O', name: 'Typo' } }));
    assert.match((await badCodeErr).payload.error, /格式/);

    const join = waitFor(host, 'GUEST_JOIN_REQUEST');
    guest.send(JSON.stringify({ type: 'JOIN_ROOM', senderId: 'u_guest12345', payload: { code: room.code, name: 'Guest' } }));
    assert.equal((await join).senderId, 'u_guest12345');
    room.players.push({ id: 'u_guest12345', name: 'Guest', faction: 'coral_red', isHost: false });
    const synced = waitFor(guest, 'ROOM_SYNC');
    host.send(JSON.stringify({ type: 'ROOM_SYNC', senderId: room.hostId, payload: room }));
    assert.equal((await synced).payload.players.length, 2);

    guest.send(JSON.stringify({ type: 'ROOM_SYNC', senderId: 'u_guest12345', payload: { ...room, phase: 'playing' } }));
    await new Promise(resolve => setTimeout(resolve, 80));
    assert.equal((await (await fetch(`http://127.0.0.1:${port}/api/rooms`)).json()).rooms[0].phase, 'lobby');

    room.phase = 'playing';
    const playing = waitFor(guest, 'ROOM_SYNC');
    host.send(JSON.stringify({ type: 'ROOM_SYNC', senderId: room.hostId, payload: room }));
    await playing;
    const action = waitFor(host, 'GAME_ACTION');
    guest.send(JSON.stringify({ type: 'GAME_ACTION', senderId: 'u_guest12345', payload: { roomCode: room.code, kind: 'DISPATCH', faction: 'coral_red', fromIdx: 1, toIdx: 2 } }));
    assert.equal((await action).payload.kind, 'DISPATCH');
    outsider.send(JSON.stringify({ type: 'ROOM_DESTROYED', senderId: 'u_other12345', payload: { code: room.code } }));
    assert.equal((await (await fetch(`http://127.0.0.1:${port}/api/health`)).json()).rooms, 1);
    const destroyed = waitFor(guest, 'ROOM_DESTROYED');
    host.close();
    assert.equal((await destroyed).payload.code, room.code);
    assert.equal((await (await fetch(`http://127.0.0.1:${port}/api/health`)).json()).rooms, 0);
  } finally {
    sockets.forEach(socket => socket.close());
    server.kill();
  }
});

test('static file whitelist blocks sensitive files and malformed URLs do not crash server', async () => {
  const { port, server } = await startServer();
  try {
    // Public assets must succeed
    for (const okPath of ['/', '/game.css', '/manifest.json', '/vendor/topojson-client.min.js']) {
      const resp = await fetch(`http://127.0.0.1:${port}${okPath}`);
      assert.equal(resp.status, 200, `expected 200 for ${okPath}`);
    }

    // Internal/sensitive files must be blocked
    for (const blockedPath of ['/.git/HEAD', '/server.js', '/package.json', '/render.yaml', '/test/multiplayer.test.js']) {
      const resp = await fetch(`http://127.0.0.1:${port}${blockedPath}`);
      assert.equal(resp.status, 404, `expected 404 for ${blockedPath}`);
    }

    // Malformed percent-encoding must return 400 without crashing the server
    const badResp = await fetch(`http://127.0.0.1:${port}/%E0%A4%A`);
    assert.equal(badResp.status, 400);
    const health = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(health.status, 200);
  } finally {
    server.kill();
  }
});

test('host can reclaim room within grace window after mobile disconnect and receive queued guest join', async () => {
  const { port, server } = await startServer({ HOST_DISCONNECT_GRACE_MS: '3000', GUEST_DISCONNECT_GRACE_MS: '3000' });
  const sockets = [];
  try {
    const host1 = await connect(port); sockets.push(host1);
    const guest = await connect(port); sockets.push(guest);
    const room = { code: 'MAB789', hostId: 'u_mobhost123', players: [{ id: 'u_mobhost123', name: '手機房主', faction: 'player', isHost: true }], maxPlayers: 4, phase: 'lobby', settings: { mapId: 'world_adm0', mode: 'skill' } };

    const created = waitFor(host1, 'ROOM_CREATED');
    host1.send(JSON.stringify({ type: 'CREATE_ROOM', senderId: room.hostId, payload: { room } }));
    const { code, token } = (await created).payload;
    assert.equal(code, 'MAB789');
    assert.ok(token);

    // Host abruptly drops (e.g. switched to LINE to paste invite link)
    host1.close();
    await new Promise(resolve => setTimeout(resolve, 60));
    assert.equal((await (await fetch(`http://127.0.0.1:${port}/api/health`)).json()).rooms, 1);

    // Guest taps invite link while host is briefly reconnecting -> queued cleanly!
    const pending = waitFor(guest, 'JOIN_PENDING');
    guest.send(JSON.stringify({ type: 'JOIN_ROOM', senderId: 'u_mobguest99', payload: { code, name: '手機好友' } }));
    const guestToken = (await pending).payload.token;

    // Host returns to browser and reclaims room -> receives ROOM_RECLAIMED + queued GUEST_JOIN_REQUEST
    const host2 = await connect(port); sockets.push(host2);
    const reclaimed = waitFor(host2, 'ROOM_RECLAIMED');
    const queuedJoin = waitFor(host2, 'GUEST_JOIN_REQUEST');
    host2.send(JSON.stringify({ type: 'RECLAIM_ROOM', senderId: room.hostId, payload: { code, room, token } }));
    assert.equal((await reclaimed).payload.code, 'MAB789');
    assert.equal((await queuedJoin).senderId, 'u_mobguest99');

    // Host accepts guest and syncs
    room.players.push({ id: 'u_mobguest99', name: '手機好友', faction: 'coral_red', isHost: false });
    const synced = waitFor(guest, 'ROOM_SYNC');
    host2.send(JSON.stringify({ type: 'ROOM_SYNC', senderId: room.hostId, payload: room }));
    assert.equal((await synced).payload.players.length, 2);

    // Explicit leave destroys room immediately (0ms)
    guest.close();
    const guest2 = await connect(port); sockets.push(guest2);
    const rejoined = waitFor(guest2, 'ROOM_SYNC');
    guest2.send(JSON.stringify({ type: 'REJOIN_ROOM', senderId: 'u_mobguest99', payload: { code, token: guestToken } }));
    assert.equal((await rejoined).payload.players.length, 2);
    const destroyed = waitFor(guest2, 'ROOM_DESTROYED', 1000);
    host2.send(JSON.stringify({ type: 'ROOM_DESTROYED', senderId: room.hostId, payload: { code: 'MAB789' } }));
    assert.equal((await destroyed).payload.code, 'MAB789');
    assert.equal((await (await fetch(`http://127.0.0.1:${port}/api/health`)).json()).rooms, 0);
  } finally {
    sockets.forEach(socket => socket.close());
    server.kill();
  }
});
