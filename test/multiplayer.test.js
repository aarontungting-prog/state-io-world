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

test('two clients can create, join and relay actions while guests cannot replace host state', async () => {
  const port = await freePort();
  const server = spawn(process.execPath, ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: 'ignore' });
  const sockets = [];
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try { const response = await fetch(`http://127.0.0.1:${port}/api/health`); ready = response.ok; if (ready) break; } catch {}
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.equal(ready, true, 'server started');
    const host = await connect(port); sockets.push(host);
    const guest = await connect(port); sockets.push(guest);
    const outsider = await connect(port); sockets.push(outsider);
    const room = { code: 'ABC234', hostId: 'u_host123456', players: [{ id: 'u_host123456', name: 'Host', faction: 'player', isHost: true }], maxPlayers: 4, phase: 'lobby', settings: { mapId: 'world_adm0', mode: 'skill' } };
    const created = waitFor(host, 'ROOM_CREATED');
    host.send(JSON.stringify({ type: 'CREATE_ROOM', senderId: room.hostId, payload: { room } }));
    assert.equal((await created).payload.code, room.code);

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
