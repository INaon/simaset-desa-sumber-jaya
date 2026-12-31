
/* =====================================================
   SIMASET DESA SUMBER JAYA
   APPLICATION JAVASCRIPT
===================================================== */

const SIMASET_APP = {
  user: null,
  idToken: null,
  bootstrap: null
};

/* =====================================================
   FORMAT ANGKA
===================================================== */

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(
    Number(value) || 0
  );
}

function formatRupiah(value) {
  return 'Rp ' + formatNumber(value);
}

/* =====================================================
   STATUS SISTEM
===================================================== */

function setStatus(message, type = 'info') {
  const element = document.getElementById('systemStatus');

  if (!element) return;

  element.textContent = message;

  const styles = {
    info: {
      background: '#fff4d8',
      color: '#946c16'
    },
    success: {
      background: '#e4f5eb',
      color: '#217346'
    },
    error: {
      background: '#fde8e7',
      color: '#b42318'
    }
  };

  const style = styles[type] || styles.info;

  element.style.background = style.background;
  element.style.color = style.color;
}

/* =====================================================
   REQUEST KE GOOGLE APPS SCRIPT
===================================================== */

async function apiRequest(action, data = {}) {
  if (!SIMASET_APP.idToken) {
    throw new Error('Silakan login menggunakan Google terlebih dahulu.');
  }

  const response = await fetch(SIMASET_CONFIG.API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      action: action,
      idToken: SIMASET_APP.idToken,
      data: data
    }),
    redirect: 'follow'
  });

  if (!response.ok) {
    throw new Error('Gagal menghubungi server SIMASET.');
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(
      result.message || 'Permintaan API gagal.'
    );
  }

  return result.data;
}

/* =====================================================
   GOOGLE LOGIN
===================================================== */

function initializeGoogleLogin() {
  if (
    typeof google === 'undefined' ||
    !google.accounts ||
    !google.accounts.id
  ) {
    setStatus('Layanan Google Login belum tersedia.', 'error');
    return;
  }

  google.accounts.id.initialize({
    client_id: SIMASET_CONFIG.GOOGLE_CLIENT_ID,
    callback: handleGoogleLogin
  });

  const profile = document.getElementById('userProfile');

  if (profile) {
    profile.innerHTML = `
      <div id="googleLoginButton"></div>
    `;

    google.accounts.id.renderButton(
      document.getElementById('googleLoginButton'),
      {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular'
      }
    );
  }

  setStatus('Silakan login dengan Google.');
}

/* =====================================================
   PROSES LOGIN GOOGLE
===================================================== */

async function handleGoogleLogin(response) {
  try {
    setStatus('Memverifikasi akun Google...');

    if (!response || !response.credential) {
      throw new Error('Google ID Token tidak ditemukan.');
    }

    SIMASET_APP.idToken = response.credential;

    const bootstrap = await apiRequest('bootstrap');

    SIMASET_APP.bootstrap = bootstrap;
    SIMASET_APP.user = bootstrap.user;

    renderUserProfile();
    renderDashboard(bootstrap);
     initAssetModule(bootstrap);

    setStatus('Terhubung ke database SIMASET.', 'success');

  } catch (error) {
    SIMASET_APP.idToken = null;
    SIMASET_APP.user = null;
    SIMASET_APP.bootstrap = null;

    console.error('Login error:', error);

    setStatus(error.message, 'error');

    alert(
      'Login SIMASET gagal:\n\n' + error.message
    );
  }
}

/* =====================================================
   PROFIL PENGGUNA
===================================================== */

function renderUserProfile() {
  const profile = document.getElementById('userProfile');

  if (!profile || !SIMASET_APP.user) return;

  profile.textContent =
    SIMASET_APP.user.nama ||
    SIMASET_APP.user.email ||
    'Administrator';
}

/* =====================================================
   DASHBOARD
===================================================== */

function renderDashboard(data) {
  if (!data) return;

  const summary = data.summary || {};

  const total = Number(
    summary.total_aset ?? summary.totalAset ?? 0
  );

  const totalValue = Number(
    summary.total_nilai ??
    summary.nilai_perolehan ??
    summary.totalNilai ?? 0
  );

  const good = Number(
    summary.kondisi_baik ??
    summary.aset_baik ??
    summary.kondisiBaik ?? 0
  );

  const damaged = Number(
    summary.rusak ??
    summary.aset_rusak ??
    summary.kondisiRusak ?? 0
  );

  const page = document.querySelector('.main-content');
  if (!page) return;

  const userName =
    SIMASET_APP.user?.nama ||
    SIMASET_APP.user?.email ||
    'Pengguna';

  const safeName = String(userName).replace(/[&<>"']/g, '');

  page.innerHTML = `
    <div class="sd-page">

      <section class="sd-welcome">
        <div class="sd-welcome-content">
          <div class="sd-eyebrow">
            SISTEM INFORMASI MANAJEMEN ASET DESA
          </div>

          <h1>Dashboard Aset Desa</h1>

          <p>
            Selamat datang, <strong>${safeName}</strong>.
            Pantau dan kelola aset Desa Sumber Jaya dalam satu sistem.
          </p>

          <div class="sd-welcome-meta">
            <span>◷ ${new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}</span>

            <span class="sd-online">
              <i></i> Sistem terhubung
            </span>
          </div>
        </div>

        <div class="sd-welcome-art">
          <div class="sd-art-circle sd-art-circle-one"></div>
          <div class="sd-art-circle sd-art-circle-two"></div>
          <div class="sd-art-building">▥</div>

          <div class="sd-art-caption">
            <small>PEMERINTAH DESA</small>
            <strong>SUMBER JAYA</strong>
          </div>
        </div>
      </section>

      <div class="sd-section-heading">
        <div>
          <h2>Ringkasan Inventaris</h2>
          <p>Ikhtisar keseluruhan aset desa yang tercatat.</p>
        </div>

        <span class="sd-period">DATA TERKINI</span>
      </div>

      <section class="sd-stat-grid">

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-blue">
  <i data-lucide="package"></i>
</span>
            <span class="sd-stat-label">TOTAL ASET</span>
          </div>
          <strong>${formatNumber(total)}</strong>
          <small>Unit/barang tercatat</small>
          <div class="sd-stat-line sd-line-blue"></div>
        </div>

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-teal">
  <i data-lucide="wallet"></i>
</span>
            <span class="sd-stat-label">NILAI PEROLEHAN</span>
          </div>
          <strong class="sd-value-rupiah">
            ${formatRupiah(totalValue)}
          </strong>
          <small>Akumulasi nilai aset</small>
          <div class="sd-stat-line sd-line-teal"></div>
        </div>

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-gold">
  <i data-lucide="shield-check"></i>
</span>
            <span class="sd-stat-label">KONDISI BAIK</span>
          </div>
          <strong>${formatNumber(good)}</strong>
          <small>${total ? Math.round(good / total * 100) : 0}% dari total aset</small>
          <div class="sd-stat-line sd-line-gold"></div>
        </div>

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-red">
  <i data-lucide="alert-triangle"></i>
</span>
            <span class="sd-stat-label">ASET RUSAK</span>
          </div>
          <strong>${formatNumber(damaged)}</strong>
          <small>Perlu tindak lanjut</small>
          <div class="sd-stat-line sd-line-red"></div>
        </div>

      </section>

      <div class="sd-bottom-info">
        <div class="sd-bottom-item">
          <div class="sd-bottom-icon">▣</div>
          <div>
            <small>DATA INVENTARIS</small>
            <strong>${formatNumber(
              Array.isArray(data.assets) ? data.assets.length : 0
            )} Data Aset</strong>
          </div>
        </div>

        <div class="sd-bottom-item">
          <div class="sd-bottom-icon">⌂</div>
          <div>
            <small>PEMERINTAH DESA</small>
            <strong>Desa Sumber Jaya</strong>
          </div>
        </div>

        <div class="sd-bottom-item">
          <div class="sd-bottom-icon">●</div>
          <div>
            <small>STATUS DATABASE</small>
            <strong class="sd-db-status">Terhubung</strong>
          </div>
        </div>
      </div>

    </div>
  `;

 injectDashboardStyles();

if (window.lucide) {
  lucide.createIcons();
}
}
/* =====================================================
   INISIALISASI APLIKASI
===================================================== */

window.addEventListener('load', function () {
  if (typeof SIMASET_CONFIG === 'undefined') {
    setStatus('File konfigurasi tidak ditemukan.', 'error');
    console.error('SIMASET_CONFIG tidak tersedia.');
    return;
  }

  setStatus('Menyiapkan aplikasi SIMASET...');

  const waitForGoogle = setInterval(function () {
    if (
      typeof google !== 'undefined' &&
      google.accounts &&
      google.accounts.id
    ) {
      clearInterval(waitForGoogle);
      initializeGoogleLogin();
    }
  }, 300);

  setTimeout(function () {
    clearInterval(waitForGoogle);

    if (
      typeof google === 'undefined' ||
      !google.accounts ||
      !google.accounts.id
    ) {
      setStatus('Google Login gagal dimuat.', 'error');
    }
  }, 10000);
});
/* =========================================================
   SIMASET DASHBOARD - DESAIN BARU
   Jangan hapus fungsi lama dahulu.
   Tempel kode ini di PALING BAWAH app.js.
========================================================= */

function renderDashboard(data) {
  const bootstrap = data || SIMASET_APP.bootstrap || {};
  const assets = Array.isArray(bootstrap.assets) ? bootstrap.assets : [];
  const locations = Array.isArray(bootstrap.locations) ? bootstrap.locations : [];
  const classifications = Array.isArray(bootstrap.classifications)
    ? bootstrap.classifications : [];

  SIMASET_APP.bootstrap = bootstrap;

  const content = document.getElementById('contentArea');
  if (!content) {
    console.error('Elemen contentArea tidak ditemukan.');
    return;
  }

  const rupiah = value => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

  const number = value => new Intl.NumberFormat('id-ID')
    .format(Number(value) || 0);

  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;',
    '"': '&quot;', "'": '&#039;'
  })[c]);

  const total = assets.length;
  const totalValue = assets.reduce(
    (sum, item) => sum + Number(item.nilai_perolehan || 0), 0
  );

  const good = assets.filter(
    x => String(x.kondisi || '').toLowerCase().trim() === 'baik'
  ).length;

  const damaged = assets.filter(
    x => String(x.kondisi || '').toLowerCase().includes('rusak')
  ).length;

  const moderate = assets.filter(
    x => String(x.kondisi || '').toLowerCase().includes('sedang')
  ).length;

  // Menelusuri klasifikasi aset hingga induknya.
  function getGroup(asset) {
    let current = classifications.find(
      x => String(x.kode) === String(asset.klasifikasi_kode)
    );

    const names = [];
    let limit = 0;

    while (current && limit < 15) {
      names.push(String(current.nama_klasifikasi || '').toLowerCase());
      if (!current.parent_kode) break;

      current = classifications.find(
        x => String(x.kode) === String(current.parent_kode)
      );
      limit++;
    }

    const t = names.join(' ');

    if (t.includes('konstruksi dalam pengerjaan')) return 'Konstruksi Dalam Pengerjaan';
    if (t.includes('jalan') || t.includes('irigasi') || t.includes('jaringan')) return 'Jalan, Irigasi dan Jaringan';
    if (t.includes('gedung') || t.includes('bangunan')) return 'Gedung dan Bangunan';
    if (t.includes('peralatan') || t.includes('mesin')) return 'Peralatan dan Mesin';
    if (t.includes('aset tetap lainnya')) return 'Aset Tetap Lainnya';
    if (t.includes('tanah')) return 'Tanah';

    return 'Belum Terklasifikasi';
  }

  const groupNames = [
    'Tanah',
    'Peralatan dan Mesin',
    'Gedung dan Bangunan',
    'Jalan, Irigasi dan Jaringan',
    'Aset Tetap Lainnya',
    'Konstruksi Dalam Pengerjaan'
  ];

  const groupIcons = [
  'map',
  'monitor-cog',
  'building-2',
  'route',
  'archive',
  'construction'
];
  const groupData = groupNames.map((name, i) => {
    const items = assets.filter(x => getGroup(x) === name);
    return {
      name,
      icon: groupIcons[i],
      color: groupColors[i],
      count: items.length,
      value: items.reduce(
        (sum, x) => sum + Number(x.nilai_perolehan || 0), 0
      )
    };
  });

  const maxGroup = Math.max(1, ...groupData.map(x => x.count));

  const locationData = locations.map(location => {
    const items = assets.filter(
      x => String(x.lokasi_id) === String(location.lokasi_id)
    );

    return {
      name: location.nama_lokasi || 'Lokasi tanpa nama',
      count: items.length
    };
  }).filter(x => x.count > 0).sort((a, b) => b.count - a.count);

  const maxLocation = Math.max(1, ...locationData.map(x => x.count));

  const percentage = value => total
    ? Math.round(value / total * 100)
    : 0;

  const user = bootstrap.user || SIMASET_APP.user || {};
  const userName = user.nama || user.email || 'Administrator';

  injectDashboardStyles();

  content.innerHTML = `
    <div class="sd-page">

      <section class="sd-welcome">
        <div class="sd-welcome-content">
          <div class="sd-eyebrow">SISTEM INFORMASI MANAJEMEN ASET DESA</div>
          <h1>Dashboard Aset Desa</h1>
          <p>
            Selamat datang, <strong>${safe(userName)}</strong>.
            Pantau dan kelola aset Desa Sumber Jaya dalam satu sistem.
          </p>
          <div class="sd-welcome-meta">
            <span>◷ ${new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}</span>
            <span class="sd-online"><i></i> Sistem terhubung</span>
          </div>
        </div>

        <div class="sd-welcome-art">
          <div class="sd-art-circle sd-art-circle-one"></div>
          <div class="sd-art-circle sd-art-circle-two"></div>
          <div class="sd-art-building">▥</div>
          <div class="sd-art-caption">
            <small>PEMERINTAH DESA</small>
            <strong>SUMBER JAYA</strong>
          </div>
        </div>
      </section>

      <div class="sd-section-heading">
        <div>
          <h2>Ringkasan Inventaris</h2>
          <p>Ikhtisar keseluruhan aset desa yang tercatat.</p>
        </div>
        <span class="sd-period">DATA TERKINI</span>
      </div>

      <section class="sd-stat-grid">

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-blue">
  <i data-lucide="package"></i>
</span>
            <span class="sd-stat-label">TOTAL ASET</span>
          </div>
          <strong>${number(total)}</strong>
          <small>Unit/barang tercatat</small>
          <div class="sd-stat-line sd-line-blue"></div>
        </div>

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-teal">
  <i data-lucide="wallet"></i>
</span>
            <span class="sd-stat-label">NILAI PEROLEHAN</span>
          </div>
          <strong class="sd-value-rupiah">${rupiah(totalValue)}</strong>
          <small>Akumulasi nilai aset</small>
          <div class="sd-stat-line sd-line-teal"></div>
        </div>

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-gold">
  <i data-lucide="shield-check"></i>
</span>
            <span class="sd-stat-label">KONDISI BAIK</span>
          </div>
          <strong>${number(good)}</strong>
          <small>${percentage(good)}% dari total aset</small>
          <div class="sd-stat-line sd-line-gold"></div>
        </div>

        <div class="sd-stat-card">
          <div class="sd-stat-top">
            <span class="sd-stat-icon sd-red">
  <i data-lucide="alert-triangle"></i>
</span>
            <span class="sd-stat-label">ASET RUSAK</span>
          </div>
          <strong>${number(damaged)}</strong>
          <small>Perlu tindak lanjut</small>
          <div class="sd-stat-line sd-line-red"></div>
        </div>

      </section>

      <section class="sd-chart-grid">

        <div class="sd-panel sd-composition">
          <div class="sd-panel-heading">
            <div>
              <h3>Komposisi Aset</h3>
              <p>Jumlah aset berdasarkan kelompok inventaris.</p>
            </div>
            <span class="sd-panel-symbol">▥</span>
          </div>

          <div class="sd-group-list">
            ${groupData.map(item => `
              <div class="sd-group-row">
                <div class="sd-group-name">
                  <span class="sd-group-icon"
                    style="background:${item.color}18;color:${item.color}">
                    <span class="sd-group-icon"
  style="background:${item.color}18;color:${item.color}">
  <i data-lucide="${item.icon}"></i>
                  </span>
                  <span>${safe(item.name)}</span>
                </div>
                <div class="sd-group-track">
                  <div class="sd-group-fill"
                    style="width:${item.count / maxGroup * 100}%;background:${item.color}">
                  </div>
                </div>
                <strong>${number(item.count)}</strong>
              </div>
            `).join('')}
          </div>

          <div class="sd-panel-foot">
            <span>Total seluruh kelompok</span>
            <strong>${number(total)} aset</strong>
          </div>
        </div>

        <div class="sd-panel sd-condition">
          <div class="sd-panel-heading">
            <div>
              <h3>Kondisi Aset</h3>
              <p>Distribusi kondisi barang inventaris.</p>
            </div>
            <span class="sd-panel-symbol">◉</span>
          </div>

          <div class="sd-condition-total">
            <strong>${number(total)}</strong>
            <span>Total aset</span>
          </div>

          <div class="sd-condition-bar">
            <span style="width:${percentage(good)}%;background:#159B98"></span>
            <span style="width:${percentage(moderate)}%;background:#D2A34C"></span>
            <span style="width:${percentage(damaged)}%;background:#D66B64"></span>
            <span style="width:${percentage(Math.max(0, total-good-moderate-damaged))}%;background:#AAB4C2"></span>
          </div>

          <div class="sd-condition-legend">
            <div>
              <i style="background:#159B98"></i>
              <span>Baik</span>
              <strong>${number(good)}</strong>
            </div>
            <div>
              <i style="background:#D2A34C"></i>
              <span>Rusak Ringan/Sedang</span>
              <strong>${number(moderate)}</strong>
            </div>
            <div>
              <i style="background:#D66B64"></i>
              <span>Rusak</span>
              <strong>${number(damaged)}</strong>
            </div>
            <div>
              <i style="background:#AAB4C2"></i>
              <span>Belum teridentifikasi</span>
              <strong>${number(Math.max(0, total-good-moderate-damaged))}</strong>
            </div>
          </div>
        </div>

      </section>

      <section class="sd-lower-grid">

        <div class="sd-panel">
          <div class="sd-panel-heading">
            <div>
              <h3>Nilai Aset per Kelompok</h3>
              <p>Akumulasi nilai perolehan setiap kelompok.</p>
            </div>
          </div>

          <div class="sd-value-list">
            ${groupData.map(item => `
              <div class="sd-value-row">
                <div class="sd-value-name">
                  <span style="background:${item.color}"></span>
                  ${safe(item.name)}
                </div>
                <strong>${rupiah(item.value)}</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="sd-panel">
          <div class="sd-panel-heading">
            <div>
              <h3>Lokasi Aset</h3>
              <p>Jumlah aset berdasarkan lokasi penyimpanan.</p>
            </div>
          </div>

          ${locationData.length ? `
            <div class="sd-location-list">
              ${locationData.slice(0, 7).map(item => `
                <div class="sd-location-row">
                  <div class="sd-location-info">
                    <span>⌖</span>
                    <strong>${safe(item.name)}</strong>
                  </div>
                  <div class="sd-location-track">
                    <span style="width:${item.count / maxLocation * 100}%"></span>
                  </div>
                  <b>${number(item.count)}</b>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="sd-empty">
              <span>⌖</span>
              <strong>Belum ada data lokasi</strong>
              <p>Data lokasi akan tampil setelah aset terdaftar.</p>
            </div>
          `}
        </div>

      </section>

      <section class="sd-bottom-info">
        <div class="sd-bottom-item">
          <span class="sd-bottom-icon">⌂</span>
          <div>
            <small>INSTANSI</small>
            <strong>Pemerintah Desa Sumber Jaya</strong>
          </div>
        </div>
        <div class="sd-bottom-item">
          <span class="sd-bottom-icon">◉</span>
          <div>
            <small>STATUS DATABASE</small>
            <strong class="sd-db-status">Terhubung ke Google Sheets</strong>
          </div>
        </div>
        <div class="sd-bottom-item">
          <span class="sd-bottom-icon">♙</span>
          <div>
            <small>AKUN AKTIF</small>
            <strong>${safe(userName)}</strong>
          </div>
        </div>
      </section>

    </div>
  `;

   // Aktifkan ikon Lucide
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Navigasi kembali ke Dashboard setelah halaman Data Aset dibuka.
  const dashboardMenu = document.getElementById('menuDashboard');
  const assetMenu = document.getElementById('menuDataAset');

  if (dashboardMenu) {
    dashboardMenu.classList.add('active');

    dashboardMenu.onclick = function(event) {
      event.preventDefault();

      document.querySelectorAll('.sidebar a, .sidebar .menu-item')
        .forEach(el => el.classList.remove('active'));

      dashboardMenu.classList.add('active');

      const title = document.getElementById('pageTitle');
      if (title) title.textContent = 'Dashboard';

      renderDashboard(SIMASET_APP.bootstrap);
    };
  }

  if (assetMenu) assetMenu.classList.remove('active');

  const title = document.getElementById('pageTitle');
  if (title) title.textContent = 'Dashboard';
}


/* =========================================================
   STYLE DASHBOARD
========================================================= */

function injectDashboardStyles() {
  if (document.getElementById('simasetDashboardStyles')) return;

  const style = document.createElement('style');
  style.id = 'simasetDashboardStyles';

  style.textContent = `
    .sd-page {
      color:#24354B;
      font-family:inherit;
      padding-bottom:25px;
    }

    .sd-welcome {
      min-height:205px;
      position:relative;
      overflow:hidden;
      display:flex;
      align-items:center;
      justify-content:space-between;
      background:linear-gradient(112deg,#142D4D,#1B4267 72%,#24577A);
      border-radius:15px;
      padding:30px 34px;
      margin-bottom:27px;
      color:#fff;
      box-shadow:0 8px 25px rgba(22,48,78,.12);
    }

    .sd-welcome-content {
      position:relative;
      z-index:2;
      max-width:650px;
    }

    .sd-eyebrow {
      font-size:10px;
      font-weight:700;
      letter-spacing:1.7px;
      color:#D7B66D;
      margin-bottom:13px;
    }

    .sd-welcome h1 {
      font-size:27px;
      font-weight:700;
      color:#fff;
      margin:0 0 9px;
    }

    .sd-welcome p {
      color:#D5E0EA;
      font-size:13px;
      line-height:1.7;
      margin:0;
    }

    .sd-welcome-meta {
      display:flex;
      flex-wrap:wrap;
      gap:20px;
      margin-top:20px;
      font-size:11px;
      color:#DCE6EF;
    }

    .sd-online {
      display:flex;
      align-items:center;
      gap:7px;
    }

    .sd-online i {
      width:7px;
      height:7px;
      background:#53D4B1;
      border-radius:50%;
      box-shadow:0 0 0 4px rgba(83,212,177,.14);
    }

    .sd-welcome-art {
      width:220px;
      height:170px;
      position:relative;
      display:flex;
      align-items:center;
      justify-content:center;
      flex-shrink:0;
    }

    .sd-art-circle {
      position:absolute;
      border:1px solid rgba(255,255,255,.14);
      border-radius:50%;
    }

    .sd-art-circle-one {
      width:165px;
      height:165px;
    }

    .sd-art-circle-two {
      width:125px;
      height:125px;
      background:rgba(255,255,255,.05);
    }

    .sd-art-building {
      z-index:1;
      font-size:85px;
      color:#E2C27D;
      text-shadow:0 8px 20px rgba(0,0,0,.18);
    }

    .sd-art-caption {
      position:absolute;
      z-index:2;
      bottom:0;
      right:0;
      display:flex;
      flex-direction:column;
      gap:3px;
      text-align:right;
    }

    .sd-art-caption small {
      color:#C4D4E2;
      font-size:8px;
      letter-spacing:1.3px;
    }

    .sd-art-caption strong {
      color:#E6C981;
      font-size:11px;
      letter-spacing:1px;
    }

    .sd-section-heading {
      display:flex;
      justify-content:space-between;
      align-items:center;
      margin-bottom:15px;
    }

    .sd-section-heading h2 {
      font-size:17px;
      color:#183957;
      margin:0 0 5px;
    }

    .sd-section-heading p {
      font-size:11px;
      color:#8995A4;
      margin:0;
    }

    .sd-period {
      font-size:9px;
      font-weight:700;
      letter-spacing:.8px;
      color:#168E8B;
      background:#E8F5F3;
      padding:8px 11px;
      border-radius:5px;
    }

    .sd-stat-grid {
      display:grid;
      grid-template-columns:repeat(4,minmax(0,1fr));
      gap:15px;
      margin-bottom:22px;
    }

    .sd-stat-card {
      background:#fff;
      border:1px solid #E9EDF2;
      border-radius:11px;
      padding:18px;
      min-width:0;
      position:relative;
      overflow:hidden;
      box-shadow:0 3px 12px rgba(24,48,75,.035);
    }

    .sd-stat-top {
      display:flex;
      align-items:center;
      justify-content:space-between;
      margin-bottom:14px;
    }

    .sd-stat-icon svg {
  width: 19px;
  height: 19px;
  stroke-width: 2;
}

    .sd-blue {background:#EAF1FA;color:#3978B9}
    .sd-teal {background:#E5F5F3;color:#159B98}
    .sd-gold {background:#F8F1E3;color:#B68C3E}
    .sd-red {background:#FBEDEC;color:#D66B64}

    .sd-stat-label {
      color:#94A0AD;
      font-size:9px;
      letter-spacing:.7px;
      font-weight:700;
    }

    .sd-stat-card > strong {
      display:block;
      font-size:25px;
      line-height:1.25;
      color:#1C3550;
      font-weight:700;
      overflow-wrap:anywhere;
    }

    .sd-stat-card > .sd-value-rupiah {
      font-size:18px;
    }

    .sd-stat-card > small {
      display:block;
      color:#98A2AE;
      font-size:10px;
      margin-top:7px;
    }

    .sd-stat-line {
      height:3px;
      position:absolute;
      left:0;
      right:0;
      bottom:0;
    }

    .sd-line-blue {background:#3978B9}
    .sd-line-teal {background:#159B98}
    .sd-line-gold {background:#C49A45}
    .sd-line-red {background:#D66B64}

    .sd-chart-grid,
    .sd-lower-grid {
      display:grid;
      grid-template-columns:1.25fr 1fr;
      gap:17px;
      margin-bottom:18px;
    }

    .sd-panel {
      background:#fff;
      border:1px solid #E9EDF2;
      border-radius:11px;
      padding:20px;
      min-width:0;
      box-shadow:0 3px 12px rgba(24,48,75,.025);
    }

    .sd-panel-heading {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      margin-bottom:20px;
    }

    .sd-panel-heading h3 {
      font-size:14px;
      color:#203A55;
      margin:0 0 5px;
    }

    .sd-panel-heading p {
      font-size:10px;
      color:#98A2AE;
      margin:0;
    }

    .sd-panel-symbol {
      width:32px;
      height:32px;
      display:grid;
      place-items:center;
      background:#F0F4F8;
      border-radius:8px;
      color:#53728F;
      font-size:17px;
    }

    .sd-group-list {
      display:flex;
      flex-direction:column;
      gap:17px;
    }

    .sd-group-row {
      display:grid;
      grid-template-columns:minmax(125px,1.2fr) 2fr 30px;
      gap:12px;
      align-items:center;
    }

    .sd-group-name {
      display:flex;
      align-items:center;
      gap:8px;
      color:#526174;
      font-size:10px;
    }

    .sd-group-icon {
      width:27px;
      height:27px;
      display:grid;
      place-items:center;
      border-radius:7px;
      flex-shrink:0;
    }
    .sd-group-icon {
  width:36px;
  height:36px;
  display:grid;
  place-items:center;
  border-radius:9px;
  flex-shrink:0;
}

.sd-group-icon svg {
  width:21px;
  height:21px;
  stroke-width:2.2;
}

    .sd-group-track,
    .sd-location-track {
      height:7px;
      background:#F0F2F5;
      border-radius:20px;
      overflow:hidden;
    }

    .sd-group-fill {
      height:100%;
      border-radius:20px;
      min-width:0;
    }

    .sd-group-row > strong {
      font-size:11px;
      color:#334B64;
      text-align:right;
    }

    .sd-panel-foot {
      border-top:1px solid #EFF1F4;
      margin-top:20px;
      padding-top:13px;
      display:flex;
      justify-content:space-between;
      color:#8793A0;
      font-size:10px;
    }

    .sd-panel-foot strong {
      color:#1B3C5B;
    }

    .sd-condition-total {
      text-align:center;
      margin:12px 0 20px;
    }

    .sd-condition-total strong {
      display:block;
      color:#1B3C5B;
      font-size:30px;
    }

    .sd-condition-total span {
      color:#96A0AC;
      font-size:10px;
    }

    .sd-condition-bar {
      display:flex;
      height:13px;
      overflow:hidden;
      border-radius:20px;
      background:#EEF1F4;
      margin-bottom:20px;
    }

    .sd-condition-bar span {
      display:block;
      min-width:0;
    }

    .sd-condition-legend {
      display:flex;
      flex-direction:column;
      gap:13px;
    }

    .sd-condition-legend > div {
      display:grid;
      grid-template-columns:10px 1fr auto;
      align-items:center;
      gap:9px;
      font-size:10px;
      color:#718093;
    }

    .sd-condition-legend i {
      width:8px;
      height:8px;
      border-radius:50%;
    }

    .sd-condition-legend strong {
      color:#314B66;
      font-size:11px;
    }

    .sd-value-list {
      display:flex;
      flex-direction:column;
      gap:15px;
    }

    .sd-value-row {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:12px;
      padding-bottom:12px;
      border-bottom:1px solid #F0F2F5;
    }

    .sd-value-name {
      display:flex;
      align-items:center;
      gap:9px;
      font-size:10px;
      color:#647386;
    }

    .sd-value-name span {
      width:8px;
      height:8px;
      border-radius:50%;
      flex-shrink:0;
    }

    .sd-value-row strong {
      color:#29445F;
      font-size:10px;
      text-align:right;
    }

    .sd-location-list {
      display:flex;
      flex-direction:column;
      gap:17px;
    }

    .sd-location-row {
      display:grid;
      grid-template-columns:1.1fr 1fr 25px;
      align-items:center;
      gap:10px;
    }

    .sd-location-info {
      display:flex;
      align-items:center;
      gap:7px;
      min-width:0;
    }

    .sd-location-info span {
      color:#159B98;
      font-size:15px;
    }

    .sd-location-info strong {
      color:#647386;
      font-size:10px;
      overflow:hidden;
      text-overflow:ellipsis;
      white-space:nowrap;
    }

    .sd-location-track {
      height:6px;
    }

    .sd-location-track span {
      display:block;
      height:100%;
      background:#159B98;
      border-radius:20px;
    }

    .sd-location-row b {
      font-size:10px;
      color:#29445F;
      text-align:right;
    }

    .sd-empty {
      text-align:center;
      padding:25px 10px;
      color:#8B98A6;
    }

    .sd-empty span {
      display:block;
      font-size:30px;
      margin-bottom:8px;
    }

    .sd-empty strong {
      display:block;
      color:#53677B;
      font-size:12px;
    }

    .sd-empty p {
      font-size:10px;
    }

    .sd-bottom-info {
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:12px;
      background:#fff;
      border:1px solid #E9EDF2;
      border-radius:10px;
      padding:17px 20px;
    }

    .sd-bottom-item {
      display:flex;
      align-items:center;
      gap:11px;
      min-width:0;
    }

    .sd-bottom-icon {
      width:34px;
      height:34px;
      display:grid;
      place-items:center;
      background:#EEF3F8;
      color:#3C668D;
      border-radius:8px;
      font-size:16px;
      flex-shrink:0;
    }

    .sd-bottom-item small {
      display:block;
      font-size:8px;
      color:#9AA5B0;
      letter-spacing:.7px;
      margin-bottom:5px;
    }

    .sd-bottom-item strong {
      display:block;
      font-size:10px;
      color:#425970;
      overflow-wrap:anywhere;
    }

    .sd-db-status {
      color:#159B98 !important;
    }

    @media(max-width:1100px) {
      .sd-stat-grid {
        grid-template-columns:repeat(2,minmax(0,1fr));
      }
    }

    @media(max-width:760px) {
      .sd-welcome {
        padding:23px;
        min-height:180px;
      }

      .sd-welcome-art {
        display:none;
      }

      .sd-chart-grid,
      .sd-lower-grid {
        grid-template-columns:1fr;
      }

      .sd-bottom-info {
        grid-template-columns:1fr;
      }
    }

    @media(max-width:480px) {
      .sd-stat-grid {
        grid-template-columns:1fr 1fr;
        gap:9px;
      }

      .sd-stat-card {
        padding:13px;
      }

      .sd-stat-card > strong {
        font-size:20px;
      }

      .sd-stat-card > .sd-value-rupiah {
        font-size:14px;
      }

      .sd-stat-label {
        font-size:8px;
      }

      .sd-group-row {
        grid-template-columns:1fr 1fr 25px;
        gap:7px;
      }

      .sd-group-name {
        font-size:9px;
      }

      .sd-panel {
        padding:15px;
      }
    }
  `;

  document.head.appendChild(style);
}
