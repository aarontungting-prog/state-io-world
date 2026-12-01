/**
 * 多人自訂房間系統 v5.0 (Cross-Device Mobile + Desktop Online Engine)
 * - 支援三種連線模式：
 *   1. 'p2p'   : 免伺服器 WebRTC P2P 跨裝置連線（靜態上架 GitHub Pages / Netlify / Vercel 即可手機連線！）
 *   2. 'ws'    : 專屬 WebSocket 伺服器連線（搭配內建 server.js 或自架雲端 wss:// 伺服器，跨 4G/5G 超穩定）
 *   3. 'local' : 本機離線 / 同瀏覽器多分頁模式（BroadcastChannel + localStorage）
 * - 房主權威同步（Host-Authoritative）：房客選技、準備、換隊、選地、出兵、AI 行動與定時戰局校準皆嚴格同步
 * - 支援一鍵分享邀請連結 (?room=XXXXXX)、離開自動銷毀房間、對戰結束返回房間重置準備、隨機分隊與自訂選地時間
 */
(function (global) {
  'use strict';

  const CHANNEL_NAME = 'state_io_mp_custom_v3';
  const STORAGE_PREFIX = 'state_io_mpc3_room_';
  const ROOM_INDEX_KEY = 'state_io_mpc3_index_v3';
  const NET_PREF_KEY = 'state_io_mp_net_pref_v5';
  const P2P_PREFIX = 'gc-world-room-v5-';

  const BASE_FACTIONS = [
    'player', 'coral_red', 'amber_gold', 'emerald_mint',
    'sapphire_indigo', 'lilac_purple', 'warm_orange', 'teal_cyan',
    'sakura_pink', 'crimson_wine'
  ];

  const SKILL_IDS = ['speed', 'para', 'mobilize', 'freeze'];
  const BOT_NAMES = ['拿破崙 AI', '凱撒 AI', '信長 AI', '亞歷山大 AI', '成吉思汗 AI', '俾斯麥 AI', '漢尼拔 AI', '華盛頓 AI', '彼得大帝 AI', '諸葛亮 AI'];

  const TEAM_PALETTE = [
    { bg: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD' },
    { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5' },
    { bg: '#FEF3C7', text: '#B45309', border: '#FCD34D' },
    { bg: '#D1FAE5', text: '#047857', border: '#6EE7B7' },
    { bg: '#EDE9FE', text: '#6D28D9', border: '#C4B5FD' },
    { bg: '#FFEDD5', text: '#C2410C', border: '#FDBA74' },
    { bg: '#CFFAFE', text: '#0E7490', border: '#67E8F9' },
    { bg: '#FCE7F3', text: '#BE185D', border: '#F9A8D4' },
    { bg: '#ECFCCB', text: '#4D7C0F', border: '#BEF264' },
    { bg: '#E0E7FF', text: '#3730A3', border: '#A5B4FC' }
  ];

  function getTeamMeta(teamNum) {
    const t = Math.max(1, Number(teamNum) || 1);
    const pal = TEAM_PALETTE[(t - 1) % TEAM_PALETTE.length];
    const letter = t <= 26 ? String.fromCharCode(64 + t) : String(t);
    return {
      id: t,
      label: t <= 26 ? `${letter} 隊` : `${t} 隊`,
      short: letter,
      ...pal
    };
  }

  function getMapRegionCapacity(mapId) {
    if (mapId === 'world_adm0') return 249;
    if (mapId === 'usa') return 48;
    const data = global.STATE_IO_DATA;
    if (data && data.COUNTRY_MAPS) {
      const m = data.COUNTRY_MAPS.find(c => c.id === mapId);
      if (m && m.cities) return m.cities.length;
    }
    return 20;
  }

  function genId(prefix = 'p') {
    const rand = Math.random().toString(36).slice(2, 9).padEnd(7, '0');
    const tail = Date.now().toString(36).slice(-3).padStart(3, '0');
    return `${prefix}_${rand}${tail}`;
  }

  function genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getDefaultSameOriginWsUrl() {
    if (typeof location === 'undefined') return '';
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return '';
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/ws`;
  }

  function loadNetPrefs() {
    const fallback = { mode: 'auto', wsUrl: '' };
    try {
      const raw = localStorage.getItem(NET_PREF_KEY);
      if (raw) return { ...fallback, ...JSON.parse(raw) };
    } catch {}
    return fallback;
  }

  function saveNetPrefs(prefs) {
    try { localStorage.setItem(NET_PREF_KEY, JSON.stringify(prefs)); } catch {}
  }

  class MultiplayerRoomManager {
    constructor() {
      this.clientId = genId('u');
      this.nickname = '指揮官_' + Math.floor(100 + Math.random() * 899);
      this.room = null;
      this.listeners = new Set();
      this.actionListeners = new Set();
      this.destroyListeners = new Set();
      this.statusListeners = new Set();
      this.customBackend = null;

      // Online transport state ('p2p' | 'ws' | 'local')
      const prefs = loadNetPrefs();
      this.preferredMode = prefs.mode || 'auto';
      this.wsUrl = prefs.wsUrl || '';
      this.activeTransport = 'local';
      this.connectionState = 'ready'; // 'ready' | 'connecting' | 'connected' | 'error'
      this.statusDetail = '本機模式（可隨時切換線上連線）';
      this.onlineRoomsCache = [];
      this.serverDetected = false;

      // WebSocket state
      this.ws = null;
      this.wsPingTimer = null;
      this.wsReconnectTimer = null;
      this.wsReconnectAttempts = 0;
      this.wsConnection = null;
      this.wsSeatToken = null;
      this._manualLeaving = false;
      this._pendingWsJoin = null;
      this._pendingWsCreate = null;

      // PeerJS (WebRTC P2P) state
      this.peer = null;
      this.peerHostConn = null;          // Guest -> Host DataConnection
      this.peerGuestConns = new Map();   // Host -> Map<clientId, DataConnection>
      this._pendingP2pJoin = null;

      // Check URL query params (?ws=wss://... overrides WS server cleanly)
      try {
        const params = new URLSearchParams(global.location ? global.location.search : '');
        const urlWs = params.get('ws');
        if (urlWs && /^wss?:\/\//i.test(urlWs.trim())) {
          this.wsUrl = urlWs.trim();
          this.preferredMode = 'ws';
        }
      } catch {}

      // Local same-browser tab channel
      try {
        this.bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
      } catch {
        this.bc = null;
      }
      if (this.bc) this.bc.onmessage = (ev) => this._handleWireMessage(ev.data);

      if (typeof window !== 'undefined') {
        window.addEventListener('storage', (ev) => {
          if (this.activeTransport !== 'local' || !this.room || !ev.key) return;
          if (ev.key === STORAGE_PREFIX + this.room.code) {
            if (!ev.newValue) {
              const oldCode = this.room.code;
              this.room = null;
              this.destroyListeners.forEach(fn => { try { fn(oldCode); } catch {} });
              this._emitRoom();
              return;
            }
            try {
              const incoming = JSON.parse(ev.newValue);
              if (incoming && incoming.updatedAt > (this.room.updatedAt || 0)) {
                this.room = incoming;
                this._emitRoom();
              }
            } catch {}
          }
        });

        window.addEventListener('pagehide', event => {
          if (!event.persisted && this.room) this.leaveRoom(true);
        });

        // Mobile foreground return (e.g. back from LINE/Discord after sharing invite link) -> reconnect WS immediately!
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && this.room && this.activeTransport === 'ws') {
              if (!this.ws || this.ws.readyState !== 1) this._attemptWsRoomReconnect();
            }
          });
        }
        window.addEventListener('online', () => {
          if (this.room && this.activeTransport === 'ws' && (!this.ws || this.ws.readyState !== 1)) {
            this._attemptWsRoomReconnect();
          }
        });
      }

      // Auto-detect best online transport asynchronously on startup
      this._initAutoTransport();
    }

    async _initAutoTransport() {
      // 1. Explicit user preference
      if (this.preferredMode === 'local') {
        this._setTransportState('local', 'ready', '本機／離線模式（同裝置多分頁與單機 AI）');
        return;
      }
      if (this.preferredMode === 'ws' && this.wsUrl) {
        this._setTransportState('ws', 'ready', `專屬伺服器（${this.wsUrl}）`);
        this._ensureWsConnected(false);
        return;
      }

      // 2. Check if hosted by our built-in server.js (/api/health on http/https)
      const sameOriginWs = getDefaultSameOriginWsUrl();
      if (sameOriginWs && typeof fetch === 'function') {
        try {
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 900);
          const resp = await fetch('./api/health', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
          clearTimeout(timer);
          if (resp.ok) {
            const data = await resp.json();
            if (data && data.ok) {
              this.serverDetected = true;
              if (!this.wsUrl) this.wsUrl = sameOriginWs;
              this._setTransportState('ws', 'ready', '已自動偵測遊戲連線伺服器（跨裝置即時連線）');
              this._ensureWsConnected(false);
              return;
            }
          }
        } catch {}
      }

      // 3. Static web hosting (GitHub Pages / Netlify / Vercel) OR online browser -> PeerJS P2P!
      if (typeof global.Peer !== 'undefined' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        this._setTransportState('p2p', 'ready', '免費跨裝置線上 P2P（免架站，手機與電腦掃碼／房號即可連線）');
        return;
      }

      // Wait briefly in case deferred PeerJS script finishes loading
      setTimeout(() => {
        if (this.room) return;
        if (this.preferredMode !== 'local' && !this.serverDetected && typeof global.Peer !== 'undefined' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          this._setTransportState('p2p', 'ready', '免費跨裝置線上 P2P（免架站，手機與電腦房號即可連線）');
        }
      }, 1400);

      // 4. Fallback to Local
      this._setTransportState('local', 'ready', '本機離線模式（單機加 AI 或同瀏覽器多分頁）');
    }

    _setTransportState(mode, connState, detail) {
      this.activeTransport = mode;
      this.connectionState = connState;
      this.statusDetail = detail;
      this._emitStatus();
    }

    setTransportMode(mode, customWsUrl = null) {
      if (this.room) this.leaveRoom(true);
      this._teardownNetwork();

      if (customWsUrl !== null) {
        this.wsUrl = String(customWsUrl || '').trim();
      }
      this.preferredMode = mode;
      saveNetPrefs({ mode: this.preferredMode, wsUrl: this.wsUrl });

      if (mode === 'local') {
        this._setTransportState('local', 'ready', '本機離線模式（同裝置多分頁與單機 AI）');
        return { ok: true };
      }

      if (mode === 'ws') {
        const target = this.wsUrl || getDefaultSameOriginWsUrl();
        if (!target || !/^wss?:\/\//i.test(target)) {
          this._setTransportState('local', 'error', '請輸入有效的 WebSocket 伺服器網址（ws:// 或 wss://）');
          return { ok: false, error: '請輸入有效的 ws:// 或 wss:// 伺服器網址' };
        }
        this.wsUrl = target;
        saveNetPrefs({ mode: 'ws', wsUrl: this.wsUrl });
        this._setTransportState('ws', 'connecting', `正在連線伺服器 ${target}...`);
        this._ensureWsConnected(false);
        return { ok: true };
      }

      if (mode === 'p2p') {
        if (typeof global.Peer === 'undefined') {
          this._setTransportState('local', 'error', 'P2P 連線元件未載入（可能處於離線狀態）');
          return { ok: false, error: '目前無法載入 P2P 連線模組，請確認網路連線或切換本機模式' };
        }
        this._setTransportState('p2p', 'ready', '免費跨裝置線上 P2P（手機與電腦皆可憑房號或邀請連結加入）');
        return { ok: true };
      }

      this._initAutoTransport();
      return { ok: true };
    }

    getTransportStatus() {
      const labels = {
        p2p: '🌐 跨裝置線上 P2P',
        ws: '🖥️ 專屬伺服器連線',
        local: '💻 本機／離線模式'
      };
      return {
        mode: this.activeTransport,
        preferredMode: this.preferredMode,
        state: this.connectionState,
        label: labels[this.activeTransport] || labels.local,
        detail: this.statusDetail,
        wsUrl: this.wsUrl || getDefaultSameOriginWsUrl()
      };
    }

    getShareInviteUrl() {
      if (!this.room || typeof location === 'undefined') return '';
      if (location.protocol !== 'http:' && location.protocol !== 'https:') return '';
      const url = new URL(location.href);
      url.searchParams.set('room', this.room.code);
      if (this.activeTransport === 'ws' && this.wsUrl && this.wsUrl !== getDefaultSameOriginWsUrl()) {
        url.searchParams.set('ws', this.wsUrl);
      } else {
        url.searchParams.delete('ws');
      }
      return url.toString();
    }

    setCustomBackend(adapter) { this.customBackend = adapter; }
    onRoomUpdate(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
    onGameAction(fn) { this.actionListeners.add(fn); return () => this.actionListeners.delete(fn); }
    onRoomDestroyed(fn) { this.destroyListeners.add(fn); return () => this.destroyListeners.delete(fn); }
    onStatusChange(fn) { this.statusListeners.add(fn); return () => this.statusListeners.delete(fn); }

    _emitRoom() { this.listeners.forEach(fn => { try { fn(this.room); } catch (e) { console.error(e); } }); }
    _emitAction(a) { this.actionListeners.forEach(fn => { try { fn(a); } catch (e) { console.error(e); } }); }
    _emitStatus() {
      const st = this.getTransportStatus();
      this.statusListeners.forEach(fn => { try { fn(st); } catch (e) { console.error(e); } });
    }

    /* ============================================================================
     * Local Storage Helpers
     * ============================================================================ */
    _saveRoom(room) {
      if (!room) return;
      room.updatedAt = Date.now();
      if (this.activeTransport !== 'local') return;
      try {
        localStorage.setItem(STORAGE_PREFIX + room.code, JSON.stringify(room));
        const idx = this.listLocalRoomsRaw();
        idx[room.code] = {
          code: room.code,
          hostName: room.players[0]?.name || '房主',
          mapId: room.settings.mapId,
          mode: room.settings.mode,
          count: room.players.length,
          maxPlayers: room.maxPlayers,
          phase: room.phase,
          updatedAt: room.updatedAt
        };
        localStorage.setItem(ROOM_INDEX_KEY, JSON.stringify(idx));
      } catch {}
    }

    _removeRoomFromStorage(code) {
      try {
        localStorage.removeItem(STORAGE_PREFIX + code);
        const idx = this.listLocalRoomsRaw();
        delete idx[code];
        localStorage.setItem(ROOM_INDEX_KEY, JSON.stringify(idx));
      } catch {}
    }

    listLocalRoomsRaw() {
      try {
        const raw = localStorage.getItem(ROOM_INDEX_KEY);
        const obj = raw ? JSON.parse(raw) : {};
        const now = Date.now();
        for (const k of Object.keys(obj)) {
          if (now - (obj[k].updatedAt || 0) > 30 * 60 * 1000) delete obj[k];
        }
        return obj;
      } catch { return {}; }
    }

    listAvailableRooms() {
      if (this.activeTransport === 'ws') {
        return this.onlineRoomsCache.slice();
      }
      if (this.activeTransport === 'p2p') {
        return [];
      }
      return Object.values(this.listLocalRoomsRaw())
        .filter(r => r.phase === 'lobby' && r.count < r.maxPlayers)
        .sort((a, b) => b.updatedAt - a.updatedAt);
    }

    async fetchOnlineRooms() {
      if (this.activeTransport === 'ws') {
        try {
          await this._ensureWsConnected(false);
          if (this.ws && this.ws.readyState === 1) {
            this.ws.send(JSON.stringify({ type: 'LIST_ROOMS', senderId: this.clientId }));
          }
        } catch {}
        return this.onlineRoomsCache.slice();
      }
      return this.listAvailableRooms();
    }

    /* ============================================================================
     * WebSocket Transport
     * ============================================================================ */
    async _ensureWsConnected(strict = true) {
      if (this.ws?.readyState === 1) return true;
      this.wsConnection ??= this._openWs().finally(() => { this.wsConnection = null; });
      try { return await this.wsConnection; }
      catch (error) { if (strict) throw error; return false; }
    }

    _openWs() {
      return new Promise((resolve, reject) => {
        const url = this.wsUrl || getDefaultSameOriginWsUrl();
        if (!url) {
          reject(new Error('未設定 WebSocket 伺服器網址'));
          return;
        }
        if (this.ws && this.ws.readyState === 1) { resolve(true); return; }

        try { if (this.ws) this.ws.close(); } catch {}
        this._setTransportState('ws', 'connecting', `連線伺服器中（${url}）...`);

        let settled = false;
        const done = (ok, err) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          if (ok) resolve(true);
          else reject(err || new Error('無法連線至 WebSocket 伺服器'));
        };

        const timeout = setTimeout(() => {
          this._setTransportState('ws', 'error', '伺服器連線逾時，請檢查網址或改用 P2P 模式');
          done(false, new Error('伺服器連線逾時'));
          try { socket.close(); } catch {}
        }, 7000);

        let socket;
        try {
          socket = new WebSocket(url);
        } catch (err) {
          this._setTransportState('ws', 'error', 'WebSocket 網址格式無效');
          done(false, err);
          return;
        }

        this.ws = socket;
        socket.onopen = () => {
          if (this.ws !== socket || settled) return;
          this._setTransportState('ws', 'connected', '已連線遊戲伺服器（支援跨手機即時對戰）');
          if (this.wsPingTimer) clearInterval(this.wsPingTimer);
          this.wsPingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === 1) {
              try { this.ws.send(JSON.stringify({ type: 'PING', senderId: this.clientId })); } catch {}
            }
          }, 25000);
          try { socket.send(JSON.stringify({ type: 'LIST_ROOMS', senderId: this.clientId })); } catch {}
          if (this.room && this.activeTransport === 'ws') {
            const payload = { code: this.room.code, token: this.wsSeatToken };
            if (this.isHost()) payload.room = this.room;
            this._broadcast(this.isHost() ? 'RECLAIM_ROOM' : 'REJOIN_ROOM', payload);
          }
          done(true);
        };

        socket.onmessage = (ev) => {
          if (this.ws !== socket) return;
          try {
            const msg = JSON.parse(ev.data);
            this._handleWireMessage(msg);
          } catch {}
        };

        socket.onerror = () => {
          this._setTransportState('ws', 'error', '伺服器連線失敗，可改切換「跨裝置 P2P」免伺服器連線');
          done(false, new Error('無法連線至伺服器'));
        };

        socket.onclose = () => {
          done(false, new Error('伺服器連線已中斷'));
          if (this.ws !== socket) return;
          if (this.wsPingTimer) { clearInterval(this.wsPingTimer); this.wsPingTimer = null; }
          if (this.ws === socket) this.ws = null;
          if (this._pendingWsJoin) {
            const rej = this._pendingWsJoin.reject;
            this._pendingWsJoin = null;
            rej(new Error('伺服器連線已中斷'));
          }
          if (this._pendingWsCreate) {
            const rejectCreate = this._pendingWsCreate.reject;
            this._pendingWsCreate = null;
            rejectCreate(new Error('建房時伺服器連線已中斷'));
          }
          if (this.room && this.activeTransport === 'ws' && !this._manualLeaving) {
            // Mobile background / temporary network blip -> auto-reconnect within server grace window!
            this._scheduleWsReconnect();
          } else if (this.activeTransport === 'ws') {
            this._setTransportState('ws', 'ready', '與伺服器斷線，建房或加入時將自動重連');
          }
        };
      });
    }

    _clearWsReconnect() {
      if (this.wsReconnectTimer) { clearTimeout(this.wsReconnectTimer); this.wsReconnectTimer = null; }
      this.wsReconnectAttempts = 0;
    }

    _scheduleWsReconnect() {
      if (!this.room || this.activeTransport !== 'ws' || this._manualLeaving) return;
      if (this.wsReconnectTimer) return;
      const delays = [900, 1800, 3000, 4500, 6000];
      if (this.wsReconnectAttempts >= delays.length) {
        const oldCode = this.room.code;
        this._clearWsReconnect();
        this.room = null;
        this._setTransportState('ws', 'error', '伺服器連線中斷且重連逾時，房間已關閉');
        this.destroyListeners.forEach(fn => { try { fn(oldCode); } catch {} });
        this._emitRoom();
        return;
      }
      const delay = delays[this.wsReconnectAttempts++];
      this._setTransportState('ws', 'connecting', `連線暫時中斷，正在自動重連房間（第 ${this.wsReconnectAttempts} 次）...`);
      this.wsReconnectTimer = setTimeout(() => {
        this.wsReconnectTimer = null;
        this._attemptWsRoomReconnect();
      }, delay);
    }

    async _attemptWsRoomReconnect() {
      if (!this.room || this.activeTransport !== 'ws' || this._manualLeaving) return;
      if (this.ws && this.ws.readyState === 1) return;
      if (this.wsReconnectTimer) { clearTimeout(this.wsReconnectTimer); this.wsReconnectTimer = null; }
      const ok = await this._ensureWsConnected(false);
      if (!ok || !this.room) {
        if (this.room && this.activeTransport === 'ws' && !this._manualLeaving) this._scheduleWsReconnect();
        return;
      }
    }

    /* ============================================================================
     * WebRTC P2P Transport (PeerJS — Zero Backend Server Required!)
     * ============================================================================ */
    _teardownPeer() {
      if (this._pendingP2pJoin) {
        clearTimeout(this._pendingP2pJoin.timer);
        this._pendingP2pJoin = null;
      }
      if (this.peerHostConn) {
        try { this.peerHostConn.close(); } catch {}
        this.peerHostConn = null;
      }
      for (const conn of this.peerGuestConns.values()) {
        try { conn.close(); } catch {}
      }
      this.peerGuestConns.clear();
      if (this.peer) {
        try { this.peer.destroy(); } catch {}
        this.peer = null;
      }
    }

    _teardownNetwork() {
      this._clearWsReconnect();
      this._teardownPeer();
      if (this.wsPingTimer) { clearInterval(this.wsPingTimer); this.wsPingTimer = null; }
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
      }
    }

    _openHostPeer(roomCode) {
      return new Promise((resolve, reject) => {
        if (typeof global.Peer === 'undefined') {
          reject(new Error('P2P 元件未就緒'));
          return;
        }
        this._teardownPeer();
        this._setTransportState('p2p', 'connecting', `正在開啟跨裝置線上房間 ${roomCode}...`);

        let settled = false;
        const peerId = P2P_PREFIX + roomCode;
        const peer = new global.Peer(peerId, { debug: 0 });
        this.peer = peer;

        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            this._teardownPeer();
            this._setTransportState('p2p', 'error', 'P2P 信令伺服器回應逾時');
            reject(new Error('線上建房逾時，請稍後再試或改用本機／WebSocket 模式'));
          }
        }, 10000);

        peer.on('open', () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this._setTransportState('p2p', 'connected', `線上房間 ${roomCode} 已開放！其他手機輸入房號或點擊連結即可加入`);
            resolve(true);
          }
        });

        peer.on('connection', (conn) => {
          conn.on('data', (msg) => {
            if (msg && msg.senderId && !this.peerGuestConns.has(msg.senderId)) {
              this.peerGuestConns.set(msg.senderId, conn);
              conn._gcClientId = msg.senderId;
            }
            this._handleWireMessage(msg, conn);
          });
          conn.on('close', () => {
            if (conn._gcClientId) {
              this.peerGuestConns.delete(conn._gcClientId);
              this._handleGuestLeft(conn._gcClientId);
            }
          });
          conn.on('error', () => {
            if (conn._gcClientId) {
              this.peerGuestConns.delete(conn._gcClientId);
              this._handleGuestLeft(conn._gcClientId);
            }
          });
        });

        peer.on('error', (err) => {
          const msg = err && err.type === 'unavailable-id'
            ? '房號衝突，請重試一次'
            : `P2P 連線失敗（${err?.type || 'network'}）`;
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this._teardownPeer();
            this._setTransportState('p2p', 'error', msg);
            reject(new Error(msg));
          }
        });
      });
    }

    _connectGuestPeer(roomCode) {
      return new Promise((resolve, reject) => {
        if (typeof global.Peer === 'undefined') {
          reject(new Error('P2P 元件未載入，請確認網路狀態'));
          return;
        }
        this._teardownPeer();
        this._setTransportState('p2p', 'connecting', `正在連線至房間 ${roomCode}...`);

        let settled = false;
        const finish = (ok, val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this._pendingP2pJoin = null;
          if (ok) resolve(val);
          else {
            this._teardownPeer();
            reject(val);
          }
        };

        const timer = setTimeout(() => {
          this._setTransportState('p2p', 'error', `連線房間 ${roomCode} 逾時`);
          finish(false, new Error(`找不到或無法連上房號「${roomCode}」（請確認房主仍在房內）`));
        }, 12000);

        this._pendingP2pJoin = { code: roomCode, resolve: (r) => finish(true, r), reject: (e) => finish(false, e), timer };

        const peer = new global.Peer(undefined, { debug: 0 });
        this.peer = peer;

        peer.on('open', () => {
          const conn = peer.connect(P2P_PREFIX + roomCode, { reliable: true });
          this.peerHostConn = conn;

          conn.on('open', () => {
            conn.send({
              senderId: this.clientId,
              type: 'GUEST_JOIN_REQUEST',
              payload: { code: roomCode, playerId: this.clientId, name: this.nickname }
            });
          });

          conn.on('data', (msg) => {
            this._handleWireMessage(msg, conn);
          });

          conn.on('close', () => {
            if (!settled) {
              finish(false, new Error('與房主的連線已中斷'));
            } else if (this.room && this.room.code === roomCode) {
              const oldCode = this.room.code;
              this.room = null;
              this._setTransportState('p2p', 'ready', '房主已離開或斷線，房間已關閉');
              this.destroyListeners.forEach(fn => { try { fn(oldCode); } catch {} });
              this._emitRoom();
            }
          });

          conn.on('error', () => {
            if (!settled) finish(false, new Error(`無法連上房間「${roomCode}」`));
          });
        });

        peer.on('error', (err) => {
          const reason = err && err.type === 'peer-unavailable'
            ? `找不到線上房號「${roomCode}」（請確認房主已開房）`
            : `P2P 連線錯誤（${err?.type || 'network'}）`;
          this._setTransportState('p2p', 'error', reason);
          finish(false, new Error(reason));
        });
      });
    }

    /* ============================================================================
     * Unified Wire Messaging (Host <-> Guests across P2P / WS / Local)
     * ============================================================================ */
    _broadcast(type, payload) {
      if (this.customBackend && typeof this.customBackend.send === 'function') {
        this.customBackend.send(type, payload);
        return;
      }

      const wire = { senderId: this.clientId, type, payload };

      if (this.activeTransport === 'ws') {
        if (this.ws && this.ws.readyState === 1) {
          try { this.ws.send(JSON.stringify(wire)); } catch {}
        }
        return;
      }

      if (this.activeTransport === 'p2p') {
        if (this.isHost()) {
          for (const conn of this.peerGuestConns.values()) {
            if (conn && conn.open) {
              try { conn.send(wire); } catch {}
            }
          }
        } else if (this.peerHostConn && this.peerHostConn.open) {
          try { this.peerHostConn.send(wire); } catch {}
        }
        return;
      }

      if (this.bc) {
        try { this.bc.postMessage(wire); } catch {}
      }
    }

    _sendIntentToHost(intent, data = {}) {
      if (!this.room) return;
      this._broadcast('CLIENT_INTENT', { roomCode: this.room.code, intent, ...data });
    }

    _handleGuestLeft(playerId) {
      if (!this.room || !this.isHost() || !playerId) return;
      const exists = this.room.players.some(p => p.id === playerId && !p.isBot);
      if (!exists) return;
      if (this.room.phase === 'lobby') {
        this.room.players = this.room.players.filter(p => p.id !== playerId);
        this._commitAndBroadcast();
      }
    }

    _handleWireMessage(msg, sourceConn = null) {
      if (!msg || msg.senderId === this.clientId) return;
      const { type, payload, senderId } = msg;

      if (type === 'ROOM_LIST') {
        this.onlineRoomsCache = Array.isArray(payload) ? payload : [];
        this._emitRoom();
        return;
      }

      if (type === 'JOIN_ERROR') {
        const err = new Error(payload?.error || '無法加入房間');
        if (this._pendingWsJoin) {
          const rej = this._pendingWsJoin.reject;
          this._pendingWsJoin = null;
          rej(err);
        }
        if (this._pendingP2pJoin) {
          this._pendingP2pJoin.reject(err);
        }
        return;
      }

      if (type === 'JOIN_PENDING' && this._pendingWsJoin && payload?.code === this._pendingWsJoin.code) {
        this.wsSeatToken = payload.token;
        return;
      }

      if (type === 'ROOM_CREATED' && this._pendingWsCreate && payload?.code === this._pendingWsCreate.code) {
        this.wsSeatToken = payload.token;
        const resolve = this._pendingWsCreate.resolve;
        this._pendingWsCreate = null;
        resolve(true);
        return;
      }

      if (type === 'CREATE_ERROR' && this._pendingWsCreate) {
        const reject = this._pendingWsCreate.reject;
        this._pendingWsCreate = null;
        reject(new Error(payload?.error || '建立房間失敗'));
        return;
      }

      if (type === 'ROOM_RECLAIMED') {
        this._clearWsReconnect();
        this._setTransportState('ws', 'connected', '已重新連上房間（跨裝置即時連線）');
        if (payload?.room && this.room && payload.room.code === this.room.code) {
          this.room = payload.room;
          this._emitRoom();
        }
        return;
      }

      if (type === 'RECLAIM_ERROR') {
        this._clearWsReconnect();
        if (this.room && (!payload?.code || payload.code === this.room.code)) {
          const oldCode = this.room.code;
          this.room = null;
          this._setTransportState('ws', 'ready', payload?.error || '房間已關閉');
          this.destroyListeners.forEach(fn => { try { fn(oldCode); } catch {} });
          this._emitRoom();
        }
        return;
      }

      if (type === 'GUEST_JOIN_REQUEST') {
        if (!this.room || !this.isHost()) return;
        const replyErr = (error) => {
          if (sourceConn && sourceConn.open) {
            try { sourceConn.send({ senderId: this.clientId, type: 'JOIN_ERROR', payload: { code: this.room.code, error } }); } catch {}
          }
        };
        if (this.room.phase !== 'lobby') { replyErr('該房間已在對戰中，請稍候再加入'); return; }
        if (this.room.players.length >= this.room.maxPlayers) { replyErr(`房間已達人數上限 (${this.room.maxPlayers} 人)`); return; }

        const pid = payload.playerId || senderId;
        if (!this.room.players.find(p => p.id === pid)) {
          const usedF = new Set(this.room.players.map(p => p.faction));
          const usedT = new Set(this.room.players.map(p => p.team));
          let nextT = 1; while (usedT.has(nextT)) nextT++;
          this.room.players.push({
            id: pid,
            name: String(payload.name || '玩家').trim().slice(0, 14) || '玩家',
            faction: this._allocateNextFaction(usedF),
            team: nextT,
            isBot: false,
            isHost: false,
            skill: null,
            ready: false,
            spawnIdx: null
          });
        }
        this._commitAndBroadcast();
        return;
      }

      if (type === 'GUEST_LEFT') {
        this._handleGuestLeft(payload?.playerId || senderId);
        return;
      }

      if (type === 'CLIENT_INTENT') {
        if (!this.room || !this.isHost() || !payload || payload.roomCode !== this.room.code) return;
        const p = this.room.players.find(x => x.id === senderId);
        if (!p) return;

        if (payload.intent === 'SELECT_SKILL' && this.room.phase === 'lobby' && this.room.settings.mode === 'skill') {
          p.skill = payload.skillId;
          this._commitAndBroadcast();
        } else if (payload.intent === 'TOGGLE_READY' && this.room.phase === 'lobby') {
          if (!p.ready && this.room.settings.mode === 'skill' && !p.skill) return;
          p.ready = !p.ready;
          this._commitAndBroadcast();
        } else if (payload.intent === 'CYCLE_TEAM' && this.room.phase === 'lobby') {
          const maxT = Math.max(2, this.room.players.length);
          p.team = (p.team % maxT) + 1;
          this._commitAndBroadcast();
        } else if (payload.intent === 'SPAWN_PICK' && this.room.phase === 'spawn_pick') {
          this.pickSpawn(payload.cityIdx, senderId);
        }
        return;
      }

      if (type === 'ROOM_SYNC') {
        if (!payload || !payload.code) return;
        // Resolve pending online join!
        if (this._pendingWsJoin && payload.code === this._pendingWsJoin.code) {
          if (!payload.players?.some(player => player.id === this.clientId)) return;
          this.room = payload;
          const res = this._pendingWsJoin.resolve;
          this._pendingWsJoin = null;
          res({ ok: true, room: this.room });
          this._emitRoom();
          return;
        }
        if (this._pendingP2pJoin && payload.code === this._pendingP2pJoin.code) {
          this.room = payload;
          this._setTransportState('p2p', 'connected', `已連上線上房間 ${payload.code}`);
          this._pendingP2pJoin.resolve({ ok: true, room: this.room });
          this._emitRoom();
          return;
        }
        if (this.room && payload.code === this.room.code) {
          this._clearWsReconnect();
          this.room = payload;
          this._emitRoom();
        }
        return;
      }

      if (type === 'ROOM_DESTROYED') {
        if (this._pendingWsJoin && payload?.code === this._pendingWsJoin.code) {
          this._pendingWsJoin.reject(new Error('房間已關閉'));
          this._pendingWsJoin = null;
        }
        if (this.room && payload && payload.code === this.room.code) {
          const oldCode = this.room.code;
          this.room = null;
          this._teardownPeer();
          if (this.activeTransport === 'p2p') {
            this._setTransportState('p2p', 'ready', `房間 ${oldCode} 已關閉`);
          }
          this.destroyListeners.forEach(fn => { try { fn(oldCode); } catch {} });
          this._emitRoom();
        }
        return;
      }

      if (type === 'GAME_ACTION') {
        if (this.room && payload && payload.roomCode === this.room.code) {
          // If Host in P2P mesh receives a Guest's GAME_ACTION, relay it to all OTHER Guests too!
          if (this.activeTransport === 'p2p' && this.isHost()) {
            for (const [cid, conn] of this.peerGuestConns.entries()) {
              if (cid !== senderId && conn && conn.open) {
                try { conn.send({ senderId, type: 'GAME_ACTION', payload }); } catch {}
              }
            }
          }
          this._emitAction(payload);
        }
      }
    }

    _commitAndBroadcast() {
      if (!this.room) return;
      this.room.updatedAt = Date.now();
      this._saveRoom(this.room);
      this._broadcast('ROOM_SYNC', this.room);
      this._emitRoom();
    }

    getSelfPlayer() { return this.room ? (this.room.players.find(p => p.id === this.clientId) || null) : null; }
    isHost() { return !!(this.room && this.room.hostId === this.clientId); }

    setNickname(name) {
      const clean = String(name || '').trim().slice(0, 14);
      if (clean) this.nickname = clean;
    }

    _allocateNextFaction(usedSet) {
      for (const f of BASE_FACTIONS) {
        if (!usedSet.has(f)) return f;
      }
      let idx = BASE_FACTIONS.length;
      while (usedSet.has(`dyn_${idx}`)) idx++;
      return `dyn_${idx}`;
    }

    _nextUnusedTeam() {
      if (!this.room) return 1;
      const used = new Set(this.room.players.map(p => p.team));
      let t = 1;
      while (used.has(t)) t++;
      return t;
    }

    _buildFreshRoom(code, initialMapId) {
      const cleanMapId = initialMapId === 'world_adm1' ? 'world_adm0' : initialMapId;
      const cap = getMapRegionCapacity(cleanMapId);
      return {
        code,
        hostId: this.clientId,
        maxPlayers: cap,
        phase: 'lobby',
        settings: {
          mapId: cleanMapId,
          mode: 'skill',
          autoSupply: true,
          speed: 1,
          spawnTime: 15
        },
        players: [
          {
            id: this.clientId,
            name: this.nickname,
            faction: BASE_FACTIONS[0],
            team: 1,
            isBot: false,
            isHost: true,
            skill: null,
            ready: false,
            spawnIdx: null
          }
        ],
        matchSeed: Date.now(),
        updatedAt: Date.now()
      };
    }

    createRoom(nick, initialMapId = 'world_adm0') {
      if (nick) this.setNickname(nick);
      const code = genRoomCode();
      this.room = this._buildFreshRoom(code, initialMapId);
      this._commitAndBroadcast();
      return { ok: true, room: this.room };
    }

    async createRoomAsync(nick, initialMapId = 'world_adm0') {
      if (nick) this.setNickname(nick);
      const code = genRoomCode();
      const freshRoom = this._buildFreshRoom(code, initialMapId);

      if (this.activeTransport === 'ws') {
        try {
          await this._ensureWsConnected(true);
          await new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
              this._pendingWsCreate = null;
              reject(new Error('建立房間逾時，請重試'));
            }, 8000);
            this._pendingWsCreate = {
              code,
              resolve: () => { clearTimeout(timer); resolve(); },
              reject: (err) => { clearTimeout(timer); reject(err); }
            };
            this._broadcast('CREATE_ROOM', { room: freshRoom });
          });
          this.room = freshRoom;
          this._emitRoom();
          return { ok: true, room: this.room, transport: 'ws' };
        } catch (err) {
          return { ok: false, error: err.message || '伺服器建立房間失敗' };
        }
      }

      if (this.activeTransport === 'p2p') {
        try {
          await this._openHostPeer(code);
          this.room = freshRoom;
          this._emitRoom();
          return { ok: true, room: this.room, transport: 'p2p' };
        } catch (err) {
          // Graceful fallback notice if P2P signaling is blocked on restricted Wi-Fi
          return { ok: false, error: err.message || '線上 P2P 建房失敗，可切換「本機模式」或「WebSocket 伺服器」' };
        }
      }

      this.room = freshRoom;
      this._commitAndBroadcast();
      return { ok: true, room: this.room, transport: 'local' };
    }

    joinRoom(rawCode, nick) {
      if (nick) this.setNickname(nick);
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code || code.length < 4) return { ok: false, error: '請輸入正確的 6 位房號' };

      let stored = null;
      try { const s = localStorage.getItem(STORAGE_PREFIX + code); if (s) stored = JSON.parse(s); } catch {}
      if (!stored) return { ok: false, error: `找不到房號「${code}」（或該房間已銷毀）` };
      if (stored.phase !== 'lobby') return { ok: false, error: '該房間已在對戰中，請稍候再加入' };
      if (stored.players.length >= stored.maxPlayers) return { ok: false, error: `房間已達該地圖區域上限 (${stored.maxPlayers} 人)` };

      if (!stored.players.find(p => p.id === this.clientId)) {
        const usedF = new Set(stored.players.map(p => p.faction));
        const usedT = new Set(stored.players.map(p => p.team));
        let nextT = 1; while (usedT.has(nextT)) nextT++;
        stored.players.push({
          id: this.clientId,
          name: this.nickname,
          faction: this._allocateNextFaction(usedF),
          team: nextT,
          isBot: false,
          isHost: false,
          skill: null,
          ready: false,
          spawnIdx: null
        });
      }

      this.room = stored;
      this._commitAndBroadcast();
      return { ok: true, room: this.room };
    }

    async joinRoomAsync(rawCode, nick) {
      if (nick) this.setNickname(nick);
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code || code.length < 4) return { ok: false, error: '請輸入正確的 6 位房號' };

      if (this.activeTransport === 'ws') {
        try {
          await this._ensureWsConnected(true);
          return await new Promise((resolve) => {
            const timer = setTimeout(() => {
              this._pendingWsJoin = null;
              this._broadcast('GUEST_LEFT', { code, playerId: this.clientId });
              resolve({ ok: false, error: `加入房號「${code}」逾時，請確認房號是否正確` });
            }, 25000);
            this._pendingWsJoin = {
              code,
              resolve: (val) => { clearTimeout(timer); resolve(val); },
              reject: (err) => { clearTimeout(timer); resolve({ ok: false, error: err.message }); }
            };
            this._broadcast('JOIN_ROOM', { code, name: this.nickname });
          });
        } catch (err) {
          return { ok: false, error: err.message || '無法連線至伺服器' };
        }
      }

      if (this.activeTransport === 'p2p') {
        try {
          return await this._connectGuestPeer(code);
        } catch (err) {
          return { ok: false, error: err.message || `無法連線至房號「${code}」` };
        }
      }

      return this.joinRoom(code, nick);
    }

    /** Leaving a room AUTOMATICALLY DESTROYS the room! */
    leaveRoom(silent = false) {
      if (!this.room) return;
      this._manualLeaving = true;
      this._clearWsReconnect();
      const code = this.room.code;
      const wasHost = this.isHost();

      if (this.activeTransport === 'local') {
        if (wasHost) {
          this._removeRoomFromStorage(code);
          this._broadcast('ROOM_DESTROYED', { code });
        } else {
          this._broadcast('GUEST_LEFT', { code, playerId: this.clientId });
        }
      } else if (wasHost) {
        this._broadcast('ROOM_DESTROYED', { code });
      } else {
        this._broadcast('GUEST_LEFT', { code, playerId: this.clientId });
      }

      this._teardownPeer();
      this.room = null;
      this._manualLeaving = false;
      if (this.activeTransport === 'p2p') {
        this._setTransportState('p2p', 'ready', '免費跨裝置線上 P2P（已就緒）');
      }
      if (!silent) this._emitRoom();
    }

    addBotPlayers(count = 1) {
      if (!this.room || !this.isHost() || this.room.phase !== 'lobby') return 0;
      const cap = getMapRegionCapacity(this.room.settings.mapId);
      this.room.maxPlayers = cap;
      let added = 0;
      const usedF = new Set(this.room.players.map(p => p.faction));

      for (let i = 0; i < count; i++) {
        if (this.room.players.length >= cap) break;
        const fId = this._allocateNextFaction(usedF);
        usedF.add(fId);
        const botIdx = this.room.players.filter(p => p.isBot).length;
        const botName = botIdx < BOT_NAMES.length ? BOT_NAMES[botIdx] : `電腦指揮官 #${botIdx + 1}`;
        this.room.players.push({
          id: genId('bot'),
          name: botName,
          faction: fId,
          team: this._nextUnusedTeam(),
          isBot: true,
          isHost: false,
          skill: this.room.settings.mode === 'skill' ? SKILL_IDS[Math.floor(Math.random() * SKILL_IDS.length)] : null,
          ready: true,
          spawnIdx: null
        });
        added++;
      }
      if (added > 0) this._commitAndBroadcast();
      return added;
    }

    removePlayer(playerId) {
      if (!this.room || !this.isHost() || this.room.phase !== 'lobby') return;
      if (playerId === this.clientId) return;
      this.room.players = this.room.players.filter(p => p.id !== playerId);
      if (this.peerGuestConns.has(playerId)) {
        try { this.peerGuestConns.get(playerId).close(); } catch {}
        this.peerGuestConns.delete(playerId);
      }
      this._commitAndBroadcast();
    }

    /** Manual team click: cycles player's team cleanly */
    cyclePlayerTeam(playerId) {
      if (!this.room || this.room.phase !== 'lobby') return;
      if (!this.isHost() && playerId !== this.clientId) return;
      if (!this.isHost() && this.activeTransport !== 'local') {
        this._sendIntentToHost('CYCLE_TEAM');
        return;
      }
      const p = this.room.players.find(x => x.id === playerId);
      if (!p) return;
      const maxT = Math.max(2, this.room.players.length);
      p.team = (p.team % maxT) + 1;
      this._commitAndBroadcast();
    }

    applyRandomTeams(teamSizes) {
      if (!this.room || !this.isHost() || this.room.phase !== 'lobby') return { ok: false, error: '僅房主可設定隨機分隊' };
      const sizes = (teamSizes || []).map(n => Math.floor(Number(n))).filter(n => n > 0);
      if (sizes.length < 2) return { ok: false, error: '至少需要分成 2 個隊伍（例如 2v2 或 1v1v1）' };

      const targetTotal = sizes.reduce((s, n) => s + n, 0);
      const cap = getMapRegionCapacity(this.room.settings.mapId);
      if (targetTotal > cap) return { ok: false, error: `總人數 (${targetTotal}) 超過此地圖區域上限 (${cap} 區)` };

      const humans = this.room.players.filter(p => !p.isBot);
      if (targetTotal < humans.length) return { ok: false, error: `總人數不可少於目前真人玩家數 (${humans.length} 人)` };

      let curCount = this.room.players.length;
      if (curCount < targetTotal) {
        this.addBotPlayers(targetTotal - curCount);
      } else if (curCount > targetTotal) {
        let toRemove = curCount - targetTotal;
        for (let i = this.room.players.length - 1; i >= 0 && toRemove > 0; i--) {
          if (this.room.players[i].isBot) {
            this.room.players.splice(i, 1);
            toRemove--;
          }
        }
      }

      const teamSlots = [];
      sizes.forEach((sz, idx) => {
        for (let k = 0; k < sz; k++) teamSlots.push(idx + 1);
      });
      const shuffledSlots = shuffleArray(teamSlots);
      this.room.players.forEach((p, idx) => { p.team = shuffledSlots[idx]; });
      this._commitAndBroadcast();
      return { ok: true, format: this.getTeamFormatSummary() };
    }

    getTeamFormatSummary() {
      if (!this.room || !this.room.players.length) return '';
      const counts = {};
      for (const p of this.room.players) counts[p.team] = (counts[p.team] || 0) + 1;
      const vals = Object.values(counts).sort((a, b) => b - a);
      return vals.length >= 2 ? vals.join('v') : '單隊（需至少 2 隊）';
    }

    updateSettings(patch) {
      if (!this.room || !this.isHost() || this.room.phase !== 'lobby') return;
      const prevMode = this.room.settings.mode;
      const cleanPatch = { ...patch };
      if (cleanPatch.mapId === 'world_adm1') cleanPatch.mapId = 'world_adm0';
      if (cleanPatch.spawnTime !== undefined) {
        const st = Math.round(Number(cleanPatch.spawnTime));
        cleanPatch.spawnTime = Number.isFinite(st) ? Math.max(3, Math.min(120, st)) : 15;
      }
      this.room.settings = { ...this.room.settings, ...cleanPatch };

      if (patch.mapId) {
        const cap = getMapRegionCapacity(patch.mapId);
        this.room.maxPlayers = cap;
        while (this.room.players.length > cap) {
          const botIdx = this.room.players.findIndex(p => p.isBot);
          if (botIdx >= 0) this.room.players.splice(botIdx, 1);
          else break;
        }
        this.room.players.forEach(p => { if (!p.isBot) p.ready = false; });
      }

      if (patch.mode && patch.mode !== prevMode) {
        this.room.players.forEach(p => {
          if (p.isBot) {
            p.skill = patch.mode === 'skill' ? (p.skill || SKILL_IDS[Math.floor(Math.random() * SKILL_IDS.length)]) : null;
            p.ready = true;
          } else {
            p.ready = false;
            if (patch.mode === 'classic') p.skill = null;
          }
        });
      }
      this._commitAndBroadcast();
    }

    selectSkill(skillId) {
      if (!this.room || this.room.phase !== 'lobby' || this.room.settings.mode !== 'skill') return;
      if (!this.isHost() && this.activeTransport !== 'local') {
        const me = this.getSelfPlayer();
        if (me) me.skill = skillId;
        this._emitRoom();
        this._sendIntentToHost('SELECT_SKILL', { skillId });
        return;
      }
      const me = this.getSelfPlayer();
      if (!me) return;
      me.skill = skillId;
      this._commitAndBroadcast();
    }

    toggleReady() {
      if (!this.room || this.room.phase !== 'lobby') return { ok: false, error: '目前不在房間大廳' };
      const me = this.getSelfPlayer();
      if (!me) return { ok: false, error: '找不到玩家席位' };
      if (!me.ready && this.room.settings.mode === 'skill' && !me.skill) {
        return { ok: false, error: '技能模式下，請先從 4 個技能中選擇 1 個才能準備！' };
      }
      if (!this.isHost() && this.activeTransport !== 'local') {
        me.ready = !me.ready;
        this._emitRoom();
        this._sendIntentToHost('TOGGLE_READY');
        return { ok: true, ready: me.ready };
      }
      me.ready = !me.ready;
      this._commitAndBroadcast();
      return { ok: true, ready: me.ready };
    }

    canStartMatch() {
      if (!this.room || this.room.phase !== 'lobby') return { ok: false, reason: '非大廳狀態' };
      const cap = getMapRegionCapacity(this.room.settings.mapId);
      if (this.room.players.length > cap) return { ok: false, reason: `人數 (${this.room.players.length}) 超過該地圖區域數 (${cap})` };
      if (this.room.players.length < 2) return { ok: false, reason: '至少需要 2 名玩家（可點擊「+1 AI」或分享邀請連結給好友）' };
      const distinctTeams = new Set(this.room.players.map(p => p.team));
      if (distinctTeams.size < 2) return { ok: false, reason: '目前所有人都在同一隊，請至少分成 2 個不同隊伍！' };

      for (const p of this.room.players) {
        if (this.room.settings.mode === 'skill' && !p.skill) return { ok: false, reason: `${p.name} 尚未選擇技能` };
        if (!p.ready) return { ok: false, reason: `等待 ${p.name} 點擊準備` };
      }
      return { ok: true, reason: `全員就緒（${this.getTeamFormatSummary()}）！` };
    }

    beginMatchFromLobby() {
      if (!this.room || !this.canStartMatch().ok) return false;
      this.room.phase = 'spawn_pick';
      this.room.matchSeed = Math.floor(Math.random() * 1e9);
      this.room.players.forEach(p => { p.spawnIdx = null; });
      this._commitAndBroadcast();
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'MATCH_BEGIN', seed: this.room.matchSeed });
      return true;
    }

    allHumansPickedSpawn() {
      if (!this.room) return false;
      const humans = this.room.players.filter(p => !p.isBot);
      return humans.length > 0 && humans.every(p => p.spawnIdx !== null);
    }

    pickSpawn(cityIdx, playerId = null) {
      if (!this.room || this.room.phase !== 'spawn_pick') return false;
      const pid = playerId || this.clientId;
      const player = this.room.players.find(p => p.id === pid);
      if (!player) return false;
      if (this.room.players.some(p => p.id !== pid && p.spawnIdx === cityIdx)) return false;

      if (!this.isHost() && this.activeTransport !== 'local' && !playerId) {
        player.spawnIdx = cityIdx;
        this._sendIntentToHost('SPAWN_PICK', { cityIdx });
        this._emitRoom();
        return true;
      }

      player.spawnIdx = cityIdx;
      this._commitAndBroadcast();
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'SPAWN_PICKED', playerId: pid, faction: player.faction, cityIdx });
      return true;
    }

    broadcastSpawnsFinalized(spawns) {
      if (!this.room || !this.isHost()) return;
      this.room.phase = 'playing';
      this._commitAndBroadcast();
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'SPAWNS_FINALIZED', spawns });
    }

    markPhasePlaying() {
      if (!this.room) return;
      this.room.phase = 'playing';
      if (this.isHost() || this.activeTransport === 'local') {
        this._commitAndBroadcast();
      }
    }

    broadcastDispatch(fromIdx, toIdx, keepReserve, ratio) {
      if (!this.room || this.room.phase !== 'playing') return;
      const me = this.getSelfPlayer();
      if (!me) return;
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'DISPATCH', faction: me.faction, fromIdx, toIdx, keepReserve, ratio });
    }

    broadcastDispatchForFaction(faction, fromIdx, toIdx, keepReserve, ratio) {
      if (!this.room || this.room.phase !== 'playing' || !this.isHost()) return;
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'DISPATCH', faction, fromIdx, toIdx, keepReserve, ratio });
    }

    broadcastSkillUse(skillId) {
      if (!this.room || this.room.phase !== 'playing') return;
      const me = this.getSelfPlayer();
      if (!me) return;
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'SKILL_USE', faction: me.faction, skillId });
    }

    broadcastSkillForFaction(faction, skillId) {
      if (!this.room || this.room.phase !== 'playing' || !this.isHost()) return;
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'SKILL_USE', faction, skillId });
    }

    broadcastStateSync(snapshot) {
      if (!this.room || this.room.phase !== 'playing' || !this.isHost()) return;
      this._broadcast('GAME_ACTION', { roomCode: this.room.code, kind: 'STATE_SYNC', snapshot });
    }

    returnToRoomAfterMatch() {
      if (!this.room) return;
      if (!this.isHost() && this.activeTransport !== 'local') {
        // Guest simply returns to lobby view while waiting for Host's ROOM_SYNC reset
        this._emitRoom();
        return;
      }
      this.room.phase = 'lobby';
      this.room.players.forEach(p => { p.spawnIdx = null; p.ready = false; });
      this._commitAndBroadcast();
    }

    readyAllBots() {
      if (!this.room || this.room.phase !== 'lobby' || !this.isHost()) return;
      let changed = false;
      this.room.players.forEach(p => {
        if (p.isBot && !p.ready) {
          if (this.room.settings.mode === 'skill' && !p.skill) p.skill = SKILL_IDS[Math.floor(Math.random() * SKILL_IDS.length)];
          p.ready = true; changed = true;
        }
      });
      if (changed) this._commitAndBroadcast();
    }
  }

  global.STATE_IO_MP = {
    MultiplayerRoomManager,
    getTeamMeta,
    getMapRegionCapacity
  };
})(window);
