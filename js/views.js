/**
 * ============================================================================
 * SI-MANTAP — Seluruh Modul Tampilan Antarmuka (Views)
 * Mengacu pada DESIGN.md ("Wondama Mantap Modern Gov") & 12 Layar Stitch
 * ============================================================================
 */
(function (global) {
  'use strict';
  const C = global.SiMantapCore;
  const QR = global.SiMantapQR;
  const esc = C.esc;

  // ---------------- 1. LOGIN & VERIFIKASI PUBLIK & DARURAT ----------------
  function renderLogin(state) {
    const gasReady = C.isGasUrlConfigured();
    const roleHint = state.loginRole || 'operator';
    return '<div class="login-page">' +
      '<div class="login-card">' +
        '<div class="login-left">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;">' +
              C.crestSvg(44) +
              '<div>' +
                '<div style="font-size:18px;font-weight:800;letter-spacing:0.03em;">SI-MANTAP</div>' +
                '<div style="font-size:11px;color:#cbd5e1;letter-spacing:0.08em;text-transform:uppercase;">Kabupaten Teluk Wondama</div>' +
              '</div>' +
              '<span class="badge badge-info" style="margin-left:auto;">v' + esc(C.CFG.APP_VERSION || '1.0.0') + '</span>' +
            '</div>' +
            '<h1 style="font-size:30px;font-weight:800;line-height:1.18;margin:0 0 12px;">Kelola Aset Daerah Lebih Tertib, Akurat, Terintegrasi</h1>' +
            '<p style="color:#dbeafe;font-size:14px;margin:0 0 22px;">Sistem informasi inventarisasi, pencocokan fisik QR Code, dan penatausahaan Barang Milik Daerah (BMD) berbasis Permendagri No. 19 Tahun 2016 jo. Permendagri No. 7 Tahun 2024.</p>' +
            '<div class="pillar"><div style="color:#93c5fd;">' + C.ico('db', 20) + '</div><div><div style="font-weight:700;font-size:13.5px;">Single Source of Truth OPD &amp; BPKAD</div><div style="font-size:12px;color:#cbd5e1;">Sinkronisasi data KIB A–F &amp; Aset Lainnya secara terpusat.</div></div></div>' +
            '<div class="pillar"><div style="color:#fde68a;">' + C.ico('qr', 20) + '</div><div><div style="font-weight:700;font-size:13.5px;">Pencocokan Fisik &amp; Label QR HMAC</div><div style="font-size:12px;color:#cbd5e1;">Scan kamera ponsel di lapangan &amp; validasi keaslian kriptografis.</div></div></div>' +
            '<div class="pillar"><div style="color:#86efac;">' + C.ico('lock', 20) + '</div><div><div style="font-weight:700;font-size:13.5px;">Penguncian Data Valid &amp; Audit Trail</div><div style="font-size:12px;color:#cbd5e1;">Aset tervalidasi terkunci otomatis dengan jejak perubahan transparan.</div></div></div>' +
          '</div>' +
          '<div style="margin-top:24px;font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:8px;">' +
            C.ico('shield', 16) + '<span>Pemerintah Kabupaten Teluk Wondama — Papua Barat</span>' +
          '</div>' +
        '</div>' +
        '<div class="login-right">' +
          '<div style="max-width:400px;width:100%;margin:0 auto;">' +
            '<div style="margin-bottom:18px;">' +
              '<h2 style="margin:0;font-size:22px;font-weight:800;color:var(--navy);">Masuk ke SI-MANTAP</h2>' +
              '<p style="margin:4px 0 0;color:var(--text-muted);font-size:13px;">Gunakan akun Google dinas yang terdaftar di BPKAD atau pratinjau simulasi.</p>' +
            '</div>' +
            (!gasReady
              ? '<div style="padding:12px 14px;border-radius:12px;background:#fef3c7;border:1px solid #fde68a;color:#92400e;font-size:12.5px;margin-bottom:16px;">' +
                  '<strong>Konfigurasi <code>GAS_URL</code> belum lengkap:</strong> Isi URL Web App Google Apps Script di <code>frontend/js/config.js</code> agar terhubung ke Google Sheets &amp; Drive.<br>' +
                  'Untuk mencoba seluruh alur antarmuka secara offline, gunakan tombol <strong>Mode Pratinjau Simulasi</strong> di bawah.' +
                '</div>'
              : '') +
            '<div style="margin-bottom:16px;">' +
              '<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:6px;">Pilih Peran (Untuk Mode Simulasi / Info Akses)</div>' +
              '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:var(--surface-low);padding:5px;border-radius:12px;">' +
                ['operator', 'verifikator', 'pimpinan'].map(function (r) {
                  const lbl = r === 'operator' ? 'Pengurus OPD' : (r === 'verifikator' ? 'Verifikator BPKAD' : 'Pimpinan');
                  const act = roleHint === r;
                  return '<button type="button" class="btn btn-sm ' + (act ? 'btn-primary' : 'btn-outline') + '" style="border:none;" data-action="pick-login-role" data-role="' + r + '">' + lbl + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            (gasReady
              ? '<div id="googleSignInWrap" style="margin-bottom:14px;">' +
                  '<div id="g_id_signin_btn" style="min-height:44px;display:flex;justify-content:center;"></div>' +
                  '<p id="gsiHint" style="font-size:11.5px;color:var(--text-muted);text-align:center;margin:8px 0 0;">Memuat tombol masuk Google...</p>' +
                '</div>'
              : '') +
            '<button type="button" id="btnDemoLogin" class="btn btn-navy btn-lg" style="width:100%;margin-bottom:12px;">' +
              C.ico('grid', 18) + '<span>Masuk Mode Pratinjau Simulasi (' + (roleHint === 'operator' ? 'Pengurus OPD' : roleHint === 'verifikator' ? 'Verifikator BPKAD' : 'Pimpinan') + ')</span>' +
            '</button>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12.5px;">' +
              '<a href="#/verify" style="color:var(--primary);font-weight:600;">Verifikasi QR Aset / Dokumen &rarr;</a>' +
              '<span style="color:var(--text-muted);">RBAC Terisolasi per OPD</span>' +
            '</div>' +
            '<div style="margin-top:20px;padding:10px 12px;border-radius:10px;background:var(--surface-low);font-size:11.5px;color:var(--text-variant);display:flex;gap:8px;align-items:center;">' +
              C.ico('shield', 16) + '<span>Autentikasi Google ID Token + Sesi HMAC-SHA256 Statis Tanpa Rahasia di Browser.</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Halaman Login Darurat terpisah (tidak ditautkan dari UI publik per R9)
  function renderDarurat() {
    return '<div class="login-page">' +
      '<div class="card" style="max-width:440px;width:100%;padding:28px;">' +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">' +
          C.crestSvg(36) +
          '<div><div style="font-weight:800;font-size:17px;color:var(--navy);">Akses Darurat Superadmin</div><div style="font-size:12px;color:var(--text-muted);">BPKAD Kabupaten Teluk Wondama</div></div>' +
        '</div>' +
        '<div style="padding:10px 12px;background:#fee2e2;color:#991b1b;border-radius:10px;font-size:12px;margin-bottom:14px;">' +
          'Gunakan hanya untuk setup awal <code>GOOGLE_CLIENT_ID</code> atau pemulihan akses. Salah 5&times; otomatis terkunci 15 menit.' +
        '</div>' +
        '<form id="formDarurat" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div class="field"><label>Nama Pengguna</label><input class="input" name="username" value="darurat" required autocomplete="username"></div>' +
          '<div class="field"><label>Kata Sandi Darurat</label>' +
            '<div style="display:flex;gap:6px;">' +
              '<input class="input" id="inpDaruratPass" name="password" type="password" placeholder="Masukkan sandi dari log setupAppEnvironment..." required autocomplete="current-password" style="flex:1;">' +
              '<button type="button" class="btn btn-outline" id="btnToggleDaruratPass" title="Lihat/Sembunyikan Sandi">' + C.ico('eye', 16) + '</button>' +
            '</div>' +
          '</div>' +
          '<button type="submit" id="btnDaruratSubmit" class="btn btn-navy btn-lg">' + C.ico('lock', 18) + ' Masuk Superadmin</button>' +
          '<a href="#/login" style="text-align:center;font-size:12.5px;color:var(--primary);margin-top:4px;">&larr; Kembali ke Login Normal</a>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  function renderPublicVerify(state) {
    const res = state.verifyResult;
    const d = res && res.data;
    return '<div class="login-page">' +
      '<div class="card" style="max-width:620px;width:100%;padding:28px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' + C.crestSvg(36) +
            '<div><div style="font-weight:800;font-size:17px;color:var(--navy);">Verifikasi Keaslian QR SI-MANTAP</div><div style="font-size:12px;color:var(--text-muted);">Validasi Kriptografis HMAC BMD Teluk Wondama</div></div>' +
          '</div>' +
          '<a href="#/login" class="btn btn-sm btn-outline">Login</a>' +
        '</div>' +
        '<form id="formVerifyQr" style="display:flex;gap:8px;margin-bottom:16px;">' +
          '<input class="input" name="kode" placeholder="Masukkan Kode QR (mis. WND-AST-WND001 atau VRF-...)" value="' + esc(state.verifyQuery || '') + '" required>' +
          '<button class="btn btn-primary" type="submit">' + C.ico('search', 16) + ' Cek</button>' +
        '</form>' +
        (res
          ? (res.success && d
              ? '<div style="padding:16px;border-radius:12px;background:' + (d.authentic ? '#ecfdf5' : '#fee2e2') + ';border:1px solid ' + (d.authentic ? '#a7f3d0' : '#fecaca') + ';">' +
                  '<div style="font-weight:800;font-size:15px;color:' + (d.authentic ? '#15803d' : '#b91c1c') + ';margin-bottom:8px;">' + esc(res.message) + '</div>' +
                  (d.jenis === 'ASET_BMD'
                    ? '<div class="grid-2" style="font-size:13px;gap:8px;">' +
                        '<div><strong>Kode QR:</strong> <span class="mono">' + esc(d.kode) + '</span></div>' +
                        '<div><strong>No. Register:</strong> <span class="mono">' + esc(d.noRegistrasi) + '</span></div>' +
                        '<div><strong>Nama Barang:</strong> ' + esc(d.namaBarang) + '</div>' +
                        '<div><strong>Golongan:</strong> ' + esc(d.golongan) + '</div>' +
                        '<div><strong>OPD:</strong> ' + esc(d.opdNama) + '</div>' +
                        '<div><strong>Kondisi:</strong> ' + esc(d.kondisi) + '</div>' +
                        '<div><strong>Status:</strong> ' + C.statusBadge(d.statusValidasi) + '</div>' +
                      '</div>'
                    : '<div style="font-size:13px;"><strong>No. Registrasi:</strong> ' + esc(d.regId) + '<br><strong>Judul:</strong> ' + esc(d.judul) + '<br><strong>Diterbitkan:</strong> ' + C.fmtDateTime(d.diterbitkanPada) + '</div>') +
                '</div>'
              : '<div style="padding:14px;border-radius:12px;background:#fee2e2;color:#991b1b;font-size:13px;">' + esc(res.message) + '</div>')
          : '<div style="font-size:13px;color:var(--text-muted);">Pindai QR Code pada stiker aset BMD atau Tanda Terima A4 BPKAD untuk memeriksa keasliannya.</div>') +
      '</div>' +
    '</div>';
  }

  // ---------------- 2. SHELL UTAMA (SIDEBAR + TOPBAR) ----------------
  function renderShell(state, bodyHtml) {
    const me = C.Sesi.me || {};
    const boot = state.boot || {};
    const assets = boot.assets || [];
    const usulan = boot.usulan || [];
    const opds = boot.opds || [];
    const myOpd = opds.find(function (o) { return o.OpdID === me.opdId; });

    const waitCount = assets.filter(function (a) { return a.StatusValidasi === 'Menunggu Verifikasi'; }).length;
    const fixCount = assets.filter(function (a) { return a.StatusValidasi === 'Perlu Perbaikan'; }).length;
    const usulPending = usulan.filter(function (u) { return u.StatusUsulan === 'Menunggu Persetujuan'; }).length;

    const isOp = me.role === 'operator';
    const isAdmin = me.role === 'verifikator' || me.role === 'superadmin';
    const isLead = me.role === 'pimpinan';
    const route = state.route || 'dashboard';

    const menu = [
      { id: 'dashboard', label: 'Dashboard', ico: 'grid', show: true },
      { id: 'aset', label: 'Daftar Aset BMD', ico: 'box', badge: String(assets.length), show: true },
      { id: 'input', label: 'Form Input Aset', ico: 'plus', badge: '5 Tahap', badgeCls: 'gold', show: !isLead },
      { id: 'impor', label: 'Impor Massal XLS/CSV', ico: 'upload', show: !isLead },
      { id: 'cek-lapangan', label: 'Cek Fisik & Scan QR', ico: 'scan', show: !isLead },
      { id: 'label-qr', label: 'Cetak Label QR', ico: 'qr', show: true },
      { id: 'antrean', label: 'Antrean Verifikasi', ico: 'checkCircle', badge: waitCount ? String(waitCount) : '', badgeCls: 'amber', show: isAdmin },
      { id: 'usulan', label: 'Usulan Pemutakhiran', ico: 'sync', badge: (usulPending || fixCount) ? String(usulPending || fixCount) : '', badgeCls: 'red', show: !isLead },
      { id: 'laporan', label: 'Laporan & Ekspor', ico: 'chart', show: true },
      { id: 'audit', label: 'Log Aktivitas / Audit', ico: 'history', show: true },
      { id: 'pengaturan', label: 'Pengaturan & Migrasi', ico: 'settings', show: !isLead }
    ];

    const roleLabel = me.role === 'superadmin' ? 'Superadmin BMD' :
      (me.role === 'verifikator' ? 'Verifikator BPKAD' :
        (me.role === 'pimpinan' ? 'Pimpinan & Pengawas' : 'Pengurus Barang OPD'));

    return '<div class="app-shell">' +
      '<div id="mobileBackdrop" class="mobile-backdrop"></div>' +
      '<aside id="appSidebar" class="sidebar no-print">' +
        '<div class="sidebar-top">' +
          '<div class="brand-box">' +
            '<div class="brand-left">' +
              C.crestSvg(36) +
              '<div><div class="brand-title">SI-MANTAP</div><div class="brand-sub">Teluk Wondama</div></div>' +
            '</div>' +
            '<span class="badge badge-info">' + (C.Sesi.demoMode ? 'Simulasi' : 'Live') + '</span>' +
          '</div>' +
          '<div class="role-pill-side">' +
            '<span>' + esc(roleLabel) + '</span>' + C.ico('shield', 15) +
          '</div>' +
          '<nav class="nav-list">' +
            menu.filter(function (m) { return m.show; }).map(function (m) {
              const active = route === m.id || (route === 'review' && m.id === 'antrean') || (route === 'tanda-terima' && m.id === 'aset');
              return '<button type="button" class="nav-item ' + (active ? 'active' : '') + '" data-nav="' + m.id + '">' +
                '<span class="nav-item-left">' + C.ico(m.ico, 18) + '<span class="nav-item-label">' + esc(m.label) + '</span></span>' +
                (m.badge ? '<span class="nav-badge ' + (m.badgeCls || '') + '">' + esc(m.badge) + '</span>' : '') +
              '</button>';
            }).join('') +
          '</nav>' +
        '</div>' +
        '<div class="sidebar-bottom">' +
          '<div class="opd-box">' +
            '<div class="opd-box-label">' + (isOp ? 'OPD Terdaftar' : 'Koordinator Pengelola') + '</div>' +
            '<div class="opd-box-name">' + esc(myOpd ? myOpd.NamaOPD : 'BPKAD Kab. Teluk Wondama') + '</div>' +
          '</div>' +
          '<button type="button" id="btnLogout" class="btn btn-outline" style="width:100%;background:rgba(220,38,38,0.12);border-color:rgba(220,38,38,0.3);color:#fecaca;">' +
            C.ico('logout', 16) + '<span>Keluar Akun</span>' +
          '</button>' +
        '</div>' +
      '</aside>' +
      '<div class="main-wrap">' +
        '<header class="topbar no-print">' +
          '<div class="topbar-left">' +
            '<button type="button" id="btnMenuToggle" class="menu-toggle" aria-label="Menu">' + C.ico('menu', 20) + '</button>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<span style="font-weight:800;color:var(--navy);">SI-MANTAP</span>' +
              '<span style="color:#cbd5e1;">|</span>' +
              '<span class="badge badge-info">Permendagri 7/2024</span>' +
            '</div>' +
          '</div>' +
          '<div class="search-global">' +
            '<span class="search-ico">' + C.ico('search', 16) + '</span>' +
            '<input id="globalSearchInput" type="text" placeholder="Cari Kode Barang, Register, atau Nama Aset (Ctrl+K)..." value="' + esc(state.filters.q || '') + '">' +
          '</div>' +
          '<div class="topbar-right">' +
            '<span class="perf-chip" title="Telemetri Gas-Scale-Turbo"><span style="width:7px;height:7px;border-radius:99px;background:#16a34a;"></span><span id="perfChipText">' + (C.Perf.lastTotal ? ('0ms UI • API ' + C.Perf.lastTotal + 'ms') : '0ms UI (Cache)') + '</span></span>' +
            '<button type="button" id="btnOpenGuide" class="btn btn-soft btn-sm" style="background:#eff6ff;color:var(--primary-deep);border:1px solid #bfdbfe;" title="Petunjuk &amp; Tata Cara Penggunaan Menu Ini">' + C.ico('help', 15) + '<span>Petunjuk</span></button>' +
            (!isLead ? '<button type="button" class="btn btn-primary btn-sm" data-nav="input">' + C.ico('plus', 15) + '<span>Input Aset</span></button>' : '') +
            '<button type="button" id="btnSyncNow" class="btn btn-outline btn-sm" title="Sinkronkan Data Terbaru">' + C.ico('sync', 15) + '</button>' +
            '<div class="user-chip">' +
              '<div style="text-align:right;line-height:1.2;">' +
                '<div style="font-weight:700;font-size:12.5px;">' + esc(me.nama || 'Pengguna') + '</div>' +
                '<div style="font-size:11px;color:var(--text-muted);">' + esc(roleLabel) + '</div>' +
              '</div>' +
              '<div class="user-avatar">' + esc((me.nama || 'U').charAt(0).toUpperCase()) + '</div>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<main class="content">' + bodyHtml + '</main>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 3. DASHBOARD PEMANTAUAN & EKSEKUTIF ----------------
  function renderDashboard(state) {
    const boot = state.boot || {};
    const allAssets = boot.assets || [];
    const opds = boot.opds || [];
    const fOpd = state.dashOpd || '';
    const fKib = state.dashKib || '';

    const filtered = allAssets.filter(function (a) {
      if (fOpd && a.OpdID !== fOpd) return false;
      if (fKib && a.GolonganKIB !== fKib) return false;
      return true;
    });
    const sum = C.SimDB.summary(filtered);
    const total = Math.max(1, sum.totalItem);
    const pctBaik = Math.round((sum.kondisi.baik / total) * 100);
    const pctKurang = Math.round((sum.kondisi.kurangBaik / total) * 100);
    const pctRusak = Math.max(0, 100 - pctBaik - pctKurang);

    // SVG Donut Chart
    const r = 52;
    const circ = 2 * Math.PI * r;
    const lenBaik = (sum.kondisi.baik / total) * circ;
    const lenKurang = (sum.kondisi.kurangBaik / total) * circ;
    const lenRusak = (sum.kondisi.rusakBerat / total) * circ;

    const kibOrder = ['KIB A', 'KIB B', 'KIB C', 'KIB D', 'KIB E', 'KIB F'];
    const maxKibVal = Math.max(1, Math.max.apply(null, kibOrder.map(function (k) { return (sum.byKib[k] && sum.byKib[k].nilai) || 0; })));

    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Dashboard Pemantauan Real-Time • Kab. Teluk Wondama</div>' +
        '<h1 class="page-title">Ikhtisar Tata Kelola Barang Milik Daerah (BMD)</h1>' +
        '<p class="page-sub">Ringkasan inventarisasi, rasio validasi BPKAD, sebaran kondisi fisik, dan indikator aset bermasalah.</p>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<select id="dashOpdFilter" class="select" style="width:auto;min-width:200px;">' +
          '<option value="">Semua OPD (' + opds.length + ')</option>' +
          opds.map(function (o) { return '<option value="' + esc(o.OpdID) + '" ' + (fOpd === o.OpdID ? 'selected' : '') + '>' + esc(o.Singkatan || o.NamaOPD) + '</option>'; }).join('') +
        '</select>' +
        '<select id="dashKibFilter" class="select" style="width:auto;">' +
          '<option value="">Semua KIB (A–F)</option>' +
          kibOrder.map(function (k) { return '<option value="' + k + '" ' + (fKib === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') +
        '</select>' +
        '<button type="button" class="btn btn-primary" data-nav="laporan">' + C.ico('download', 16) + ' Ekspor Laporan</button>' +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid-5">' +
      '<div class="kpi-card grad-blue">' +
        '<div class="kpi-top"><div class="kpi-ico-circle">' + C.ico('box', 22) + '</div><span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">KIB A–F</span></div>' +
        '<div class="kpi-label">Total Item Aset</div>' +
        '<div class="kpi-val tabular">' + sum.totalItem.toLocaleString('id-ID') + '</div>' +
        '<div class="kpi-foot"><span>Terdaftar di sistem</span><span>' + sum.opdStats.length + ' OPD</span></div>' +
      '</div>' +
      '<div class="kpi-card grad-teal">' +
        '<div class="kpi-top"><div class="kpi-ico-circle">' + C.ico('db', 22) + '</div><span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">Perolehan</span></div>' +
        '<div class="kpi-label">Total Nilai Perolehan</div>' +
        '<div class="kpi-val tabular">' + C.rpShort(sum.totalNilai) + '</div>' +
        '<div class="kpi-foot"><span>Nilai Buku</span><span>' + C.rpShort(sum.totalBuku) + '</span></div>' +
      '</div>' +
      '<div class="kpi-card grad-green">' +
        '<div class="kpi-top"><div class="kpi-ico-circle">' + C.ico('lock', 22) + '</div><span class="badge badge-gold">Tertib BMD</span></div>' +
        '<div class="kpi-label">Rasio Tervalidasi</div>' +
        '<div class="kpi-val tabular">' + String(sum.rasioValidasi).replace('.', ',') + '%</div>' +
        '<div class="kpi-foot"><span>' + sum.status.tervalidasi + ' Aset Terkunci</span><span>Valid BPKAD</span></div>' +
      '</div>' +
      '<div class="kpi-card grad-amber">' +
        '<div class="kpi-top"><div class="kpi-ico-circle">' + C.ico('clock', 22) + '</div><span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">Antrean</span></div>' +
        '<div class="kpi-label">Menunggu Verifikasi</div>' +
        '<div class="kpi-val tabular">' + sum.status.menunggu + '</div>' +
        '<div class="kpi-foot"><span>Draf: ' + sum.status.draft + '</span><span>SLA 14 Hari</span></div>' +
      '</div>' +
      '<div class="kpi-card grad-red">' +
        '<div class="kpi-top"><div class="kpi-ico-circle">' + C.ico('alert', 22) + '</div><span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">Tindak Lanjut</span></div>' +
        '<div class="kpi-label">Perlu Perbaikan / Masalah</div>' +
        '<div class="kpi-val tabular">' + sum.status.perbaikan + ' / ' + sum.bermasalah + '</div>' +
        '<div class="kpi-foot"><span>Revisi BPKAD</span><span>Dok/Foto Kurang</span></div>' +
      '</div>' +
    '</div>' +

    '<div class="grid-12">' +
      '<div class="card col-4">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
          '<div><h3 style="margin:0;font-size:15.5px;font-weight:700;">Sebaran Kondisi Fisik</h3><div style="font-size:12px;color:var(--text-muted);">Hasil pencocokan lapangan</div></div>' +
          '<span class="badge badge-info">' + sum.totalItem + ' Item</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;">' +
          '<svg width="140" height="140" viewBox="0 0 140 140">' +
            '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#e5e7eb" stroke-width="18"/>' +
            '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#16a34a" stroke-width="18" stroke-dasharray="' + lenBaik + ' ' + circ + '" transform="rotate(-90 70 70)"/>' +
            '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#f59e0b" stroke-width="18" stroke-dasharray="' + lenKurang + ' ' + circ + '" stroke-dashoffset="-' + lenBaik + '" transform="rotate(-90 70 70)"/>' +
            '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#dc2626" stroke-width="18" stroke-dasharray="' + lenRusak + ' ' + circ + '" stroke-dashoffset="-' + (lenBaik + lenKurang) + '" transform="rotate(-90 70 70)"/>' +
            '<text x="70" y="66" text-anchor="middle" font-size="20" font-weight="800" fill="#0b1f44">' + pctBaik + '%</text>' +
            '<text x="70" y="84" text-anchor="middle" font-size="11" font-weight="600" fill="#6b7280">Kondisi Baik</text>' +
          '</svg>' +
          '<div style="flex:1;display:flex;flex-direction:column;gap:8px;font-size:13px;">' +
            '<div style="display:flex;justify-content:space-between;"><span><span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:#16a34a;margin-right:6px;"></span>Baik</span><strong class="tabular">' + sum.kondisi.baik + ' (' + pctBaik + '%)</strong></div>' +
            '<div style="display:flex;justify-content:space-between;"><span><span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:#f59e0b;margin-right:6px;"></span>Kurang Baik</span><strong class="tabular">' + sum.kondisi.kurangBaik + ' (' + pctKurang + '%)</strong></div>' +
            '<div style="display:flex;justify-content:space-between;"><span><span style="display:inline-block;width:10px;height:10px;border-radius:99px;background:#dc2626;margin-right:6px;"></span>Rusak Berat</span><strong class="tabular">' + sum.kondisi.rusakBerat + ' (' + pctRusak + '%)</strong></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card col-8">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<div><h3 style="margin:0;font-size:15.5px;font-weight:700;">Nilai Aset per Golongan KIB A–F</h3><div style="font-size:12px;color:var(--text-muted);">Standar Kodefikasi Permendagri No. 7 Tahun 2024</div></div>' +
          '<span class="badge badge-info">Audited BPKAD 2026</span>' +
        '</div>' +
        '<div class="vbar-grid">' +
          kibOrder.map(function (k, idx) {
            const info = sum.byKib[k] || { count: 0, nilai: 0 };
            const hPct = info.nilai ? Math.max(10, Math.round((info.nilai / maxKibVal) * 100)) : 4;
            const grads = [
              'linear-gradient(180deg,#3b82f6,#1d4ed8)',
              'linear-gradient(180deg,#10b981,#047857)',
              'linear-gradient(180deg,#8b5cf6,#6d28d9)',
              'linear-gradient(180deg,#f59e0b,#d97706)',
              'linear-gradient(180deg,#06b6d4,#0e7490)',
              'linear-gradient(180deg,#64748b,#334155)'
            ];
            return '<div class="vbar-col">' +
              '<div style="font-size:10.5px;font-weight:700;color:var(--navy);margin-bottom:4px;white-space:nowrap;" class="tabular">' + C.rpShort(info.nilai).replace('Rp ', '') + '</div>' +
              '<div class="vbar-fill" style="height:' + hPct + '%;background:' + grads[idx % grads.length] + ';opacity:' + (info.nilai ? '1' : '0.25') + ';" title="' + k + ': ' + C.rp(info.nilai) + ' (' + info.count + ' item)"></div>' +
              '<div style="font-size:11.5px;font-weight:700;margin-top:6px;">' + k + '</div>' +
              '<div style="font-size:10.5px;color:var(--text-muted);">' + info.count + ' item</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="grid-12">' +
      '<div class="card card-flush col-8">' +
        '<div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">' +
          '<div><h3 style="margin:0;font-size:15.5px;font-weight:700;">Progres Pemutakhiran &amp; Kepatuhan Lintas OPD</h3><div style="font-size:12px;color:var(--text-muted);">Klik baris OPD untuk menyaring daftar aset terkait</div></div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>Perangkat Daerah (OPD)</th><th class="num-col">Item</th><th class="num-col">Total Nilai</th><th class="num-col">Valid</th><th class="num-col">Tunggu</th><th class="num-col">Revisi</th><th class="num-col">Rasio Tertib</th></tr></thead><tbody>' +
          (sum.opdStats.length ? sum.opdStats.map(function (o, idx) {
            return '<tr style="cursor:pointer;" data-action="filter-opd-jump" data-opd="' + esc(o.opdId) + '">' +
              '<td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td>' +
              '<td><strong>' + esc(o.nama) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">' + esc(o.namaLengkap) + '</div></td>' +
              '<td class="tabular num-col">' + o.count + '</td>' +
              '<td class="tabular num-col"><strong>' + C.rp(o.nilai) + '</strong></td>' +
              '<td class="num-col"><span class="badge badge-valid">' + o.valid + '</span></td>' +
              '<td class="num-col"><span class="badge badge-wait">' + o.menunggu + '</span></td>' +
              '<td class="num-col"><span class="badge badge-fix">' + o.perbaikan + '</span></td>' +
              '<td class="tabular num-col"><strong>' + o.rasioValid + '%</strong></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:24px;">Belum ada data aset.</td></tr>') +
          '</tbody>' +
          (sum.opdStats.length
            ? '<tfoot><tr><td colspan="2" style="text-align:right;">JUMLAH TOTAL</td><td class="num-col">' + sum.totalItem + '</td><td class="num-col">' + C.rp(sum.totalNilai) + '</td><td class="num-col">' + sum.status.tervalidasi + '</td><td class="num-col">' + sum.status.menunggu + '</td><td class="num-col">' + sum.status.perbaikan + '</td><td class="num-col">' + sum.rasioValidasi + '%</td></tr></tfoot>'
            : '') +
          '</table>' +
        '</div>' +
      '</div>' +
      '<div class="card col-4" style="display:flex;flex-direction:column;gap:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:15.5px;font-weight:700;">Peringatan Dini Aset</h3><span class="badge badge-fix">Atensi</span></div>' +
        '<div style="padding:10px 12px;border-radius:10px;background:#fef2f2;display:flex;justify-content:space-between;align-items:center;"><div><strong style="font-size:12.5px;">Dokumen / Foto Kurang</strong><div style="font-size:11px;color:var(--text-muted);">Perlu kelengkapan BAST/Foto</div></div><strong class="tabular" style="color:var(--danger);font-size:16px;">' + sum.bermasalah + '</strong></div>' +
        '<div style="padding:10px 12px;border-radius:10px;background:#fffbeb;display:flex;justify-content:space-between;align-items:center;"><div><strong style="font-size:12.5px;">Rusak Berat / Kurang Baik</strong><div style="font-size:11px;color:var(--text-muted);">Perlu pemeliharaan/penghapusan</div></div><strong class="tabular" style="color:var(--warning);font-size:16px;">' + (sum.kondisi.kurangBaik + sum.kondisi.rusakBerat) + '</strong></div>' +
        '<div style="padding:10px 12px;border-radius:10px;background:#eef2ff;display:flex;justify-content:space-between;align-items:center;"><div><strong style="font-size:12.5px;">Label QR Terpasang</strong><div style="font-size:11px;color:var(--text-muted);">Kode QR HMAC aktif</div></div><strong class="tabular" style="color:var(--primary);font-size:16px;">' + sum.totalItem + '</strong></div>' +
        '<button type="button" class="btn btn-navy" style="margin-top:auto;" data-nav="aset">Tinjau Daftar Aset &rarr;</button>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 4. DAFTAR ASET BMD (7 FILTER + DETAIL + EKSPOR) ----------------
  function filterAssets(state) {
    const assets = (state.boot && state.boot.assets) || [];
    const f = state.filters;
    const q = String(f.q || '').trim().toLowerCase();
    return assets.filter(function (a) {
      if (f.kib && a.GolonganKIB !== f.kib) return false;
      if (f.opd && a.OpdID !== f.opd) return false;
      if (f.kondisi && a.Kondisi !== f.kondisi) return false;
      if (f.status && a.StatusValidasi !== f.status) return false;
      if (f.penggunaan && a.StatusPenggunaan !== f.penggunaan) return false;
      if (f.tahun && String(a.TahunPerolehan) !== String(f.tahun)) return false;
      if (q) {
        const hay = (a.KodeBarang + ' ' + a.NoRegistrasi + ' ' + a.NamaBarang + ' ' + a.MerkTipe + ' ' + a.NamaPengguna + ' ' + a.NipPengguna + ' ' + a.Ruangan).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderAsetList(state) {
    const boot = state.boot || {};
    const opds = boot.opds || [];
    const opdMap = {}; opds.forEach(function (o) { opdMap[o.OpdID] = o; });
    const list = filterAssets(state);
    const sum = C.SimDB.summary(list);
    const f = state.filters;
    const isLead = C.Sesi.me && C.Sesi.me.role === 'pimpinan';
    const years = Array.from(new Set((boot.assets || []).map(function (a) { return String(a.TahunPerolehan); }).filter(Boolean))).sort().reverse();
    const selectedIds = state.selectedAsetIds || [];

    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Modul Inventarisasi BMD • KIB A–F &amp; Aset Lainnya</div>' +
        '<h1 class="page-title">Daftar Aset Barang Milik Daerah</h1>' +
        '<p class="page-sub">Menampilkan <strong>' + list.length + '</strong> aset terfilter secara instan (0ms client-side cache).</p>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-outline" id="btnExportCsv">' + C.ico('download', 16) + ' Ekspor CSV</button>' +
        '<button type="button" class="btn btn-outline" id="btnExportXlsx">' + C.ico('file', 16) + ' Ekspor Excel</button>' +
        (!isLead ? '<button type="button" class="btn btn-soft" data-nav="impor">' + C.ico('upload', 16) + ' Impor Massal</button>' : '') +
        (!isLead ? '<button type="button" class="btn btn-primary" data-nav="input">' + C.ico('plus', 16) + ' Tambah Aset</button>' : '') +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid-4">' +
      '<div class="kpi-card grad-blue"><div class="kpi-label">Total Nilai Terfilter</div><div class="kpi-val tabular">' + C.rpShort(sum.totalNilai) + '</div><div class="kpi-foot"><span>' + list.length + ' Item Aset</span><span>KIB A–F</span></div></div>' +
      '<div class="kpi-card neutral"><div class="kpi-label">Tervalidasi &amp; Terkunci</div><div class="kpi-val tabular" style="color:var(--navy);">' + sum.status.tervalidasi + '</div><div class="kpi-foot"><span>' + sum.rasioValidasi + '% tertib</span><span>Locked</span></div></div>' +
      '<div class="kpi-card neutral"><div class="kpi-label">Menunggu Verifikasi</div><div class="kpi-val tabular" style="color:var(--warning);">' + sum.status.menunggu + '</div><div class="kpi-foot"><span>Antrean BPKAD</span><span>Draf: ' + sum.status.draft + '</span></div></div>' +
      '<div class="kpi-card neutral"><div class="kpi-label">Perlu Koreksi / Revisi</div><div class="kpi-val tabular" style="color:var(--danger);">' + sum.status.perbaikan + '</div><div class="kpi-foot"><span>Catatan BPKAD</span><span>Segera revisi</span></div></div>' +
    '</div>' +

    '<div class="card">' +
      '<div class="grid-3" style="margin-bottom:12px;">' +
        '<div class="field"><label>Pencarian Cepat (Kode / Register / Nama / NIP)</label><input id="asetSearchInput" class="input" type="text" placeholder="Ketik kata kunci..." value="' + esc(f.q || '') + '"></div>' +
        '<div class="field"><label>Golongan KIB</label><select class="select" data-filter="kib">' +
          '<option value="">Semua KIB (A–F)</option>' +
          ['KIB A', 'KIB B', 'KIB C', 'KIB D', 'KIB E', 'KIB F', 'Aset Lainnya'].map(function (k) { return '<option value="' + k + '" ' + (f.kib === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Perangkat Daerah (OPD)</label><select class="select" data-filter="opd">' +
          '<option value="">Semua OPD</option>' +
          opds.map(function (o) { return '<option value="' + esc(o.OpdID) + '" ' + (f.opd === o.OpdID ? 'selected' : '') + '>' + esc(o.Singkatan || o.NamaOPD) + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="grid-3">' +
        '<div class="field"><label>Status Validasi</label><select class="select" data-filter="status">' +
          '<option value="">Semua Status</option>' +
          ['Draft', 'Menunggu Verifikasi', 'Perlu Perbaikan', 'Tervalidasi'].map(function (s) { return '<option value="' + s + '" ' + (f.status === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Kondisi Fisik</label><select class="select" data-filter="kondisi">' +
          '<option value="">Semua Kondisi</option>' +
          ['Baik', 'Kurang Baik', 'Rusak Berat'].map(function (k) { return '<option value="' + k + '" ' + (f.kondisi === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Tahun Perolehan</label><select class="select" data-filter="tahun">' +
          '<option value="">Semua Tahun</option>' +
          years.map(function (y) { return '<option value="' + y + '" ' + (f.tahun === y ? 'selected' : '') + '>' + y + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
    '</div>' +

    (selectedIds.length
      ? '<div class="bulk-bar">' +
          '<div><strong>' + selectedIds.length + ' aset terpilih</strong> — Pilih tindakan massal:</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-sm btn-primary" data-nav="label-qr">' + C.ico('qr', 14) + ' Cetak Label QR</button>' +
            (!isLead ? '<button type="button" class="btn btn-sm btn-success" id="btnBulkSubmit">' + C.ico('checkCircle', 14) + ' Ajukan Verifikasi Massal</button>' : '') +
            '<button type="button" class="btn btn-sm btn-outline" id="btnBulkClear" style="color:#fff;background:transparent;border-color:rgba(255,255,255,0.3);">Batal Pilih</button>' +
          '</div>' +
        '</div>'
      : '') +

    '<div class="card card-flush">' +
      '<div class="table-wrap">' +
        '<table class="data-table"><thead><tr>' +
          '<th style="width:36px;"><input type="checkbox" id="chkSelectAllAset"></th><th style="width:44px;text-align:center;">No</th><th>Kode / Register</th><th>Foto &amp; Nama Barang</th><th>OPD &amp; Ruangan</th><th class="num-col">Nilai Perolehan</th><th>Kondisi</th><th>Status Validasi</th><th>Aksi</th>' +
        '</tr></thead><tbody>' +
        (list.length ? list.map(function (a, idx) {
          const opd = opdMap[a.OpdID];
          const locked = a.Terkunci === 'YA' || a.StatusValidasi === 'Tervalidasi';
          const photo = C.assetPhoto(a);
          const isChecked = selectedIds.indexOf(a.AsetID) > -1;
          return '<tr>' +
            '<td><input type="checkbox" class="chk-aset-row" value="' + esc(a.AsetID) + '" ' + (isChecked ? 'checked' : '') + '></td>' +
            '<td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td>' +
            '<td><div class="mono" style="font-weight:700;font-size:12px;">' + esc(a.KodeBarang) + '</div><div class="mono" style="font-size:11px;color:var(--text-muted);">' + esc(a.NoRegistrasi) + '</div><span class="badge badge-info" style="margin-top:4px;">' + esc(a.GolonganKIB) + '</span></td>' +
            '<td><div style="display:flex;gap:10px;align-items:center;">' +
              (photo ? '<img src="' + esc(photo) + '" alt="' + esc(a.NamaBarang) + '" class="thumb-sm" style="cursor:pointer;" data-action="detail-aset" data-id="' + esc(a.AsetID) + '">' : '<div class="thumb-sm" style="display:flex;align-items:center;justify-content:center;color:var(--text-muted);">' + C.ico('box', 18) + '</div>') +
              '<div><strong>' + esc(a.NamaBarang) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc(a.MerkTipe || '-') + ' • Thn ' + esc(a.TahunPerolehan) + '</div><div style="font-size:11.5px;color:var(--primary);">Pemegang: ' + esc(a.NamaPengguna || '-') + '</div></div>' +
            '</div></td>' +
            '<td><strong>' + esc(opd ? opd.Singkatan : a.OpdID) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc(a.UnitKerja || '') + ' — ' + esc(a.Ruangan || '-') + '</div></td>' +
            '<td class="tabular num-col"><strong>' + C.rp(a.NilaiPerolehan) + '</strong><div style="font-size:11px;color:var(--text-muted);">Buku: ' + C.rpShort(a.NilaiBuku) + '</div></td>' +
            '<td><span class="badge ' + (a.Kondisi === 'Baik' ? 'badge-valid' : a.Kondisi === 'Kurang Baik' ? 'badge-wait' : 'badge-fix') + '">' + esc(a.Kondisi) + '</span></td>' +
            '<td>' + C.statusBadge(a.StatusValidasi) + (a.CatatanVerifikator && a.StatusValidasi === 'Perlu Perbaikan' ? '<div style="font-size:11px;color:var(--danger);margin-top:3px;max-width:190px;">' + esc(a.CatatanVerifikator) + '</div>' : '') + '</td>' +
            '<td><div style="display:flex;gap:5px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm btn-outline" data-action="detail-aset" data-id="' + esc(a.AsetID) + '" title="Detail, Foto & QR">' + C.ico('eye', 14) + '</button>' +
              '<button type="button" class="btn btn-sm btn-outline" data-action="open-tanda-terima" data-id="' + esc(a.AsetID) + '" title="Tanda Terima A4">' + C.ico('print', 14) + '</button>' +
              (!isLead && !locked ? '<button type="button" class="btn btn-sm btn-soft" data-action="edit-aset" data-id="' + esc(a.AsetID) + '">Edit</button>' : '') +
              (!isLead && locked ? '<button type="button" class="btn btn-sm btn-outline" data-action="propose-change" data-id="' + esc(a.AsetID) + '" title="Ajukan Mutasi/Perubahan">Usul Ubah</button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--text-muted);">Tidak ada data aset yang cocok dengan filter.</td></tr>') +
        '</tbody>' +
        (list.length
          ? (function () {
              const totPer = list.reduce(function (s, a) { return s + Number(a.NilaiPerolehan || 0); }, 0);
              const totBuku = list.reduce(function (s, a) { return s + Number(a.NilaiBuku || 0); }, 0);
              return '<tfoot><tr><td colspan="5" style="text-align:right;">JUMLAH (' + list.length + ' aset)</td><td class="num-col"><div>' + C.rp(totPer) + '</div><div style="font-size:11px;font-weight:600;color:var(--text-muted);">Buku: ' + C.rp(totBuku) + '</div></td><td colspan="3"></td></tr></tfoot>';
            })()
          : '') +
        '</table>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 5. FORMULIR INPUT ASET 5 TAHAP (STEPPED WIZARD) ----------------
  function renderInputWizard(state) {
    const d = state.draftAsset || {};
    const step = state.wizardStep || 1;
    const boot = state.boot || {};
    const opds = boot.opds || [];
    const kodes = boot.kodefikasi || [];
    const me = C.Sesi.me || {};
    const isOp = me.role === 'operator';
    const steps = [
      { n: 1, title: 'Identitas & Kodefikasi' },
      { n: 2, title: 'Spesifikasi Fisik' },
      { n: 3, title: 'Perolehan & Nilai' },
      { n: 4, title: 'Lokasi & Pengguna' },
      { n: 5, title: 'Kondisi & Lampiran' }
    ];

    let stepHtml = '';
    if (step === 1) {
      stepHtml = '<div class="grid-2">' +
        '<div class="field"><label>Pilih Referensi Kodefikasi Permendagri</label>' +
          '<select id="wizPickKode" class="select">' +
            '<option value="">-- Pilih dari Master Kodefikasi --</option>' +
            kodes.map(function (k) { return '<option value="' + esc(k.KodeBarang) + '" ' + (d.KodeBarang === k.KodeBarang ? 'selected' : '') + '>' + esc(k.KodeBarang + ' — ' + k.Uraian + ' (' + k.GolonganKIB + ')') + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div class="field"><label>Golongan KIB *</label><select class="select" data-wiz="GolonganKIB">' +
          ['KIB A', 'KIB B', 'KIB C', 'KIB D', 'KIB E', 'KIB F', 'Aset Lainnya'].map(function (g) { return '<option value="' + g + '" ' + ((d.GolonganKIB || 'KIB B') === g ? 'selected' : '') + '>' + g + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Kode Barang Permendagri *</label><input class="input mono" data-wiz="KodeBarang" value="' + esc(d.KodeBarang || '') + '" placeholder="cth. 1.3.2.02.01.002" required></div>' +
        '<div class="field"><label>Nomor Register (Otomatis bila kosong)</label><input class="input mono" data-wiz="NoRegistrasi" value="' + esc(d.NoRegistrasi || '') + '" placeholder="cth. 2026-KIBB-00001"></div>' +
        '<div class="field col-12" style="grid-column:span 2;"><label>Nama / Jenis Barang *</label><input class="input" data-wiz="NamaBarang" value="' + esc(d.NamaBarang || '') + '" placeholder="cth. Kendaraan Bermotor Penumpang / Laptop Dinas" required></div>' +
      '</div>';
    } else if (step === 2) {
      stepHtml = '<div class="grid-2">' +
        '<div class="field"><label>Merk / Tipe / Konstruksi</label><input class="input" data-wiz="MerkTipe" value="' + esc(d.MerkTipe || '') + '" placeholder="cth. Toyota Hilux 2.4 V AT / Beton Bertulang"></div>' +
        '<div class="field"><label>Ukuran / CC / Luas</label><input class="input" data-wiz="UkuranCC" value="' + esc(d.UkuranCC || '') + '" placeholder="cth. 2393 cc / 144 m2"></div>' +
        '<div class="field"><label>Bahan</label><input class="input" data-wiz="Bahan" value="' + esc(d.Bahan || '') + '" placeholder="cth. Baja / Beton / Elektronik"></div>' +
        '<div class="field"><label>No. Seri / Rangka / Mesin / Sertifikat / IMB</label><input class="input mono" data-wiz="NoSeriIdentitas" value="' + esc(d.NoSeriIdentitas || '') + '" placeholder="cth. MHF21K... / PB 1024 WX / SHP No..."></div>' +
      '</div>';
    } else if (step === 3) {
      stepHtml = '<div class="grid-2">' +
        '<div class="field"><label>Tahun Perolehan *</label><input class="input" type="number" data-wiz="TahunPerolehan" value="' + esc(d.TahunPerolehan || new Date().getFullYear()) + '"></div>' +
        '<div class="field"><label>Asal-Usul Perolehan</label><select class="select" data-wiz="AsalUsul">' +
          ['APBD', 'Hibah', 'Perolehan Lainnya yang Sah'].map(function (a) { return '<option value="' + a + '" ' + ((d.AsalUsul || 'APBD') === a ? 'selected' : '') + '>' + a + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Nilai Perolehan (Rp) *</label><input class="input tabular" type="number" data-wiz="NilaiPerolehan" value="' + esc(d.NilaiPerolehan || 0) + '"></div>' +
        '<div class="field"><label>Nilai Buku (Rp)</label><input class="input tabular" type="number" data-wiz="NilaiBuku" value="' + esc(d.NilaiBuku !== undefined ? d.NilaiBuku : (d.NilaiPerolehan || 0)) + '"></div>' +
      '</div>';
    } else if (step === 4) {
      stepHtml = '<div class="grid-2">' +
        '<div class="field"><label>Perangkat Daerah (OPD)</label><select class="select" data-wiz="OpdID" ' + (isOp ? 'disabled' : '') + '>' +
          opds.map(function (o) { const sel = (d.OpdID || me.opdId || 'OPD-01') === o.OpdID; return '<option value="' + esc(o.OpdID) + '" ' + (sel ? 'selected' : '') + '>' + esc(o.NamaOPD) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Unit Kerja / Sub-Unit</label><input class="input" data-wiz="UnitKerja" value="' + esc(d.UnitKerja || '') + '" placeholder="cth. Sekretariat Dinas / SMPN 1 Wasior"></div>' +
        '<div class="field"><label>Ruangan / Titik Penempatan</label><input class="input" data-wiz="Ruangan" value="' + esc(d.Ruangan || '') + '" placeholder="cth. Ruang Bendahara / Pool Garasi"></div>' +
        '<div class="field"><label>Titik Koordinat GPS (Opsional)</label><div style="display:flex;gap:6px;"><input class="input mono" id="wizGpsInput" data-wiz="KoordinatGPS" value="' + esc(d.KoordinatGPS || '') + '" placeholder="-2.7481, 134.5029"><button type="button" class="btn btn-soft" id="btnWizGps">' + C.ico('pin', 16) + ' Ambil GPS</button></div></div>' +
        '<div class="field"><label>Nama Pengguna / Penanggung Jawab Barang</label><input class="input" data-wiz="NamaPengguna" value="' + esc(d.NamaPengguna || '') + '"></div>' +
        '<div class="field"><label>NIP Pemegang Barang</label><input class="input mono" data-wiz="NipPengguna" value="' + esc(d.NipPengguna || '') + '"></div>' +
        '<div class="field"><label>Jabatan Pemegang</label><input class="input" data-wiz="JabatanPengguna" value="' + esc(d.JabatanPengguna || '') + '"></div>' +
        '<div class="field"><label>Dokumen Dasar Penggunaan (BAST / SK)</label><input class="input" data-wiz="DasarPenggunaan" value="' + esc(d.DasarPenggunaan || '') + '" placeholder="cth. BAST No. 028/2026"></div>' +
      '</div>';
    } else {
      const cond = d.Kondisi || 'Baik';
      const fotoPreview = C.assetPhoto(d) || 'assets/samples/hilux-depan.jpg';
      const verifyPreviewUrl = (location.origin + location.pathname) + '#/verify?kode=' + encodeURIComponent(d.KodeQR || d.AsetID || 'WND-DRAFT');
      stepHtml = '<div class="grid-12">' +
        '<div class="col-8" style="display:flex;flex-direction:column;gap:14px;">' +
          '<div>' +
            '<div style="font-weight:700;margin-bottom:8px;">Penetapan Kondisi Fisik Barang Milik Daerah *</div>' +
            '<div class="cond-grid">' +
              '<button type="button" class="cond-card ' + (cond === 'Baik' ? 'active' : '') + '" data-wiz-cond="Baik"><span class="badge badge-valid" style="margin-bottom:6px;">Siap Operasional</span><div style="font-weight:800;">BAIK (B)</div><div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">Fungsi normal 100%, terawat rutin, tanpa kerusakan struktural.</div></button>' +
              '<button type="button" class="cond-card warn ' + (cond === 'Kurang Baik' ? 'active' : '') + '" data-wiz-cond="Kurang Baik"><span class="badge badge-wait" style="margin-bottom:6px;">Perlu Servis</span><div style="font-weight:800;">KURANG BAIK (KB)</div><div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">Dapat digunakan namun memerlukan perbaikan minor/berkala.</div></button>' +
              '<button type="button" class="cond-card err ' + (cond === 'Rusak Berat' ? 'active' : '') + '" data-wiz-cond="Rusak Berat"><span class="badge badge-fix" style="margin-bottom:6px;">Usulan Afkir</span><div style="font-weight:800;">RUSAK BERAT (RB)</div><div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">Tidak dapat difungsikan secara ekonomis / rusak parah.</div></button>' +
            '</div>' +
            '<input type="hidden" data-wiz="Kondisi" value="' + esc(cond) + '">' +
          '</div>' +
          '<div class="field"><label>Status Penggunaan BMD *</label><select class="select" data-wiz="StatusPenggunaan">' +
            ['Digunakan Sendiri untuk Tugas & Fungsi', 'Dipinjampakaikan', 'Disewakan', 'Dalam Sengketa', 'Tidak Ditemukan', 'Usulan Penghapusan'].map(function (s) { return '<option value="' + s + '" ' + ((d.StatusPenggunaan || 'Digunakan Sendiri untuk Tugas & Fungsi') === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="photo-grid-4">' +
            '<div class="photo-slot">' +
              '<img src="' + esc(fotoPreview) + '" alt="Foto Utama Aset" class="photo-slot-img">' +
              '<div style="padding:10px;font-size:12px;"><strong>Foto Fisik Utama</strong><div style="color:var(--text-muted);font-size:11px;margin-bottom:6px;">' + (d.FotoURL ? 'Terlampir / Siap Verifikasi' : 'Contoh pratinjau (silakan unggah foto aset Anda)') + '</div><input type="file" id="wizFotoFile" accept="image/*" class="input" style="padding:4px;height:34px;font-size:11.5px;"><input class="input" style="margin-top:6px;height:34px;font-size:11.5px;" data-wiz="FotoURL" value="' + esc(d.FotoURL || '') + '" placeholder="URL foto Drive..."></div>' +
            '</div>' +
            '<div class="photo-slot">' +
              '<img src="assets/samples/hilux-belakang.jpg" alt="Contoh Tampak Belakang" class="photo-slot-img">' +
              '<div style="padding:10px;font-size:12px;"><strong>Dokumen Kepemilikan / BAST</strong><div style="color:var(--text-muted);font-size:11px;margin-bottom:6px;">SP2D / BAST / Sertifikat / BPKB (PDF/JPG)</div><input type="file" id="wizDocFile" accept=".pdf,image/*" class="input" style="padding:4px;height:34px;font-size:11.5px;"><input class="input" style="margin-top:6px;height:34px;font-size:11.5px;" data-wiz="DokumenURL" value="' + esc(d.DokumenURL || '') + '" placeholder="URL dokumen Drive..."></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="col-4" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div style="padding:14px;border-radius:12px;background:var(--surface-low);border:1px solid var(--border);">' +
            '<div style="font-weight:800;font-size:13.5px;margin-bottom:8px;">Kesiapan Verifikasi</div>' +
            '<div style="font-size:12px;display:flex;flex-direction:column;gap:6px;">' +
              '<div>' + (d.KodeBarang ? '✅' : '⏳') + ' Kodefikasi Permendagri 7/2024</div>' +
              '<div>' + (d.NilaiPerolehan ? '✅' : '⏳') + ' Nilai Perolehan (' + C.rp(d.NilaiPerolehan || 0) + ')</div>' +
              '<div>' + (d.NamaPengguna ? '✅' : '⏳') + ' Pemegang: ' + esc(d.NamaPengguna || 'Belum diisi') + '</div>' +
              '<div>' + (d.FotoURL ? '✅' : '📷') + ' Foto Fisik &amp; ' + (d.DokumenURL ? '✅' : '📄') + ' Dokumen BAST</div>' +
            '</div>' +
          '</div>' +
          '<div style="padding:14px;border-radius:12px;background:#fff;border:1px solid var(--border);text-align:center;">' +
            '<div style="font-weight:700;font-size:12.5px;margin-bottom:8px;">Pratinjau Stiker Label QR BMD</div>' +
            '<div style="display:inline-flex;gap:10px;align-items:center;border:1.5px dashed #94a3b8;padding:10px;border-radius:10px;text-align:left;">' +
              QR.svg(verifyPreviewUrl, 68) +
              '<div style="font-size:10.5px;"><div style="font-weight:800;color:var(--navy);">TELUK WONDAMA</div><div class="mono" style="color:var(--primary);font-weight:700;">' + esc(d.KodeBarang || '1.3.x.xx.xx') + '</div><div>' + esc(d.NamaBarang || 'Nama Barang') + '</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Formulir Bertahap 5 Langkah • Standar Permendagri 7/2024</div>' +
        '<h1 class="page-title">' + (d.AsetID ? ('Sunting Aset: ' + esc(d.NamaBarang)) : 'Pendaftaran & Registrasi Aset BMD Baru') + '</h1>' +
      '</div>' +
      '<button type="button" class="btn btn-outline" data-nav="aset">' + C.ico('back', 16) + ' Kembali ke Daftar</button>' +
    '</div>' +
    '<div class="card">' +
      '<div class="stepper" style="margin-bottom:20px;">' +
        steps.map(function (s) {
          const cls = s.n === step ? 'active' : (s.n < step ? 'done' : '');
          return '<button type="button" class="step-pill ' + cls + '" data-wiz-step="' + s.n + '">' +
            '<span class="step-num">' + (s.n < step ? C.ico('check', 14) : s.n) + '</span>' +
            '<div style="text-align:left;"><div style="font-size:10px;text-transform:uppercase;color:var(--text-muted);font-weight:700;">Tahap ' + s.n + '</div><div style="font-size:12.5px;font-weight:700;">' + esc(s.title) + '</div></div>' +
          '</button>';
        }).join('') +
      '</div>' +
      stepHtml +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:22px;padding-top:16px;border-top:1px solid var(--border);flex-wrap:wrap;gap:10px;">' +
        '<button type="button" class="btn btn-outline" id="btnWizPrev" ' + (step === 1 ? 'disabled' : '') + '>&larr; Sebelumnya</button>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-soft" id="btnWizSaveDraft">' + C.ico('file', 16) + ' Simpan Draf</button>' +
          (step < 5
            ? '<button type="button" class="btn btn-primary" id="btnWizNext">Lanjut Tahap ' + (step + 1) + ' &rarr;</button>'
            : '<button type="button" class="btn btn-success" id="btnWizSubmit">' + C.ico('checkCircle', 16) + ' Simpan &amp; Ajukan Verifikasi BPKAD</button>') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 6. IMPOR MASSAL EXCEL / CSV ----------------
  function renderImporMassal(state) {
    const preview = state.importPreview || [];
    const errors = state.importErrors || [];
    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Impor KIB Eksisting • Validasi Otomatis Sebelum Antrean</div>' +
        '<h1 class="page-title">Impor Massal Aset BMD (Excel .xlsx / CSV)</h1>' +
        '<p class="page-sub">Unduh templat resmi, isi data KIB, lalu unggah untuk validasi duplikasi &amp; format otomatis.</p>' +
      '</div>' +
      '<button type="button" class="btn btn-soft" id="btnDownloadTemplate">' + C.ico('download', 16) + ' Unduh Templat CSV Standar</button>' +
    '</div>' +
    '<div class="card">' +
      '<div class="grid-2">' +
        '<div class="field"><label>Pilih File Excel (.xlsx) atau CSV (.csv)</label><input type="file" id="importFileInput" accept=".csv,.xlsx,.xls" class="input" style="padding:6px;"></div>' +
        '<div class="field"><label>Status Masuk Setelah Impor</label><select id="importTargetStatus" class="select"><option value="0">Simpan sebagai Draft terlebih dahulu</option><option value="1">Langsung Ajukan ke Antrean Verifikasi BPKAD</option></select></div>' +
      '</div>' +
      (errors.length ? '<div style="margin-top:14px;padding:12px;border-radius:10px;background:#fee2e2;color:#991b1b;font-size:12.5px;"><strong>Peringatan Validasi (' + errors.length + ' baris):</strong><br>' + errors.slice(0, 6).map(esc).join('<br>') + '</div>' : '') +
      (preview.length
        ? '<div style="margin-top:16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '<strong>Pratinjau Data Valid: ' + preview.length + ' baris siap diimpor</strong>' +
              '<button type="button" class="btn btn-primary" id="btnRunImportBatch">' + C.ico('upload', 16) + ' Impor ' + preview.length + ' Baris ke Server</button>' +
            '</div>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>KodeBarang</th><th>Golongan</th><th>NoRegistrasi</th><th>NamaBarang</th><th>Tahun</th><th class="num-col">NilaiPerolehan</th><th>Kondisi</th></tr></thead><tbody>' +
              preview.slice(0, 15).map(function (r, idx) {
                return '<tr><td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td><td class="mono">' + esc(r.KodeBarang) + '</td><td>' + esc(r.GolonganKIB) + '</td><td class="mono">' + esc(r.NoRegistrasi) + '</td><td>' + esc(r.NamaBarang) + '</td><td>' + esc(r.TahunPerolehan) + '</td><td class="tabular num-col">' + C.rp(r.NilaiPerolehan) + '</td><td>' + esc(r.Kondisi) + '</td></tr>';
              }).join('') +
            '</tbody><tfoot><tr><td colspan="6" style="text-align:right;">JUMLAH TOTAL (' + preview.length + ' baris)</td><td class="num-col">' + C.rp(preview.reduce(function (s, r) { return s + Number(r.NilaiPerolehan || 0); }, 0)) + '</td><td></td></tr></tfoot></table></div>' +
          '</div>'
        : '<div style="margin-top:16px;padding:24px;text-align:center;border:1.5px dashed var(--border);border-radius:12px;color:var(--text-muted);">Belum ada berkas dipilih. Gunakan templat CSV standar dengan kolom: <code>KodeBarang, GolonganKIB, NoRegistrasi, NamaBarang, MerkTipe, TahunPerolehan, NilaiPerolehan, Ruangan, NamaPengguna, NipPengguna, Kondisi</code>.</div>') +
    '</div>';
  }

  // ---------------- 7. PENCOCOKAN FISIK & SCANNER QR LAPANGAN ----------------
  function renderCekLapangan(state) {
    const assets = (state.boot && state.boot.assets) || [];
    const selected = assets.find(function (a) { return a.AsetID === state.cekAsetId; }) || assets[0];

    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Pencocokan Fisik Lapangan • Mobile Adaptive &amp; Kamera QR</div>' +
        '<h1 class="page-title">Cek Fisik &amp; Pemindaian QR Aset</h1>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn btn-primary" id="btnStartQrCam">' + C.ico('scan', 16) + ' Buka Kamera Scan QR</button>' +
        '<button type="button" class="btn btn-outline hidden" id="btnStopQrCam">Tutup Kamera</button>' +
      '</div>' +
    '</div>' +
    '<div id="qrCamWrap" class="card hidden" style="text-align:center;">' +
      '<video id="qrVideo" style="width:100%;max-width:420px;border-radius:12px;background:#000;" playsinline muted></video>' +
      '<div style="font-size:12px;color:var(--text-muted);margin-top:8px;">Arahkan kamera ponsel/laptop ke stiker QR Code aset SI-MANTAP.</div>' +
    '</div>' +
    '<div class="grid-12">' +
      '<div class="card col-5">' +
        '<h3 style="margin:0 0 12px;font-size:15px;">Pilih Aset atau Scan Kode QR</h3>' +
        '<div class="field" style="margin-bottom:12px;"><label>Cari / Pilih Aset</label>' +
          '<select id="cekSelectAset" class="select">' +
            assets.map(function (a) { return '<option value="' + esc(a.AsetID) + '" ' + (selected && selected.AsetID === a.AsetID ? 'selected' : '') + '>' + esc(a.NoRegistrasi + ' — ' + a.NamaBarang) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        (selected
          ? '<div style="padding:14px;border-radius:12px;background:var(--surface-low);display:flex;gap:14px;align-items:center;">' +
              '<div style="background:#fff;padding:6px;border-radius:8px;border:1px solid var(--border);">' + QR.svg((location.origin + location.pathname) + '#/verify?kode=' + encodeURIComponent(selected.KodeQR || selected.AsetID) + '&sig=' + encodeURIComponent(selected.HmacQR || ''), 88) + '</div>' +
              '<div style="font-size:12.5px;">' +
                '<strong>' + esc(selected.NamaBarang) + '</strong><br>' +
                '<span class="mono">' + esc(selected.KodeBarang) + '</span><br>' +
                'Lokasi: ' + esc(selected.Ruangan || '-') + '<br>' +
                'Pemegang: ' + esc(selected.NamaPengguna || '-') + '<br>' +
                '<div style="margin-top:4px;">' + C.statusBadge(selected.StatusValidasi) + '</div>' +
              '</div>' +
            '</div>'
          : '') +
      '</div>' +
      '<div class="card col-7">' +
        '<h3 style="margin:0 0 14px;font-size:15px;">Checklist Pencocokan Fisik Lapangan</h3>' +
        (selected
          ? '<form id="formCekFisik" class="grid-2">' +
              '<input type="hidden" name="AsetID" value="' + esc(selected.AsetID) + '">' +
              '<div class="field"><label>Keberadaan Fisik</label><select class="select" name="KeberadaanFisik"><option>Ada</option><option>Tidak Ditemukan</option><option>Dipindahkan Sementara</option></select></div>' +
              '<div class="field"><label>Kesesuaian Lokasi Riil</label><select class="select" name="KesesuaianLokasi"><option>Sesuai</option><option>Berbeda Ruangan/Unit</option></select></div>' +
              '<div class="field"><label>Kesesuaian Pemegang/Pengguna</label><select class="select" name="KesesuaianPengguna"><option>Sesuai</option><option>Berbeda Pengguna</option></select></div>' +
              '<div class="field"><label>Kondisi Fisik Lapangan</label><select class="select" name="KondisiLapangan"><option ' + (selected.Kondisi === 'Baik' ? 'selected' : '') + '>Baik</option><option ' + (selected.Kondisi === 'Kurang Baik' ? 'selected' : '') + '>Kurang Baik</option><option ' + (selected.Kondisi === 'Rusak Berat' ? 'selected' : '') + '>Rusak Berat</option></select></div>' +
              '<div class="field"><label>Kelengkapan Dokumen</label><select class="select" name="KelengkapanDokumen"><option>Lengkap</option><option>Kurang Sebagian</option><option>Belum Ada Dokumen</option></select></div>' +
              '<div class="field"><label>Koordinat GPS Lapangan</label><div style="display:flex;gap:6px;"><input class="input mono" id="cekGpsInput" name="KoordinatGPS" value="' + esc(selected.KoordinatGPS || '') + '"><button type="button" class="btn btn-soft" id="btnCekGps">' + C.ico('pin', 15) + '</button></div></div>' +
              '<div class="field" style="grid-column:span 2;"><label>Foto Bukti Lapangan Terbaru (Opsional)</label><input type="file" id="cekFotoFile" accept="image/*" class="input" style="padding:6px;"><input type="hidden" id="cekFotoUrl" name="FotoBuktiURL"></div>' +
              '<div class="field" style="grid-column:span 2;"><label>Catatan Lapangan</label><textarea class="textarea" name="CatatanLapangan" placeholder="Catat temuan fisik, nomor seri riil, atau keterangan lain..."></textarea></div>' +
              '<div style="grid-column:span 2;display:flex;justify-content:flex-end;">' +
                '<button type="submit" class="btn btn-primary">' + C.ico('check', 16) + ' Simpan Hasil Cek Fisik</button>' +
              '</div>' +
            '</form>'
          : '<div style="color:var(--text-muted);">Belum ada aset tersedia.</div>') +
      '</div>' +
    '</div>';
  }

  // ---------------- 8. CETAK MASSAL LABEL STIKER QR CODE ----------------
  function renderLabelQr(state) {
    const boot = state.boot || {};
    const opds = boot.opds || [];
    const opdMap = {}; opds.forEach(function (o) { opdMap[o.OpdID] = o; });
    const list = filterAssets(state);

    return '<div class="page-header no-print">' +
      '<div>' +
        '<div class="eyebrow">Pelabelan Fisik BMD • QR Code Verifikasi HMAC</div>' +
        '<h1 class="page-title">Cetak Massal Label Stiker QR Code</h1>' +
        '<p class="page-sub">Stiker siap cetak (3 kolom per baris) untuk ditempel pada fisik Barang Milik Daerah.</p>' +
      '</div>' +
      '<button type="button" class="btn btn-primary" onclick="window.print()">' + C.ico('print', 16) + ' Cetak Stiker QR (Ctrl+P)</button>' +
    '</div>' +
    '<div class="card no-print" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">' +
      '<div class="field" style="min-width:200px;"><label>Filter OPD</label><select class="select" data-filter="opd"><option value="">Semua OPD</option>' + opds.map(function (o) { return '<option value="' + esc(o.OpdID) + '" ' + (state.filters.opd === o.OpdID ? 'selected' : '') + '>' + esc(o.Singkatan || o.NamaOPD) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="min-width:160px;"><label>Filter KIB</label><select class="select" data-filter="kib"><option value="">Semua KIB</option>' + ['KIB A', 'KIB B', 'KIB C', 'KIB D', 'KIB E', 'KIB F'].map(function (k) { return '<option value="' + k + '" ' + (state.filters.kib === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
      '<div style="font-size:12.5px;color:var(--text-muted);padding-bottom:8px;">Menampilkan <strong>' + list.length + '</strong> label stiker.</div>' +
    '</div>' +
    '<div class="qr-label-grid">' +
      list.map(function (a) {
        const opd = opdMap[a.OpdID];
        const verifyUrl = (location.origin + location.pathname) + '#/verify?kode=' + encodeURIComponent(a.KodeQR || a.AsetID) + '&sig=' + encodeURIComponent(a.HmacQR || '');
        return '<div class="qr-sticker">' +
          '<div style="flex-shrink:0;">' + QR.svg(verifyUrl, 86) + '</div>' +
          '<div style="min-width:0;font-size:11px;line-height:1.35;">' +
            '<div style="display:flex;align-items:center;gap:5px;margin-bottom:2px;">' +
              C.crestSvg(18) +
              '<div style="font-weight:800;color:var(--navy);font-size:9.5px;text-transform:uppercase;letter-spacing:0.04em;">PEMKAB TELUK WONDAMA</div>' +
            '</div>' +
            '<div style="font-weight:700;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(a.NamaBarang) + '</div>' +
            '<div class="mono" style="font-weight:700;color:var(--primary);">' + esc(a.KodeBarang) + '</div>' +
            '<div class="mono" style="color:var(--text-muted);">Reg: ' + esc(a.NoRegistrasi) + '</div>' +
            '<div>' + esc(opd ? opd.Singkatan : a.OpdID) + ' • Thn ' + esc(a.TahunPerolehan) + '</div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  // ---------------- 9. ANTREAN VERIFIKASI BPKAD & REVIEW SPLIT-SCREEN ----------------
  function renderAntrean(state) {
    const boot = state.boot || {};
    const assets = boot.assets || [];
    const usulan = boot.usulan || [];
    const opds = boot.opds || [];
    const opdMap = {}; opds.forEach(function (o) { opdMap[o.OpdID] = o; });
    const tab = state.antreanTab || 'baru';

    const baru = assets.filter(function (a) { return a.StatusValidasi === 'Menunggu Verifikasi'; });
    const perbaikan = assets.filter(function (a) { return a.StatusValidasi === 'Perlu Perbaikan'; });
    const valid = assets.filter(function (a) { return a.StatusValidasi === 'Tervalidasi'; });
    const usulWait = usulan.filter(function (u) { return u.StatusUsulan === 'Menunggu Persetujuan'; });

    const rows = tab === 'baru' ? baru : (tab === 'perbaikan' ? perbaikan : valid);

    return '<div class="page-header no-print">' +
      '<div>' +
        '<div class="eyebrow">BPKAD Bidang Pengelolaan BMD • Validasi &amp; Penguncian</div>' +
        '<h1 class="page-title">Antrean Verifikasi &amp; Validasi BMD</h1>' +
      '</div>' +
      '<button type="button" class="btn btn-outline" onclick="window.print()">' + C.ico('print', 16) + ' Cetak Berita Acara Antrean</button>' +
    '</div>' +
    '<div class="card card-flush">' +
      '<div style="padding:18px 20px 6px;">' +
        kopSuratHtml('BA-VLD/BPKAD/' + new Date().getFullYear(), 'BERITA ACARA VERIFIKASI BMD', 'Berita Acara Antrean Verifikasi &amp; Validasi BMD', 'Lampiran Pemeriksaan KIB A–F &amp; Usulan Mutasi • Kab. Teluk Wondama') +
      '</div>' +
      '<div style="padding:8px 16px 0;background:#f8fafc;" class="tabs no-print">' +
        '<button type="button" class="tab-btn ' + (tab === 'baru' ? 'active' : '') + '" data-antrean-tab="baru">Data Baru <span class="badge badge-wait">' + baru.length + '</span></button>' +
        '<button type="button" class="tab-btn ' + (tab === 'usulan' ? 'active' : '') + '" data-antrean-tab="usulan">Usulan Perubahan <span class="badge badge-info">' + usulWait.length + '</span></button>' +
        '<button type="button" class="tab-btn ' + (tab === 'perbaikan' ? 'active' : '') + '" data-antrean-tab="perbaikan">Perlu Perbaikan <span class="badge badge-fix">' + perbaikan.length + '</span></button>' +
        '<button type="button" class="tab-btn ' + (tab === 'valid' ? 'active' : '') + '" data-antrean-tab="valid">Tervalidasi &amp; Terkunci <span class="badge badge-valid">' + valid.length + '</span></button>' +
      '</div>' +
      (tab === 'usulan'
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>No. Tiket</th><th>Aset</th><th>Jenis Usulan &amp; Alasan</th><th>Perubahan Diajukan</th><th>Aksi BPKAD</th></tr></thead><tbody>' +
            (usulWait.length ? usulWait.map(function (u, idx) {
              const aset = assets.find(function (a) { return a.AsetID === u.AsetID; });
              return '<tr>' +
                '<td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td>' +
                '<td class="mono"><strong>' + esc(u.NoTiket) + '</strong><div style="font-size:11px;color:var(--text-muted);">' + C.fmtDate(u.DiajukanPada) + '</div></td>' +
                '<td><strong>' + esc(aset ? aset.NamaBarang : u.AsetID) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">' + esc(opdMap[u.OpdID] ? opdMap[u.OpdID].Singkatan : u.OpdID) + '</div></td>' +
                '<td><strong>' + esc(u.JenisUsulan) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc(u.Alasan) + '</div></td>' +
                '<td class="mono" style="font-size:11.5px;">' + esc(u.DataBaruJSON) + '</td>' +
                '<td><div style="display:flex;gap:6px;">' +
                  '<button type="button" class="btn btn-sm btn-success" data-action="decide-usulan" data-id="' + esc(u.UsulanID) + '" data-dec="SETUJUI">Setujui</button>' +
                  '<button type="button" class="btn btn-sm btn-danger" data-action="decide-usulan" data-id="' + esc(u.UsulanID) + '" data-dec="TOLAK">Tolak</button>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6" style="text-align:center;padding:26px;color:var(--text-muted);">Tidak ada usulan perubahan yang menunggu persetujuan.</td></tr>') +
          '</tbody></table></div>'
        : '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>Register &amp; Kode</th><th>Nama Aset</th><th>OPD</th><th class="num-col">Nilai</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            (rows.length ? rows.map(function (a, idx) {
              return '<tr>' +
                '<td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td>' +
                '<td class="mono"><strong>' + esc(a.NoRegistrasi) + '</strong><div style="font-size:11px;color:var(--text-muted);">' + esc(a.KodeBarang) + '</div></td>' +
                '<td><strong>' + esc(a.NamaBarang) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc(a.MerkTipe || '-') + '</div></td>' +
                '<td>' + esc(opdMap[a.OpdID] ? opdMap[a.OpdID].Singkatan : a.OpdID) + '</td>' +
                '<td class="tabular num-col">' + C.rp(a.NilaiPerolehan) + '</td>' +
                '<td>' + C.statusBadge(a.StatusValidasi) + '</td>' +
                '<td class="no-print"><button type="button" class="btn btn-sm btn-primary" data-action="open-review" data-id="' + esc(a.AsetID) + '">Periksa Berkas &rarr;</button></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="7" style="text-align:center;padding:26px;color:var(--text-muted);">Antrean pada tab ini kosong.</td></tr>') +
          '</tbody>' +
          (rows.length
            ? '<tfoot><tr><td colspan="4" style="text-align:right;">JUMLAH (' + rows.length + ' aset)</td><td class="num-col">' + C.rp(rows.reduce(function (s, a) { return s + Number(a.NilaiPerolehan || 0); }, 0)) + '</td><td colspan="2"></td></tr></tfoot>'
            : '') +
          '</table></div>') +
      '<div style="padding:0 20px 20px;">' + docSignatureHtml('Verifikator Teknis BMD', 'Kepala Bidang Pengelolaan BMD', (C.Sesi.me && C.Sesi.me.nama) || 'Tim Verifikasi BPKAD', new Date().toISOString()) + '</div>' +
    '</div>';
  }

  function renderReview(state) {
    const assets = (state.boot && state.boot.assets) || [];
    const opds = (state.boot && state.boot.opds) || [];
    const a = assets.find(function (x) { return x.AsetID === state.reviewAsetId; }) || assets[0];
    if (!a) return '<div class="card">Data aset tidak ditemukan. <button class="btn btn-outline" data-nav="antrean">Kembali</button></div>';
    const opd = opds.find(function (o) { return o.OpdID === a.OpdID; });
    const vTab = state.reviewViewerTab || 'foto';
    const gallery = C.assetGallery(a);
    const gIdx = Math.min(state.revPhotoIdx || 0, Math.max(0, gallery.length - 1));
    const activePhoto = gallery[gIdx];
    const rot = state.revRot || 0;

    return '<div class="page-header">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-outline btn-sm" data-nav="antrean">' + C.ico('back', 15) + ' Kembali ke Antrean</button>' +
        '<h1 class="page-title" style="font-size:20px;">Review Aset #' + esc(a.NoRegistrasi) + '</h1>' +
        C.statusBadge(a.StatusValidasi) +
      '</div>' +
    '</div>' +
    '<div class="grid-12">' +
      '<div class="evidence-box col-7">' +
        '<div style="background:#1e293b;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-sm ' + (vTab === 'foto' ? 'btn-primary' : 'btn-navy') + '" data-rev-tab="foto">Foto Fisik (' + gallery.length + ')</button>' +
            '<button type="button" class="btn btn-sm ' + (vTab === 'dok' ? 'btn-primary' : 'btn-navy') + '" data-rev-tab="dok">BAST / Dokumen</button>' +
            '<button type="button" class="btn btn-sm ' + (vTab === 'gps' ? 'btn-primary' : 'btn-navy') + '" data-rev-tab="gps">Koordinat &amp; QR</button>' +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn btn-sm btn-navy" id="btnZoomIn" title="Perbesar">+</button>' +
            '<button type="button" class="btn btn-sm btn-navy" id="btnZoomOut" title="Perkecil">-</button>' +
            '<button type="button" class="btn btn-sm btn-navy" id="btnRotateImg" title="Putar 90°">↻</button>' +
          '</div>' +
        '</div>' +
        '<div class="evidence-stage">' +
          (vTab === 'foto'
            ? (activePhoto
                ? '<div style="position:relative;width:100%;display:flex;justify-content:center;">' +
                    '<img id="revImg" src="' + esc(activePhoto.url) + '" alt="' + esc(activePhoto.label) + '" style="transform:scale(' + (state.revZoom || 1) + ') rotate(' + rot + 'deg);">' +
                    (a.NoSeriIdentitas ? '<div class="plate-badge">' + esc(a.NoSeriIdentitas) + '</div>' : '') +
                    '<div class="evidence-overlay">' +
                      '<div><strong>' + esc(activePhoto.label) + '</strong><div class="mono" style="font-size:11px;color:#cbd5e1;">GPS: ' + esc(a.KoordinatGPS || '-2.748128, 134.502941') + ' • Teluk Wondama</div></div>' +
                      '<span class="badge badge-valid">Terlampir</span>' +
                    '</div>' +
                  '</div>'
                : '<div style="text-align:center;color:#94a3b8;padding:30px;">' + C.ico('alert', 34) + '<div style="margin-top:8px;">Belum ada foto fisik diunggah oleh OPD.</div></div>')
            : vTab === 'dok'
              ? '<div style="background:#fff;color:#0f172a;padding:22px;border-radius:12px;max-width:480px;width:100%;box-shadow:var(--shadow-lg);">' +
                  '<div class="kop-mini-header">' +
                    C.crestSvg(42) +
                    '<div style="flex:1;min-width:0;">' +
                      '<div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#4b5563;">Pemerintah Kabupaten Teluk Wondama</div>' +
                      '<div style="font-size:10.5px;font-weight:800;color:var(--navy);text-transform:uppercase;">Badan Pengelola Keuangan dan Aset Daerah</div>' +
                      '<div style="font-size:9.5px;font-weight:700;color:var(--primary);text-transform:uppercase;">Bidang Pengelolaan BMD • Arsip Surat &amp; BAST</div>' +
                    '</div>' +
                    '<span class="badge badge-valid">Sah</span>' +
                  '</div>' +
                  '<div style="margin-bottom:10px;"><div style="font-size:10px;font-weight:700;color:var(--primary);">DASAR LEGALITAS / BERITA ACARA SERAH TERIMA</div><strong style="font-size:14px;">' + esc(a.DasarPenggunaan || 'BAST / SK Pemakaian') + '</strong></div>' +
                  '<div style="font-size:12.5px;line-height:1.6;">' +
                    '<strong>OPD:</strong> ' + esc(opd ? opd.NamaOPD : a.OpdID) + '<br>' +
                    '<strong>Barang:</strong> ' + esc(a.NamaBarang) + '<br>' +
                    '<strong>Pemegang:</strong> ' + esc(a.NamaPengguna || '-') + ' (NIP ' + esc(a.NipPengguna || '-') + ')<br>' +
                    '<strong>Berkas Digital:</strong> <span class="mono">' + esc(a.DokumenURL || 'Belum diunggah') + '</span>' +
                  '</div>' +
                  (a.DokumenURL && /^https?:\/\//i.test(a.DokumenURL) ? '<div style="margin-top:14px;"><a href="' + esc(a.DokumenURL) + '" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Buka Berkas di Google Drive</a></div>' : '') +
                '</div>'
              : '<div style="text-align:center;color:#e2e8f0;">' +
                  '<div style="background:#fff;padding:10px;border-radius:12px;display:inline-block;margin-bottom:12px;">' + QR.svg((location.origin + location.pathname) + '#/verify?kode=' + encodeURIComponent(a.KodeQR || a.AsetID) + '&sig=' + encodeURIComponent(a.HmacQR || ''), 140) + '</div>' +
                  '<div class="mono" style="font-size:13px;">Koordinat GPS: ' + esc(a.KoordinatGPS || 'Belum diisi') + '</div>' +
                  '<div class="mono" style="font-size:12px;color:#94a3b8;margin-top:4px;">Kode QR: ' + esc(a.KodeQR) + ' | HMAC: ' + esc(a.HmacQR) + '</div>' +
                '</div>') +
        '</div>' +
        (vTab === 'foto' && gallery.length > 1
          ? '<div style="background:#1e293b;padding:8px 14px;display:flex;gap:8px;">' +
              gallery.map(function (g, i) {
                return '<button type="button" class="btn btn-sm ' + (i === gIdx ? 'btn-primary' : 'btn-navy') + '" data-rev-photo="' + i + '">Foto ' + (i + 1) + ': ' + esc(g.label.split('(')[0].trim()) + '</button>';
              }).join('') +
            '</div>'
          : '') +
      '</div>' +

      '<div class="card col-5" style="display:flex;flex-direction:column;gap:12px;">' +
        '<div>' +
          '<div class="eyebrow">' + esc(a.GolonganKIB) + ' • ' + esc(opd ? opd.NamaOPD : a.OpdID) + '</div>' +
          '<h3 style="margin:4px 0;font-size:18px;font-weight:800;">' + esc(a.NamaBarang) + '</h3>' +
          '<div class="mono" style="font-size:12px;color:var(--text-muted);">' + esc(a.KodeBarang) + ' | Reg: ' + esc(a.NoRegistrasi) + '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px;background:var(--surface-low);padding:12px;border-radius:12px;">' +
          '<div><span style="color:var(--text-muted);">Merk/Tipe:</span><br><strong>' + esc(a.MerkTipe || '-') + '</strong></div>' +
          '<div><span style="color:var(--text-muted);">No. Seri/Identitas:</span><br><strong class="mono">' + esc(a.NoSeriIdentitas || '-') + '</strong></div>' +
          '<div><span style="color:var(--text-muted);">Nilai Perolehan:</span><br><strong class="tabular">' + C.rp(a.NilaiPerolehan) + '</strong></div>' +
          '<div><span style="color:var(--text-muted);">Kondisi Fisik:</span><br><strong>' + esc(a.Kondisi) + '</strong></div>' +
          '<div><span style="color:var(--text-muted);">Ruangan:</span><br><strong>' + esc(a.Ruangan || '-') + '</strong></div>' +
          '<div><span style="color:var(--text-muted);">Pemegang:</span><br><strong>' + esc(a.NamaPengguna || '-') + '</strong></div>' +
        '</div>' +
        '<div style="padding:10px 12px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:12px;">' +
          '<strong>Hasil Uji Kelengkapan Sistem:</strong><br>' +
          (activePhoto ? '✅' : '⚠️') + ' Foto Fisik • ' +
          (a.DokumenURL ? '✅' : '⚠️') + ' Dokumen BAST/Sertifikat • ' +
          (a.KoordinatGPS ? '✅' : '⚠️') + ' Geotagging GPS' +
        '</div>' +
        '<div class="field"><label>Catatan Verifikator BPKAD (Wajib bila dikembalikan untuk perbaikan)</label>' +
          '<textarea id="revCatatan" class="textarea" placeholder="Tulis hasil pemeriksaan administratif/fisik atau instruksi perbaikan...">' + esc(a.CatatanVerifikator || '') + '</textarea>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          (a.Terkunci === 'YA'
            ? '<button type="button" class="btn btn-outline" id="btnUnlockAset">' + C.ico('lock', 16) + ' Buka Kunci Sementara</button>'
            : '<button type="button" class="btn btn-success" style="flex:1;" id="btnApproveAset">' + C.ico('checkCircle', 16) + ' Setujui &amp; Kunci Data</button>' +
              '<button type="button" class="btn btn-danger" style="flex:1;" id="btnReturnAset">' + C.ico('alert', 16) + ' Kembalikan (Revisi)</button>') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 10. USULAN PEMUTAKHIRAN DATA TERVALIDASI ----------------
  function renderUsulan(state) {
    const boot = state.boot || {};
    const assets = boot.assets || [];
    const lockedAssets = assets.filter(function (a) { return a.Terkunci === 'YA' || a.StatusValidasi === 'Tervalidasi'; });
    const usulan = boot.usulan || [];

    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Perlindungan Integritas Data Terkunci (Record Locking)</div>' +
        '<h1 class="page-title">Permohonan Pemutakhiran Data Tervalidasi</h1>' +
        '<p class="page-sub">Aset berstatus Tervalidasi terkunci otomatis. Mutasi, perubahan kondisi, atau penghapusan wajib melalui tiket persetujuan BPKAD.</p>' +
      '</div>' +
    '</div>' +
    '<div class="grid-12">' +
      '<div class="card col-5">' +
        '<h3 style="margin:0 0 12px;font-size:15.5px;">Ajukan Tiket Perubahan Data</h3>' +
        '<form id="formUsulan" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div class="field"><label>Pilih Aset Tervalidasi</label><select class="select" name="AsetID" required>' +
            (lockedAssets.length
              ? lockedAssets.map(function (a) { return '<option value="' + esc(a.AsetID) + '" ' + (state.usulanAsetId === a.AsetID ? 'selected' : '') + '>' + esc(a.NoRegistrasi + ' — ' + a.NamaBarang) + '</option>'; }).join('')
              : '<option value="">Belum ada aset terkunci</option>') +
          '</select></div>' +
          '<div class="field"><label>Jenis Usulan</label><select class="select" name="JenisUsulan">' +
            '<option>Perubahan Kondisi Fisik</option><option>Mutasi Lokasi / Ruangan</option><option>Penggantian Pemegang Barang</option><option>Usulan Penghapusan / Pemindahtanganan</option>' +
          '</select></div>' +
          '<div class="grid-2">' +
            '<div class="field"><label>Kondisi Baru</label><select class="select" name="KondisiBaru"><option value="">-- Tidak Berubah --</option><option>Baik</option><option>Kurang Baik</option><option>Rusak Berat</option></select></div>' +
            '<div class="field"><label>Status Penggunaan Baru</label><select class="select" name="StatusBaru"><option value="">-- Tidak Berubah --</option><option>Digunakan Sendiri untuk Tugas & Fungsi</option><option>Dipinjampakaikan</option><option>Usulan Penghapusan</option></select></div>' +
          '</div>' +
          '<div class="field"><label>Ruangan / Pemegang Baru (Opsional)</label><input class="input" name="RuanganBaru" placeholder="Isi bila pindah ruangan..."></div>' +
          '<div class="field"><label>Nama Pemegang Baru (Opsional)</label><input class="input" name="PemegangBaru" placeholder="Isi bila ganti penanggung jawab..."></div>' +
          '<div class="field"><label>Alasan &amp; Dasar Dokumen *</label><textarea class="textarea" name="Alasan" required placeholder="Jelaskan alasan mutasi/perubahan kondisi &amp; nomor BAST/BAP..."></textarea></div>' +
          '<button type="submit" class="btn btn-primary" ' + (!lockedAssets.length ? 'disabled' : '') + '>Kirim Tiket ke BPKAD</button>' +
        '</form>' +
      '</div>' +
      '<div class="card card-flush col-7">' +
        '<div style="padding:16px 20px;border-bottom:1px solid var(--border);"><h3 style="margin:0;font-size:15.5px;">Riwayat Tiket Pemutakhiran</h3></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>No. Tiket</th><th>Aset</th><th>Jenis &amp; Alasan</th><th>Status</th></tr></thead><tbody>' +
          (usulan.length ? usulan.map(function (u, idx) {
            const a = assets.find(function (x) { return x.AsetID === u.AsetID; });
            return '<tr><td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td><td class="mono"><strong>' + esc(u.NoTiket) + '</strong><div style="font-size:11px;color:var(--text-muted);">' + C.fmtDate(u.DiajukanPada) + '</div></td>' +
              '<td>' + esc(a ? a.NamaBarang : u.AsetID) + '</td>' +
              '<td><strong>' + esc(u.JenisUsulan) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc(u.Alasan) + '</div></td>' +
              '<td><span class="badge ' + (u.StatusUsulan === 'Disetujui' ? 'badge-valid' : u.StatusUsulan === 'Ditolak' ? 'badge-fix' : 'badge-wait') + '">' + esc(u.StatusUsulan) + '</span></td></tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada tiket usulan perubahan.</td></tr>') +
        '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 11. KOP SURAT RESMI & CETAK DOKUMEN / BERITA ACARA A4 ----------------
  function kopSuratHtml(nomorDoc, badgeText, judulDoc, subJudulDoc) {
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">' +
      '<div>' + C.crestSvg(68) + '</div>' +
      '<div style="text-align:center;flex:1;">' +
        '<div style="font-size:13.5px;font-weight:700;text-transform:uppercase;color:#0f172a;">PEMERINTAH KABUPATEN TELUK WONDAMA</div>' +
        '<div style="font-size:15.5px;font-weight:800;color:var(--primary-deep);text-transform:uppercase;">BADAN PENGELOLA KEUANGAN DAN ASET DAERAH</div>' +
        '<div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#1e293b;">BIDANG PENGELOLAAN BARANG MILIK DAERAH (BMD)</div>' +
        '<div style="font-size:10.5px;color:#4b5563;margin-top:2px;">Kompleks Perkantoran Pemkab Teluk Wondama, Bukit Rasiei - Isei, Papua Barat 98362</div>' +
      '</div>' +
      '<div style="text-align:center;border-left:1px solid #e5e7eb;padding-left:12px;flex-shrink:0;">' +
        '<div style="background:var(--navy);color:#fff;padding:6px 10px;border-radius:8px;font-size:10px;font-weight:800;">SI-MANTAP</div>' +
        '<div style="font-size:9px;color:#6b7280;margin-top:4px;">BMD DIGITAL</div>' +
      '</div>' +
    '</div>' +
    '<div class="kop-double"><div class="line-1"></div><div class="line-2"></div></div>' +
    (judulDoc
      ? '<div style="text-align:center;margin:4px auto 18px;max-width:720px;">' +
          (badgeText ? '<div style="margin-bottom:6px;"><span class="badge badge-info">' + badgeText + '</span></div>' : '') +
          '<h2 style="margin:2px 0;font-size:16px;font-weight:800;text-transform:uppercase;color:#0f172a;letter-spacing:0.02em;text-decoration:underline;text-underline-offset:4px;">' + judulDoc + '</h2>' +
          (nomorDoc ? '<div style="margin-top:4px;font-size:12px;color:#0f172a;">Nomor: <strong class="mono" style="color:var(--navy);font-size:12.5px;">' + esc(nomorDoc) + '</strong></div>' : '') +
          (subJudulDoc ? '<div style="font-size:11.5px;color:#4b5563;margin-top:4px;">' + subJudulDoc + '</div>' : '') +
        '</div>'
      : '');
  }

  function docSignatureHtml(catatanKiri, jabKanan, namaKanan, tanggalIso) {
    return '<div class="doc-signature-grid">' +
      '<div style="font-size:11px;color:#4b5563;max-width:340px;">' +
        '<strong>Keterangan Dokumen Resmi:</strong><br>' +
        catatanKiri +
      '</div>' +
      '<div style="text-align:center;min-width:220px;">' +
        '<div style="font-size:12px;">Rasiei, ' + C.fmtDate(tanggalIso || new Date().toISOString()) + '</div>' +
        '<div style="font-size:12px;font-weight:700;margin-bottom:46px;">' + jabKanan + '</div>' +
        '<div style="font-size:12.5px;font-weight:800;text-decoration:underline;">' + esc(namaKanan || 'BPKAD Teluk Wondama') + '</div>' +
        '<div style="font-size:11px;color:#4b5563;">BPKAD Kabupaten Teluk Wondama</div>' +
      '</div>' +
    '</div>';
  }

  function renderTandaTerima(state) {
    const tt = state.tandaTerima || {};
    const a = tt.asset || ((state.boot && state.boot.assets) || [])[0] || {};
    const reg = tt.tandaTerima || {
      RegID: 'REG-VERIF/2026/WNDM-0419',
      KodeVerifikasi: 'VRF-' + (a.AsetID || 'WND001'),
      HmacSig: a.HmacQR || 'HMAC-VALID',
      DiterbitkanOleh: (C.Sesi.me && C.Sesi.me.nama) || 'BPKAD Teluk Wondama',
      DiterbitkanPada: new Date().toISOString()
    };
    const opds = (state.boot && state.boot.opds) || [];
    const opd = opds.find(function (o) { return o.OpdID === a.OpdID; });
    const verifyUrl = (location.origin + location.pathname) + '#/verify?kode=' + encodeURIComponent(reg.KodeVerifikasi) + '&sig=' + encodeURIComponent(reg.HmacSig);

    return '<div class="page-header no-print">' +
      '<div>' +
        '<div class="eyebrow">Dokumen Resmi A4 • Ber-QR Code Verifikasi HMAC</div>' +
        '<h1 class="page-title">Tanda Terima Penatausahaan BMD</h1>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn btn-outline" data-nav="aset">' + C.ico('back', 15) + ' Kembali</button>' +
        '<button type="button" class="btn btn-primary" onclick="window.print()">' + C.ico('print', 16) + ' Cetak Dokumen A4 (Ctrl+P)</button>' +
      '</div>' +
    '</div>' +
    '<div class="a4-sheet">' +
      kopSuratHtml('', '', '', '') +

      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin-bottom:18px;">' +
        '<div>' +
          '<span class="badge badge-info" style="margin-bottom:6px;">DOKUMEN BUKTI PENDAFTARAN ELEKTRONIK</span>' +
          '<h2 style="margin:4px 0;font-size:16px;text-transform:uppercase;">Tanda Terima Penatausahaan &amp; Verifikasi BMD</h2>' +
          '<div style="font-size:11.5px;color:#4b5563;">Permendagri No. 19 Tahun 2016 jo. Permendagri No. 7 Tahun 2024</div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;align-items:center;background:#f8fafc;padding:8px 12px;border-radius:10px;border:1px solid #e2e8f0;">' +
          '<div style="text-align:right;">' +
            '<div style="font-size:9.5px;text-transform:uppercase;color:#6b7280;">Nomor Registrasi</div>' +
            '<div class="mono" style="font-weight:800;color:var(--primary-deep);font-size:12.5px;">' + esc(reg.RegID) + '</div>' +
            QR.barcodeSvg(reg.RegID, 140, 22) +
          '</div>' +
          QR.svg(verifyUrl, 58) +
        '</div>' +
      '</div>' +

      '<table class="data-table" style="border:1px solid #cbd5e1;margin-bottom:20px;"><tbody>' +
        '<tr><td style="width:34%;font-weight:700;background:#f8fafc;">OPD / Unit Kerja</td><td>' + esc(opd ? opd.NamaOPD : a.OpdID) + ' — ' + esc(a.UnitKerja || '-') + '</td></tr>' +
        '<tr><td style="font-weight:700;background:#f8fafc;">Kode Barang &amp; Register</td><td class="mono">' + esc(a.KodeBarang) + ' / ' + esc(a.NoRegistrasi) + ' (' + esc(a.GolonganKIB) + ')</td></tr>' +
        '<tr><td style="font-weight:700;background:#f8fafc;">Nama Barang &amp; Merk</td><td><strong>' + esc(a.NamaBarang) + '</strong> — ' + esc(a.MerkTipe || '-') + '</td></tr>' +
        '<tr><td style="font-weight:700;background:#f8fafc;">Tahun &amp; Nilai Perolehan</td><td class="tabular">Tahun ' + esc(a.TahunPerolehan) + ' • <strong>' + C.rp(a.NilaiPerolehan) + '</strong> (' + esc(a.AsalUsul) + ')</td></tr>' +
        '<tr><td style="font-weight:700;background:#f8fafc;">Pemegang / Lokasi</td><td>' + esc(a.NamaPengguna || '-') + ' (NIP ' + esc(a.NipPengguna || '-') + ') • ' + esc(a.Ruangan || '-') + '</td></tr>' +
        '<tr><td style="font-weight:700;background:#f8fafc;">Kondisi &amp; Status Validasi</td><td>' + esc(a.Kondisi) + ' — <strong>' + esc(a.StatusValidasi) + '</strong></td></tr>' +
      '</tbody></table>' +

      '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:26px;">' +
        '<div style="font-size:11px;color:#4b5563;max-width:340px;">' +
          '<strong>Verifikasi Keaslian Dokumen:</strong><br>' +
          'Kode: <span class="mono">' + esc(reg.KodeVerifikasi) + '</span><br>' +
          'HMAC Signature: <span class="mono">' + esc(reg.HmacSig) + '</span><br>' +
          'Diterbitkan pada: ' + C.fmtDateTime(reg.DiterbitkanPada) +
        '</div>' +
        '<div style="text-align:center;min-width:220px;">' +
          '<div style="font-size:12px;">Rasiei, ' + C.fmtDate(reg.DiterbitkanPada) + '</div>' +
          '<div style="font-size:12px;font-weight:700;margin-bottom:46px;">Petugas Penatausahaan / Verifikator BMD</div>' +
          '<div style="font-size:12.5px;font-weight:800;text-decoration:underline;">' + esc(reg.DiterbitkanOleh) + '</div>' +
          '<div style="font-size:11px;color:#4b5563;">BPKAD Kabupaten Teluk Wondama</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // ---------------- 12. LAPORAN, AUDIT TRAIL, PENGATURAN & MIGRASI ----------------
  function renderLaporan(state) {
    const list = filterAssets(state);
    const sum = C.SimDB.summary(list);
    const nowIso = new Date().toISOString();
    const pejabatNama = (C.Sesi.me && C.Sesi.me.nama) || 'Kepala Bidang Pengelolaan BMD';
    return '<div class="page-header no-print">' +
      '<div>' +
        '<div class="eyebrow">Pelaporan Manajerial &amp; Berita Acara Rekapitulasi</div>' +
        '<h1 class="page-title">Laporan Rekapitulasi BMD Kabupaten Teluk Wondama</h1>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-outline" id="btnExportCsv">' + C.ico('download', 16) + ' Unduh CSV</button>' +
        '<button type="button" class="btn btn-outline" id="btnExportXlsx">' + C.ico('file', 16) + ' Unduh Excel (.xlsx)</button>' +
        '<button type="button" class="btn btn-primary" onclick="window.print()">' + C.ico('print', 16) + ' Cetak Berita Acara &amp; Laporan PDF</button>' +
      '</div>' +
    '</div>' +
    '<div class="a4-sheet" style="max-width:100%;">' +
      kopSuratHtml('BA-REKAP/' + new Date().getFullYear() + '/BPKAD-BMD', 'BERITA ACARA &amp; LAPORAN RESMI BMD', 'Berita Acara Rekapitulasi Penatausahaan Barang Milik Daerah', 'Berdasarkan Permendagri No. 19 Tahun 2016 jo. Permendagri No. 7 Tahun 2024') +
      '<div class="kpi-grid-4" style="margin-bottom:16px;">' +
        '<div class="kpi-card neutral"><div class="kpi-label">Total Item</div><div class="kpi-val tabular">' + sum.totalItem + '</div></div>' +
        '<div class="kpi-card neutral"><div class="kpi-label">Total Nilai Perolehan</div><div class="kpi-val tabular">' + C.rpShort(sum.totalNilai) + '</div></div>' +
        '<div class="kpi-card neutral"><div class="kpi-label">Tervalidasi BPKAD</div><div class="kpi-val tabular" style="color:var(--success);">' + sum.status.tervalidasi + '</div></div>' +
        '<div class="kpi-card neutral"><div class="kpi-label">Aset Bermasalah / Revisi</div><div class="kpi-val tabular" style="color:var(--danger);">' + (sum.bermasalah + sum.status.perbaikan) + '</div></div>' +
      '</div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>OPD</th><th class="num-col">Jumlah Item</th><th class="num-col">Nilai Perolehan</th><th class="num-col">Tervalidasi</th><th class="num-col">Menunggu</th><th class="num-col">Revisi</th><th class="num-col">Kepatuhan</th></tr></thead><tbody>' +
        (sum.opdStats.length ? sum.opdStats.map(function (o, idx) {
          return '<tr><td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td><td><strong>' + esc(o.namaLengkap) + '</strong></td><td class="tabular num-col">' + o.count + '</td><td class="tabular num-col">' + C.rp(o.nilai) + '</td><td class="num-col">' + o.valid + '</td><td class="num-col">' + o.menunggu + '</td><td class="num-col">' + o.perbaikan + '</td><td class="tabular num-col"><strong>' + o.rasioValid + '%</strong></td></tr>';
        }).join('') : '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada data rekapitulasi OPD.</td></tr>') +
      '</tbody>' +
      (sum.opdStats.length
        ? '<tfoot><tr><td colspan="2" style="text-align:right;">JUMLAH TOTAL</td><td class="num-col">' + sum.totalItem + '</td><td class="num-col">' + C.rp(sum.totalNilai) + '</td><td class="num-col">' + sum.status.tervalidasi + '</td><td class="num-col">' + sum.status.menunggu + '</td><td class="num-col">' + sum.status.perbaikan + '</td><td class="num-col">' + sum.rasioValidasi + '%</td></tr></tfoot>'
        : '') +
      '</table></div>' +
      docSignatureHtml('Dicetak langsung dari SI-MANTAP BPKAD Kab. Teluk Wondama.<br>Total nilai aset terhimpun: <strong>' + C.rp(sum.totalNilai) + '</strong> (' + sum.totalItem + ' item).', 'Kepala BPKAD / Pengelola BMD', pejabatNama, nowIso) +
    '</div>';
  }

  function renderAudit(state) {
    const logs = state.logs || [];
    const nowIso = new Date().toISOString();
    const pejabatNama = (C.Sesi.me && C.Sesi.me.nama) || 'Auditor / Administrator BPKAD';
    return '<div class="page-header no-print">' +
      '<div>' +
        '<div class="eyebrow">Jejak Audit Kriptografis (SHA-256 Ledger)</div>' +
        '<h1 class="page-title">Log Aktivitas &amp; Audit Trail</h1>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn btn-outline" id="btnRefreshLogs">' + C.ico('sync', 16) + ' Muat Ulang Log</button>' +
        '<button type="button" class="btn btn-primary" onclick="window.print()">' + C.ico('print', 16) + ' Cetak Berita Acara Audit</button>' +
      '</div>' +
    '</div>' +
    '<div class="a4-sheet" style="max-width:100%;">' +
      kopSuratHtml('BA-AUDIT/' + new Date().getFullYear() + '/BPKAD-BMD', 'BERITA ACARA PEMERIKSAAN AUDIT TRAIL', 'Berita Acara Jejak Audit Perubahan Data BMD (SHA-256 Ledger)', 'Rekaman log aktivitas penatausahaan dan validasi sistem SI-MANTAP Teluk Wondama') +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>Waktu WIT</th><th>Pengguna &amp; Peran</th><th>Aksi</th><th>Entitas</th><th>Detail Perubahan</th><th>Hash Integritas</th></tr></thead><tbody>' +
        (logs.length ? logs.map(function (l, idx) {
          return '<tr><td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td><td style="white-space:nowrap;">' + C.fmtDateTime(l.Timestamp) + '</td>' +
            '<td><strong>' + esc(l.UserNama || l.UserEmail) + '</strong><div style="font-size:11px;color:var(--text-muted);">' + esc(l.Role) + '</div></td>' +
            '<td><span class="badge badge-info mono">' + esc(l.Aksi) + '</span></td>' +
            '<td class="mono" style="font-size:12px;">' + esc(l.Entitas) + '</td>' +
            '<td style="font-size:12.5px;">' + esc(l.Detail) + '</td>' +
            '<td class="mono" style="font-size:11px;color:var(--success-text);">' + esc(l.IntegrityHash) + '</td></tr>';
        }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Belum ada catatan log.</td></tr>') +
      '</tbody></table></div>' +
      docSignatureHtml('Log integritas SHA-256 dihasilkan otomatis oleh server Google Apps Script.<br>Jumlah entri terekam: <strong>' + logs.length + ' baris aktivitas</strong>.', 'Pejabat Pemeriksa / Admin Sistem', pejabatNama, nowIso) +
    '</div>';
  }

  function renderPengaturan(state) {
    const me = C.Sesi.me || {};
    const isAdmin = me.role === 'verifikator' || me.role === 'superadmin';
    const isSA = me.role === 'superadmin';
    const tab = state.setTab || 'kodefikasi';
    const boot = state.boot || {};
    const kodes = boot.kodefikasi || [];
    const opds = boot.opds || [];
    const users = state.users || [];
    const rah = state.rahasiaStatus || {};
    const mig = state.migResult;

    return '<div class="page-header">' +
      '<div>' +
        '<div class="eyebrow">Konfigurasi Sistem, Keamanan &amp; Migrasi Database</div>' +
        '<h1 class="page-title">Pengaturan SI-MANTAP</h1>' +
      '</div>' +
    '</div>' +
    '<div class="card card-flush">' +
      '<div class="tabs" style="padding:8px 16px 0;background:#f8fafc;">' +
        '<button type="button" class="tab-btn ' + (tab === 'kodefikasi' ? 'active' : '') + '" data-set-tab="kodefikasi">Kodefikasi &amp; OPD</button>' +
        (isAdmin ? '<button type="button" class="tab-btn ' + (tab === 'users' ? 'active' : '') + '" data-set-tab="users">Pengguna &amp; RBAC</button>' : '') +
        (isSA ? '<button type="button" class="tab-btn ' + (tab === 'rahasia' ? 'active' : '') + '" data-set-tab="rahasia">Brankas Rahasia</button>' : '') +
        (isSA ? '<button type="button" class="tab-btn ' + (tab === 'migrasi' ? 'active' : '') + '" data-set-tab="migrasi">Migrasi Database Lama</button>' : '') +
      '</div>' +
      '<div style="padding:20px;">' +
        (tab === 'kodefikasi'
          ? '<div style="display:flex;flex-direction:column;gap:20px;">' +
              '<div style="padding:16px;border-radius:14px;background:var(--surface-low);border:1px solid var(--border);">' +
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px;">' +
                  '<div>' +
                    '<div class="eyebrow">Impor &amp; Kelola Master SKPD (.xlsx)</div>' +
                    '<h3 style="margin:2px 0;">Tambah / Perbarui Daftar SKPD via Templat Excel</h3>' +
                    '<div style="font-size:12px;color:var(--text-muted);">Kolom templat: <code>Nomor</code>, <code>Kode SKPD</code>, <code>Nama SKPD</code>, <code>Nama Jabatan</code>, <code>Nama Pengguna Barang</code>, <code>Nip Pengguna Barang</code>, <code>Nama Jabatan Pengelola Barang</code>, <code>Nama Pengelola Barang</code>, <code>NIP Pengelola Barang</code>.</div>' +
                  '</div>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                    '<a href="assets/templat_impor_skpd_si_mantap.xlsx" download="templat_impor_skpd_si_mantap.xlsx" class="btn btn-outline btn-sm" id="btnDownloadSkpdTpl">' + C.ico('download', 15) + ' Unduh Templat Excel SKPD (.xlsx)</a>' +
                    '<button type="button" class="btn btn-primary btn-sm" id="btnAddSkpdModal">' + C.ico('plus', 15) + ' Tambah SKPD</button>' +
                  '</div>' +
                '</div>' +
                (!isAdmin && !C.Sesi.demoMode
                  ? '<div style="margin-bottom:10px;padding:8px 12px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;">Anda login sebagai <strong>Pengurus Barang OPD</strong>. Templat dapat diunduh langsung; perubahan/hapus Master SKPD di server membutuhkan akun <strong>Verifikator BPKAD / Superadmin</strong>.</div>'
                  : '') +
                '<div class="grid-2" style="align-items:end;">' +
                  '<div class="field"><label>Pilih File Excel (.xlsx / .xls) atau CSV</label><input type="file" id="skpdImportInput" accept=".xlsx,.xls,.csv" class="input" style="padding:6px;"></div>' +
                  '<label style="display:flex;align-items:center;gap:8px;font-size:13px;padding:10px 12px;background:#fff;border-radius:10px;border:1px solid var(--border);cursor:pointer;">' +
                    '<input type="checkbox" id="skpdOverwriteCheck" ' + (state.skpdOverwrite !== false ? 'checked' : '') + '>' +
                    '<span>Perbarui pejabat/nama jika Kode SKPD sudah terdaftar</span>' +
                  '</label>' +
                '</div>' +
                ((state.skpdImportErrors && state.skpdImportErrors.length)
                  ? '<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fef3c7;color:#92400e;font-size:12px;"><strong>Catatan Validasi (' + state.skpdImportErrors.length + '):</strong><br>' + state.skpdImportErrors.slice(0, 8).map(esc).join('<br>') + '</div>'
                  : '') +
                ((state.skpdImportPreview && state.skpdImportPreview.length)
                  ? '<div style="margin-top:12px;background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden;">' +
                      '<div style="padding:10px 14px;background:#f8fafc;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
                        '<strong>Pratinjau Impor SKPD: ' + state.skpdImportPreview.length + ' baris siap disimpan</strong>' +
                        '<button type="button" class="btn btn-primary btn-sm" id="btnRunSkpdImport">' + C.ico('upload', 15) + ' Impor ' + state.skpdImportPreview.length + ' SKPD ke Database</button>' +
                      '</div>' +
                      '<div class="table-wrap" style="max-height:240px;overflow-y:auto;"><table class="data-table"><thead><tr><th>No</th><th>Kode SKPD</th><th>Nama SKPD</th><th>Pengguna Barang</th><th>Pengelola Barang</th><th>Aksi</th></tr></thead><tbody>' +
                        state.skpdImportPreview.slice(0, 30).map(function (r) {
                          return '<tr>' +
                            '<td class="mono">' + esc(r.Nomor) + '</td>' +
                            '<td class="mono">' + esc(r.KodeSKPD) + '</td>' +
                            '<td><strong>' + esc(r.NamaSKPD) + '</strong></td>' +
                            '<td style="font-size:12px;"><div>' + esc(r.NamaJabatan || '-') + '</div><strong>' + esc(r.NamaPenggunaBarang || '-') + '</strong><div class="mono" style="font-size:11px;color:var(--text-muted);">NIP ' + esc(r.NipPenggunaBarang || '-') + '</div></td>' +
                            '<td style="font-size:12px;"><div>' + esc(r.NamaJabatanPengelolaBarang || '-') + '</div><strong>' + esc(r.NamaPengelolaBarang || '-') + '</strong><div class="mono" style="font-size:11px;color:var(--text-muted);">NIP ' + esc(r.NIPPengelolaBarang || '-') + '</div></td>' +
                            '<td><span class="badge ' + (r._exists ? 'badge-info' : 'badge-valid') + '">' + (r._exists ? 'Update' : 'Baru') + '</span></td>' +
                          '</tr>';
                        }).join('') +
                      '</tbody></table></div>' +
                    '</div>'
                  : '') +
              '</div>' +
              '<div><h3 style="margin:0 0 10px;">Daftar SKPD / OPD Terdaftar (' + opds.length + ')</h3>' +
                '<div class="table-wrap" style="max-height:380px;overflow-y:auto;"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>ID &amp; Kode SKPD</th><th>Nama SKPD</th><th>Pengguna Barang (Kepala SKPD)</th><th>Pengelola Barang</th><th>Aksi</th></tr></thead><tbody>' +
                  opds.map(function (o, idx) {
                    return '<tr>' +
                      '<td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td>' +
                      '<td><span class="mono" style="font-weight:700;">' + esc(o.OpdID) + '</span><div class="mono" style="font-size:11.5px;color:var(--text-muted);">' + esc(o.KodeOPD || '-') + '</div></td>' +
                      '<td><strong>' + esc(o.NamaOPD) + '</strong><div style="font-size:11.5px;color:var(--primary);font-weight:600;">' + esc(o.Singkatan) + '</div></td>' +
                      '<td style="font-size:12px;"><div>' + esc(o.NamaJabatan || '-') + '</div><strong>' + esc(o.KepalaOPD || '-') + '</strong><div class="mono" style="font-size:11px;color:var(--text-muted);">NIP ' + esc(o.NIPKepala || '-') + '</div></td>' +
                      '<td style="font-size:12px;"><div>' + esc(o.JabatanPengelolaBarang || '-') + '</div><strong>' + esc(o.NamaPengelolaBarang || '-') + '</strong><div class="mono" style="font-size:11px;color:var(--text-muted);">NIP ' + esc(o.NIPPengelolaBarang || '-') + '</div></td>' +
                      '<td><div style="display:flex;gap:6px;">' +
                        '<button type="button" class="btn btn-sm btn-soft" data-action="edit-skpd" data-id="' + esc(o.OpdID) + '">Edit</button>' +
                        '<button type="button" class="btn btn-sm btn-danger" data-action="del-skpd" data-id="' + esc(o.OpdID) + '">Hapus</button>' +
                      '</div></td>' +
                    '</tr>';
                  }).join('') +
                '</tbody></table></div>' +
              '</div>' +
              '<div><h3 style="margin:0 0 10px;">Master Kodefikasi Permendagri (' + kodes.length + ')</h3>' +
                '<div class="table-wrap" style="max-height:280px;overflow-y:auto;"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>Kode</th><th>KIB</th><th>Uraian</th></tr></thead><tbody>' +
                  kodes.map(function (k, idx) { return '<tr><td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td><td class="mono">' + esc(k.KodeBarang) + '</td><td>' + esc(k.GolonganKIB) + '</td><td>' + esc(k.Uraian) + '</td></tr>'; }).join('') +
                '</tbody></table></div>' +
              '</div>' +
            '</div>'
          : tab === 'users'
            ? '<div class="grid-12">' +
                '<form id="formUserSave" class="col-5" style="display:flex;flex-direction:column;gap:10px;">' +
                  '<h3 style="margin:0;">Tambah / Ubah Pengguna</h3>' +
                  '<div class="field"><label>Email Google Dinas *</label><input class="input" name="Email" type="email" required placeholder="nama@wondamakab.go.id"></div>' +
                  '<div class="grid-2"><div class="field"><label>Nama Lengkap *</label><input class="input" name="NamaLengkap" required></div><div class="field"><label>NIP</label><input class="input mono" name="NIP"></div></div>' +
                  '<div class="grid-2"><div class="field"><label>Peran (Role)</label><select class="select" name="Role"><option value="operator">Pengurus OPD</option><option value="verifikator">Verifikator BPKAD</option><option value="pimpinan">Pimpinan / Pengawas</option>' + (isSA ? '<option value="superadmin">Superadmin BMD</option>' : '') + '</select></div><div class="field"><label>OPD</label><select class="select" name="OpdID">' + opds.map(function (o) { return '<option value="' + esc(o.OpdID) + '">' + esc(o.Singkatan) + '</option>'; }).join('') + '</select></div></div>' +
                  '<div class="grid-2"><div class="field"><label>No. WhatsApp (08...)</label><input class="input mono" name="NoWA" placeholder="08..."></div><div class="field"><label>Status</label><select class="select" name="Status"><option>Aktif</option><option>Nonaktif</option></select></div></div>' +
                  '<div style="display:flex;gap:8px;"><button type="submit" class="btn btn-primary" style="flex:1;">Simpan Pengguna</button><button type="button" id="btnResetUserForm" class="btn btn-outline">Reset</button></div>' +
                '</form>' +
                '<div class="col-7 table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>Email &amp; Nama</th><th>Role</th><th>OPD</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
                  users.map(function (u, idx) {
                    return '<tr>' +
                      '<td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td>' +
                      '<td><strong>' + esc(u.NamaLengkap) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">' + esc(u.Email) + '</div></td>' +
                      '<td>' + esc(u.Role) + '</td>' +
                      '<td>' + esc(u.OpdID) + '</td>' +
                      '<td><span class="badge ' + (u.Status === 'Aktif' ? 'badge-valid' : 'badge-fix') + '">' + esc(u.Status) + '</span></td>' +
                      '<td><div style="display:flex;gap:6px;">' +
                        '<button type="button" class="btn btn-sm btn-soft" data-action="edit-user" data-email="' + esc(u.Email) + '">Edit</button>' +
                        '<button type="button" class="btn btn-sm btn-danger" data-action="del-user" data-email="' + esc(u.Email) + '" data-id="' + esc(u.UserID || '') + '">Hapus</button>' +
                      '</div></td>' +
                    '</tr>';
                  }).join('') +
                '</tbody></table></div>' +
              '</div>'
            : tab === 'rahasia'
              ? '<div class="grid-2">' +
                  '<div style="display:flex;flex-direction:column;gap:12px;">' +
                    '<h3 style="margin:0;">Brankas Rahasia Script Properties</h3>' +
                    '<p style="font-size:12.5px;color:var(--text-muted);margin:0;">Nilai disimpan di Script Properties GAS dan tidak pernah dikirim utuh ke browser.</p>' +
                    '<form id="formSaveClientId" class="field"><label>GOOGLE_CLIENT_ID ' + (rah.GOOGLE_CLIENT_ID && rah.GOOGLE_CLIENT_ID.ada ? '<span class="badge badge-valid">Terpasang: ' + esc(rah.GOOGLE_CLIENT_ID.samar) + '</span>' : '<span class="badge badge-wait">Belum Diisi</span>') + '</label><div style="display:flex;gap:8px;"><input class="input" name="nilai" type="password" autocomplete="off" placeholder="xxxx.apps.googleusercontent.com"><button class="btn btn-primary" type="submit">Simpan</button></div></form>' +
                    '<form id="formSaveFonnte" class="field"><label>FONNTE_TOKEN (WhatsApp Gateway) ' + (rah.FONNTE_TOKEN && rah.FONNTE_TOKEN.ada ? '<span class="badge badge-valid">Terpasang: ' + esc(rah.FONNTE_TOKEN.samar) + '</span>' : '<span class="badge badge-draft">Opsional</span>') + '</label><div style="display:flex;gap:8px;"><input class="input" name="nilai" type="password" autocomplete="off" placeholder="Masukkan token Fonnte..."><button class="btn btn-primary" type="submit">Simpan</button></div></form>' +
                  '</div>' +
                  '<form id="formRotasiDarurat" style="display:flex;flex-direction:column;gap:12px;">' +
                    '<h3 style="margin:0;">Rotasi Kata Sandi Akses Darurat</h3>' +
                    '<p style="font-size:12.5px;color:var(--text-muted);margin:0;">Wajib diganti setelah login pertama. Minimal 12 karakter (kombinasi huruf &amp; angka).</p>' +
                    '<div class="field"><label>Kata Sandi Darurat Baru</label><input class="input" name="passwordBaru" type="password" autocomplete="new-password" minlength="12" required placeholder="Min. 12 karakter (huruf + angka)"></div>' +
                    '<button type="submit" class="btn btn-navy">Rotasi Sandi &amp; Cabut Sesi Lama</button>' +
                  '</form>' +
                '</div>'
              : '<div>' +
                  '<h3 style="margin:0 0 6px;">Migrasi Database Spreadsheet App Lama (gas-migrasi-database)</h3>' +
                  '<p style="font-size:12.5px;color:var(--text-muted);margin:0 0 14px;">Sumber hanya DIBACA (read-only) pada akun Google yang sama. Jalankan <strong>Pindai (Dry-Run)</strong> terlebih dahulu sebelum <strong>Jalankan Import</strong>.</p>' +
                  '<form id="formMigrasi" style="display:flex;flex-direction:column;gap:12px;">' +
                    '<div class="field"><label>URL atau ID Spreadsheet Aplikasi Lama *</label><input class="input" name="source" required placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
                    '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px;">' +
                      ['OPD', 'Kodefikasi', 'Pengguna', 'AsetBMD', 'CekFisik', 'UsulanPerubahan'].map(function (sh) {
                        return '<label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" name="sheets" value="' + sh + '" checked> ' + sh + '</label>';
                      }).join('') +
                      '<label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" name="overwrite"> Timpa data yang sudah ada</label>' +
                    '</div>' +
                    '<div style="display:flex;gap:10px;">' +
                      '<button type="button" id="btnMigScan" class="btn btn-soft">' + C.ico('search', 16) + ' Pindai (Dry-Run)</button>' +
                      '<button type="button" id="btnMigRun" class="btn btn-primary">' + C.ico('db', 16) + ' Jalankan Import (Delta Sync)</button>' +
                    '</div>' +
                  '</form>' +
                  (mig ? '<div style="margin-top:16px;"><div style="font-weight:700;margin-bottom:8px;">Hasil ' + (mig.dryRun ? 'Pemindaian Dry-Run' : 'Eksekusi Import') + ' (' + esc(mig.source && mig.source.name) + '):</div>' +
                    '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:44px;text-align:center;">No</th><th>Sheet</th><th>Di Sumber</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' +
                    Object.keys(mig.report || {}).map(function (k, idx) {
                      const r = mig.report[k];
                      return '<tr><td class="mono" style="text-align:center;color:var(--text-muted);font-weight:700;">' + (idx + 1) + '</td><td><strong>' + esc(k) + '</strong></td><td>' + r.source + '</td><td style="color:var(--success);font-weight:700;">' + r.inserted + '</td><td style="color:var(--primary);font-weight:700;">' + r.updated + '</td><td>' + r.skipped + '</td></tr>';
                    }).join('') +
                    '</tbody></table></div>' +
                    (mig.warnings && mig.warnings.length ? '<div style="margin-top:10px;padding:10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;">' + mig.warnings.map(esc).join('<br>') + '</div>' : '') +
                  '</div>' : '') +
                '</div>') +
      '</div>' +
    '</div>';
  }

  // ---------------- 13. PANDUAN & TATA CARA PENGGUNAAN PER MENU ----------------
  const MENU_GUIDES = {
    dashboard: {
      label: 'Dashboard',
      judul: 'Petunjuk Dashboard Pemantauan BMD',
      peran: 'Semua Peran (OPD melihat OPD sendiri; BPKAD & Pimpinan melihat seluruh Kab. Teluk Wondama)',
      ringkasan: 'Menampilkan ringkasan eksekutif aset daerah: jumlah item, total nilai perolehan, rasio aset tervalidasi, sebaran kondisi fisik, grafik KIB A–F, serta progres kepatuhan tiap OPD.',
      langkah: [
        'Gunakan dropdown filter OPD atau Golongan KIB di pojok kanan atas untuk memfokuskan angka pada unit tertentu.',
        'Periksa 5 kotak KPI di atas untuk memantau item yang masih Menunggu Verifikasi atau Perlu Perbaikan.',
        'Klik salah satu baris OPD pada tabel "Progres Pemutakhiran & Kepatuhan Lintas OPD" untuk langsung melompat ke Daftar Aset OPD tersebut.',
        'Klik tombol "Ekspor Laporan" untuk membuka Berita Acara Rekapitulasi resmi yang siap cetak PDF.'
      ],
      tips: 'Jika masuk sebagai Pengurus OPD, angka yang tampil hanya milik OPD Anda. Masuk sebagai Verifikator BPKAD atau Pimpinan untuk memantau seluruh Kabupaten.'
    },
    aset: {
      label: 'Daftar Aset BMD',
      judul: 'Petunjuk Daftar Aset Barang Milik Daerah',
      peran: 'Semua Peran',
      ringkasan: 'Menelusuri, menyaring, mengedit draf, mencetak tanda terima A4, serta mengelola aset KIB A–F secara cepat.',
      langkah: [
        'Ketik kata kunci pada Pencarian Cepat (atau tekan Ctrl+K) lalu pilih filter KIB, OPD, Status, Kondisi, atau Tahun.',
        'Klik ikon Mata untuk melihat foto fisik, lokasi GPS, kode QR verifikasi, dan detail lengkap aset.',
        'Klik ikon Printer untuk langsung membuka & mencetak Tanda Terima Penatausahaan BMD (A4) ber-QR HMAC.',
        'Klik "Edit" untuk mengubah aset berstatus Draft / Perlu Perbaikan, atau klik "Usul Ubah" pada aset yang sudah Tervalidasi & Terkunci.',
        'Centang beberapa aset untuk memunculkan bilah aksi massal: "Cetak Label QR" sekaligus atau "Ajukan Verifikasi Massal".'
      ],
      tips: 'Baris JUMLAH di bagian paling bawah tabel otomatis menghitung total Nilai Perolehan dan Nilai Buku sesuai filter yang sedang aktif.'
    },
    input: {
      label: 'Form Input Aset',
      judul: 'Petunjuk Form Input Aset BMD (5 Tahap)',
      peran: 'Pengurus OPD, Verifikator BPKAD, Superadmin',
      ringkasan: 'Formulir terpandu 5 tahap sesuai Permendagri No. 19 Tahun 2016 jo. Permendagri No. 7 Tahun 2024.',
      langkah: [
        'Tahap 1 (Identitas & Kodefikasi): Pilih Golongan KIB A–F dan Kode Barang Permendagri, lalu isi Nama Barang, No. Register, dan Tahun.',
        'Tahap 2 (Nilai & Perolehan): Masukkan Asal Usul (APBD/Hibah/dll.), Nilai Perolehan, dan Nilai Buku.',
        'Tahap 3 (Lokasi & Pengguna): Pilih OPD, isi Unit Kerja, Ruangan, Koordinat GPS (bisa klik "Ambil GPS Otomatis"), serta Nama & NIP Pemegang.',
        'Tahap 4 (Foto & Legalitas): Unggah foto fisik barang (otomatis dikompres) dan dokumen BAST / Sertifikat / IMB.',
        'Tahap 5 (Kondisi & Kirim): Pilih kartu kondisi fisik (Baik / Kurang Baik / Rusak Berat), tinjau pratinjau data, lalu klik "Simpan Draft" atau "Simpan & Ajukan ke BPKAD".'
      ],
      tips: 'Nomor Register + Kode Barang yang sudah ada tidak boleh ganda. Saat mengajukan ke BPKAD, muncul ringkasan konfirmasi sebelum dikirim.'
    },
    impor: {
      label: 'Impor Massal',
      judul: 'Petunjuk Impor Massal Aset (Excel / CSV)',
      peran: 'Pengurus OPD, Verifikator BPKAD, Superadmin',
      ringkasan: 'Mengunggah ratusan data KIB lama sekaligus dari Excel (.xlsx) atau CSV dengan validasi otomatis.',
      langkah: [
        'Klik "Unduh Templat CSV Standar" sebagai acuan penamaan kolom yang wajib ada.',
        'Siapkan data aset di Excel (.xlsx) atau CSV, pastikan kolom KodeBarang dan NamaBarang terisi lengkap.',
        'Pilih berkas dari komputer Anda — sistem langsung memeriksa duplikat Kode+Register dan baris kosong sebelum disimpan.',
        'Pilih status tujuan setelah impor ("Simpan sebagai Draft" atau "Langsung Ajukan ke Antrean Verifikasi BPKAD").',
        'Periksa tabel pratinjau beserta total nilainya, lalu klik tombol "Impor ... Baris ke Server".'
      ],
      tips: 'Maksimal 500 baris per sekali unggah agar proses ke Google Sheets tetap cepat.'
    },
    'cek-lapangan': {
      label: 'Cek Fisik & QR',
      judul: 'Petunjuk Cek Fisik Lapangan & Scanner QR',
      peran: 'Pengurus OPD, Verifikator BPKAD, Superadmin',
      ringkasan: 'Mencocokkan kondisi fisik barang di lapangan menggunakan kamera ponsel/laptop pemindai QR Code dan geotagging GPS.',
      langkah: [
        'Klik "Buka Kamera Scan QR" dan arahkan ke stiker QR pada aset, ATAU pilih barang secara manual lewat dropdown.',
        'Periksa kesesuaian Keberadaan Fisik, Lokasi/Ruangan, Pemegang Barang, Kondisi Lapangan, dan Kelengkapan Dokumen.',
        'Klik "Ambil Koordinat GPS" untuk merekam titik lokasi saat pengecekan dilakukan.',
        'Unggah foto bukti kondisi terbaru di lapangan jika diperlukan, lalu klik "Simpan Hasil Cek Fisik".'
      ],
      tips: 'Untuk aset yang masih berstatus Draft/Perlu Perbaikan, kondisi dan GPS dari cek lapangan otomatis memperbarui data aset.'
    },
    'label-qr': {
      label: 'Cetak Label QR',
      judul: 'Petunjuk Cetak Label Stiker QR Aset',
      peran: 'Semua Peran',
      ringkasan: 'Mencetak stiker identitas aset berukuran ringkas (3 kolom per halaman A4) lengkap dengan logo Pemkab Teluk Wondama dan QR verifikasi HMAC.',
      langkah: [
        'Dari Daftar Aset Anda dapat mencentang aset tertentu sebelum masuk menu ini, atau langsung cetak semua aset yang tampil.',
        'Klik tombol "Cetak Semua Label (Ctrl+P)" di kanan atas.',
        'Pada dialog cetak browser, atur ukuran kertas ke A4 dan matikan opsi "Headers and footers" agar hasil stiker rapi.',
        'Gunting stiker dan tempelkan pada aset; siapa pun dapat memindainya untuk mengecek keaslian aset.'
      ],
      tips: 'Setiap label memuat tanda tangan digital HMAC-SHA256 sehingga stiker palsu dapat langsung terdeteksi.'
    },
    antrean: {
      label: 'Antrean Verifikasi',
      judul: 'Petunjuk Antrean Verifikasi & Validasi BPKAD',
      peran: 'Verifikator BPKAD, Superadmin',
      ringkasan: 'Mengelola aset masuk dari OPD, usulan mutasi/perubahan aset terkunci, revisi, serta mencetak Berita Acara antrean.',
      langkah: [
        'Pilih tab yang diinginkan: "Data Baru", "Usulan Perubahan", "Perlu Perbaikan", atau "Tervalidasi & Terkunci".',
        'Pada tab "Data Baru" atau "Perlu Perbaikan", klik tombol "Periksa Berkas ->" untuk membuka layar pemeriksaan detail.',
        'Pada tab "Usulan Perubahan", periksa alasan dan data baru yang diajukan OPD, lalu klik "Setujui" atau "Tolak".',
        'Klik "Cetak Berita Acara Antrean" di kanan atas untuk mencetak daftar antrean lengkap dengan kop surat resmi.'
      ],
      tips: 'Aset yang disetujui pada layar Review otomatis berstatus Tervalidasi & Terkunci (tidak bisa diubah langsung oleh OPD).'
    },
    review: {
      label: 'Review Berkas',
      judul: 'Petunjuk Pemeriksaan Berkas Verifikator',
      peran: 'Verifikator BPKAD, Superadmin',
      ringkasan: 'Layar khusus untuk memeriksa foto fisik (zoom & putar), arsip BAST/legalitas, titik GPS/QR, serta mengunci atau mengembalikan berkas.',
      langkah: [
        'Gunakan tab di sisi kiri viewer: "Foto Fisik" (klik Zoom +/-/Putar dan pilih Foto 1/2), "BAST / Dokumen", dan "QR & Koordinat GPS".',
        'Periksa kotak "Hasil Uji Kelengkapan Sistem" dan detail spesifikasi di sisi kanan.',
        'Jika berkas masih kurang, isi "Catatan Verifikator BPKAD" lalu klik "Kembalikan ke OPD (Perlu Perbaikan)".',
        'Jika seluruh bukti sah dan sesuai, klik "Setujui, Validasi & Kunci Aset". Jika aset sudah terkunci dan perlu revisi darurat, tersedia tombol "Buka Kunci Darurat".'
      ],
      tips: 'Setiap keputusan validasi otomatis mencatat log audit SHA-256 dan mengantrekan notifikasi ke Pengurus OPD.'
    },
    usulan: {
      label: 'Usulan Pemutakhiran',
      judul: 'Petunjuk Usulan Pemutakhiran / Mutasi Aset Terkunci',
      peran: 'Pengurus OPD, Verifikator BPKAD, Superadmin',
      ringkasan: 'Mengajukan perubahan resmi atas aset yang sudah berstatus Tervalidasi & Terkunci (pindah ruangan, ganti pemegang, ubah kondisi, atau usul penghapusan).',
      langkah: [
        'Pilih aset berstatus "Tervalidasi & Terkunci" pada dropdown "Pilih Aset Terkunci".',
        'Pilih Jenis Usulan (Pembaruan Kondisi & Penanggung Jawab, Mutasi Ruangan/Unit, atau Usulan Penghapusan/Hibah).',
        'Isi Kondisi Baru / Lokasi atau Pemegang Baru jika berubah, lalu tulis alasan dan nomor BAST/BAP pendukung.',
        'Klik "Kirim Tiket ke BPKAD". Pantau status persetujuan pada tabel Riwayat Tiket di sebelah kanan.'
      ],
      tips: 'Mekanisme tiket ini menjaga agar aset yang telah masuk neraca terkunci tidak diubah sepihak tanpa persetujuan BPKAD.'
    },
    'tanda-terima': {
      label: 'Tanda Terima A4',
      judul: 'Petunjuk Tanda Terima Resmi A4 Ber-QR',
      peran: 'Semua Peran',
      ringkasan: 'Menerbitkan bukti pendaftaran & penatausahaan BMD resmi berformat A4 dengan barcode nomor registrasi dan QR Code HMAC.',
      langkah: [
        'Buka Tanda Terima melalui tombol Print pada baris Daftar Aset atau dari modal Detail Aset.',
        'Periksa rincian OPD, Kode Barang, Nilai Perolehan, Pemegang, dan Status Validasi pada lembar A4.',
        'Klik "Cetak Dokumen A4 (Ctrl+P)" dan simpan sebagai PDF atau cetak ke kertas resmi.',
        'QR Code di pojok kanan atas dokumen dapat dipindai ke halaman Verifikasi Publik untuk membuktikan keaslian dokumen.'
      ],
      tips: 'Setiap nomor registrasi tanda terima tersimpan permanen di sheet TandaTerima.'
    },
    laporan: {
      label: 'Laporan & Ekspor',
      judul: 'Petunjuk Berita Acara Rekapitulasi & Ekspor',
      peran: 'Semua Peran',
      ringkasan: 'Menghasilkan Berita Acara Rekapitulasi BMD lengkap dengan kop surat resmi, tanda tangan pejabat, serta fitur unduh CSV, Excel (.xlsx), dan PDF.',
      langkah: [
        'Klik "Unduh CSV" untuk format teks standar atau "Unduh Excel (.xlsx)" untuk olah data lanjut di Microsoft Excel.',
        'Klik "Cetak Berita Acara & Laporan PDF" (Ctrl+P) untuk mencetak laporan lengkap dengan Kop Surat Kab. Teluk Wondama dan kolom pengesahan.',
        'Periksa baris JUMLAH TOTAL di bawah tabel untuk memastikan total item dan nilai seluruh OPD sudah sesuai.'
      ],
      tips: 'Data pada laporan mengikuti filter pencarian atau OPD yang sedang aktif.'
    },
    audit: {
      label: 'Log Audit',
      judul: 'Petunjuk Berita Acara Log Aktivitas & Audit Trail',
      peran: 'Semua Peran (OPD melihat log OPD sendiri; BPKAD melihat seluruh aktivitas)',
      ringkasan: 'Menampilkan jejak audit perubahan data secara kronologis dilengkapi Integrity Hash SHA-256 yang tidak dapat dimanipulasi.',
      langkah: [
        'Pantau siapa saja yang menambah, mengubah, mengimpor, memvalidasi, atau menghapus data beserta waktu WIT.',
        'Klik "Muat Ulang Log" untuk menarik catatan terbaru dari server.',
        'Klik "Cetak Berita Acara Audit" untuk mencetak lampiran pemeriksaan jejak audit resmi.'
      ],
      tips: 'Maksimal 300 aktivitas terbaru ditampilkan pada tabel; arsip penuh tersimpan di sheet LogAudit.'
    },
    pengaturan: {
      label: 'Pengaturan & SKPD',
      judul: 'Petunjuk Pengaturan, Impor SKPD Excel & Migrasi',
      peran: 'Daftar SKPD dapat dilihat semua peran; ubah SKPD/Pengguna/Brankas/Migrasi oleh Admin BPKAD/Superadmin',
      ringkasan: 'Mengelola daftar SKPD (impor via Excel, tambah, edit, hapus), Master Kodefikasi, Pengguna & Hak Akses, Brankas Rahasia, serta Migrasi spreadsheet lama.',
      langkah: [
        'Tab Kodefikasi & OPD: Klik "Unduh Templat Excel SKPD (.xlsx)", isi daftar SKPD (9 kolom lengkap Pengguna & Pengelola Barang), lalu unggah lewat "Pilih File Excel" dan klik "Impor SKPD". Anda juga bisa memakai "+ Tambah SKPD", "Edit", atau "Hapus" per baris.',
        'Tab Pengguna & RBAC (Admin/Superadmin): Daftarkan email Google dinas pegawai OPD, Verifikator BPKAD, atau Pimpinan agar bisa login.',
        'Tab Brankas Rahasia (Superadmin): Isi GOOGLE_CLIENT_ID untuk mengaktifkan login Google dan rotasi kata sandi akses darurat.',
        'Tab Migrasi Database Lama (Superadmin): Tempel link Google Sheets aplikasi lama, jalankan "Pindai (Dry-Run)" dulu baru "Jalankan Import (Delta Sync)".'
      ],
      tips: 'SKPD tidak dapat dihapus jika masih memiliki aset BMD terdaftar; pindahkan atau nonaktifkan terlebih dahulu.'
    },
    sop: {
      label: 'SOP & Bagan Alir',
      judul: 'SOP Resmi & Bagan Alir Dokumen SI-MANTAP',
      peran: 'Pengurus Barang OPD, Verifikator BPKAD, Pengelola Barang (Sekda/Kepala BPKAD), Superadmin',
      ringkasan: 'Alur dokumen terstandar dari dokumen sumber (SP2D/BAST/Sertifikat) hingga validasi terkunci, Tanda Terima A4 HMAC, Stiker QR, Berita Acara, dan Audit SHA-256.',
      langkah: [
        'SOP-01 (Setup SKPD & User): Admin mengimpor daftar SKPD via templat Excel 9 kolom dan mendaftarkan email Google Pengurus OPD.',
        'SOP-02 (Input / Impor Aset): Pengurus OPD mengentri aset via Form 5 Tahap atau Impor Massal Excel (.xlsx/.csv) beserta foto fisik, BAST, dan GPS.',
        'SOP-03 (Verifikasi & Penguncian): Verifikator BPKAD memeriksa berkas pada layar Review; jika sah dikunci (Terkunci=YA), jika kurang dikembalikan (Perlu Perbaikan).',
        'SOP-04 (Label QR & Cek Lapangan): Cetak Stiker QR A4 dan Tanda Terima A4 HMAC; gunakan Cek Fisik & Scan QR saat sensus barang di lapangan.',
        'SOP-05 (Mutasi & Berita Acara): Perubahan aset terkunci diajukan lewat tiket Usulan Pemutakhiran; cetak Berita Acara Rekapitulasi & Audit SHA-256.'
      ],
      tips: 'Dokumen lengkap SOP-01 s/d SOP-05 beserta diagram Mermaid tersedia pada berkas SOP-DAN-BAGAN-ALIR-SI-MANTAP.md di folder proyek.'
    }
  };

  function sopFlowSvgHtml() {
    return '<div style="background:#f8fafc;border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:14px;overflow-x:auto;">' +
      '<div style="font-size:11.5px;font-weight:800;text-transform:uppercase;color:var(--navy);margin-bottom:8px;">Bagan Alir Dokumen SI-MANTAP (Dari Dokumen Sumber ke Berita Acara)</div>' +
      '<svg viewBox="0 0 860 220" width="100%" style="min-width:680px;height:auto;display:block;font-family:Plus Jakarta Sans,sans-serif;">' +
        '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/></marker></defs>' +
        '<rect x="8" y="16" width="142" height="62" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>' +
        '<text x="79" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#0b1f44">1. Dokumen Sumber</text>' +
        '<text x="79" y="54" text-anchor="middle" font-size="9.5" fill="#1e3a8a">SP2D / BAST / IMB / BPKB</text>' +
        '<text x="79" y="67" text-anchor="middle" font-size="9.5" fill="#1e3a8a">&amp; Excel SKPD / KIB</text>' +

        '<line x1="150" y1="47" x2="178" y2="47" stroke="#475569" stroke-width="1.8" marker-end="url(#arr)"/>' +
        '<rect x="180" y="16" width="144" height="62" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>' +
        '<text x="252" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#0b1f44">2. Entri Data OPD</text>' +
        '<text x="252" y="54" text-anchor="middle" font-size="9.5" fill="#0369a1">Input 5 Tahap / Impor</text>' +
        '<text x="252" y="67" text-anchor="middle" font-size="9.5" fill="#0369a1">Draft -&gt; Menunggu Verif</text>' +

        '<line x1="324" y1="47" x2="352" y2="47" stroke="#475569" stroke-width="1.8" marker-end="url(#arr)"/>' +
        '<rect x="354" y="16" width="150" height="62" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>' +
        '<text x="429" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">3. Review BPKAD</text>' +
        '<text x="429" y="54" text-anchor="middle" font-size="9.5" fill="#92400e">Uji Foto, BAST, QR/GPS</text>' +
        '<text x="429" y="67" text-anchor="middle" font-size="9.5" fill="#92400e">Tolak/Revisi atau Setujui</text>' +

        '<path d="M 429 78 L 429 102 L 252 102 L 252 80" fill="none" stroke="#dc2626" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#arr)"/>' +
        '<rect x="285" y="92" width="112" height="18" rx="6" fill="#fee2e2"/>' +
        '<text x="341" y="104" text-anchor="middle" font-size="9" font-weight="700" fill="#b91c1c">Revisi OPD (+Notif)</text>' +

        '<line x1="504" y1="47" x2="532" y2="47" stroke="#475569" stroke-width="1.8" marker-end="url(#arr)"/>' +
        '<rect x="534" y="16" width="152" height="62" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>' +
        '<text x="610" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">4. Valid &amp; Terkunci</text>' +
        '<text x="610" y="54" text-anchor="middle" font-size="9.5" fill="#166534">Tanda Terima A4 (HMAC)</text>' +
        '<text x="610" y="67" text-anchor="middle" font-size="9.5" fill="#166534">&amp; Stiker Label QR Aset</text>' +

        '<line x1="686" y1="47" x2="714" y2="47" stroke="#475569" stroke-width="1.8" marker-end="url(#arr)"/>' +
        '<rect x="716" y="16" width="136" height="62" rx="10" fill="#0b1f44"/>' +
        '<text x="784" y="38" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">5. Output Resmi</text>' +
        '<text x="784" y="54" text-anchor="middle" font-size="9.5" fill="#cbd5e1">BA Rekapitulasi A4/XLS</text>' +
        '<text x="784" y="67" text-anchor="middle" font-size="9.5" fill="#cbd5e1">&amp; Audit SHA-256</text>' +

        '<line x1="610" y1="78" x2="610" y2="142" stroke="#475569" stroke-width="1.6" marker-end="url(#arr)"/>' +
        '<rect x="520" y="144" width="180" height="58" rx="10" fill="#f1f5f9" stroke="#64748b" stroke-width="1.4"/>' +
        '<text x="610" y="164" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0f172a">Cek Lapangan &amp; Usul Mutasi</text>' +
        '<text x="610" y="179" text-anchor="middle" font-size="9.5" fill="#475569">Scan QR + GPS • Tiket Perubahan</text>' +
        '<text x="610" y="193" text-anchor="middle" font-size="9.5" fill="#475569">Verifikasi Publik (#/verify)</text>' +
        '<path d="M 520 173 L 454 173 L 454 80" fill="none" stroke="#2563eb" stroke-width="1.4" marker-end="url(#arr)"/>' +
        '<text x="412" y="186" text-anchor="middle" font-size="9" font-weight="700" fill="#1d4ed8">Persetujuan Mutasi BPKAD</text>' +
      '</svg>' +
    '</div>';
  }

  function renderGuideModal(activeRoute) {
    const key = MENU_GUIDES[activeRoute] ? activeRoute : 'dashboard';
    const g = MENU_GUIDES[key];
    return '<div class="modal-backdrop" id="guideBackdrop">' +
      '<div class="modal-box" style="max-width:780px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:start;gap:12px;margin-bottom:12px;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<div style="width:40px;height:40px;border-radius:12px;background:#eff6ff;color:var(--primary);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' + C.ico('help', 22) + '</div>' +
            '<div><div class="eyebrow">Pusat Bantuan &amp; Tata Cara Penggunaan</div><h3 style="margin:2px 0;color:var(--navy);">' + esc(g.judul) + '</h3></div>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-outline" id="btnCloseGuide">&times;</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--border);">' +
          Object.keys(MENU_GUIDES).map(function (k) {
            const act = k === key;
            return '<button type="button" class="btn btn-sm ' + (act ? 'btn-primary' : 'btn-outline') + '" style="height:28px;font-size:11.5px;padding:0 10px;" data-guide-tab="' + k + '">' + esc(MENU_GUIDES[k].label) + '</button>';
          }).join('') +
        '</div>' +
        (key === 'sop' ? sopFlowSvgHtml() : '') +
        '<div style="padding:10px 12px;border-radius:10px;background:var(--surface-low);font-size:12.5px;margin-bottom:12px;">' +
          '<div><strong>Hak Akses:</strong> ' + esc(g.peran) + '</div>' +
          '<div style="margin-top:4px;color:var(--text-variant);">' + esc(g.ringkasan) + '</div>' +
        '</div>' +
        '<div style="margin-bottom:14px;">' +
          '<div style="font-size:12.5px;font-weight:800;text-transform:uppercase;color:var(--navy);margin-bottom:8px;">Tata Cara Penggunaan Langkah demi Langkah:</div>' +
          '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.5;color:#1e293b;">' +
            g.langkah.map(function (stText) { return '<li>' + esc(stText) + '</li>'; }).join('') +
          '</ol>' +
        '</div>' +
        '<div style="padding:10px 12px;border-radius:10px;background:#fefce8;border:1px solid #fde68a;color:#854d0e;font-size:12.5px;">' +
          '<strong>Tips Penting:</strong> ' + esc(g.tips) +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;margin-top:16px;">' +
          '<button type="button" class="btn btn-navy" id="btnOkGuide">Mengerti, Tutup Petunjuk</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  global.SiMantapViews = {
    renderLogin: renderLogin,
    renderDarurat: renderDarurat,
    renderPublicVerify: renderPublicVerify,
    renderShell: renderShell,
    renderDashboard: renderDashboard,
    renderAsetList: renderAsetList,
    renderInputWizard: renderInputWizard,
    renderImporMassal: renderImporMassal,
    renderCekLapangan: renderCekLapangan,
    renderLabelQr: renderLabelQr,
    renderAntrean: renderAntrean,
    renderReview: renderReview,
    renderUsulan: renderUsulan,
    renderTandaTerima: renderTandaTerima,
    renderLaporan: renderLaporan,
    renderAudit: renderAudit,
    renderPengaturan: renderPengaturan,
    renderGuideModal: renderGuideModal,
    MENU_GUIDES: MENU_GUIDES,
    filterAssets: filterAssets
  };
})(window);
