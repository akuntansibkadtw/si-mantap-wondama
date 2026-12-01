/**
 * ============================================================================
 * SI-MANTAP — Core Engine (gas-instant-ux-pro + gas-scale-turbo)
 * ============================================================================
 * - SWR localStorage cache + Freshness TTL
 * - In-flight request deduplication + _writeEpoch
 * - AbortController (25s read / 90s write) + auto-retry 3x + reqId idempotency
 * - Perf telemetry (total, server, net)
 * - Adaptive polling (admin/verifikator saat tab aktif)
 * - Mode Pratinjau Simulasi (hanya aktif bila GAS_URL belum diisi & user memilihnya)
 * ============================================================================
 */
(function (global) {
  'use strict';

  const CFG = global.APP_CONFIG || {};
  const CACHE_NS = 'simantap:v1:';
  const FRESH_TTL_MS = 60000;

  // ---------------- 1. KONFIGURASI & DETEKSI PLACEHOLDER (R1) ----------------
  function isGasUrlConfigured() {
    const u = String(CFG.GAS_URL || '').trim();
    if (!u || /GANTI|XXXX/i.test(u)) return false;
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(u);
  }

  // ---------------- 2. TELEMETRI PERFORMA ----------------
  const Perf = {
    lastTotal: 0,
    lastServer: 0,
    lastNet: 0,
    lastAction: 'init',
    record: function (action, totalMs, serverMs) {
      this.lastAction = action;
      this.lastTotal = Math.round(totalMs);
      this.lastServer = Math.round(serverMs || 0);
      this.lastNet = Math.max(0, this.lastTotal - this.lastServer);
      const el = document.getElementById('perfChipText');
      if (el) {
        el.textContent = serverMs ? ('0ms UI • API ' + this.lastTotal + 'ms (srv ' + this.lastServer + 'ms)') : '0ms UI (Cache)';
      }
    }
  };

  // ---------------- 3. SWR STORE & SESI ----------------
  const Store = {
    get: function (key) {
      try {
        const raw = localStorage.getItem(CACHE_NS + key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    set: function (key, val) {
      try {
        localStorage.setItem(CACHE_NS + key, JSON.stringify({ t: Date.now(), v: val }));
      } catch (e) {}
    },
    del: function (key) {
      try { localStorage.removeItem(CACHE_NS + key); } catch (e) {}
    },
    isFresh: function (entry, ttl) {
      return entry && (Date.now() - entry.t) < (ttl || FRESH_TTL_MS);
    }
  };

  const Sesi = {
    token: '',
    me: null,
    demoMode: false,
    load: function () {
      const s = Store.get('sesi');
      if (s && s.v && s.v.token && s.v.me) {
        if (s.v.me.nama === 'Marinus Rumbiak, SE') s.v.me.nama = 'PUSPLA R. KABIAY, S. Sos., Msi';
        this.token = s.v.token;
        this.me = s.v.me;
        this.demoMode = !!s.v.demoMode;
      }
      return this.me;
    },
    save: function (token, me, demoMode) {
      this.token = token;
      this.me = me;
      this.demoMode = !!demoMode;
      Store.set('sesi', { token: token, me: me, demoMode: !!demoMode });
    },
    clear: function () {
      this.token = '';
      this.me = null;
      this.demoMode = false;
      Store.del('sesi');
    }
  };

  // ---------------- 4. NETWORK API DENGAN DEDUPLIKASI & IDEMPOTENCY ----------------
  const _inflight = {};
  let _writeEpoch = 0;

  function genReqId() {
    if (global.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
  }

  async function rawFetch(action, data, isWrite, reqId) {
    const controller = new AbortController();
    const timeoutMs = isWrite ? 90000 : 25000;
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    const t0 = performance.now();

    try {
      const payload = { action: action, data: data || {} };
      if (Sesi.token && !Sesi.demoMode && !/^(auth\.|verify\.qr)/.test(action)) {
        payload.token = Sesi.token; // Token selalu di body POST, bukan query string
      }
      if (isWrite && reqId) payload.reqId = reqId;

      const res = await fetch(CFG.GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB anti-CORS preflight
        body: JSON.stringify(payload),
        redirect: 'follow',
        signal: controller.signal
      });

      const json = await res.json();
      const dt = performance.now() - t0;
      Perf.record(action, dt, json.ms || 0);
      return json;
    } finally {
      clearTimeout(timer);
    }
  }

  async function api(action, data, opts) {
    opts = opts || {};
    if (!opts.forceLive && (Sesi.demoMode || opts.forceDemo)) {
      return SimDB.handle(action, data);
    }
    if (!isGasUrlConfigured()) {
      return {
        success: false,
        code: 'NO_CONFIG',
        message: 'Konfigurasi GAS_URL di js/config.js belum lengkap. Isi URL deployment GAS atau gunakan Mode Pratinjau Simulasi.'
      };
    }

    const isRead = /^(auth\.config|boot|batch|aset\.list|aset\.detail|audit\.list|user\.list|rahasia\.status|verify\.qr|migrasi\.scan)/i.test(action);
    const isWrite = !isRead;

    if (isWrite) {
      _writeEpoch++;
      const reqId = opts.reqId || genReqId();
      try {
        const res = await rawFetch(action, data, true, reqId);
        if (res && res.code === 'UNAUTHORIZED') {
          Sesi.clear();
          global.dispatchEvent(new CustomEvent('simantap:unauthorized'));
        }
        return res;
      } catch (err) {
        return { success: false, message: err.name === 'AbortError' ? 'Koneksi timeout (90 dtk). Periksa sinyal Anda.' : (err.message || 'Gagal menghubungi server.') };
      }
    }

    const dedupeKey = _writeEpoch + '|' + action + '|' + JSON.stringify(data || {});
    if (_inflight[dedupeKey]) return _inflight[dedupeKey];

    const runRead = async function () {
      let lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await rawFetch(action, data, false, null);
          if (res && res.code === 'UNAUTHORIZED') {
            Sesi.clear();
            global.dispatchEvent(new CustomEvent('simantap:unauthorized'));
          }
          return res;
        } catch (err) {
          lastErr = err;
          if (attempt < 2) await new Promise(function (r) { setTimeout(r, 450 * (attempt + 1)); });
        }
      }
      return {
        success: false,
        message: lastErr && lastErr.name === 'AbortError' ? 'Koneksi timeout (25 dtk).' : 'Gagal memuat data dari server.'
      };
    };

    const p = runRead();
    _inflight[dedupeKey] = p;
    p.then(function () { delete _inflight[dedupeKey]; }, function () { delete _inflight[dedupeKey]; });
    return p;
  }

  // ---------------- 5. UTILITAS FORMAT & IKON SVG RINGAN ----------------
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function rp(n) {
    const val = Number(n || 0);
    return 'Rp ' + val.toLocaleString('id-ID');
  }

  function rpShort(n) {
    const val = Number(n || 0);
    if (val >= 1e12) return 'Rp ' + (val / 1e12).toFixed(2).replace('.', ',') + ' T';
    if (val >= 1e9) return 'Rp ' + (val / 1e9).toFixed(2).replace('.', ',') + ' M';
    if (val >= 1e6) return 'Rp ' + (val / 1e6).toFixed(1).replace('.', ',') + ' Jt';
    return rp(val);
  }

  function fmtDate(iso) {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) { return String(iso); }
  }

  function fmtDateTime(iso) {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIT';
    } catch (e) { return String(iso); }
  }

  const SAMPLE_PHOTO_MAP = {
    'AST-WND001': 'assets/samples/hilux-depan.jpg',
    'AST-WND002': 'assets/samples/workstation-simda.jpg',
    'AST-WND003': 'assets/samples/gedung-sekolah.jpg',
    'AST-WND004': 'assets/samples/genset-rsud.jpg',
    'AST-WND005': 'assets/samples/gedung-sekolah.jpg',
    'AST-WND006': 'assets/samples/jalan-wasior.jpg'
  };

  function assetPhoto(a) {
    if (!a) return '';
    if (a.FotoURL) return a.FotoURL;
    return SAMPLE_PHOTO_MAP[a.AsetID] || '';
  }

  function assetGallery(a) {
    const main = assetPhoto(a);
    if (!a) return [];
    if (a.AsetID === 'AST-WND001') {
      return [
        { label: 'Tampak Depan Serong Kanan (PB 1024 WX)', url: main || 'assets/samples/hilux-depan.jpg' },
        { label: 'Tampak Belakang Serong Kiri (Garasi Dinas)', url: 'assets/samples/hilux-belakang.jpg' }
      ];
    }
    return main ? [{ label: 'Foto Fisik Utama (' + (a.NoRegistrasi || a.AsetID) + ')', url: main }] : [];
  }

  function statusBadge(status) {
    if (status === 'Tervalidasi') return '<span class="badge badge-valid">' + ico('lock', 12) + ' Tervalidasi</span>';
    if (status === 'Menunggu Verifikasi') return '<span class="badge badge-wait">' + ico('clock', 12) + ' Menunggu Verifikasi</span>';
    if (status === 'Perlu Perbaikan') return '<span class="badge badge-fix">' + ico('alert', 12) + ' Perlu Perbaikan</span>';
    return '<span class="badge badge-draft">Draft</span>';
  }

  const SVG_PATHS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    qr: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M15 15h2v2h-2zM19 15h2v2h-2zM15 19h2v2h-2zM19 19h2v2h-2z"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
    sync: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    print: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    back: '<polyline points="15 18 9 12 15 6"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };

  function ico(name, size) {
    const px = size || 18;
    const body = SVG_PATHS[name] || SVG_PATHS.box;
    return '<svg class="ico" style="width:' + px + 'px;height:' + px + 'px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  // Lambang Daerah resmi Kabupaten Teluk Wondama (SASAR WONDAMA)
  function crestSvg(size) {
    const s = size || 40;
    return '<img src="assets/logo-wondama.jpg" alt="Lambang Kabupaten Teluk Wondama" width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px;object-fit:contain;border-radius:8px;background:#fff;padding:2px;flex-shrink:0;">';
  }

  function toast(msg, kind) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const div = document.createElement('div');
    div.className = 'toast ' + (kind || 'ok');
    div.innerHTML = '<span>' + esc(msg) + '</span>';
    stack.appendChild(div);
    setTimeout(function () { div.remove(); }, 3800);
  }

  // ---------------- 6. MODE SIMULASI OFFLINE (PRATINJAU LOKAL) ----------------
  const SimDB = {
    _data: null,
    init: function () {
      if (this._data) return this._data;
      const defaultOpds = [
        { OpdID: 'OPD-01', KodeOPD: '01.01.01', NamaOPD: 'Badan Pengelola Keuangan dan Aset Daerah', Singkatan: 'BPKAD', Distrik: 'Rasiei', KepalaOPD: 'Kepala BPKAD Teluk Wondama', NIPKepala: '197605122003121004', Status: 'Aktif', Nomor: '1', NamaJabatan: 'Kepala Badan Pengelola Keuangan dan Aset Daerah', JabatanPengelolaBarang: 'Sekretaris Daerah selaku Pengelola Barang', NamaPengelolaBarang: 'Sekretaris Daerah Kab. Teluk Wondama', NIPPengelolaBarang: '197403101999031003' },
        { OpdID: 'OPD-02', KodeOPD: '02.01.01', NamaOPD: 'Dinas Pendidikan, Kepemudaan dan Olahraga', Singkatan: 'Disdikpora', Distrik: 'Wasior', KepalaOPD: 'Kepala Dinas Disdikpora', NIPKepala: '197808142005011008', Status: 'Aktif', Nomor: '2', NamaJabatan: 'Kepala Dinas Pendidikan, Kepemudaan dan Olahraga', JabatanPengelolaBarang: 'Sekretaris Daerah selaku Pengelola Barang', NamaPengelolaBarang: 'Sekretaris Daerah Kab. Teluk Wondama', NIPPengelolaBarang: '197403101999031003' },
        { OpdID: 'OPD-03', KodeOPD: '02.02.01', NamaOPD: 'Dinas Kesehatan & RSUD Alberth Torey', Singkatan: 'Dinkes', Distrik: 'Wasior', KepalaOPD: 'Kepala Dinas Kesehatan', NIPKepala: '198002202006042009', Status: 'Aktif', Nomor: '3', NamaJabatan: 'Kepala Dinas Kesehatan', JabatanPengelolaBarang: 'Sekretaris Daerah selaku Pengelola Barang', NamaPengelolaBarang: 'Sekretaris Daerah Kab. Teluk Wondama', NIPPengelolaBarang: '197403101999031003' },
        { OpdID: 'OPD-04', KodeOPD: '02.03.01', NamaOPD: 'Dinas Pekerjaan Umum dan Penataan Ruang', Singkatan: 'Dinas PUPR', Distrik: 'Rasiei', KepalaOPD: 'Kepala Dinas PUPR', NIPKepala: '197711032004011005', Status: 'Aktif', Nomor: '4', NamaJabatan: 'Kepala Dinas Pekerjaan Umum dan Penataan Ruang', JabatanPengelolaBarang: 'Sekretaris Daerah selaku Pengelola Barang', NamaPengelolaBarang: 'Sekretaris Daerah Kab. Teluk Wondama', NIPPengelolaBarang: '197403101999031003' },
        { OpdID: 'OPD-05', KodeOPD: '04.01.01', NamaOPD: 'Sekretariat Daerah Kabupaten Teluk Wondama', Singkatan: 'Setda', Distrik: 'Rasiei', KepalaOPD: 'Sekretaris Daerah', NIPKepala: '197403101999031003', Status: 'Aktif', Nomor: '5', NamaJabatan: 'Sekretaris Daerah Kabupaten Teluk Wondama', JabatanPengelolaBarang: 'Sekretaris Daerah selaku Pengelola Barang', NamaPengelolaBarang: 'Sekretaris Daerah Kab. Teluk Wondama', NIPPengelolaBarang: '197403101999031003' }
      ];
      const saved = Store.get('simdb');
      if (saved && saved.v) {
        (saved.v.opds || []).forEach(function (o) {
          const def = defaultOpds.find(function (x) { return x.OpdID === o.OpdID; });
          if (def) {
            if (!o.NamaJabatan) o.NamaJabatan = def.NamaJabatan;
            if (!o.JabatanPengelolaBarang) o.JabatanPengelolaBarang = def.JabatanPengelolaBarang;
            if (!o.NamaPengelolaBarang) o.NamaPengelolaBarang = def.NamaPengelolaBarang;
            if (!o.NIPPengelolaBarang) o.NIPPengelolaBarang = def.NIPPengelolaBarang;
          }
        });
        (saved.v.users || []).forEach(function (u) {
          if (u.NamaLengkap === 'Marinus Rumbiak, SE') u.NamaLengkap = 'PUSPLA R. KABIAY, S. Sos., Msi';
        });
        (saved.v.assets || []).forEach(function (a) {
          if (a.NamaPengguna === 'Marinus Rumbiak, SE') a.NamaPengguna = 'PUSPLA R. KABIAY, S. Sos., Msi';
        });
        this._data = saved.v;
        return this._data;
      }
      const now = new Date().toISOString();
      this._data = {
        opds: defaultOpds,
        kodefikasi: [
          { KodeBarang: '1.3.1.01.01.001', GolonganKIB: 'KIB A', Bidang: 'Tanah', Kelompok: 'Tanah Persil', SubKelompok: 'Tanah Bangunan Pemerintah', Uraian: 'Tanah Bangunan Kantor Pemerintah', UmurEkonomis: 0 },
          { KodeBarang: '1.3.2.01.01.001', GolonganKIB: 'KIB B', Bidang: 'Peralatan dan Mesin', Kelompok: 'Alat Besar', SubKelompok: 'Alat Bantu', Uraian: 'Generator Set (Genset) Kapasitas Besar', UmurEkonomis: 8 },
          { KodeBarang: '1.3.2.02.01.002', GolonganKIB: 'KIB B', Bidang: 'Peralatan dan Mesin', Kelompok: 'Alat Angkutan', SubKelompok: 'Kendaraan Bermotor', Uraian: 'Kendaraan Dinas Operasional Roda 4 (Double Cabin / SUV)', UmurEkonomis: 7 },
          { KodeBarang: '1.3.2.10.01.002', GolonganKIB: 'KIB B', Bidang: 'Peralatan dan Mesin', Kelompok: 'Komputer', SubKelompok: 'Komputer Unit', Uraian: 'Personal Computer / Laptop / Workstation', UmurEkonomis: 4 },
          { KodeBarang: '1.3.3.01.01.010', GolonganKIB: 'KIB C', Bidang: 'Gedung dan Bangunan', Kelompok: 'Bangunan Gedung', SubKelompok: 'Pendidikan', Uraian: 'Gedung Ruang Kelas / Laboratorium Sekolah', UmurEkonomis: 50 },
          { KodeBarang: '1.3.4.01.01.001', GolonganKIB: 'KIB D', Bidang: 'Jalan, Irigasi dan Jaringan', Kelompok: 'Jalan', SubKelompok: 'Jalan Kabupaten', Uraian: 'Jalan Kabupaten Konstruksi Aspal / Beton', UmurEkonomis: 10 },
          { KodeBarang: '1.3.5.01.01.001', GolonganKIB: 'KIB E', Bidang: 'Aset Tetap Lainnya', Kelompok: 'Perpustakaan', SubKelompok: 'Buku', Uraian: 'Koleksi Buku Referensi & Perpustakaan Daerah', UmurEkonomis: 5 },
          { KodeBarang: '1.3.6.01.01.001', GolonganKIB: 'KIB F', Bidang: 'Konstruksi dalam Pengerjaan', Kelompok: 'KDP Gedung', SubKelompok: 'Konstruksi', Uraian: 'Pembangunan Gedung Kantor dalam Pengerjaan', UmurEkonomis: 0 }
        ],
        settings: {
          NAMA_PEMDA: 'Pemerintah Kabupaten Teluk Wondama',
          NAMA_PENGELOLA: 'BPKAD Bidang Pengelolaan BMD',
          ALAMAT_KANTOR: 'Kompleks Perkantoran Pemkab Teluk Wondama, Bukit Rasiei - Isei, Papua Barat 98362',
          TAHUN_ANGGARAN: '2026',
          SLA_VERIFIKASI_HARI: '14'
        },
        assets: [
          { AsetID: 'AST-WND001', NoRegistrasi: '2024-KIBB-00412', KodeBarang: '1.3.2.02.01.002', GolonganKIB: 'KIB B', NamaBarang: 'Kendaraan Bermotor Penumpang (Double Cabin 4x4)', MerkTipe: 'Toyota Hilux 2.4 V AT', UkuranCC: '2393 cc', Bahan: 'Baja / Logam', NoSeriIdentitas: 'MHF21K820P89 / PB 1024 WX', TahunPerolehan: 2024, AsalUsul: 'APBD', NilaiPerolehan: 485000000, NilaiBuku: 415714286, OpdID: 'OPD-02', UnitKerja: 'Sekretariat Disdikpora', Ruangan: 'Pool Garasi Dinas', Alamat: 'Jl. Raya Wasior, Teluk Wondama', KoordinatGPS: '-2.748128, 134.502941', NamaPengguna: 'Yohanes Koromat, S.Pd', NipPengguna: '198504122010011005', JabatanPengguna: 'Kasubag Umum & Perlengkapan', DasarPenggunaan: 'BAST No. 028/112/DISDIK/2024', Kondisi: 'Baik', StatusPenggunaan: 'Digunakan Sendiri untuk Tugas & Fungsi', StatusValidasi: 'Menunggu Verifikasi', Terkunci: 'TIDAK', FotoURL: 'assets/samples/hilux-depan.jpg', DokumenURL: 'BAST_Hilux_PB1024WX_2024.pdf', CatatanVerifikator: '', KodeQR: 'WND-AST-WND001', HmacQR: 'SIM-9F42A8C1E70B', DibuatOleh: 'operator.disdik@wondamakab.go.id', DibuatPada: now, DiperbaruiPada: now },
          { AsetID: 'AST-WND002', NoRegistrasi: '2023-KIBB-00108', KodeBarang: '1.3.2.10.01.002', GolonganKIB: 'KIB B', NamaBarang: 'Workstation Pengelola Keuangan & SIMDA', MerkTipe: 'Lenovo ThinkCentre M70q', UkuranCC: 'Core i7 / 16GB RAM', Bahan: 'Elektronik / Logam', NoSeriIdentitas: 'SN-PF38X912', TahunPerolehan: 2023, AsalUsul: 'APBD', NilaiPerolehan: 24500000, NilaiBuku: 14700000, OpdID: 'OPD-01', UnitKerja: 'Bidang Aset Daerah', Ruangan: 'Ruang Verifikasi BMD', Alamat: 'Kompleks Kantor Bupati Bukit Rasiei', KoordinatGPS: '-2.761104, 134.518820', NamaPengguna: 'PUSPLA R. KABIAY, S. Sos., Msi', NipPengguna: '198207192008011003', JabatanPengguna: 'Analis Pengelolaan BMD', DasarPenggunaan: 'BAST No. 011/045/BPKAD/2023', Kondisi: 'Baik', StatusPenggunaan: 'Digunakan Sendiri untuk Tugas & Fungsi', StatusValidasi: 'Tervalidasi', Terkunci: 'YA', FotoURL: 'assets/samples/workstation-simda.jpg', DokumenURL: 'BAST_Workstation_BPKAD_2023.pdf', CatatanVerifikator: 'Tervalidasi sesuai Permendagri 7/2024', KodeQR: 'WND-AST-WND002', HmacQR: 'SIM-4B81D3E9120A', DibuatOleh: 'admin.bpkad@wondamakab.go.id', DibuatPada: now, DiperbaruiPada: now, DivalidasiOleh: 'admin.bpkad@wondamakab.go.id', DivalidasiPada: now },
          { AsetID: 'AST-WND003', NoRegistrasi: '2022-KIBC-00019', KodeBarang: '1.3.3.01.01.010', GolonganKIB: 'KIB C', NamaBarang: 'Gedung Laboratorium Komputer SMPN 1 Wasior', MerkTipe: 'Konstruksi Beton Bertulang 1 Lantai', UkuranCC: '144 m2', Bahan: 'Beton / Baja Ringan', NoSeriIdentitas: 'IMB-2022-WND-091', TahunPerolehan: 2022, AsalUsul: 'APBD', NilaiPerolehan: 1250000000, NilaiBuku: 1150000000, OpdID: 'OPD-02', UnitKerja: 'SMPN 1 Wasior', Ruangan: 'Kompleks Lab Barat', Alamat: 'Distrik Wasior', KoordinatGPS: '-2.739210, 134.499110', NamaPengguna: 'Mince Wanma, M.Pd', NipPengguna: '197905142006042012', JabatanPengguna: 'Kepala Sekolah SMPN 1 Wasior', DasarPenggunaan: 'SK Penetapan Status 2022', Kondisi: 'Baik', StatusPenggunaan: 'Digunakan Sendiri untuk Tugas & Fungsi', StatusValidasi: 'Tervalidasi', Terkunci: 'YA', FotoURL: 'assets/samples/gedung-sekolah.jpg', DokumenURL: 'IMB_SMPN1_Wasior_2022.pdf', CatatanVerifikator: 'Lengkap dengan IMB & foto fisik', KodeQR: 'WND-AST-WND003', HmacQR: 'SIM-7E21C5A08F33', DibuatOleh: 'operator.disdik@wondamakab.go.id', DibuatPada: now, DiperbaruiPada: now, DivalidasiOleh: 'admin.bpkad@wondamakab.go.id', DivalidasiPada: now },
          { AsetID: 'AST-WND004', NoRegistrasi: '2021-KIBB-00077', KodeBarang: '1.3.2.01.01.001', GolonganKIB: 'KIB B', NamaBarang: 'Generator Set (Genset) Kantor 45 KVA', MerkTipe: 'Perkins Silent Type 45 KVA', UkuranCC: '45 KVA', Bahan: 'Baja / Besi', NoSeriIdentitas: 'GS-PRK-45-2108', TahunPerolehan: 2021, AsalUsul: 'APBD', NilaiPerolehan: 185000000, NilaiBuku: 92500000, OpdID: 'OPD-03', UnitKerja: 'RSUD Alberth Torey', Ruangan: 'Rumah Genset Utama', Alamat: 'Distrik Wasior', KoordinatGPS: '-2.742900, 134.505400', NamaPengguna: 'Dr. Samuel Torey', NipPengguna: '198103112009031002', JabatanPengguna: 'Kabag TU RSUD', DasarPenggunaan: 'BAST No. 088/RSUD/2021', Kondisi: 'Kurang Baik', StatusPenggunaan: 'Digunakan Sendiri untuk Tugas & Fungsi', StatusValidasi: 'Perlu Perbaikan', Terkunci: 'TIDAK', FotoURL: 'assets/samples/genset-rsud.jpg', DokumenURL: '', CatatanVerifikator: 'Mohon unggah foto panel meteran & dokumen servis berkala', KodeQR: 'WND-AST-WND004', HmacQR: 'SIM-2A99E4D1B811', DibuatOleh: 'operator.dinkes@wondamakab.go.id', DibuatPada: now, DiperbaruiPada: now },
          { AsetID: 'AST-WND005', NoRegistrasi: '2020-KIBA-00005', KodeBarang: '1.3.1.01.01.001', GolonganKIB: 'KIB A', NamaBarang: 'Tanah Kompleks Perkantoran Terpadu Rasiei', MerkTipe: 'Sertifikat Hak Pakai Pemkab', UkuranCC: '25.000 m2', Bahan: 'Tanah Darat', NoSeriIdentitas: 'SHP No. 26.07.01.01.4.00012', TahunPerolehan: 2020, AsalUsul: 'APBD', NilaiPerolehan: 3750000000, NilaiBuku: 3750000000, OpdID: 'OPD-05', UnitKerja: 'Bagian Umum Setda', Ruangan: 'Area Perkantoran Rasiei', Alamat: 'Bukit Rasiei - Isei', KoordinatGPS: '-2.761500, 134.519100', NamaPengguna: 'Sekretaris Daerah', NipPengguna: '197403101999031003', JabatanPengguna: 'Pengguna Barang Setda', DasarPenggunaan: 'Sertifikat BPN No. 00012', Kondisi: 'Baik', StatusPenggunaan: 'Digunakan Sendiri untuk Tugas & Fungsi', StatusValidasi: 'Tervalidasi', Terkunci: 'YA', FotoURL: 'assets/samples/gedung-sekolah.jpg', DokumenURL: 'SHP_BPN_00012_Rasiei.pdf', CatatanVerifikator: 'Sertifikat asli tersimpan di brankas BPKAD', KodeQR: 'WND-AST-WND005', HmacQR: 'SIM-8C11F7A294D0', DibuatOleh: 'admin.bpkad@wondamakab.go.id', DibuatPada: now, DiperbaruiPada: now, DivalidasiOleh: 'admin.bpkad@wondamakab.go.id', DivalidasiPada: now },
          { AsetID: 'AST-WND006', NoRegistrasi: '2025-KIBD-00014', KodeBarang: '1.3.4.01.01.001', GolonganKIB: 'KIB D', NamaBarang: 'Peningkatan Jalan Ruas Wasior - Rasiei Segmen II', MerkTipe: 'Perkerasan Hotmix AC-WC', UkuranCC: '3.200 m x 6 m', Bahan: 'Aspal Hotmix', NoSeriIdentitas: 'KONTRAK-PUPR-2025-14', TahunPerolehan: 2025, AsalUsul: 'APBD', NilaiPerolehan: 4200000000, NilaiBuku: 3780000000, OpdID: 'OPD-04', UnitKerja: 'Bidang Bina Marga', Ruangan: 'Koridor Jalan Utama', Alamat: 'Kec. Wasior - Rasiei', KoordinatGPS: '-2.754000, 134.511200', NamaPengguna: 'Ir. Hendrik Manggara', NipPengguna: '197711032004011005', JabatanPengguna: 'Kepala Dinas PUPR', DasarPenggunaan: 'BAST PHO No. 620/19/PUPR/2025', Kondisi: 'Baik', StatusPenggunaan: 'Digunakan Sendiri untuk Tugas & Fungsi', StatusValidasi: 'Draft', Terkunci: 'TIDAK', FotoURL: 'assets/samples/jalan-wasior.jpg', DokumenURL: 'BAST_PHO_Jalan_Wasior_2025.pdf', CatatanVerifikator: '', KodeQR: 'WND-AST-WND006', HmacQR: 'SIM-5D63B1E472C9', DibuatOleh: 'operator.pupr@wondamakab.go.id', DibuatPada: now, DiperbaruiPada: now }
        ],
        usulan: [
          { UsulanID: 'USL-SIM01', NoTiket: 'TKT-BMD/2026/0018', AsetID: 'AST-WND003', OpdID: 'OPD-02', JenisUsulan: 'Pembaruan Kondisi & Penanggung Jawab', Alasan: 'Renovasi ringan atap & pergantian Kepala Sekolah definitif', DataLamaJSON: JSON.stringify({ Kondisi: 'Baik', NamaPengguna: 'Kepala Sekolah Lama' }), DataBaruJSON: JSON.stringify({ Kondisi: 'Baik', NamaPengguna: 'Mince Wanma, M.Pd', Ruangan: 'Kompleks Lab Barat (Direnovasi)' }), StatusUsulan: 'Menunggu Persetujuan', DiajukanOleh: 'operator.disdik@wondamakab.go.id', DiajukanPada: now }
        ],
        users: [
          { UserID: 'USR-01', Email: 'operator.disdik@wondamakab.go.id', NIP: '198504122010011005', NamaLengkap: 'Yohanes Koromat, S.Pd', Jabatan: 'Pengurus Barang Disdikpora', Role: 'operator', OpdID: 'OPD-02', NoWA: '081248001122', Status: 'Aktif' },
          { UserID: 'USR-02', Email: 'admin.bpkad@wondamakab.go.id', NIP: '198207192008011003', NamaLengkap: 'PUSPLA R. KABIAY, S. Sos., Msi', Jabatan: 'Verifikator Utama BMD BPKAD', Role: 'verifikator', OpdID: 'OPD-01', NoWA: '081344009988', Status: 'Aktif' },
          { UserID: 'USR-03', Email: 'pimpinan@wondamakab.go.id', NIP: '197403101999031003', NamaLengkap: 'Kepala BPKAD Kab. Teluk Wondama', Jabatan: 'Pengelola Barang Daerah', Role: 'pimpinan', OpdID: 'OPD-01', NoWA: '081148007700', Status: 'Aktif' }
        ],
        logs: [
          { LogID: 'LOG-SIM001', Timestamp: now, UserEmail: 'admin.bpkad@wondamakab.go.id', UserNama: 'PUSPLA R. KABIAY, S. Sos., Msi', Role: 'verifikator', OpdID: 'OPD-01', Aksi: 'VERIF.DECIDE', Entitas: 'Verifikasi:AST-WND002', RefID: 'AST-WND002', Detail: 'SETUJUI aset Workstation SIMDA & Kunci Record', IntegrityHash: '9b2d8a14c7e3f10288fa41a0' },
          { LogID: 'LOG-SIM002', Timestamp: now, UserEmail: 'operator.disdik@wondamakab.go.id', UserNama: 'Yohanes Koromat, S.Pd', Role: 'operator', OpdID: 'OPD-02', Aksi: 'ASET.SUBMIT', Entitas: 'AsetBMD:AST-WND001', RefID: 'AST-WND001', Detail: 'Ajukan verifikasi Toyota Hilux Double Cabin', IntegrityHash: '4f12b9c8d0e55a71cc33019e' }
        ]
      };
      this.save();
      return this._data;
    },
    save: function () {
      Store.set('simdb', this._data);
    },
    summary: function (assets) {
      const db = this.init();
      let totalNilai = 0, totalBuku = 0, draft = 0, menunggu = 0, perbaikan = 0, tervalidasi = 0, baik = 0, kurangBaik = 0, rusakBerat = 0, bermasalah = 0;
      const byKib = {}, byOpd = {};
      assets.forEach(function (a) {
        const np = Number(a.NilaiPerolehan || 0);
        totalNilai += np;
        totalBuku += Number(a.NilaiBuku || 0);
        if (a.StatusValidasi === 'Tervalidasi') tervalidasi++;
        else if (a.StatusValidasi === 'Menunggu Verifikasi') menunggu++;
        else if (a.StatusValidasi === 'Perlu Perbaikan') perbaikan++;
        else draft++;
        if (a.Kondisi === 'Baik') baik++; else if (a.Kondisi === 'Kurang Baik') kurangBaik++; else rusakBerat++;
        if (!a.DokumenURL || !a.FotoURL || a.StatusPenggunaan === 'Dalam Sengketa' || a.StatusPenggunaan === 'Tidak Ditemukan') bermasalah++;
        const k = a.GolonganKIB || 'Lainnya';
        if (!byKib[k]) byKib[k] = { count: 0, nilai: 0 };
        byKib[k].count++; byKib[k].nilai += np;
        const o = a.OpdID || '-';
        if (!byOpd[o]) byOpd[o] = { opdId: o, count: 0, nilai: 0, valid: 0, menunggu: 0, perbaikan: 0 };
        byOpd[o].count++; byOpd[o].nilai += np;
        if (a.StatusValidasi === 'Tervalidasi') byOpd[o].valid++;
        if (a.StatusValidasi === 'Menunggu Verifikasi') byOpd[o].menunggu++;
        if (a.StatusValidasi === 'Perlu Perbaikan') byOpd[o].perbaikan++;
      });
      const opdMap = {}; db.opds.forEach(function (o) { opdMap[o.OpdID] = o; });
      const opdStats = Object.keys(byOpd).map(function (oid) {
        const st = byOpd[oid]; const info = opdMap[oid] || {};
        st.nama = info.Singkatan || oid; st.namaLengkap = info.NamaOPD || oid;
        st.rasioValid = st.count ? Math.round((st.valid / st.count) * 1000) / 10 : 0;
        return st;
      });
      return {
        totalItem: assets.length, totalNilai: totalNilai, totalBuku: totalBuku,
        status: { draft: draft, menunggu: menunggu, perbaikan: perbaikan, tervalidasi: tervalidasi },
        kondisi: { baik: baik, kurangBaik: kurangBaik, rusakBerat: rusakBerat },
        bermasalah: bermasalah,
        rasioValidasi: assets.length ? Math.round((tervalidasi / assets.length) * 1000) / 10 : 0,
        byKib: byKib, opdStats: opdStats
      };
    },
    handle: async function (action, d) {
      const db = this.init();
      const me = Sesi.me || { email: 'operator.disdik@wondamakab.go.id', role: 'operator', nama: 'Yohanes Koromat, S.Pd', opdId: 'OPD-02' };
      const isCross = me.role !== 'operator';
      const now = new Date().toISOString();
      const addLog = function (aksi, ent, ref, det) {
        db.logs.unshift({
          LogID: 'LOG-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
          Timestamp: now, UserEmail: me.email, UserNama: me.nama, Role: me.role, OpdID: me.opdId,
          Aksi: aksi, Entitas: ent, RefID: ref || '', Detail: det || '', IntegrityHash: 'sim-' + Date.now().toString(16)
        });
      };

      if (action === 'boot') {
        const assets = isCross ? db.assets : db.assets.filter(function (a) { return a.OpdID === me.opdId; });
        const usulan = isCross ? db.usulan : db.usulan.filter(function (u) { return u.OpdID === me.opdId; });
        Perf.record('boot(sim)', 1, 1);
        return { success: true, data: { me: me, opds: db.opds, kodefikasi: db.kodefikasi, settings: db.settings, assets: assets, usulan: usulan, latestCek: {}, summary: this.summary(assets), cached: false } };
      }
      if (action === 'aset.save') {
        if (!d.AsetID) {
          const id = 'AST-' + Math.random().toString(36).slice(2, 7).toUpperCase();
          const rec = Object.assign({}, d, {
            AsetID: id,
            NoRegistrasi: d.NoRegistrasi || ('2026-SIM-' + String(db.assets.length + 1).padStart(4, '0')),
            OpdID: me.role === 'operator' ? me.opdId : (d.OpdID || 'OPD-02'),
            StatusValidasi: d.ajukanLangsung ? 'Menunggu Verifikasi' : 'Draft',
            Terkunci: 'TIDAK',
            KodeQR: 'WND-' + id,
            HmacQR: 'SIM-' + id.slice(-4) + 'A9B2',
            DibuatOleh: me.email, DibuatPada: now, DiperbaruiPada: now
          });
          db.assets.unshift(rec);
          addLog('ASET.SAVE', 'AsetBMD:' + id, id, 'Tambah ' + rec.NamaBarang);
          this.save();
          return { success: true, data: { asset: rec }, message: 'Aset disimpan (Simulasi).' };
        }
        const idx = db.assets.findIndex(function (a) { return a.AsetID === d.AsetID; });
        if (idx === -1) return { success: false, message: 'Aset tidak ditemukan.' };
        if (db.assets[idx].Terkunci === 'YA') return { success: false, message: 'Aset Tervalidasi & Terkunci. Gunakan Usulan Pemutakhiran.' };
        db.assets[idx] = Object.assign({}, db.assets[idx], d, {
          StatusValidasi: d.ajukanLangsung ? 'Menunggu Verifikasi' : 'Draft',
          DiperbaruiPada: now
        });
        addLog('ASET.SAVE', 'AsetBMD:' + d.AsetID, d.AsetID, 'Perbarui ' + db.assets[idx].NamaBarang);
        this.save();
        return { success: true, data: { asset: db.assets[idx] }, message: 'Aset diperbarui (Simulasi).' };
      }
      if (action === 'aset.importBatch') {
        const rows = d.rows || [];
        let ins = 0;
        rows.forEach(function (r) {
          if (!r.KodeBarang || !r.NamaBarang) return;
          const id = 'AST-' + Math.random().toString(36).slice(2, 7).toUpperCase();
          db.assets.unshift(Object.assign({}, r, {
            AsetID: id,
            NoRegistrasi: r.NoRegistrasi || ('IMP-' + (db.assets.length + 1)),
            OpdID: me.role === 'operator' ? me.opdId : (d.opdId || 'OPD-02'),
            NilaiPerolehan: Number(r.NilaiPerolehan || 0),
            NilaiBuku: Number(r.NilaiBuku || r.NilaiPerolehan || 0),
            StatusValidasi: d.ajukanLangsung ? 'Menunggu Verifikasi' : 'Draft',
            Terkunci: 'TIDAK', KodeQR: 'WND-' + id, HmacQR: 'SIM-IMP-' + id.slice(-4),
            DibuatOleh: me.email, DibuatPada: now, DiperbaruiPada: now
          }));
          ins++;
        });
        addLog('ASET.IMPORT', 'ImporBatch', '', 'Impor ' + ins + ' aset (Simulasi)');
        this.save();
        return { success: true, data: { inserted: ins, skipped: rows.length - ins, skippedDetails: [] }, message: ins + ' aset berhasil diimpor (Simulasi).' };
      }
      if (action === 'master.importOpdBatch') {
        const rows = d.rows || [];
        let ins = 0, upd = 0, skp = 0;
        let maxN = db.opds.reduce(function (m, o) {
          const mt = /^OPD-(\d+)$/i.exec(String(o.OpdID || ''));
          return mt ? Math.max(m, Number(mt[1])) : m;
        }, 0);
        rows.forEach(function (r, idx) {
          const kode = String(r.KodeSKPD || r.KodeOPD || '').trim();
          const nama = String(r.NamaSKPD || r.NamaOPD || '').trim();
          if (!kode || !nama) { skp++; return; }
          const match = db.opds.find(function (o) {
            return String(o.KodeOPD || '').trim().toLowerCase() === kode.toLowerCase() ||
              String(o.NamaOPD || '').trim().toLowerCase() === nama.toLowerCase();
          });
          if (match && !d.overwrite) { skp++; return; }
          const rec = {
            OpdID: match ? match.OpdID : ('OPD-' + String(++maxN).padStart(2, '0')),
            KodeOPD: kode,
            NamaOPD: nama,
            Singkatan: (match && match.Singkatan) || nama.split(/\s+/).slice(0, 3).map(function (w) { return w[0]; }).join('').toUpperCase(),
            Distrik: (match && match.Distrik) || 'Rasiei',
            KepalaOPD: String(r.NamaPenggunaBarang || r.KepalaOPD || '').trim(),
            NIPKepala: String(r.NipPenggunaBarang || r.NIPKepala || '').replace(/[^0-9]/g, ''),
            Status: 'Aktif',
            Nomor: String(r.Nomor || (idx + 1)),
            NamaJabatan: String(r.NamaJabatan || '').trim(),
            JabatanPengelolaBarang: String(r.NamaJabatanPengelolaBarang || r.JabatanPengelolaBarang || '').trim(),
            NamaPengelolaBarang: String(r.NamaPengelolaBarang || '').trim(),
            NIPPengelolaBarang: String(r.NIPPengelolaBarang || '').replace(/[^0-9]/g, '')
          };
          if (match) { Object.assign(match, rec); upd++; }
          else { db.opds.push(rec); ins++; }
        });
        addLog('OPD.IMPORT', 'MasterOPD', '', 'Impor SKPD: +' + ins + ' baru, ~' + upd + ' update (Simulasi)');
        this.save();
        return { success: true, data: { inserted: ins, updated: upd, skipped: skp, skippedDetails: [] }, message: ins + ' SKPD baru ditambahkan, ' + upd + ' diperbarui (Simulasi).' };
      }
      if (action === 'master.saveOpd') {
        const nama = String(d.NamaOPD || d.NamaSKPD || '').trim();
        const kode = String(d.KodeOPD || d.KodeSKPD || '').trim();
        if (!nama) return { success: false, message: 'Nama SKPD wajib diisi.' };
        let opdId = String(d.OpdID || '').trim();
        let existing = opdId ? db.opds.find(function (o) { return o.OpdID === opdId; }) : null;
        if (!opdId) {
          let maxN = db.opds.reduce(function (m, o) {
            const mt = /^OPD-(\d+)$/i.exec(String(o.OpdID || ''));
            return mt ? Math.max(m, Number(mt[1])) : m;
          }, 0);
          opdId = 'OPD-' + String(maxN + 1).padStart(2, '0');
        }
        const rec = {
          OpdID: opdId,
          KodeOPD: kode,
          NamaOPD: nama,
          Singkatan: String(d.Singkatan || '').trim() || nama.split(/\s+/).slice(0, 3).map(function (w) { return w[0]; }).join('').toUpperCase(),
          Distrik: String(d.Distrik || 'Rasiei').trim(),
          KepalaOPD: String(d.KepalaOPD || d.NamaPenggunaBarang || '').trim(),
          NIPKepala: String(d.NIPKepala || d.NipPenggunaBarang || '').replace(/[^0-9]/g, ''),
          Status: String(d.Status || 'Aktif').trim(),
          Nomor: String(d.Nomor || '').trim(),
          NamaJabatan: String(d.NamaJabatan || '').trim(),
          JabatanPengelolaBarang: String(d.JabatanPengelolaBarang || d.NamaJabatanPengelolaBarang || '').trim(),
          NamaPengelolaBarang: String(d.NamaPengelolaBarang || '').trim(),
          NIPPengelolaBarang: String(d.NIPPengelolaBarang || '').replace(/[^0-9]/g, '')
        };
        if (existing) Object.assign(existing, rec);
        else db.opds.push(rec);
        addLog('OPD.SAVE', 'MasterOPD:' + opdId, opdId, (existing ? 'Edit ' : 'Tambah ') + nama);
        this.save();
        return { success: true, data: { opd: rec }, message: 'Data SKPD berhasil ' + (existing ? 'diperbarui (Simulasi).' : 'ditambahkan (Simulasi).') };
      }
      if (action === 'master.deleteOpd') {
        const opdId = String(d.opdId || d.OpdID || '').trim();
        const used = db.assets.filter(function (a) { return a.OpdID === opdId; });
        if (used.length) return { success: false, message: 'SKPD tidak dapat dihapus karena masih memiliki ' + used.length + ' aset BMD terdaftar.' };
        const idx = db.opds.findIndex(function (o) { return o.OpdID === opdId; });
        if (idx === -1) return { success: false, message: 'SKPD tidak ditemukan.' };
        const del = db.opds.splice(idx, 1)[0];
        addLog('OPD.DELETE', 'MasterOPD:' + opdId, opdId, 'Hapus ' + del.NamaOPD);
        this.save();
        return { success: true, data: { deletedOpdId: opdId }, message: 'SKPD ' + del.NamaOPD + ' berhasil dihapus (Simulasi).' };
      }
      if (action === 'verif.decide') {
        const a = db.assets.find(function (x) { return x.AsetID === d.asetId; });
        if (!a) return { success: false, message: 'Aset tidak ditemukan.' };
        a.StatusValidasi = d.keputusan === 'SETUJUI' ? 'Tervalidasi' : 'Perlu Perbaikan';
        a.Terkunci = d.keputusan === 'SETUJUI' ? 'YA' : 'TIDAK';
        a.CatatanVerifikator = d.catatan || 'Tervalidasi BPKAD';
        a.DivalidasiOleh = me.email; a.DivalidasiPada = now;
        addLog('VERIF.DECIDE', 'Verifikasi:' + a.AsetID, a.AsetID, d.keputusan + ' ' + a.NamaBarang);
        this.save();
        return { success: true, message: 'Status verifikasi diperbarui (Simulasi).' };
      }
      if (action === 'cek.save') {
        const a = db.assets.find(function (x) { return x.AsetID === d.AsetID; });
        if (a && a.Terkunci !== 'YA') {
          if (d.KondisiLapangan) a.Kondisi = d.KondisiLapangan;
          if (d.KoordinatGPS) a.KoordinatGPS = d.KoordinatGPS;
        }
        addLog('CEK.SAVE', 'CekFisik:' + d.AsetID, d.AsetID, 'Checklist fisik: ' + d.KondisiLapangan);
        this.save();
        return { success: true, message: 'Checklist pencocokan fisik disimpan (Simulasi).' };
      }
      if (action === 'usulan.create') {
        const uid = 'USL-' + Math.random().toString(36).slice(2, 6).toUpperCase();
        const u = {
          UsulanID: uid, NoTiket: 'TKT-BMD/2026/' + Math.floor(1000 + Math.random() * 8999),
          AsetID: d.AsetID, OpdID: me.opdId, JenisUsulan: d.JenisUsulan, Alasan: d.Alasan,
          DataLamaJSON: '{}', DataBaruJSON: JSON.stringify(d.DataBaru || {}),
          StatusUsulan: 'Menunggu Persetujuan', DiajukanOleh: me.email, DiajukanPada: now
        };
        db.usulan.unshift(u);
        addLog('USULAN.CREATE', 'Usulan:' + uid, d.AsetID, d.JenisUsulan);
        this.save();
        return { success: true, data: { usulan: u }, message: 'Tiket usulan dibuat (Simulasi).' };
      }
      if (action === 'usulan.decide') {
        const u = db.usulan.find(function (x) { return x.UsulanID === d.usulanId; });
        if (!u) return { success: false, message: 'Tiket tidak ditemukan.' };
        u.StatusUsulan = d.keputusan === 'SETUJUI' ? 'Disetujui' : 'Ditolak';
        if (d.keputusan === 'SETUJUI') {
          const a = db.assets.find(function (x) { return x.AsetID === u.AsetID; });
          const nb = JSON.parse(u.DataBaruJSON || '{}');
          if (a) Object.assign(a, nb);
        }
        addLog('USULAN.DECIDE', 'Usulan:' + u.UsulanID, u.AsetID, d.keputusan + ' ' + u.NoTiket);
        this.save();
        return { success: true, message: 'Usulan diproses (Simulasi).' };
      }
      if (action === 'tandaterima.issue') {
        const a = db.assets.find(function (x) { return x.AsetID === d.asetId; });
        return {
          success: true,
          data: {
            tandaTerima: {
              RegID: 'REG-VERIF/2026/WNDM-' + Math.floor(1000 + Math.random() * 8999),
              AsetID: d.asetId,
              KodeVerifikasi: 'VRF-' + d.asetId.slice(-6),
              HmacSig: 'SIM-HMAC-2026',
              DiterbitkanOleh: me.nama,
              DiterbitkanPada: now
            },
            asset: a
          }
        };
      }
      if (action === 'verify.qr') {
        const a = db.assets.find(function (x) { return x.KodeQR === d.kode || x.AsetID === d.kode; });
        if (!a) return { success: false, message: 'Kode QR tidak ditemukan.' };
        const opd = db.opds.find(function (o) { return o.OpdID === a.OpdID; });
        return {
          success: true,
          data: {
            jenis: 'ASET_BMD', authentic: true, kode: a.KodeQR, asetId: a.AsetID,
            noRegistrasi: a.NoRegistrasi, kodeBarang: a.KodeBarang, golongan: a.GolonganKIB,
            namaBarang: a.NamaBarang, merkTipe: a.MerkTipe, tahun: a.TahunPerolehan,
            kondisi: a.Kondisi, statusValidasi: a.StatusValidasi, terkunci: a.Terkunci,
            opdNama: opd ? opd.NamaOPD : a.OpdID, ruangan: a.Ruangan
          },
          message: 'QR Code Aset BMD Kabupaten Teluk Wondama ASLI & TERVERIFIKASI (Simulasi).'
        };
      }
      if (action === 'audit.list') return { success: true, data: { logs: db.logs } };
      if (action === 'user.list') return { success: true, data: { users: db.users } };
      if (action === 'user.save') {
        const email = String(d.Email || '').trim().toLowerCase();
        if (!email || email.indexOf('@') === -1) return { success: false, message: 'Email Google dinas yang valid wajib diisi.' };
        const existing = db.users.find(function (u) { return String(u.Email || '').toLowerCase() === email; });
        const rec = {
          UserID: existing ? existing.UserID : ('USR-' + Math.random().toString(36).slice(2, 6).toUpperCase()),
          Email: email,
          NIP: String(d.NIP || '').replace(/[^0-9]/g, ''),
          NamaLengkap: String(d.NamaLengkap || '').trim() || email,
          Jabatan: String(d.Jabatan || (existing && existing.Jabatan) || '').trim(),
          Role: String(d.Role || 'operator'),
          OpdID: String(d.OpdID || 'OPD-01'),
          NoWA: String(d.NoWA || '').trim(),
          Status: String(d.Status || 'Aktif')
        };
        if (existing) Object.assign(existing, rec);
        else db.users.push(rec);
        addLog('USER.SAVE', 'Pengguna:' + email, rec.UserID, (existing ? 'Edit ' : 'Tambah ') + rec.NamaLengkap);
        this.save();
        return { success: true, data: { user: rec }, message: 'Data pengguna ' + email + ' berhasil disimpan (Simulasi).' };
      }
      if (action === 'user.delete') {
        const email = String(d.email || d.Email || '').trim().toLowerCase();
        const uid = String(d.userId || d.UserID || '').trim();
        const idx = db.users.findIndex(function (u) {
          return (uid && u.UserID === uid) || (email && String(u.Email || '').toLowerCase() === email);
        });
        if (idx === -1) return { success: false, message: 'Pengguna tidak ditemukan.' };
        if (String(db.users[idx].Email || '').toLowerCase() === String(me.email || '').toLowerCase()) {
          return { success: false, message: 'Tidak dapat menghapus akun yang sedang digunakan untuk login.' };
        }
        const del = db.users.splice(idx, 1)[0];
        addLog('USER.DELETE', 'Pengguna:' + del.Email, del.UserID, 'Hapus pengguna ' + del.NamaLengkap);
        this.save();
        return { success: true, data: { deletedEmail: del.Email }, message: 'Pengguna ' + del.NamaLengkap + ' berhasil dihapus (Simulasi).' };
      }
      if (action === 'rahasia.status') return { success: true, data: { GOOGLE_CLIENT_ID: { ada: false, samar: '' }, FONNTE_TOKEN: { ada: false, samar: '' }, EMERGENCY_USER: { ada: true, samar: 'darurat' } } };
      if (action === 'migrasi.scan') return { success: true, data: { source: { name: 'Database_BMD_Lama_Simulasi', id: 'SIM-SRC' }, dryRun: true, report: { OPD: { source: 5, inserted: 0, updated: 0, skipped: 5 }, AsetBMD: { source: 120, inserted: 114, updated: 6, skipped: 0 } }, warnings: ['Simulasi Dry-Run aktif (tidak menulis ke spreadsheet).'] } };
      if (action === 'auth.darurat' || action === 'auth.google') return { success: false, message: 'Login server tidak tersedia dalam Mode Simulasi offline. Isi GAS_URL di config.js terlebih dahulu.' };
      return { success: true, data: null, message: 'Aksi simulasi berhasil.' };
    }
  };

  global.SiMantapCore = {
    CFG: CFG,
    Perf: Perf,
    Store: Store,
    Sesi: Sesi,
    SimDB: SimDB,
    api: api,
    isGasUrlConfigured: isGasUrlConfigured,
    esc: esc,
    rp: rp,
    rpShort: rpShort,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    statusBadge: statusBadge,
    assetPhoto: assetPhoto,
    assetGallery: assetGallery,
    ico: ico,
    crestSvg: crestSvg,
    toast: toast
  };
})(window);
