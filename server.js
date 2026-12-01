#!/usr/bin/env node
/**
 * GRAND CONQUEST｜世界領土爭霸 — 零依賴 Web + WebSocket 連線伺服器
 * -------------------------------------------------------------------
 * 用途：
 *  1. 同時提供靜態遊戲網頁（支援手機瀏覽器直接開啟）與即時 WebSocket (/ws) 房間連線。
 *  2. 零外部 npm 套件依賴，只要安裝 Node.js 執行 `node server.js` 即可啟動！
 *  3. 區網同 Wi-Fi 測試：電腦啟動後，手機輸入終端顯示的 http://<區網IP>:3000 即可連線對戰。
 *  4. 雲端上架部署：可直接部署至 Render / Railway / Fly.io / Zeabur / VPS（自動讀取 PORT 環境變數）。
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  '.webp': 'image/webp',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

// Active rooms: Map<roomCode, { room: Object, clients: Map<clientId, WsClient> }>
const rooms = new Map();
const connectedClients = new Set();
const ROOM_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

/* ============================================================================
 * Minimal Spec-Compliant RFC 6455 WebSocket Connection Wrapper (Zero Deps)
 * ============================================================================ */
function encodeWsFrame(payloadBuf, opcode = 0x1) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

class WsClient {
  constructor(socket, onMessage, onClose) {
    this.socket = socket;
    this.onMessage = onMessage;
    this.onClose = onClose;
    this.clientId = null;
    this.roomCode = null;
    this.closed = false;
    this.buffer = Buffer.alloc(0);
    this.fragChunks = [];
    this.lastMessageAt = Date.now();
    connectedClients.add(this);
    socket.setNoDelay(true);

    socket.on('data', (chunk) => this._onData(chunk));
    socket.on('close', () => this._cleanup());
    socket.on('error', () => this._cleanup());
  }

  sendJson(obj) {
    if (this.closed || this.socket.destroyed) return;
    try {
      const buf = Buffer.from(JSON.stringify(obj), 'utf8');
      this.socket.write(encodeWsFrame(buf, 0x1));
    } catch {}
  }

  sendPong(payload = Buffer.alloc(0)) {
    if (this.closed || this.socket.destroyed) return;
    try { this.socket.write(encodeWsFrame(payload, 0xA)); } catch {}
  }

  close() {
    if (this.closed) return;
    try { this.socket.write(encodeWsFrame(Buffer.alloc(0), 0x8)); } catch {}
    this._cleanup();
    try { this.socket.end(); } catch {}
  }

  _cleanup() {
    if (this.closed) return;
    this.closed = true;
    connectedClients.delete(this);
    try { this.onClose(this); } catch {}
  }

  _onData(chunk) {
    this.lastMessageAt = Date.now();
    this.buffer = Buffer.concat([this.buffer, chunk]);
    // Safety guard against oversized malicious frames (> 2MB)
    if (this.buffer.length > 2 * 1024 * 1024) { this.close(); return; }

    while (this.buffer.length >= 2) {
      const b0 = this.buffer[0];
      const b1 = this.buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.buffer.length < offset + 2) return;
        payloadLen = this.buffer.readUInt16BE(offset);
        offset += 2;
      } else if (payloadLen === 127) {
        if (this.buffer.length < offset + 8) return;
        payloadLen = Number(this.buffer.readBigUInt64BE(offset));
        offset += 8;
      }

      if (!masked || payloadLen > 2 * 1024 * 1024) { this.close(); return; }
      const maskLen = masked ? 4 : 0;
      if (this.buffer.length < offset + maskLen + payloadLen) return;

      let maskKey = null;
      if (masked) {
        maskKey = this.buffer.subarray(offset, offset + 4);
        offset += 4;
      }

      const payload = Buffer.from(this.buffer.subarray(offset, offset + payloadLen));
      this.buffer = this.buffer.subarray(offset + payloadLen);

      if (masked && maskKey) {
        for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i & 3];
      }

      if (opcode === 0x8) {
        this.close();
        return;
      } else if (opcode === 0x9) {
        this.sendPong(payload);
      } else if (opcode === 0xA) {
        // Pong ignored
      } else if (opcode === 0x1 || opcode === 0x0) {
        this.fragChunks.push(payload);
        if (fin) {
          const full = Buffer.concat(this.fragChunks).toString('utf8');
          this.fragChunks = [];
          try {
            const msg = JSON.parse(full);
            this.onMessage(this, msg);
          } catch {}
        }
      }
    }
  }
}

// Browser tabs can disappear without a clean TCP close. The client sends PING
// every 25 seconds; expire silent connections so abandoned rooms are removed.
const staleClientTimer = setInterval(() => {
  const cutoff = Date.now() - 90_000;
  for (const client of connectedClients) {
    if (client.lastMessageAt < cutoff) client.close();
  }
}, 30_000);
staleClientTimer.unref();

/* ============================================================================
 * Room Relay Logic
 * ============================================================================ */
function getPublicRoomList() {
  const list = [];
  for (const entry of rooms.values()) {
    const r = entry.room;
    if (!r || r.phase !== 'lobby') continue;
    list.push({
      code: r.code,
      hostName: r.players[0]?.name || '房主',
      mapId: r.settings?.mapId || 'world_adm0',
      mode: r.settings?.mode || 'skill',
      count: r.players.length,
      maxPlayers: r.maxPlayers || 249,
      phase: r.phase,
      updatedAt: r.updatedAt || Date.now()
    });
  }
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

function broadcastToRoom(code, msg, excludeClient = null) {
  const entry = rooms.get(code);
  if (!entry) return;
  for (const client of entry.clients.values()) {
    if (client !== excludeClient) client.sendJson(msg);
  }
}

function destroyRoom(code, excludeClient = null) {
  const entry = rooms.get(code);
  if (!entry) return;
  for (const client of entry.clients.values()) {
    client.roomCode = null;
    if (client !== excludeClient) {
      client.sendJson({ type: 'ROOM_DESTROYED', payload: { code } });
    }
  }
  rooms.delete(code);
}

function handleWsMessage(client, msg) {
  if (!msg || typeof msg !== 'object') return;
  const { type, payload, senderId } = msg;
  if (typeof senderId !== 'string' || !/^u_[a-z0-9]{7,24}$/.test(senderId)) return;
  if (client.clientId && client.clientId !== senderId) return;
  client.clientId = senderId;

  if (type === 'PING') {
    client.sendJson({ type: 'PONG', ts: Date.now() });
    return;
  }

  if (type === 'LIST_ROOMS') {
    client.sendJson({ type: 'ROOM_LIST', payload: getPublicRoomList() });
    return;
  }

  if (type === 'CREATE_ROOM') {
    const room = payload?.room;
    if (!room || !ROOM_CODE_RE.test(room.code) || room.hostId !== client.clientId || !Array.isArray(room.players) || !room.players.some(p => p.id === client.clientId && p.isHost)) return;
    if (rooms.has(room.code)) {
      client.sendJson({ type: 'CREATE_ERROR', payload: { error: '房號重複，請重新建立房間' } });
      return;
    }
    if (client.roomCode) {
      const previous = rooms.get(client.roomCode);
      if (previous?.room.hostId === client.clientId) destroyRoom(client.roomCode, client);
      else previous?.clients.delete(client.clientId);
    }
    client.roomCode = room.code;
    const clients = new Map();
    clients.set(client.clientId, client);
    rooms.set(room.code, { room, clients });
    client.sendJson({ type: 'ROOM_CREATED', payload: { code: room.code } });
    return;
  }

  if (type === 'JOIN_ROOM') {
    const code = String(payload?.code || '').trim().toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return;
    const entry = rooms.get(code);
    if (!entry || !entry.room) {
      client.sendJson({ type: 'JOIN_ERROR', payload: { code, error: `找不到線上房號「${code}」（或該房間已關閉）` } });
      return;
    }
    if (entry.room.phase !== 'lobby') {
      client.sendJson({ type: 'JOIN_ERROR', payload: { code, error: '該房間已在對戰中，請稍候再加入' } });
      return;
    }
    if (entry.room.players.length >= (entry.room.maxPlayers || 249)) {
      client.sendJson({ type: 'JOIN_ERROR', payload: { code, error: `房間已滿 (${entry.room.maxPlayers} 人)` } });
      return;
    }
    if (client.roomCode && client.roomCode !== code) {
      client.sendJson({ type: 'JOIN_ERROR', payload: { code, error: '請先離開目前房間' } });
      return;
    }
    const existing = entry.clients.get(client.clientId);
    if (existing && existing !== client) {
      client.sendJson({ type: 'JOIN_ERROR', payload: { code, error: '玩家識別碼已在房間中' } });
      return;
    }
    client.roomCode = code;
    entry.clients.set(client.clientId, client);
    // Forward join request to Host so Host authoritatively allocates faction/team & broadcasts ROOM_SYNC
    const hostClient = entry.clients.get(entry.room.hostId);
    if (hostClient) {
      hostClient.sendJson({
        type: 'GUEST_JOIN_REQUEST',
        senderId: client.clientId,
        payload: { code, playerId: client.clientId, name: payload?.name || '玩家' }
      });
    } else {
      destroyRoom(code);
      client.sendJson({ type: 'JOIN_ERROR', payload: { code, error: '房主已離線，房間已關閉' } });
    }
    return;
  }

  if (type === 'ROOM_SYNC') {
    const room = payload;
    if (!room || !room.code) return;
    const entry = rooms.get(room.code);
    if (!entry || client.roomCode !== room.code || entry.clients.get(client.clientId) !== client || entry.room.hostId !== client.clientId || room.hostId !== client.clientId) return;
    entry.room = room;
    broadcastToRoom(room.code, { type: 'ROOM_SYNC', senderId: client.clientId, payload: room }, client);
    return;
  }

  if (type === 'ROOM_DESTROYED') {
    const code = client.roomCode;
    if (code && rooms.get(code)?.room.hostId === client.clientId) destroyRoom(code, client);
    return;
  }

  if (type === 'GUEST_LEFT') {
    const code = client.roomCode;
    const entry = rooms.get(code);
    if (!entry || entry.room.hostId === client.clientId) return;
    entry.clients.delete(client.clientId);
    client.roomCode = null;
    entry.clients.get(entry.room.hostId)?.sendJson({ type: 'GUEST_LEFT', senderId: client.clientId, payload: { code, playerId: client.clientId } });
    return;
  }

  if (type === 'CLIENT_INTENT') {
    const code = client.roomCode;
    const entry = rooms.get(code);
    if (!entry || !entry.room || payload?.roomCode !== code || entry.clients.get(client.clientId) !== client || entry.room.hostId === client.clientId) return;
    const hostClient = entry.clients.get(entry.room.hostId);
    if (hostClient) {
      hostClient.sendJson({ type: 'CLIENT_INTENT', senderId: client.clientId, payload });
    }
    return;
  }

  if (type === 'GAME_ACTION') {
    const code = client.roomCode;
    const entry = rooms.get(code);
    if (!entry || entry.clients.get(client.clientId) !== client || payload?.roomCode !== code || !entry.room.players.some(p => p.id === client.clientId)) return;
    const hostOnly = new Set(['MATCH_BEGIN', 'SPAWNS_FINALIZED', 'STATE_SYNC']);
    if (hostOnly.has(payload.kind) && entry.room.hostId !== client.clientId) return;
    if (payload.kind === 'DISPATCH' || payload.kind === 'SKILL_USE') {
      if (entry.room.phase !== 'playing') return;
      const player = entry.room.players.find(p => p.id === client.clientId);
      if (payload.faction !== player.faction && entry.room.hostId !== client.clientId) return;
    }
    broadcastToRoom(code, { type: 'GAME_ACTION', senderId: client.clientId, payload }, client);
    return;
  }
}

function handleWsClose(client) {
  const code = client.roomCode;
  if (!code) return;
  const entry = rooms.get(code);
  if (!entry) return;
  entry.clients.delete(client.clientId);

  // Per game rules: if Host disconnects or leaves, destroy the room immediately!
  if (entry.room && entry.room.hostId === client.clientId) {
    destroyRoom(code, client);
  } else if (entry.room) {
    const hostClient = entry.clients.get(entry.room.hostId);
    if (hostClient) {
      hostClient.sendJson({
        type: 'GUEST_LEFT',
        senderId: client.clientId,
        payload: { code, playerId: client.clientId }
      });
    }
  }
}

/* ============================================================================
 * HTTP Static File Server + /ws Upgrade
 * ============================================================================ */
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, uptime: Math.round(process.uptime()) }));
    return;
  }

  if (urlPath === '/api/rooms') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, rooms: getPublicRoomList() }));
    return;
  }

  const safeRel = path.normalize(urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, ''));
  const filePath = path.resolve(ROOT_DIR, safeRel);
  const relativePath = path.relative(ROOT_DIR, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300' });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.on('upgrade', (req, socket) => {
  if ((req.url || '').split('?')[0] !== '/ws') { socket.destroy(); return; }
  const upgrade = (req.headers.upgrade || '').toLowerCase();
  const key = req.headers['sec-websocket-key'];
  if (upgrade !== 'websocket' || !key) {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', 'binary')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  new WsClient(socket, handleWsMessage, handleWsClose);
});

server.listen(PORT, HOST, () => {
  const ifaces = os.networkInterfaces();
  const lanIps = [];
  for (const list of Object.values(ifaces)) {
    for (const info of (list || [])) {
      if (info.family === 'IPv4' && !info.internal) lanIps.push(info.address);
    }
  }
  console.log('==============================================================');
  console.log('🌍 GRAND CONQUEST｜世界領土爭霸 連線伺服器已啟動！');
  console.log(`   本機電腦開啟：http://localhost:${PORT}`);
  lanIps.forEach(ip => console.log(`   手機同 Wi-Fi：http://${ip}:${PORT}`));
  console.log(`   WebSocket 端點：ws://localhost:${PORT}/ws`);
  console.log('==============================================================');
});
