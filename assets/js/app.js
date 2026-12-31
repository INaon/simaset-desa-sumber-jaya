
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

  const totalAset = document.getElementById('totalAset');
  const nilaiPerolehan = document.getElementById('nilaiPerolehan');
  const asetBaik = document.getElementById('asetBaik');
  const asetRusak = document.getElementById('asetRusak');

  if (totalAset) {
    totalAset.textContent = formatNumber(
      summary.total_aset ??
      summary.totalAset ??
      0
    );
  }

  if (nilaiPerolehan) {
    nilaiPerolehan.textContent = formatRupiah(
      summary.total_nilai ??
      summary.nilai_perolehan ??
      summary.totalNilai ??
      0
    );
  }

  if (asetBaik) {
    asetBaik.textContent = formatNumber(
      summary.kondisi_baik ??
      summary.aset_baik ??
      summary.kondisiBaik ??
      0
    );
  }

  if (asetRusak) {
    asetRusak.textContent = formatNumber(
      summary.rusak ??
      summary.aset_rusak ??
      summary.kondisiRusak ??
      0
    );
  }

  const inventoryMessage =
    document.getElementById('inventoryMessage');

  if (inventoryMessage) {
    const assets = Array.isArray(data.assets)
      ? data.assets
      : [];

    inventoryMessage.textContent =
      assets.length > 0
        ? 'Database terhubung. ' +
          formatNumber(assets.length) +
          ' data aset berhasil dimuat.'
        : 'Database terhubung. Belum ada data aset.';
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
