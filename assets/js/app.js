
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
  return new Intl.NumberFormat('id-ID').format(Number(value) || 0);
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

  const styles = {
    info: { background: '#fff4d8', color: '#946c16' },
    success: { background: '#e4f5eb', color: '#217346' },
    error: { background: '#fde8e7', color: '#b42318' }
  };

  const style = styles[type] || styles.info;

  element.textContent = message;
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
      action,
      idToken: SIMASET_APP.idToken,
      data
    }),
    redirect: 'follow'
  });

  if (!response.ok) {
    throw new Error('Gagal menghubungi server SIMASET.');
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || 'Permintaan API gagal.');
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
    profile.innerHTML = '<div id="googleLoginButton"></div>';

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

    alert('Login SIMASET gagal:\n\n' + error.message);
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
   DASHBOARD STYLE
===================================================== */

function injectDashboardStyles() {
  if (document.getElementById('sdDashboardStyles')) return;

  const style = document.createElement('style');
  style.id = 'sdDashboardStyles';

  style.textContent = `
    .sd-page {
      width: 100%;
      max-width: 1500px;
      margin: 0 auto;
      padding: 22px;
      color: #263449;
      box-sizing: border-box;
    }

    .sd-page * {
      box-sizing: border-box;
    }

    .sd-welcome {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 220px;
      overflow: hidden;
      padding: 32px 38px;
      border-radius: 18px;
      color: #fff;
      background: linear-gradient(115deg, #142d4e, #214d70);
      box-shadow: 0 8px 24px rgba(20,45,78,.12);
    }

    .sd-welcome-content {
      position: relative;
      z-index: 2;
      max-width: 680px;
    }

    .sd-eyebrow {
      margin-bottom: 13px;
      color: #d8bd7b;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.7px;
    }

    .sd-welcome h1 {
      margin: 0 0 12px;
      color: #fff;
      font-size: clamp(25px, 3vw, 34px);
      font-weight: 750;
      letter-spacing: -.7px;
    }

    .sd-welcome p {
      max-width: 570px;
      margin: 0;
      color: #dce6ef;
      font-size: 14px;
      line-height: 1.7;
    }

    .sd-welcome p strong {
      color: #fff;
    }

    .sd-welcome-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
      margin-top: 23px;
      color: #dce6ef;
      font-size: 12px;
    }

    .sd-welcome-meta > span {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .sd-welcome-meta svg {
      width: 15px;
      height: 15px;
    }

    .sd-online i {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #62d6a0;
      box-shadow: 0 0 0 4px rgba(98,214,160,.13);
    }

    .sd-welcome-art {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 230px;
      height: 180px;
    }

    .sd-art-circle {
      position: absolute;
      border: 1px solid rgba(255,255,255,.13);
      border-radius: 50%;
    }

    .sd-art-circle-one {
      width: 175px;
      height: 175px;
    }

    .sd-art-circle-two {
      width: 130px;
      height: 130px;
    }

    .sd-art-building {
      position: relative;
      z-index: 1;
      display: grid;
      place-items: center;
      width: 86px;
      height: 86px;
      border: 1px solid rgba(255,255,255,.3);
      border-radius: 22px;
      color: #e4c77f;
      background: rgba(255,255,255,.1);
      backdrop-filter: blur(5px);
    }

    .sd-art-building svg {
      width: 48px;
      height: 48px;
      stroke-width: 1.4;
    }

    .sd-art-caption {
      position: absolute;
      z-index: 2;
      right: 0;
      bottom: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
      text-align: right;
    }

    .sd-art-caption small {
      color: #b9c9d8;
      font-size: 9px;
      letter-spacing: 1.4px;
    }

    .sd-art-caption strong {
      color: #fff;
      font-size: 13px;
      letter-spacing: 1.5px;
    }

    .sd-section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      margin: 28px 0 16px;
    }

    .sd-section-heading h2 {
      margin: 0 0 5px;
      color: #23364d;
      font-size: 19px;
      font-weight: 750;
    }

    .sd-section-heading p,
    .sd-panel-heading p {
      margin: 0;
      color: #8591a1;
      font-size: 12px;
      line-height: 1.5;
    }

    .sd-period {
      padding: 7px 11px;
      border: 1px solid #e5eaf0;
      border-radius: 7px;
      color: #63758b;
      background: #fff;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .8px;
    }

    .sd-stat-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }

    .sd-stat-card {
      position: relative;
      min-width: 0;
      overflow: hidden;
      padding: 20px;
      border: 1px solid #e9edf2;
      border-radius: 13px;
      background: #fff;
      box-shadow: 0 3px 12px rgba(32,52,77,.035);
    }

    .sd-stat-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 18px;
    }

    .sd-stat-icon {
      display: grid;
      place-items: center;
      width: 39px;
      height: 39px;
      flex: 0 0 39px;
      border-radius: 11px;
    }

    .sd-stat-icon svg {
      width: 20px;
      height: 20px;
    }

    .sd-blue {
      color: #3978b9;
      background: #eaf2fb;
    }

    .sd-teal {
      color: #159b98;
      background: #e5f5f3;
    }

    .sd-gold {
      color: #b58b36;
      background: #fbf3df;
    }

    .sd-red {
      color: #cf625e;
      background: #fbeceb;
    }

    .sd-stat-label {
      color: #8995a5;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .7px;
      text-align: right;
    }

    .sd-stat-card > strong {
      display: block;
      overflow-wrap: anywhere;
      color: #24364c;
      font-size: 27px;
      font-weight: 750;
      line-height: 1.25;
    }

    .sd-stat-card > .sd-value-rupiah {
      font-size: clamp(17px, 1.7vw, 23px);
    }

    .sd-stat-card > small {
      display: block;
      margin-top: 7px;
      color: #8995a5;
      font-size: 11px;
    }

    .sd-stat-line {
      position: absolute;
      right: 0;
      bottom: 0;
      left: 0;
      height: 3px;
    }

    .sd-line-blue { background: #3978b9; }
    .sd-line-teal { background: #159b98; }
    .sd-line-gold { background: #c49a45; }
    .sd-line-red { background: #d66b64; }

    .sd-chart-grid,
    .sd-lower-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, .85fr);
      gap: 16px;
      margin-top: 20px;
    }

    .sd-panel {
      min-width: 0;
      padding: 22px;
      border: 1px solid #e9edf2;
      border-radius: 13px;
      background: #fff;
      box-shadow: 0 3px 12px rgba(32,52,77,.035);
    }

    .sd-panel-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 23px;
    }

    .sd-panel-heading h3 {
      margin: 0 0 5px;
      color: #293c53;
      font-size: 15px;
      font-weight: 750;
    }

    .sd-panel-symbol {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      flex: 0 0 36px;
      border-radius: 10px;
      color: #527b9e;
      background: #edf3f8;
    }

    .sd-panel-symbol svg {
      width: 19px;
      height: 19px;
    }

    .sd-group-list {
      display: flex;
      flex-direction: column;
      gap: 17px;
    }

    .sd-group-row {
      display: grid;
      grid-template-columns: minmax(190px, 1.2fr) minmax(70px, 1fr) 32px;
      align-items: center;
      gap: 12px;
    }

    .sd-group-name {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      color: #526176;
      font-size: 11px;
      font-weight: 650;
    }

    .sd-group-name > span:last-child {
      min-width: 0;
      line-height: 1.4;
      white-space: normal;
      overflow-wrap: anywhere;
      word-break: normal;
    }

    .sd-group-icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      flex: 0 0 36px;
      border-radius: 10px;
    }

    .sd-group-icon svg {
      width: 19px;
      height: 19px;
    }

    .sd-group-track,
    .sd-location-track {
      height: 8px;
      overflow: hidden;
      border-radius: 20px;
      background: #edf0f4;
    }

    .sd-group-fill,
    .sd-location-track span {
      display: block;
      height: 100%;
      border-radius: inherit;
    }

    .sd-group-row > strong {
      color: #34465b;
      font-size: 11px;
      text-align: right;
    }

    .sd-panel-foot {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      margin-top: 22px;
      padding-top: 15px;
      border-top: 1px solid #edf0f4;
      color: #8490a0;
      font-size: 11px;
    }

    .sd-panel-foot strong {
      color: #34465b;
    }

    .sd-condition-total {
      display: flex;
      align-items: baseline;
      gap: 9px;
      margin: 4px 0 17px;
    }

    .sd-condition-total strong {
      color: #263b53;
      font-size: 31px;
    }

    .sd-condition-total span {
      color: #8995a5;
      font-size: 11px;
    }

    .sd-condition-bar {
      display: flex;
      width: 100%;
      height: 13px;
      overflow: hidden;
      border-radius: 20px;
      background: #edf0f4;
    }

    .sd-condition-bar span {
      display: block;
      min-width: 0;
    }

    .sd-condition-legend {
      display: flex;
      flex-direction: column;
      gap: 15px;
      margin-top: 24px;
    }

    .sd-condition-legend > div {
      display: grid;
      grid-template-columns: 9px minmax(0, 1fr) auto;
      align-items: center;
      gap: 9px;
      color: #758295;
      font-size: 11px;
    }

    .sd-condition-legend i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .sd-condition-legend strong {
      color: #34465b;
      font-size: 11px;
    }

    .sd-value-list {
      display: flex;
      flex-direction: column;
      gap: 17px;
    }

    .sd-value-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 13px;
      border-bottom: 1px solid #f0f2f5;
    }

    .sd-value-name {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      color: #68778a;
      font-size: 11px;
      line-height: 1.5;
    }

    .sd-value-name span {
      width: 8px;
      height: 8px;
      flex: 0 0 8px;
      border-radius: 50%;
    }

    .sd-value-row strong {
      color: #34465b;
      font-size: 11px;
      text-align: right;
      white-space: nowrap;
    }

    .sd-location-list {
      display: flex;
      flex-direction: column;
      gap: 17px;
    }

    .sd-location-row {
      display: grid;
      grid-template-columns: minmax(100px, 1fr) minmax(45px, .8fr) 25px;
      align-items: center;
      gap: 10px;
    }

    .sd-location-info {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }

    .sd-location-info span {
      display: grid;
      place-items: center;
      color: #6386a5;
    }

    .sd-location-info span svg {
      width: 15px;
      height: 15px;
    }

    .sd-location-info strong {
      overflow: hidden;
      color: #68778a;
      font-size: 11px;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sd-location-track {
      height: 7px;
    }

    .sd-location-track span {
      background: #638eae;
    }

    .sd-location-row > b {
      color: #34465b;
      font-size: 11px;
      text-align: right;
    }

    .sd-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 170px;
      color: #8b97a6;
      text-align: center;
    }

    .sd-empty > span {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      margin-bottom: 12px;
      border-radius: 12px;
      color: #8196aa;
      background: #edf2f6;
    }

    .sd-empty span svg {
      width: 21px;
      height: 21px;
    }

    .sd-empty strong {
      color: #596b80;
      font-size: 12px;
    }

    .sd-empty p {
      margin: 6px 0 0;
      font-size: 11px;
    }

    .sd-bottom-info {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin-top: 20px;
      padding: 17px 20px;
      border: 1px solid #e9edf2;
      border-radius: 13px;
      background: #fff;
    }

    .sd-bottom-item {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }

    .sd-bottom-icon {
      display: grid;
      place-items: center;
      width: 37px;
      height: 37px;
      flex: 0 0 37px;
      border-radius: 10px;
      color: #587c9c;
      background: #edf3f8;
    }

    .sd-bottom-icon svg {
      width: 18px;
      height: 18px;
    }

    .sd-bottom-item > div {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .sd-bottom-item small {
      color: #96a0ad;
      font-size: 9px;
      font-weight: 750;
      letter-spacing: .6px;
    }

    .sd-bottom-item strong {
      overflow-wrap: anywhere;
      color: #40536a;
      font-size: 11px;
    }

    .sd-db-status {
      color: #21866c !important;
    }

    @media (max-width: 1100px) {
      .sd-stat-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .sd-chart-grid,
      .sd-lower-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 700px) {
      .sd-page {
        padding: 13px;
      }

      .sd-welcome {
        min-height: auto;
        padding: 25px 22px;
      }

      .sd-welcome-art {
        display: none;
      }

      .sd-welcome h1 {
        font-size: 25px;
      }

      .sd-section-heading {
        align-items: flex-start;
      }

      .sd-stat-grid {
        gap: 10px;
      }

      .sd-stat-card {
        padding: 15px;
      }

      .sd-stat-top {
        align-items: flex-start;
        flex-direction: column;
        gap: 9px;
        margin-bottom: 12px;
      }

      .sd-stat-label {
        text-align: left;
      }

      .sd-stat-card > strong {
        font-size: 23px;
      }

      .sd-stat-card > .sd-value-rupiah {
        font-size: 16px;
      }

      .sd-panel {
        padding: 17px;
      }

      .sd-group-row {
        grid-template-columns: minmax(130px, 1.2fr) minmax(45px, 1fr) 25px;
        gap: 7px;
      }

      .sd-group-name {
        gap: 7px;
        font-size: 10px;
      }

      .sd-group-icon {
        width: 31px;
        height: 31px;
        flex-basis: 31px;
      }

      .sd-group-icon svg {
        width: 17px;
        height: 17px;
      }

      .sd-bottom-info {
        grid-template-columns: 1fr;
        gap: 15px;
      }
    }

    @media (max-width: 390px) {
      .sd-stat-card {
        padding: 12px;
      }

      .sd-stat-card > strong {
        font-size: 20px;
      }

      .sd-stat-card > .sd-value-rupiah {
        font-size: 14px;
      }

      .sd-group-row {
        grid-template-columns: minmax(115px, 1.2fr) minmax(35px, 1fr) 22px;
        gap: 5px;
      }
    }
  `;

  document.head.appendChild(style);
}

/* =====================================================
   DASHBOARD
===================================================== */

function renderDashboard(data) {
  const bootstrap = data || SIMASET_APP.bootstrap || {};

  const assets = Array.isArray(bootstrap.assets)
    ? bootstrap.assets : [];

  const locations = Array.isArray(bootstrap.locations)
    ? bootstrap.locations : [];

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
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[c]);

  const total = assets.length;

  const totalValue = assets.reduce(
    (sum, item) => sum + Number(item.nilai_perolehan || 0),
    0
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
      names.push(
        String(current.nama_klasifikasi || '').toLowerCase()
      );

      if (!current.parent_kode) break;

      const parentKode = current.parent_kode;

      current = classifications.find(
        x => String(x.kode) === String(parentKode)
      );

      limit++;
    }

    const text = names.join(' ');

    if (text.includes('konstruksi dalam pengerjaan')) {
      return 'Konstruksi Dalam Pengerjaan';
    }

    if (
      text.includes('jalan') ||
      text.includes('irigasi') ||
      text.includes('jaringan')
    ) {
      return 'Jalan, Irigasi dan Jaringan';
    }

    if (
      text.includes('gedung') ||
      text.includes('bangunan')
    ) {
      return 'Gedung dan Bangunan';
    }

    if (
      text.includes('peralatan') ||
      text.includes('mesin')
    ) {
      return 'Peralatan dan Mesin';
    }

    if (text.includes('aset tetap lainnya')) {
      return 'Aset Tetap Lainnya';
    }

    if (text.includes('tanah')) {
      return 'Tanah';
    }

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

  const groupData = groupNames.map((name, index) => {
    const items = assets.filter(x => getGroup(x) === name);

    return {
      name,
      icon: groupIcons[index] || 'folder',
      color: groupColors[index] || '#7186B5',
      count: items.length,
      value: items.reduce(
        (sum, x) => sum + Number(x.nilai_perolehan || 0),
        0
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

  const unidentified = Math.max(
    0,
    total - good - moderate - damaged
  );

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
            <span style="width:${percentage(unidentified)}%;background:#AAB4C2"></span>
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
              <strong>${number(unidentified)}</strong>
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

  if (dashboardMenu) {
    dashboardMenu.classList.add('active');

    dashboardMenu.onclick = function(event) {
      event.preventDefault();

      document.querySelectorAll(
        '.sidebar a, .sidebar .menu-item'
      ).forEach(el => el.classList.remove('active'));

      dashboardMenu.classList.add('active');

      const title = document.getElementById('pageTitle');

      if (title) {
        title.textContent = 'Dashboard';
      }

      renderDashboard(SIMASET_APP.bootstrap);
    };
  }

  const title = document.getElementById('pageTitle');

  if (title) {
    title.textContent = 'Dashboard';
  }
}

/* =====================================================
   INISIALISASI APLIKASI
===================================================== */

window.addEventListener('load', function() {
  if (typeof SIMASET_CONFIG === 'undefined') {
    setStatus('File konfigurasi tidak ditemukan.', 'error');
    console.error('SIMASET_CONFIG tidak tersedia.');
    return;
  }

  setStatus('Menyiapkan aplikasi SIMASET...');

  const waitForGoogle = setInterval(function() {
    if (
      typeof google !== 'undefined' &&
      google.accounts &&
      google.accounts.id
    ) {
      clearInterval(waitForGoogle);
      initializeGoogleLogin();
    }
  }, 300);

  setTimeout(function() {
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
