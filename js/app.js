/**
 * ============================================================================
 * SI-MANTAP — SPA Controller & Router (0ms Instant UX + SWR + Adaptive Poll)
 * ============================================================================
 */
(function (global) {
  'use strict';

  const C = global.SiMantapCore;
  const V = global.SiMantapViews;
  const QR = global.SiMantapQR;

  const state = {
    route: 'login',
    loginRole: 'operator',
    boot: null,
    filters: { q: '', kib: '', opd: '', kondisi: '', status: '', tahun: '', penggunaan: '' },
    dashOpd: '',
    dashKib: '',
    wizardStep: 1,
    draftAsset: {},
    importPreview: [],
    importErrors: [],
    skpdImportPreview: [],
    skpdImportErrors: [],
    skpdOverwrite: true,
    cekAsetId: '',
    antreanTab: 'baru',
    reviewAsetId: '',
    reviewViewerTab: 'foto',
    revZoom: 1,
    usulanAsetId: '',
    tandaTerima: null,
    logs: [],
    users: [],
    rahasiaStatus: {},
    setTab: 'kodefikasi',
    migResult: null,
    verifyQuery: '',
    verifyResult: null
  };

  let _searchTimer = null;
  let _pollTimer = null;
  let _pollInterval = 15000;
  let _lastActivity = Date.now();
  let _gsiLoaded = false;

  // ---------------- 1. ROUTER HASH & RENDER 0ms ----------------
  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('?');
    const path = parts[0] || '';
    const qs = new URLSearchParams(parts[1] || '');
    return { path: path, qs: qs };
  }

  function go(route) {
    if (location.hash !== '#/' + route) {
      location.hash = '#/' + route;
    } else {
      render();
    }
  }

  function render() {
    QR.stopCamera();
    const h = parseHash();
    let r = h.path;

    // Rute publik tanpa login
    if (r === 'verify') {
      state.route = 'verify';
      const k = h.qs.get('kode') || '';
      const s = h.qs.get('sig') || '';
      if (k && k !== state.verifyQuery) {
        state.verifyQuery = k;
        runVerifyQr(k, s);
      }
      document.getElementById('app').innerHTML = V.renderPublicVerify(state);
      bindPublicEvents();
      return;
    }
    if (r === 'darurat') {
      state.route = 'darurat';
      document.getElementById('app').innerHTML = V.renderDarurat();
      bindPublicEvents();
      return;
    }

    if (!C.Sesi.me) {
      state.route = 'login';
      document.getElementById('app').innerHTML = V.renderLogin(state);
      bindLoginEvents();
      return;
    }

    if (!r || r === 'login') r = 'dashboard';
    state.route = r;

    // Pastikan boot sudah ada (0ms dari SWR Store atau SimDB)
    if (!state.boot) {
      const cached = C.Store.get('boot_' + (C.Sesi.me.email || 'user'));
      if (cached && cached.v) state.boot = cached.v;
    }

    let body = '';
    if (r === 'dashboard') body = V.renderDashboard(state);
    else if (r === 'aset') body = V.renderAsetList(state);
    else if (r === 'input') body = V.renderInputWizard(state);
    else if (r === 'impor') body = V.renderImporMassal(state);
    else if (r === 'cek-lapangan') body = V.renderCekLapangan(state);
    else if (r === 'label-qr') body = V.renderLabelQr(state);
    else if (r === 'antrean') body = V.renderAntrean(state);
    else if (r === 'review') body = V.renderReview(state);
    else if (r === 'usulan') body = V.renderUsulan(state);
    else if (r === 'tanda-terima') body = V.renderTandaTerima(state);
    else if (r === 'laporan') body = V.renderLaporan(state);
    else if (r === 'audit') body = V.renderAudit(state);
    else if (r === 'pengaturan') body = V.renderPengaturan(state);
    else body = V.renderDashboard(state);

    document.getElementById('app').innerHTML = V.renderShell(state, body);
    bindShellEvents();
    bindRouteEvents(r);
  }

  // ---------------- 2. SINKRONISASI SWR & POLLING ADAPTIF ----------------
  async function syncBoot(force) {
    if (!C.Sesi.me) return;
    const key = 'boot_' + (C.Sesi.me.email || 'user');
    const cached = C.Store.get(key);
    if (!force && cached && C.Store.isFresh(cached, 60000)) {
      state.boot = cached.v;
      C.Perf.record('boot(cache)', 0, 0);
      return;
    }
    const res = await C.api('boot', {});
    if (res && res.success && res.data) {
      state.boot = res.data;
      C.Store.set(key, res.data);
      if (C.Sesi.me) render();
    }
  }

  function schedulePoll() {
    clearTimeout(_pollTimer);
    if (!C.Sesi.me || C.Sesi.demoMode) return;
    if (C.Sesi.me.role !== 'verifikator' && C.Sesi.me.role !== 'superadmin') return;
    const idleMs = Date.now() - _lastActivity;
    _pollInterval = idleMs > 120000 ? 60000 : (idleMs > 45000 ? 30000 : 15000);
    _pollTimer = setTimeout(async function () {
      if (document.visibilityState === 'visible' && C.Sesi.me) {
        await syncBoot(true);
      }
      schedulePoll();
    }, _pollInterval);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && C.Sesi.me) {
      syncBoot(false);
      schedulePoll();
    }
  });
  ['click', 'keydown', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, function () { _lastActivity = Date.now(); }, { passive: true });
  });

  // ---------------- 3. LOGIN & GOOGLE SIGN-IN ----------------
  function bindLoginEvents() {
    document.querySelectorAll('[data-action="pick-login-role"]').forEach(function (btn) {
      btn.onclick = function () {
        state.loginRole = btn.getAttribute('data-role');
        render();
      };
    });

    const demoBtn = document.getElementById('btnDemoLogin');
    if (demoBtn) {
      demoBtn.onclick = async function () {
        const r = state.loginRole || 'operator';
        const profiles = {
          operator: { email: 'operator.disdik@wondamakab.go.id', role: 'operator', nama: 'Yohanes Koromat, S.Pd', opdId: 'OPD-02' },
          verifikator: { email: 'admin.bpkad@wondamakab.go.id', role: 'verifikator', nama: 'PUSPLA R. KABIAY, S. Sos., Msi', opdId: 'OPD-01' },
          pimpinan: { email: 'pimpinan@wondamakab.go.id', role: 'pimpinan', nama: 'Kepala BPKAD Teluk Wondama', opdId: 'OPD-01' }
        };
        C.Sesi.save('SIM-TOKEN-' + r, profiles[r], true);
        await syncBoot(true);
        C.toast('Masuk ke Mode Pratinjau Simulasi sebagai ' + profiles[r].nama);
        go('dashboard');
      };
    }

    if (C.isGasUrlConfigured()) initGoogleSignIn();
  }

  async function initGoogleSignIn() {
    const hint = document.getElementById('gsiHint');
    const res = await C.api('auth.config', {}, { forceLive: true });
    const cid = res && res.success && res.data && res.data.googleClientId;
    if (!cid) {
      if (hint) hint.innerHTML = 'Google Client ID belum diisi. Superadmin dapat masuk melalui <code>#/darurat</code> untuk mengaturnya.';
      return;
    }

    const renderBtn = function () {
      if (!global.google || !global.google.accounts) return;
      global.google.accounts.id.initialize({
        client_id: cid,
        callback: async function (resp) {
          C.toast('Memverifikasi akun Google...', 'warn');
          const loginRes = await C.api('auth.google', { idToken: resp.credential }, { forceLive: true });
          if (loginRes && loginRes.success && loginRes.data) {
            C.Sesi.save(loginRes.data.token, loginRes.data.me, false);
            state.boot = loginRes.data.boot;
            C.Store.set('boot_' + loginRes.data.me.email, loginRes.data.boot);
            C.toast(loginRes.message || 'Berhasil masuk!');
            schedulePoll();
            go('dashboard');
          } else {
            C.toast((loginRes && loginRes.message) || 'Login Google gagal.', 'err');
          }
        }
      });
      const target = document.getElementById('g_id_signin_btn');
      if (target) {
        global.google.accounts.id.renderButton(target, { theme: 'outline', size: 'large', width: 360, text: 'signin_with', locale: 'id' });
        if (hint) hint.textContent = 'Pilih akun Google dinas Anda yang sudah didaftarkan oleh BPKAD.';
      }
    };

    if (!_gsiLoaded) {
      _gsiLoaded = true;
      const sc = document.createElement('script');
      sc.src = 'https://accounts.google.com/gsi/client';
      sc.async = true;
      sc.onload = renderBtn;
      document.head.appendChild(sc);
    } else {
      renderBtn();
    }
  }

  function bindPublicEvents() {
    const tglPass = document.getElementById('btnToggleDaruratPass');
    const inpPass = document.getElementById('inpDaruratPass');
    if (tglPass && inpPass) {
      tglPass.onclick = function () {
        inpPass.type = inpPass.type === 'password' ? 'text' : 'password';
      };
    }

    const fDarurat = document.getElementById('formDarurat');
    if (fDarurat) {
      fDarurat.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById('btnDaruratSubmit');
        const oldHtml = btn ? btn.innerHTML : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Menghubungkan ke server...'; }
        try {
          const fd = new FormData(fDarurat);
          const res = await C.api('auth.darurat', {
            username: String(fd.get('username') || '').trim(),
            password: String(fd.get('password') || '').trim()
          }, { forceLive: C.isGasUrlConfigured() });
          if (res && res.success && res.data) {
            C.Sesi.save(res.data.token, res.data.me, false);
            state.boot = res.data.boot;
            C.Store.set('boot_' + res.data.me.email, res.data.boot);
            state.setTab = 'rahasia';
            const rs = await C.api('rahasia.status', {});
            if (rs && rs.success) state.rahasiaStatus = rs.data || {};
            schedulePoll();
            C.toast('Berhasil masuk sebagai Superadmin Darurat. Segera isi Google Client ID & rotasi sandi.');
            go('pengaturan');
          } else {
            C.toast((res && res.message) || 'Login darurat ditolak.', 'err');
          }
        } finally {
          if (btn) { btn.disabled = false; btn.innerHTML = oldHtml; }
        }
      };
    }

    const fVer = document.getElementById('formVerifyQr');
    if (fVer) {
      fVer.onsubmit = function (e) {
        e.preventDefault();
        const kode = new FormData(fVer).get('kode');
        runVerifyQr(kode, '');
      };
    }
  }

  async function runVerifyQr(kode, sig) {
    state.verifyQuery = kode;
    const res = await C.api('verify.qr', { kode: kode, sig: sig }, { forceDemo: !C.isGasUrlConfigured() });
    state.verifyResult = res;
    if (state.route === 'verify') {
      document.getElementById('app').innerHTML = V.renderPublicVerify(state);
      bindPublicEvents();
    }
  }

  // ---------------- 4. SHELL EVENTS & SHORTCUTS ----------------
  function bindShellEvents() {
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.onclick = function () {
        const target = el.getAttribute('data-nav');
        if (target === 'input') {
          state.draftAsset = {};
          state.wizardStep = 1;
        }
        closeMobileMenu();
        go(target);
      };
    });

    const toggle = document.getElementById('btnMenuToggle');
    const backdrop = document.getElementById('mobileBackdrop');
    if (toggle) toggle.onclick = function () {
      document.getElementById('appSidebar').classList.toggle('open');
      backdrop.classList.toggle('open');
    };
    if (backdrop) backdrop.onclick = closeMobileMenu;

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) btnLogout.onclick = function () {
      C.Sesi.clear();
      state.boot = null;
      clearTimeout(_pollTimer);
      go('login');
    };

    const btnSync = document.getElementById('btnSyncNow');
    if (btnSync) btnSync.onclick = async function () {
      C.toast('Menyinkronkan data terbaru...');
      await syncBoot(true);
    };

    const btnGuide = document.getElementById('btnOpenGuide');
    if (btnGuide) btnGuide.onclick = function () {
      openGuideModal(state.route || 'dashboard');
    };

    const gs = document.getElementById('globalSearchInput');
    if (gs) {
      gs.oninput = function () {
        state.filters.q = gs.value;
        clearTimeout(_searchTimer);
        _searchTimer = setTimeout(function () {
          if (state.route !== 'aset') go('aset');
          else render();
        }, 260);
      };
    }
  }

  function closeMobileMenu() {
    const sb = document.getElementById('appSidebar');
    const bd = document.getElementById('mobileBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  // ---------------- 5. EVENT HANDLER TIAP HALAMAN ----------------
  function bindRouteEvents(r) {
    // Filter OPD/KIB di Dashboard
    const dOpd = document.getElementById('dashOpdFilter');
    const dKib = document.getElementById('dashKibFilter');
    if (dOpd) dOpd.onchange = function () { state.dashOpd = dOpd.value; render(); };
    if (dKib) dKib.onchange = function () { state.dashKib = dKib.value; render(); };

    document.querySelectorAll('[data-action="filter-opd-jump"]').forEach(function (tr) {
      tr.onclick = function () {
        state.filters.opd = tr.getAttribute('data-opd');
        go('aset');
      };
    });

    // Filter Multi-dimensi Daftar Aset & Label QR
    document.querySelectorAll('[data-filter]').forEach(function (sel) {
      sel.onchange = function () {
        state.filters[sel.getAttribute('data-filter')] = sel.value;
        render();
      };
    });
    const aSearch = document.getElementById('asetSearchInput');
    if (aSearch) {
      aSearch.oninput = function () {
        state.filters.q = aSearch.value;
        clearTimeout(_searchTimer);
        _searchTimer = setTimeout(render, 240);
      };
    }

    // Aksi baris tabel Aset
    document.querySelectorAll('[data-action="detail-aset"]').forEach(function (btn) {
      btn.onclick = function () { openAsetModal(btn.getAttribute('data-id')); };
    });
    document.querySelectorAll('[data-action="edit-aset"]').forEach(function (btn) {
      btn.onclick = function () {
        const a = (state.boot.assets || []).find(function (x) { return x.AsetID === btn.getAttribute('data-id'); });
        if (!a) return;
        state.draftAsset = Object.assign({}, a);
        state.wizardStep = 1;
        go('input');
      };
    });
    document.querySelectorAll('[data-action="propose-change"]').forEach(function (btn) {
      btn.onclick = function () {
        state.usulanAsetId = btn.getAttribute('data-id');
        go('usulan');
      };
    });
    document.querySelectorAll('[data-action="open-tanda-terima"]').forEach(function (btn) {
      btn.onclick = async function () {
        const res = await C.api('tandaterima.issue', { asetId: btn.getAttribute('data-id') });
        if (res && res.success) {
          state.tandaTerima = res.data;
          go('tanda-terima');
        } else {
          C.toast((res && res.message) || 'Gagal menerbitkan tanda terima.', 'err');
        }
      };
    });

    // Ekspor CSV & Excel (.xlsx lazy-load)
    const expCsv = document.getElementById('btnExportCsv');
    if (expCsv) expCsv.onclick = exportCsvNow;
    const expXlsx = document.getElementById('btnExportXlsx');
    if (expXlsx) expXlsx.onclick = exportXlsxNow;

    // Multi-pilih & aksi massal Daftar Aset
    const chkAll = document.getElementById('chkSelectAllAset');
    if (chkAll) {
      chkAll.onchange = function () {
        state.selectedAsetIds = chkAll.checked ? V.filterAssets(state).map(function (a) { return a.AsetID; }) : [];
        render();
      };
    }
    document.querySelectorAll('.chk-aset-row').forEach(function (chk) {
      chk.onchange = function () {
        const id = chk.value;
        const arr = state.selectedAsetIds || [];
        if (chk.checked && arr.indexOf(id) === -1) arr.push(id);
        else if (!chk.checked) state.selectedAsetIds = arr.filter(function (x) { return x !== id; });
        render();
      };
    });
    const bClr = document.getElementById('btnBulkClear');
    if (bClr) bClr.onclick = function () { state.selectedAsetIds = []; render(); };
    const bSub = document.getElementById('btnBulkSubmit');
    if (bSub) bSub.onclick = async function () {
      const ids = state.selectedAsetIds || [];
      if (!ids.length) return;
      const res = await C.api('aset.submit', { asetIds: ids });
      if (res && res.success) {
        C.toast(res.message);
        state.selectedAsetIds = [];
        await syncBoot(true);
      } else C.toast((res && res.message) || 'Gagal mengajukan massal.', 'err');
    };

    // Route-specific bindings
    if (r === 'input') bindWizardEvents();
    if (r === 'impor') bindImporEvents();
    if (r === 'cek-lapangan') bindCekLapanganEvents();
    if (r === 'antrean') bindAntreanEvents();
    if (r === 'review') bindReviewEvents();
    if (r === 'usulan') bindUsulanEvents();
    if (r === 'audit') bindAuditEvents();
    if (r === 'pengaturan') bindPengaturanEvents();
  }

  // ---- Wizard 5 Tahap ----
  function syncWizardInputs() {
    document.querySelectorAll('[data-wiz]').forEach(function (el) {
      state.draftAsset[el.getAttribute('data-wiz')] = el.value;
    });
  }

  function bindWizardEvents() {
    const pick = document.getElementById('wizPickKode');
    if (pick) pick.onchange = function () {
      const k = (state.boot.kodefikasi || []).find(function (x) { return x.KodeBarang === pick.value; });
      if (k) {
        state.draftAsset.KodeBarang = k.KodeBarang;
        state.draftAsset.GolonganKIB = k.GolonganKIB;
        if (!state.draftAsset.NamaBarang) state.draftAsset.NamaBarang = k.Uraian;
        render();
      }
    };

    document.querySelectorAll('[data-wiz-step]').forEach(function (btn) {
      btn.onclick = function () {
        syncWizardInputs();
        state.wizardStep = Number(btn.getAttribute('data-wiz-step'));
        render();
      };
    });

    const prev = document.getElementById('btnWizPrev');
    if (prev) prev.onclick = function () { syncWizardInputs(); state.wizardStep = Math.max(1, state.wizardStep - 1); render(); };
    const next = document.getElementById('btnWizNext');
    if (next) next.onclick = function () { syncWizardInputs(); state.wizardStep = Math.min(5, state.wizardStep + 1); render(); };

    const gpsBtn = document.getElementById('btnWizGps');
    if (gpsBtn) gpsBtn.onclick = function () { captureGps('wizGpsInput', 'KoordinatGPS'); };

    const fotoFile = document.getElementById('wizFotoFile');
    if (fotoFile) fotoFile.onchange = function () { handleDriveUpload(fotoFile.files[0], 'foto', 'FotoURL'); };
    const docFile = document.getElementById('wizDocFile');
    if (docFile) docFile.onchange = function () { handleDriveUpload(docFile.files[0], 'dokumen', 'DokumenURL'); };

    const saveDraft = document.getElementById('btnWizSaveDraft');
    if (saveDraft) saveDraft.onclick = function () { submitWizard(false); };
    const submitBtn = document.getElementById('btnWizSubmit');
    if (submitBtn) submitBtn.onclick = function () { openConfirmSubmitModal(); };

    document.querySelectorAll('[data-wiz-cond]').forEach(function (btn) {
      btn.onclick = function () {
        syncWizardInputs();
        state.draftAsset.Kondisi = btn.getAttribute('data-wiz-cond');
        render();
      };
    });
  }

  function openConfirmSubmitModal() {
    syncWizardInputs();
    const d = state.draftAsset || {};
    if (!d.KodeBarang || !d.NamaBarang) {
      C.toast('Kode Barang dan Nama Barang (Tahap 1) wajib diisi.', 'err');
      state.wizardStep = 1;
      render();
      return;
    }
    const modal = document.getElementById('modalRoot');
    modal.innerHTML = '<div class="modal-backdrop" id="modalBackdrop">' +
      '<div class="modal-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">' +
          '<div><span class="badge badge-info">Tahap Akhir</span><h3 style="margin:6px 0 0;">Konfirmasi Pengajuan Verifikasi Aset</h3></div>' +
          '<button type="button" class="btn btn-sm btn-outline" id="btnCloseConf">&times;</button>' +
        '</div>' +
        '<div style="background:var(--surface-low);padding:12px;border-radius:12px;font-size:13px;margin-bottom:12px;">' +
          '<strong>' + C.esc(d.NamaBarang) + '</strong><br>' +
          '<span class="mono">' + C.esc(d.KodeBarang) + '</span> • ' + C.esc(d.GolonganKIB || 'KIB B') + ' • ' + C.rp(d.NilaiPerolehan || 0) + '<br>' +
          'Kondisi: <strong>' + C.esc(d.Kondisi || 'Baik') + '</strong> • Pemegang: ' + C.esc(d.NamaPengguna || '-') +
        '</div>' +
        '<div style="padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px;margin-bottom:16px;">' +
          '<strong>Perhatian Penguncian Data:</strong> Setelah dikirim ke antrean verifikasi BPKAD, berkas menunggu validasi dan otomatis terkunci saat berstatus <em>Tervalidasi</em>.' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-outline" id="btnCancelConf">Periksa Kembali</button>' +
          '<button type="button" class="btn btn-primary" id="btnOkConf">' + C.ico('checkCircle', 16) + ' Ya, Ajukan ke BPKAD Sekarang</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    const close = function () { modal.innerHTML = ''; };
    document.getElementById('btnCloseConf').onclick = close;
    document.getElementById('btnCancelConf').onclick = close;
    document.getElementById('btnOkConf').onclick = function () { close(); submitWizard(true); };
  }

  async function submitWizard(ajukanLangsung) {
    syncWizardInputs();
    const d = Object.assign({}, state.draftAsset, { ajukanLangsung: ajukanLangsung });
    if (!d.KodeBarang || !d.NamaBarang) {
      C.toast('Kode Barang dan Nama Barang (Tahap 1) wajib diisi.', 'err');
      state.wizardStep = 1;
      render();
      return;
    }
    const res = await C.api('aset.save', d);
    if (res && res.success) {
      C.toast(res.message);
      const savedAsset = res.data && res.data.asset;
      state.draftAsset = {};
      state.wizardStep = 1;
      await syncBoot(true);
      if (ajukanLangsung && savedAsset) {
        const ttRes = await C.api('tandaterima.issue', { asetId: savedAsset.AsetID });
        if (ttRes && ttRes.success) {
          state.tandaTerima = ttRes.data;
          go('tanda-terima');
          return;
        }
      }
      go('aset');
    } else {
      C.toast((res && res.message) || 'Gagal menyimpan aset.', 'err');
    }
  }

  // ---- Impor Massal CSV / Excel ----
  function bindImporEvents() {
    const dl = document.getElementById('btnDownloadTemplate');
    if (dl) dl.onclick = function () {
      const csv = 'KodeBarang,GolonganKIB,NoRegistrasi,NamaBarang,MerkTipe,TahunPerolehan,NilaiPerolehan,Ruangan,NamaPengguna,NipPengguna,Kondisi\n' +
        '1.3.2.10.01.002,KIB B,2026-KIBB-00901,Laptop Pengurus Barang,Lenovo ThinkPad L14,2026,18500000,Ruang Sekretariat,Yohanes Koromat,198504122010011005,Baik\n';
      downloadBlob(csv, 'templat_impor_bmd_si_mantap.csv', 'text/csv;charset=utf-8;');
    };

    const inp = document.getElementById('importFileInput');
    if (inp) inp.onchange = async function () {
      const file = inp.files && inp.files[0];
      if (!file) return;
      let rawRows = [];
      if (/\.xlsx?$/i.test(file.name)) {
        await loadSheetJs();
        const buf = await file.arrayBuffer();
        const wb = global.XLSX.read(buf, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        rawRows = global.XLSX.utils.sheet_to_json(ws, { defval: '' });
      } else {
        const text = await file.text();
        rawRows = parseCsv(text);
      }

      const existingKeys = new Set((state.boot.assets || []).map(function (a) { return a.KodeBarang + '|' + a.NoRegistrasi; }));
      const valid = [];
      const errs = [];
      rawRows.forEach(function (r, idx) {
        if (!r.KodeBarang || !r.NamaBarang) {
          errs.push('Baris ' + (idx + 2) + ': KodeBarang atau NamaBarang kosong.');
          return;
        }
        const k = String(r.KodeBarang).trim() + '|' + String(r.NoRegistrasi || '').trim();
        if (r.NoRegistrasi && existingKeys.has(k)) {
          errs.push('Baris ' + (idx + 2) + ': Duplikat Kode+Register (' + k + ').');
          return;
        }
        valid.push(r);
      });
      state.importPreview = valid;
      state.importErrors = errs;
      render();
    };

    const runBtn = document.getElementById('btnRunImportBatch');
    if (runBtn) runBtn.onclick = async function () {
      const ajukan = document.getElementById('importTargetStatus').value === '1';
      const res = await C.api('aset.importBatch', { rows: state.importPreview, ajukanLangsung: ajukan });
      if (res && res.success) {
        C.toast(res.message);
        state.importPreview = [];
        state.importErrors = [];
        await syncBoot(true);
        go('aset');
      } else {
        C.toast((res && res.message) || 'Gagal mengimpor batch.', 'err');
      }
    };
  }

  // ---- Cek Lapangan & Scan QR ----
  function bindCekLapanganEvents() {
    const sel = document.getElementById('cekSelectAset');
    if (sel) sel.onchange = function () { state.cekAsetId = sel.value; render(); };

    const btnCam = document.getElementById('btnStartQrCam');
    const btnStop = document.getElementById('btnStopQrCam');
    const camWrap = document.getElementById('qrCamWrap');
    const vid = document.getElementById('qrVideo');
    if (btnCam && vid) {
      btnCam.onclick = function () {
        camWrap.classList.remove('hidden');
        btnCam.classList.add('hidden');
        btnStop.classList.remove('hidden');
        QR.startCamera(vid, function (rawVal) {
          C.toast('QR terdeteksi!');
          let kode = rawVal;
          const m = String(rawVal).match(/kode=([^&]+)/);
          if (m) kode = decodeURIComponent(m[1]);
          const found = (state.boot.assets || []).find(function (a) { return a.KodeQR === kode || a.AsetID === kode || a.NoRegistrasi === kode; });
          if (found) {
            state.cekAsetId = found.AsetID;
            render();
          } else {
            C.toast('Aset untuk QR "' + kode + '" tidak ditemukan di OPD Anda.', 'warn');
          }
        }, function (err) {
          C.toast(err, 'err');
        });
      };
    }
    if (btnStop) btnStop.onclick = function () {
      QR.stopCamera();
      camWrap.classList.add('hidden');
      btnStop.classList.add('hidden');
      btnCam.classList.remove('hidden');
    };

    const gpsBtn = document.getElementById('btnCekGps');
    if (gpsBtn) gpsBtn.onclick = function () { captureGps('cekGpsInput'); };

    const fotoFile = document.getElementById('cekFotoFile');
    if (fotoFile) fotoFile.onchange = async function () {
      const url = await uploadFileAndGetUrl(fotoFile.files[0], 'foto');
      if (url) document.getElementById('cekFotoUrl').value = url;
    };

    const form = document.getElementById('formCekFisik');
    if (form) form.onsubmit = async function (e) {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {};
      fd.forEach(function (v, k) { payload[k] = v; });
      const res = await C.api('cek.save', payload);
      if (res && res.success) {
        C.toast(res.message);
        await syncBoot(true);
      } else {
        C.toast((res && res.message) || 'Gagal menyimpan checklist.', 'err');
      }
    };
  }

  // ---- Antrean & Review BPKAD ----
  function bindAntreanEvents() {
    document.querySelectorAll('[data-antrean-tab]').forEach(function (btn) {
      btn.onclick = function () { state.antreanTab = btn.getAttribute('data-antrean-tab'); render(); };
    });
    document.querySelectorAll('[data-action="open-review"]').forEach(function (btn) {
      btn.onclick = function () { state.reviewAsetId = btn.getAttribute('data-id'); state.revZoom = 1; go('review'); };
    });
    document.querySelectorAll('[data-action="decide-usulan"]').forEach(function (btn) {
      btn.onclick = async function () {
        const res = await C.api('usulan.decide', { usulanId: btn.getAttribute('data-id'), keputusan: btn.getAttribute('data-dec') });
        if (res && res.success) {
          C.toast(res.message);
          await syncBoot(true);
        } else {
          C.toast((res && res.message) || 'Gagal memproses usulan.', 'err');
        }
      };
    });
  }

  function bindReviewEvents() {
    document.querySelectorAll('[data-rev-tab]').forEach(function (btn) {
      btn.onclick = function () { state.reviewViewerTab = btn.getAttribute('data-rev-tab'); render(); };
    });
    document.querySelectorAll('[data-rev-photo]').forEach(function (btn) {
      btn.onclick = function () { state.revPhotoIdx = Number(btn.getAttribute('data-rev-photo')); render(); };
    });
    const zi = document.getElementById('btnZoomIn');
    const zo = document.getElementById('btnZoomOut');
    const rot = document.getElementById('btnRotateImg');
    if (zi) zi.onclick = function () { state.revZoom = Math.min(2.2, (state.revZoom || 1) + 0.2); render(); };
    if (zo) zo.onclick = function () { state.revZoom = Math.max(0.6, (state.revZoom || 1) - 0.2); render(); };
    if (rot) rot.onclick = function () { state.revRot = ((state.revRot || 0) + 90) % 360; render(); };

    const approve = document.getElementById('btnApproveAset');
    const ret = document.getElementById('btnReturnAset');
    const unlock = document.getElementById('btnUnlockAset');

    if (approve) approve.onclick = async function () {
      const cat = (document.getElementById('revCatatan') || {}).value || '';
      const res = await C.api('verif.decide', { asetId: state.reviewAsetId, keputusan: 'SETUJUI', catatan: cat });
      if (res && res.success) { C.toast(res.message); await syncBoot(true); go('antrean'); }
      else C.toast((res && res.message) || 'Gagal menyetujui.', 'err');
    };
    if (ret) ret.onclick = async function () {
      const cat = (document.getElementById('revCatatan') || {}).value || '';
      if (!cat.trim()) { C.toast('Isi catatan revisi terlebih dahulu.', 'warn'); return; }
      const res = await C.api('verif.decide', { asetId: state.reviewAsetId, keputusan: 'REVISI', catatan: cat });
      if (res && res.success) { C.toast(res.message); await syncBoot(true); go('antrean'); }
      else C.toast((res && res.message) || 'Gagal mengembalikan.', 'err');
    };
    if (unlock) unlock.onclick = async function () {
      const cat = (document.getElementById('revCatatan') || {}).value || 'Pembukaan kunci oleh Admin BPKAD';
      const res = await C.api('verif.unlock', { asetId: state.reviewAsetId, alasan: cat });
      if (res && res.success) { C.toast(res.message); await syncBoot(true); }
      else C.toast((res && res.message) || 'Gagal membuka kunci.', 'err');
    };
  }

  // ---- Usulan Pemutakhiran ----
  function bindUsulanEvents() {
    const f = document.getElementById('formUsulan');
    if (f) f.onsubmit = async function (e) {
      e.preventDefault();
      const fd = new FormData(f);
      const dataBaru = {};
      if (fd.get('KondisiBaru')) dataBaru.Kondisi = fd.get('KondisiBaru');
      if (fd.get('StatusBaru')) dataBaru.StatusPenggunaan = fd.get('StatusBaru');
      if (fd.get('RuanganBaru')) dataBaru.Ruangan = fd.get('RuanganBaru');
      if (fd.get('PemegangBaru')) dataBaru.NamaPengguna = fd.get('PemegangBaru');
      const res = await C.api('usulan.create', {
        AsetID: fd.get('AsetID'),
        JenisUsulan: fd.get('JenisUsulan'),
        Alasan: fd.get('Alasan'),
        DataBaru: dataBaru
      });
      if (res && res.success) { C.toast(res.message); await syncBoot(true); }
      else C.toast((res && res.message) || 'Gagal mengirim tiket.', 'err');
    };
  }

  // ---- Audit & Pengaturan & Migrasi ----
  async function bindAuditEvents() {
    const btn = document.getElementById('btnRefreshLogs');
    if (btn) btn.onclick = loadLogsNow;
    if (!state.logs.length) loadLogsNow();
  }

  async function loadLogsNow() {
    const res = await C.api('audit.list', {});
    if (res && res.success && res.data) {
      state.logs = res.data.logs || [];
      if (state.route === 'audit') {
        document.getElementById('app').innerHTML = V.renderShell(state, V.renderAudit(state));
        bindShellEvents();
        const btn = document.getElementById('btnRefreshLogs');
        if (btn) btn.onclick = loadLogsNow;
      }
    }
  }

  function bindPengaturanEvents() {
    document.querySelectorAll('[data-set-tab]').forEach(function (btn) {
      btn.onclick = async function () {
        state.setTab = btn.getAttribute('data-set-tab');
        if (state.setTab === 'users') {
          const r = await C.api('user.list', {});
          if (r && r.success) state.users = r.data.users || [];
        } else if (state.setTab === 'rahasia') {
          const r = await C.api('rahasia.status', {});
          if (r && r.success) state.rahasiaStatus = r.data || {};
        }
        render();
      };
    });

    const fUser = document.getElementById('formUserSave');
    if (fUser) fUser.onsubmit = async function (e) {
      e.preventDefault();
      const fd = new FormData(fUser);
      const p = {}; fd.forEach(function (v, k) { p[k] = v; });
      const res = await C.api('user.save', p);
      if (res && res.success) {
        if (C.Sesi.me && p.Email && C.Sesi.me.email.toLowerCase() === String(p.Email).trim().toLowerCase() && p.NamaLengkap) {
          C.Sesi.me.nama = String(p.NamaLengkap).trim();
          C.Sesi.save(C.Sesi.token, C.Sesi.me, C.Sesi.demoMode);
        }
        C.toast(res.message);
        const r = await C.api('user.list', {});
        if (r && r.success) state.users = r.data.users || [];
        render();
      } else C.toast((res && res.message) || 'Gagal menyimpan pengguna.', 'err');
    };

    const btnResetUser = document.getElementById('btnResetUserForm');
    if (btnResetUser && fUser) btnResetUser.onclick = function () { fUser.reset(); };

    document.querySelectorAll('[data-action="edit-user"]').forEach(function (btn) {
      btn.onclick = function () {
        if (!fUser) return;
        const email = btn.getAttribute('data-email');
        const u = (state.users || []).find(function (x) { return String(x.Email || '').toLowerCase() === String(email || '').toLowerCase(); });
        if (!u) return;
        fUser.elements.Email.value = u.Email || '';
        fUser.elements.NamaLengkap.value = u.NamaLengkap || '';
        fUser.elements.NIP.value = u.NIP || '';
        fUser.elements.Role.value = u.Role || 'operator';
        fUser.elements.OpdID.value = u.OpdID || 'OPD-01';
        fUser.elements.NoWA.value = u.NoWA || '';
        fUser.elements.Status.value = u.Status || 'Aktif';
        fUser.elements.NamaLengkap.focus();
        C.toast('Mengedit pengguna ' + (u.NamaLengkap || u.Email));
      };
    });

    document.querySelectorAll('[data-action="del-user"]').forEach(function (btn) {
      btn.onclick = async function () {
        const email = btn.getAttribute('data-email');
        const userId = btn.getAttribute('data-id');
        if (!confirm('Hapus pengguna "' + email + '" dari daftar akses?')) return;
        const res = await C.api('user.delete', { email: email, userId: userId });
        if (res && res.success) {
          C.toast(res.message);
          const r = await C.api('user.list', {});
          if (r && r.success) state.users = r.data.users || [];
          render();
        } else C.toast((res && res.message) || 'Gagal menghapus pengguna.', 'err');
      };
    });

    const bindSecretForm = function (formId, key) {
      const f = document.getElementById(formId);
      if (!f) return;
      f.onsubmit = async function (e) {
        e.preventDefault();
        const val = new FormData(f).get('nilai');
        const res = await C.api('rahasia.simpan', { kunci: key, nilai: val });
        if (res && res.success) {
          C.toast(res.message);
          f.reset();
          const st = await C.api('rahasia.status', {});
          if (st && st.success) state.rahasiaStatus = st.data;
          render();
        } else C.toast((res && res.message) || 'Gagal menyimpan.', 'err');
      };
    };
    bindSecretForm('formSaveClientId', 'GOOGLE_CLIENT_ID');
    bindSecretForm('formSaveFonnte', 'FONNTE_TOKEN');

    const fRot = document.getElementById('formRotasiDarurat');
    if (fRot) fRot.onsubmit = async function (e) {
      e.preventDefault();
      const res = await C.api('darurat.rotasi', { passwordBaru: new FormData(fRot).get('passwordBaru') });
      if (res && res.success) { C.toast(res.message); fRot.reset(); }
      else C.toast((res && res.message) || 'Gagal rotasi sandi.', 'err');
    };

    const runMig = async function (isRun) {
      const f = document.getElementById('formMigrasi');
      const fd = new FormData(f);
      const sheets = fd.getAll('sheets');
      const source = fd.get('source');
      const overwrite = !!fd.get('overwrite');
      if (!source) { C.toast('Tempel URL/ID spreadsheet lama.', 'warn'); return; }
      if (isRun && !confirm('Jalankan import migrasi database ke spreadsheet baru?')) return;
      const res = await C.api(isRun ? 'migrasi.run' : 'migrasi.scan', { source: source, sheets: sheets, overwrite: overwrite });
      if (res && res.success) {
        state.migResult = res.data;
        C.toast(res.message);
        if (isRun) await syncBoot(true);
        render();
      } else C.toast((res && res.message) || 'Migrasi gagal.', 'err');
    };
    const bScan = document.getElementById('btnMigScan');
    const bRun = document.getElementById('btnMigRun');
    if (bScan) bScan.onclick = function () { runMig(false); };
    if (bRun) bRun.onclick = function () { runMig(true); };

    bindSkpdImportEvents();
  }

  function normSkpdRow(raw, idx, existingKodes) {
    const mapped = {};
    Object.keys(raw || {}).forEach(function (k) {
      const nk = String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const val = String(raw[k] === undefined || raw[k] === null ? '' : raw[k]).trim();
      if (nk === 'nomor' || nk === 'no') mapped.Nomor = val;
      else if (nk === 'kodeskpd' || nk === 'kodeopd' || nk === 'kode') mapped.KodeSKPD = val;
      else if (nk === 'namaskpd' || nk === 'namaopd') mapped.NamaSKPD = val;
      else if (nk === 'namajabatan' || nk === 'jabatan' || nk === 'jabatanpenggunabarang' || nk === 'namajabatanpenggunabarang') mapped.NamaJabatan = val;
      else if (nk === 'namapenggunabarang' || nk === 'penggunabarang' || nk === 'kepalaopd') mapped.NamaPenggunaBarang = val;
      else if (nk === 'nippenggunabarang' || nk === 'nippengunabarang' || nk === 'nipkepala') mapped.NipPenggunaBarang = val.replace(/[^0-9]/g, '');
      else if (nk === 'namajabatanpengelolabarang' || nk === 'jabatanpengelolabarang') mapped.NamaJabatanPengelolaBarang = val;
      else if (nk === 'namapengelolabarang' || nk === 'pengelolabarang') mapped.NamaPengelolaBarang = val;
      else if (nk === 'nippengelolabarang') mapped.NIPPengelolaBarang = val.replace(/[^0-9]/g, '');
      else if (nk === 'singkatan') mapped.Singkatan = val;
      else if (nk === 'distrik') mapped.Distrik = val;
    });
    if (!mapped.Nomor) mapped.Nomor = String(idx + 1);
    mapped._exists = !!(mapped.KodeSKPD && existingKodes.has(mapped.KodeSKPD.toLowerCase()));
    return mapped;
  }

  function bindSkpdImportEvents() {
    const btnAdd = document.getElementById('btnAddSkpdModal');
    if (btnAdd) btnAdd.onclick = function () { openSkpdModal(null); };

    document.querySelectorAll('[data-action="edit-skpd"]').forEach(function (btn) {
      btn.onclick = function () {
        const id = btn.getAttribute('data-id');
        const opd = ((state.boot && state.boot.opds) || []).find(function (o) { return o.OpdID === id; });
        if (opd) openSkpdModal(opd);
      };
    });

    document.querySelectorAll('[data-action="del-skpd"]').forEach(function (btn) {
      btn.onclick = async function () {
        const id = btn.getAttribute('data-id');
        const opd = ((state.boot && state.boot.opds) || []).find(function (o) { return o.OpdID === id; });
        if (!confirm('Hapus SKPD "' + ((opd && opd.NamaOPD) || id) + '" dari daftar?')) return;
        const res = await C.api('master.deleteOpd', { opdId: id });
        if (res && res.success) {
          C.toast(res.message);
          await syncBoot(true);
          render();
        } else {
          C.toast((res && res.message) || 'Gagal menghapus SKPD.', 'err');
        }
      };
    });

    const chk = document.getElementById('skpdOverwriteCheck');
    if (chk) chk.onchange = function () { state.skpdOverwrite = !!chk.checked; };

    const inp = document.getElementById('skpdImportInput');
    if (inp) inp.onchange = async function () {
      const file = inp.files && inp.files[0];
      if (!file) return;
      try {
        let rawRows = [];
        if (/\.xlsx?$/i.test(file.name)) {
          await loadSheetJs();
          const buf = await file.arrayBuffer();
          const wb = global.XLSX.read(buf, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          rawRows = global.XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
        } else {
          const text = await file.text();
          rawRows = parseCsv(text);
        }

        const existingKodes = new Set(((state.boot && state.boot.opds) || []).map(function (o) {
          return String(o.KodeOPD || '').trim().toLowerCase();
        }));
        const valid = [];
        const errs = [];
        rawRows.forEach(function (raw, idx) {
          const r = normSkpdRow(raw, idx, existingKodes);
          if (!r.KodeSKPD || !r.NamaSKPD) {
            errs.push('Baris ' + (idx + 2) + ': Kode SKPD atau Nama SKPD wajib diisi.');
            return;
          }
          valid.push(r);
        });
        state.skpdImportPreview = valid;
        state.skpdImportErrors = errs;
        render();
      } catch (err) {
        C.toast((err && err.message) || 'Gagal membaca file Excel/CSV SKPD.', 'err');
      }
    };

    const runBtn = document.getElementById('btnRunSkpdImport');
    if (runBtn) runBtn.onclick = async function () {
      const res = await C.api('master.importOpdBatch', {
        rows: state.skpdImportPreview,
        overwrite: state.skpdOverwrite !== false
      });
      if (res && res.success) {
        C.toast(res.message);
        state.skpdImportPreview = [];
        state.skpdImportErrors = [];
        await syncBoot(true);
        render();
      } else {
        C.toast((res && res.message) || 'Gagal mengimpor daftar SKPD.', 'err');
      }
    };
  }

  function openSkpdModal(opd) {
    const isEdit = !!opd;
    const o = opd || {};
    const modal = document.getElementById('modalRoot');
    modal.innerHTML = '<div class="modal-backdrop" id="skpdModalBackdrop">' +
      '<div class="modal-box" style="max-width:640px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:14px;">' +
          '<div><div class="eyebrow">Master Data SKPD / OPD</div><h3 style="margin:2px 0;">' + (isEdit ? 'Edit SKPD (' + C.esc(o.OpdID) + ')' : 'Tambah SKPD Baru') + '</h3></div>' +
          '<button type="button" class="btn btn-sm btn-outline" id="btnCloseSkpdModal">&times;</button>' +
        '</div>' +
        '<form id="formSkpdModal" style="display:flex;flex-direction:column;gap:10px;">' +
          (isEdit ? '<input type="hidden" name="OpdID" value="' + C.esc(o.OpdID) + '">' : '') +
          '<div class="grid-3">' +
            '<div class="field"><label>Nomor</label><input class="input mono" name="Nomor" value="' + C.esc(o.Nomor || '') + '" placeholder="1"></div>' +
            '<div class="field"><label>Kode SKPD *</label><input class="input mono" name="KodeOPD" required value="' + C.esc(o.KodeOPD || '') + '" placeholder="03.01.01"></div>' +
            '<div class="field"><label>Singkatan</label><input class="input" name="Singkatan" value="' + C.esc(o.Singkatan || '') + '" placeholder="Otomatis jika kosong"></div>' +
          '</div>' +
          '<div class="field"><label>Nama SKPD *</label><input class="input" name="NamaOPD" required value="' + C.esc(o.NamaOPD || '') + '" placeholder="Nama lengkap dinas / badan"></div>' +
          '<div style="padding:10px 12px;border-radius:10px;background:var(--surface-low);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">' +
            '<div style="font-size:11.5px;font-weight:800;color:var(--navy);text-transform:uppercase;">Pengguna Barang (Kepala SKPD)</div>' +
            '<div class="field"><label>Nama Jabatan</label><input class="input" name="NamaJabatan" value="' + C.esc(o.NamaJabatan || '') + '" placeholder="Kepala Dinas ..."></div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>Nama Pengguna Barang</label><input class="input" name="KepalaOPD" value="' + C.esc(o.KepalaOPD || '') + '"></div>' +
              '<div class="field"><label>Nip Pengguna Barang</label><input class="input mono" name="NIPKepala" value="' + C.esc(o.NIPKepala || '') + '"></div>' +
            '</div>' +
          '</div>' +
          '<div style="padding:10px 12px;border-radius:10px;background:var(--surface-low);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">' +
            '<div style="font-size:11.5px;font-weight:800;color:var(--navy);text-transform:uppercase;">Pengelola Barang</div>' +
            '<div class="field"><label>Nama Jabatan Pengelola Barang</label><input class="input" name="JabatanPengelolaBarang" value="' + C.esc(o.JabatanPengelolaBarang || '') + '" placeholder="Sekretaris Daerah selaku Pengelola Barang"></div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>Nama Pengelola Barang</label><input class="input" name="NamaPengelolaBarang" value="' + C.esc(o.NamaPengelolaBarang || '') + '"></div>' +
              '<div class="field"><label>NIP Pengelola Barang</label><input class="input mono" name="NIPPengelolaBarang" value="' + C.esc(o.NIPPengelolaBarang || '') + '"></div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px;">' +
            '<button type="button" class="btn btn-outline" id="btnCancelSkpdModal">Batal</button>' +
            '<button type="submit" class="btn btn-primary">' + (isEdit ? 'Simpan Perubahan SKPD' : 'Tambah SKPD') + '</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';
    const close = function () { modal.innerHTML = ''; };
    document.getElementById('btnCloseSkpdModal').onclick = close;
    document.getElementById('btnCancelSkpdModal').onclick = close;
    document.getElementById('skpdModalBackdrop').onclick = function (e) { if (e.target.id === 'skpdModalBackdrop') close(); };
    document.getElementById('formSkpdModal').onsubmit = async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const p = {};
      fd.forEach(function (v, k) { p[k] = v; });
      const res = await C.api('master.saveOpd', p);
      if (res && res.success) {
        C.toast(res.message);
        close();
        await syncBoot(true);
        render();
      } else {
        C.toast((res && res.message) || 'Gagal menyimpan SKPD.', 'err');
      }
    };
  }

  // ---------------- 6. MODAL DETAIL ASET & HELPERS ----------------
  function openAsetModal(asetId) {
    const a = (state.boot.assets || []).find(function (x) { return x.AsetID === asetId; });
    if (!a) return;
    const photo = C.assetPhoto(a);
    const verifyUrl = (location.origin + location.pathname) + '#/verify?kode=' + encodeURIComponent(a.KodeQR || a.AsetID) + '&sig=' + encodeURIComponent(a.HmacQR || '');
    const modal = document.getElementById('modalRoot');
    modal.innerHTML = '<div class="modal-backdrop" id="modalBackdrop">' +
      '<div class="modal-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:14px;">' +
          '<div><div class="eyebrow">' + C.esc(a.GolonganKIB) + ' • ' + C.esc(a.NoRegistrasi) + '</div><h3 style="margin:2px 0;">' + C.esc(a.NamaBarang) + '</h3></div>' +
          '<button type="button" class="btn btn-sm btn-outline" id="btnCloseModal">&times;</button>' +
        '</div>' +
        (photo ? '<img src="' + C.esc(photo) + '" alt="' + C.esc(a.NamaBarang) + '" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin-bottom:12px;border:1px solid var(--border);">' : '') +
        '<div style="display:flex;gap:14px;align-items:center;background:var(--surface-low);padding:12px;border-radius:12px;margin-bottom:14px;">' +
          '<div style="background:#fff;padding:6px;border-radius:8px;">' + QR.svg(verifyUrl, 96) + '</div>' +
          '<div style="font-size:12.5px;line-height:1.5;">' +
            '<strong>Kode Barang:</strong> <span class="mono">' + C.esc(a.KodeBarang) + '</span><br>' +
            '<strong>Nilai Perolehan:</strong> ' + C.rp(a.NilaiPerolehan) + '<br>' +
            '<strong>Lokasi:</strong> ' + C.esc(a.UnitKerja + ' / ' + a.Ruangan) + '<br>' +
            '<strong>Pemegang:</strong> ' + C.esc(a.NamaPengguna) + ' (' + C.esc(a.NipPengguna) + ')<br>' +
            '<strong>Status:</strong> ' + C.statusBadge(a.StatusValidasi) +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-outline" id="btnModalCek">Cek Fisik Lapangan</button>' +
          '<button type="button" class="btn btn-primary" id="btnModalTandaTerima">Cetak Tanda Terima A4</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    document.getElementById('btnCloseModal').onclick = function () { modal.innerHTML = ''; };
    document.getElementById('modalBackdrop').onclick = function (e) { if (e.target.id === 'modalBackdrop') modal.innerHTML = ''; };
    document.getElementById('btnModalCek').onclick = function () { modal.innerHTML = ''; state.cekAsetId = asetId; go('cek-lapangan'); };
    document.getElementById('btnModalTandaTerima').onclick = async function () {
      modal.innerHTML = '';
      const res = await C.api('tandaterima.issue', { asetId: asetId });
      if (res && res.success) { state.tandaTerima = res.data; go('tanda-terima'); }
    };
  }

  function captureGps(inputId, wizField) {
    if (!navigator.geolocation) { C.toast('Browser tidak mendukung GPS.', 'warn'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      const val = pos.coords.latitude.toFixed(6) + ', ' + pos.coords.longitude.toFixed(6);
      const inp = document.getElementById(inputId);
      if (inp) inp.value = val;
      if (wizField) state.draftAsset[wizField] = val;
      C.toast('Koordinat GPS dicatat: ' + val);
    }, function (err) {
      C.toast('Gagal mengambil GPS: ' + err.message, 'warn');
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  async function handleDriveUpload(file, jenis, wizField) {
    const url = await uploadFileAndGetUrl(file, jenis);
    if (url) {
      state.draftAsset[wizField] = url;
      render();
    }
  }

  async function uploadFileAndGetUrl(file, jenis) {
    if (!file) return '';
    if (C.Sesi.demoMode) {
      C.toast('Mode Simulasi: lampiran dicatat secara lokal.');
      return 'https://drive.google.com/file/d/SIMULASI_' + encodeURIComponent(file.name) + '/view';
    }
    C.toast('Mengunggah berkas ke Google Drive...', 'warn');
    let b64 = '';
    let mime = file.type;
    if (file.type.indexOf('image/') === 0) {
      b64 = await compressImage(file, 1280, 0.78);
      mime = 'image/jpeg';
    } else {
      b64 = await fileToBase64(file);
    }
    const res = await C.api('upload.file', { base64: b64, mimeType: mime, filename: file.name, jenis: jenis });
    if (res && res.success && res.data) {
      C.toast('Berkas tersimpan di Google Drive.');
      return res.data.url;
    }
    C.toast((res && res.message) || 'Gagal mengunggah berkas.', 'err');
    return '';
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function compressImage(file, maxDim, quality) {
    return new Promise(function (resolve) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
          else { w = Math.round(w * (maxDim / h)); h = maxDim; }
        }
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality || 0.8));
      };
      img.src = url;
    });
  }

  function parseCsv(text) {
    const lines = text.replace(/\r/g, '').split('\n').filter(Boolean);
    if (lines.length < 2) return [];
    const sep = lines[0].indexOf(';') > -1 ? ';' : ',';
    const headers = lines[0].split(sep).map(function (h) { return h.trim().replace(/^"|"$/g, ''); });
    return lines.slice(1).map(function (line) {
      const cols = line.split(sep).map(function (c) { return c.trim().replace(/^"|"$/g, ''); });
      const o = {};
      headers.forEach(function (h, i) { if (h) o[h] = cols[i] || ''; });
      return o;
    });
  }

  function exportCsvNow() {
    const rows = V.filterAssets(state);
    const cols = ['NoRegistrasi', 'KodeBarang', 'GolonganKIB', 'NamaBarang', 'MerkTipe', 'TahunPerolehan', 'NilaiPerolehan', 'OpdID', 'UnitKerja', 'Ruangan', 'NamaPengguna', 'NipPengguna', 'Kondisi', 'StatusPenggunaan', 'StatusValidasi'];
    const lines = [cols.join(',')].concat(rows.map(function (r) {
      return cols.map(function (c) { return '"' + String(r[c] === undefined ? '' : r[c]).replace(/"/g, '""') + '"'; }).join(',');
    }));
    downloadBlob(lines.join('\n'), 'rekap_bmd_si_mantap.csv', 'text/csv;charset=utf-8;');
  }

  async function exportXlsxNow() {
    await loadSheetJs();
    const rows = V.filterAssets(state).map(function (r) {
      return {
        NoRegistrasi: r.NoRegistrasi, KodeBarang: r.KodeBarang, GolonganKIB: r.GolonganKIB,
        NamaBarang: r.NamaBarang, MerkTipe: r.MerkTipe, TahunPerolehan: r.TahunPerolehan,
        NilaiPerolehan: r.NilaiPerolehan, NilaiBuku: r.NilaiBuku, OpdID: r.OpdID,
        UnitKerja: r.UnitKerja, Ruangan: r.Ruangan, NamaPengguna: r.NamaPengguna,
        NipPengguna: r.NipPengguna, Kondisi: r.Kondisi, StatusValidasi: r.StatusValidasi
      };
    });
    const ws = global.XLSX.utils.json_to_sheet(rows);
    const wb = global.XLSX.utils.book_new();
    global.XLSX.utils.book_append_sheet(wb, ws, 'AsetBMD');
    global.XLSX.writeFile(wb, 'rekap_bmd_si_mantap.xlsx');
  }

  function loadSheetJs() {
    if (global.XLSX) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Gagal memuat pustaka Excel.')); };
      document.head.appendChild(s);
    });
  }

  function openGuideModal(routeKey) {
    const modal = document.getElementById('modalRoot');
    if (!modal) return;
    modal.innerHTML = V.renderGuideModal(routeKey || state.route || 'dashboard');
    const close = function () { modal.innerHTML = ''; };
    const b1 = document.getElementById('btnCloseGuide');
    const b2 = document.getElementById('btnOkGuide');
    const bd = document.getElementById('guideBackdrop');
    if (b1) b1.onclick = close;
    if (b2) b2.onclick = close;
    if (bd) bd.onclick = function (e) { if (e.target === bd) close(); };
    modal.querySelectorAll('[data-guide-tab]').forEach(function (btn) {
      btn.onclick = function () { openGuideModal(btn.getAttribute('data-guide-tab')); };
    });
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // ---------------- 7. BOOTSTRAP & KEYBOARD SHORTCUTS ----------------
  global.addEventListener('hashchange', render);
  global.addEventListener('simantap:unauthorized', function () {
    C.toast('Sesi berakhir. Silakan masuk kembali.', 'warn');
    go('login');
  });

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const inp = document.getElementById('asetSearchInput') || document.getElementById('globalSearchInput');
      if (inp) inp.focus();
    } else if (e.key === 'Escape') {
      const m = document.getElementById('modalRoot');
      if (m) m.innerHTML = '';
    }
  });

  C.Sesi.load();
  render();
  if (C.Sesi.me) {
    syncBoot(false);
    schedulePoll();
  }
})(window);
