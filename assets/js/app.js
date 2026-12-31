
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

 {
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

const groupColors = [
  '#3978B9',
  '#159B98',
  '#C49A45',
  '#7186B5',
  '#8A75B5',
  '#D28B53'
];
  const groupData = groupNames.map((name, i) => {
  const items = assets.filter(x => getGroup(x) === name);

  return {
    name,
    icon: groupIcons[i] || 'folder',
    color: groupColors[i] || '#7186B5',
    count: items.length,
    value: items.reduce(
      (sum, x) => sum + Number(x.nilai_perolehan || 0), 0
    )
  };
});

const maxGroup = Math.max(
  1,
  ...groupData.map(x => x.count)
);

const locationData = locations.map(location => {
  const items = assets.filter(
    x => String(x.lokasi_id) === String(location.lokasi_id)
  );

  return {
    name: location.nama_lokasi || 'Lokasi tanpa nama',
    count: items.length
  };
})
.filter(x => x.count > 0)
.sort((a, b) => b.count - a.count);

const maxLocation = Math.max(
  1,
  ...locationData.map(x => x.count)
);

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

        <div class="sd-eyebrow">
          SISTEM INFORMASI MANAJEMEN ASET DESA
        </div>

        <h1>Dashboard Aset Desa</h1>

        <p>
          Selamat datang, <strong>${safe(userName)}</strong>.
          Pantau dan kelola aset Desa Sumber Jaya dalam satu sistem.
        </p>

        <div class="sd-welcome-meta">
          <span>
            <i data-lucide="calendar-days"></i>
            ${new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </span>

          <span class="sd-online">
            <i></i> Sistem terhubung
          </span>
        </div>

      </div>

      <div class="sd-welcome-art">
        <div class="sd-art-circle sd-art-circle-one"></div>
        <div class="sd-art-circle sd-art-circle-two"></div>

        <div class="sd-art-building">
          <i data-lucide="landmark"></i>
        </div>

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

        <strong class="sd-value-rupiah">
          ${rupiah(totalValue)}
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

          <span class="sd-panel-symbol">
            <i data-lucide="chart-no-axes-column"></i>
          </span>
        </div>

        <div class="sd-group-list">

          ${groupData.map(item => `
            <div class="sd-group-row">

              <div class="sd-group-name">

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

          <span class="sd-panel-symbol">
            <i data-lucide="activity"></i>
          </span>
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

          <span class="sd-panel-symbol">
            <i data-lucide="chart-column-increasing"></i>
          </span>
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

          <span class="sd-panel-symbol">
            <i data-lucide="map-pin"></i>
          </span>
        </div>

        ${locationData.length ? `
          <div class="sd-location-list">

            ${locationData.slice(0, 7).map(item => `
              <div class="sd-location-row">

                <div class="sd-location-info">
                  <span>
                    <i data-lucide="map-pin"></i>
                  </span>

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
            <span>
              <i data-lucide="map-pin-off"></i>
            </span>

            <strong>Belum ada data lokasi</strong>

            <p>Data lokasi akan tampil setelah aset terdaftar.</p>
          </div>

        `}

      </div>

    </section>

    <section class="sd-bottom-info">

      <div class="sd-bottom-item">
        <span class="sd-bottom-icon">
          <i data-lucide="landmark"></i>
        </span>

        <div>
          <small>INSTANSI</small>
          <strong>Pemerintah Desa Sumber Jaya</strong>
        </div>
      </div>

      <div class="sd-bottom-item">
        <span class="sd-bottom-icon">
          <i data-lucide="database"></i>
        </span>

        <div>
          <small>STATUS DATABASE</small>
          <strong class="sd-db-status">
            Terhubung ke Google Sheets
          </strong>
        </div>
      </div>

      <div class="sd-bottom-item">
        <span class="sd-bottom-icon">
          <i data-lucide="user-round"></i>
        </span>

        <div>
          <small>AKUN AKTIF</small>
          <strong>${safe(userName)}</strong>
        </div>
      </div>

    </section>

  </div>
`;

// Aktifkan ikon Lucide.
if (window.lucide) {
  window.lucide.createIcons();
}

// Navigasi Dashboard.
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

if (assetMenu) {
  assetMenu.classList.remove('active');
}

const title = document.getElementById('pageTitle');
if (title) title.textContent = 'Dashboard';
