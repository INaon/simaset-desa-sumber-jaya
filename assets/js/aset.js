/* =====================================================
   SIMASET DESA SUMBER JAYA
   MODUL DATA ASET - PERBAIKAN
   Frontend : GitHub Pages
   Backend  : Google Apps Script
   Database : Google Sheets
===================================================== */

const SIMASET_ASET = {
  assets: [],
  categories: [],
  locations: [],
  classifications: [],
  masterCodes: [],
  activeGroup: null,
  search: '',
  initialized: false
};

const SIMASET_GROUPS = [
  { name: 'Tanah', icon: '🗺️' },
  { name: 'Peralatan dan Mesin', icon: '⚙️' },
  { name: 'Gedung dan Bangunan', icon: '🏢' },
  { name: 'Jalan, Irigasi dan Jaringan', icon: '🛣️' },
  { name: 'Aset Tetap Lainnya', icon: '📦' },
  { name: 'Konstruksi Dalam Pengerjaan', icon: '🏗️' }
];

/* =====================================================
   INISIALISASI MODUL
===================================================== */

function initAssetModule(bootstrap) {
  console.log('SIMASET: Memulai modul Data Aset...');

  SIMASET_ASET.assets = bootstrap.assets || [];
  SIMASET_ASET.categories = bootstrap.categories || [];
  SIMASET_ASET.locations = bootstrap.locations || [];
  SIMASET_ASET.classifications = bootstrap.classifications || [];
  SIMASET_ASET.masterCodes = bootstrap.masterCodes || [];

  injectAssetStyles();

  SIMASET_ASET.initialized = true;

  bindAssetMenu();

  console.log('SIMASET: Modul Data Aset berhasil dimuat.');
  console.log('Jumlah aset:', SIMASET_ASET.assets.length);
}

/* =====================================================
   MENU DATA ASET
===================================================== */

function bindAssetMenu() {
  const menu = document.getElementById('menuDataAset');

  if (!menu) {
    console.error('SIMASET ERROR: Menu Data Aset tidak ditemukan.');
    return;
  }

  menu.onclick = function(event) {
    event.preventDefault();

    console.log('SIMASET: Menu Data Aset diklik.');

    if (!SIMASET_ASET.initialized) {
      alert('Modul Data Aset belum siap. Silakan login kembali.');
      return;
    }

    try {
      showAssetGroups();
    } catch (error) {
      console.error('Gagal membuka Data Aset:', error);
      alert('Gagal membuka Data Aset: ' + error.message);
    }
  };

  console.log('SIMASET: Event klik Data Aset berhasil dipasang.');
}

/* =====================================================
   UTILITAS
===================================================== */

function asetHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, function(char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[char];
  });
}

function asetNumber(value) {
  return new Intl.NumberFormat('id-ID').format(
    Number(value) || 0
  );
}

function asetRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function asetNormalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function asetCategoryName(id) {
  const item = SIMASET_ASET.categories.find(
    x => String(x.kategori_id) === String(id)
  );

  return item ? item.nama_kategori : '';
}

function asetLocationName(id) {
  const item = SIMASET_ASET.locations.find(
    x => String(x.lokasi_id) === String(id)
  );

  return item ? item.nama_lokasi : '-';
}

function asetClassification(kode) {
  return SIMASET_ASET.classifications.find(
    x => String(x.kode) === String(kode)
  );
}

function asetMasterCode(kode) {
  return SIMASET_ASET.masterCodes.find(
    x => String(x.kode) === String(kode)
  );
}

/* =====================================================
   MENENTUKAN KELOMPOK ASET
===================================================== */

function asetDetectGroup(asset) {
  const names = [];

  const category = asetCategoryName(asset.kategori_id);
  if (category) names.push(category);

  let current = asetClassification(asset.klasifikasi_kode);
  let safety = 0;

  while (current && safety < 15) {
    names.push(current.nama_klasifikasi || '');

    if (!current.parent_kode) break;

    current = asetClassification(current.parent_kode);
    safety++;
  }

  const text = asetNormalize(names.join(' '));

  const rules = [
    {
      group: 'Konstruksi Dalam Pengerjaan',
      words: ['konstruksi dalam pengerjaan', 'kdp']
    },
    {
      group: 'Jalan, Irigasi dan Jaringan',
      words: ['jalan irigasi jaringan', 'jalan', 'irigasi', 'jaringan']
    },
    {
      group: 'Gedung dan Bangunan',
      words: ['gedung dan bangunan', 'gedung', 'bangunan']
    },
    {
      group: 'Peralatan dan Mesin',
      words: ['peralatan dan mesin', 'peralatan', 'mesin']
    },
    {
      group: 'Aset Tetap Lainnya',
      words: ['aset tetap lainnya']
    },
    {
      group: 'Tanah',
      words: ['tanah']
    }
  ];

  for (const rule of rules) {
    if (rule.words.some(word =>
      text.includes(asetNormalize(word))
    )) {
      return rule.group;
    }
  }

  return '';
}

function asetGroupItems(groupName) {
  return SIMASET_ASET.assets.filter(
    asset => asetDetectGroup(asset) === groupName
  );
}

/* =====================================================
   AREA KONTEN
===================================================== */

function asetContent() {
  const content = document.getElementById('contentArea');

  if (!content) {
    throw new Error(
      'Elemen contentArea tidak ditemukan di index.html.'
    );
  }

  return content;
}
/* =====================================================
   HALAMAN KELOMPOK INVENTARIS
===================================================== */

function showAssetGroups() {
  if (!SIMASET_ASET.initialized) {
    alert('Data aset belum berhasil dimuat. Silakan login kembali.');
    return;
  }

  SIMASET_ASET.activeGroup = null;
  SIMASET_ASET.search = '';

  const total = SIMASET_ASET.assets.length;

  const totalValue = SIMASET_ASET.assets.reduce(
    (sum, item) => sum + Number(item.nilai_perolehan || 0), 0
  );

  const good = SIMASET_ASET.assets.filter(
    x => asetNormalize(x.kondisi) === 'baik'
  ).length;

  const damaged = SIMASET_ASET.assets.filter(
    x => asetNormalize(x.kondisi).includes('rusak')
  ).length;

  const content = asetContent();

  content.innerHTML = `
    <div class="aset-heading">
      <div>
        <div class="aset-breadcrumb">SIMASET / DATA ASET</div>
        <h1>Inventaris Aset Desa</h1>
        <p>Pengelolaan dan pencatatan aset Desa Sumber Jaya.</p>
      </div>
      <button class="aset-primary-btn" id="btnTambahAset">
        + Tambah Aset
      </button>
    </div>

    <div class="aset-summary-grid">
      <div class="aset-summary-card">
        <div class="aset-summary-icon blue">▣</div>
        <div>
          <span>Total Aset</span>
          <strong>${asetNumber(total)}</strong>
          <small>Barang tercatat</small>
        </div>
      </div>

      <div class="aset-summary-card">
        <div class="aset-summary-icon teal">Rp</div>
        <div>
          <span>Nilai Perolehan</span>
          <strong>${asetRupiah(totalValue)}</strong>
          <small>Total nilai aset</small>
        </div>
      </div>

      <div class="aset-summary-card">
        <div class="aset-summary-icon green">✓</div>
        <div>
          <span>Kondisi Baik</span>
          <strong>${asetNumber(good)}</strong>
          <small>Aset kondisi baik</small>
        </div>
      </div>

      <div class="aset-summary-card">
        <div class="aset-summary-icon orange">!</div>
        <div>
          <span>Aset Rusak</span>
          <strong>${asetNumber(damaged)}</strong>
          <small>Perlu ditindaklanjuti</small>
        </div>
      </div>
    </div>

    <section class="aset-panel">
      <div class="aset-panel-heading">
        <div>
          <h2>Kelompok Inventaris</h2>
          <p>Pilih kelompok untuk melihat daftar aset.</p>
        </div>
        <span class="aset-total-badge">6 Kelompok</span>
      </div>

      <div class="aset-group-grid">
        ${SIMASET_GROUPS.map((group, index) => {
          const items = asetGroupItems(group.name);
          const value = items.reduce(
            (sum, item) => sum + Number(item.nilai_perolehan || 0), 0
          );

          return `
            <button type="button"
              class="aset-group-card"
              data-aset-group="${asetHTML(group.name)}">

              <div class="aset-group-top">
                <span class="aset-group-icon">${group.icon}</span>
                <span class="aset-group-number">
                  ${String(index + 1).padStart(2, '0')}
                </span>
              </div>

              <strong>${asetHTML(group.name)}</strong>

              <div class="aset-group-bottom">
                <span>${asetNumber(items.length)} data aset</span>
                <span>${asetRupiah(value)}</span>
              </div>

              <div class="aset-group-link">
                Lihat inventaris <span>→</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `;

  document.getElementById('btnTambahAset')
    .addEventListener('click', () => openAssetForm());

  content.querySelectorAll('[data-aset-group]')
    .forEach(button => {
      button.addEventListener('click', () => {
        showAssetList(button.dataset.asetGroup);
      });
    });
}

/* =====================================================
   DAFTAR ASET PER KELOMPOK
===================================================== */

function showAssetList(groupName) {
  SIMASET_ASET.activeGroup = groupName;
  SIMASET_ASET.search = '';

  const content = asetContent();

  content.innerHTML = `
    <div class="aset-heading">
      <div>
        <div class="aset-breadcrumb">
          DATA ASET / ${asetHTML(groupName).toUpperCase()}
        </div>
        <h1>${asetHTML(groupName)}</h1>
        <p>Daftar inventaris kelompok ${asetHTML(groupName)}.</p>
      </div>

      <button class="aset-primary-btn" id="btnTambahAset">
        + Tambah Aset
      </button>
    </div>

    <section class="aset-panel">
      <div class="aset-toolbar">
        <button class="aset-secondary-btn" id="btnKembaliKelompok">
          ← Kelompok Inventaris
        </button>

        <input type="search" id="asetSearch"
          placeholder="Cari kode, register, atau nama barang...">
      </div>

      <div class="aset-table-wrap">
        <table class="aset-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Kode Barang</th>
              <th>Register</th>
              <th>Nama Barang</th>
              <th>Tahun</th>
              <th>Jumlah</th>
              <th>Nilai Perolehan</th>
              <th>Kondisi</th>
              <th>Lokasi</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody id="asetTableBody"></tbody>
        </table>
      </div>

      <div class="aset-table-footer" id="asetTableFooter"></div>
    </section>
  `;

  document.getElementById('btnKembaliKelompok')
    .addEventListener('click', showAssetGroups);

  document.getElementById('btnTambahAset')
    .addEventListener('click', () => openAssetForm());

  document.getElementById('asetSearch')
    .addEventListener('input', event => {
      SIMASET_ASET.search = event.target.value.toLowerCase();
      renderAssetRows();
    });

  renderAssetRows();
}

/* =====================================================
   RENDER BARIS TABEL
===================================================== */

function renderAssetRows() {
  const body = document.getElementById('asetTableBody');
  if (!body) return;

  const groupName = SIMASET_ASET.activeGroup;

  const items = asetGroupItems(groupName).filter(asset => {
    const searchText = [
      asset.kode_barang,
      asset.kode_register,
      asset.nama_barang,
      asset.merk_tipe,
      asset.spesifikasi
    ].join(' ').toLowerCase();

    return searchText.includes(SIMASET_ASET.search);
  });

  if (!items.length) {
    body.innerHTML = `
      <tr>
        <td colspan="10" class="aset-empty">
          Belum ada data aset pada kelompok ini.
        </td>
      </tr>
    `;
  } else {
    body.innerHTML = items.map((asset, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${asetHTML(asset.kode_barang)}</td>
        <td>${asetHTML(asset.kode_register)}</td>
        <td class="aset-name-cell">${asetHTML(asset.nama_barang)}</td>
        <td>${asetHTML(asset.tahun_perolehan)}</td>
        <td>${asetHTML(asset.jumlah)} ${asetHTML(asset.satuan)}</td>
        <td>${asetRupiah(asset.nilai_perolehan)}</td>
        <td><span class="aset-condition">${asetHTML(asset.kondisi)}</span></td>
        <td>${asetHTML(asetLocationName(asset.lokasi_id))}</td>
        <td>
          <div class="aset-actions">
            <button type="button" data-detail="${asetHTML(asset.aset_id)}">Lihat</button>
            <button type="button" data-edit="${asetHTML(asset.aset_id)}">Edit</button>
            <button type="button" class="danger"
              data-delete="${asetHTML(asset.aset_id)}">Hapus</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  const footer = document.getElementById('asetTableFooter');

  if (footer) {
    footer.textContent = `${asetNumber(items.length)} data ditampilkan`;
  }

  body.querySelectorAll('[data-detail]').forEach(button => {
    button.addEventListener('click', () => {
      showAssetDetail(button.dataset.detail);
    });
  });

  body.querySelectorAll('[data-edit]').forEach(button => {
    button.addEventListener('click', () => {
      const asset = SIMASET_ASET.assets.find(
        x => String(x.aset_id) === button.dataset.edit
      );
      if (asset) openAssetForm(asset);
    });
  });

  body.querySelectorAll('[data-delete]').forEach(button => {
    button.addEventListener('click', () => {
      deleteAssetRecord(button.dataset.delete);
    });
  });
}

/* =====================================================
   FORM TAMBAH DAN EDIT ASET
===================================================== */

function openAssetForm(asset = null) {
  const editing = Boolean(asset);

  const masterOptions = SIMASET_ASET.masterCodes.map(item => `
    <option value="${asetHTML(item.kode)}"
      ${asset && String(asset.klasifikasi_kode) === String(item.kode)
        ? 'selected' : ''}>
      ${asetHTML(item.kode)} - ${asetHTML(item.nama_barang)}
    </option>
  `).join('');

  const categoryOptions = SIMASET_ASET.categories
    .filter(x => String(x.aktif).toLowerCase() !== 'false')
    .map(item => `
      <option value="${asetHTML(item.kategori_id)}"
        ${asset && String(asset.kategori_id) === String(item.kategori_id)
          ? 'selected' : ''}>
        ${asetHTML(item.nama_kategori)}
      </option>
    `).join('');

  const locationOptions = SIMASET_ASET.locations
    .filter(x => String(x.aktif).toLowerCase() !== 'false')
    .map(item => `
      <option value="${asetHTML(item.lokasi_id)}"
        ${asset && String(asset.lokasi_id) === String(item.lokasi_id)
          ? 'selected' : ''}>
        ${asetHTML(item.nama_lokasi)}
      </option>
    `).join('');

  const modal = document.createElement('div');
  modal.className = 'aset-modal';
  modal.id = 'asetModal';

  modal.innerHTML = `
    <div class="aset-modal-card">
      <div class="aset-modal-header">
        <div>
          <h2>${editing ? 'Edit Data Aset' : 'Tambah Aset Baru'}</h2>
          <p>Lengkapi informasi inventaris aset desa.</p>
        </div>
        <button type="button" id="closeAssetModal">×</button>
      </div>

      <form id="assetForm">
        <input type="hidden" name="aset_id"
          value="${asetHTML(asset?.aset_id || '')}">

        <div class="aset-form-section">
          <h3>Identitas Barang</h3>

          <label>Kode Barang SIPADES *</label>
          <select name="klasifikasi_kode" id="assetMasterCode" required>
            <option value="">Pilih kode barang</option>
            ${masterOptions}
          </select>

          <label>Nama Barang *</label>
          <input name="nama_barang" id="assetName" required
            value="${asetHTML(asset?.nama_barang || '')}">

          <div class="aset-form-grid">
            <div>
              <label>Nomor Register</label>
              <input name="kode_register"
                value="${asetHTML(asset?.kode_register || '')}">
            </div>
            <div>
              <label>Kategori *</label>
              <select name="kategori_id" required>
                <option value="">Pilih kategori</option>
                ${categoryOptions}
              </select>
            </div>
          </div>

          <div class="aset-form-grid">
            <div>
              <label>Merek / Tipe</label>
              <input name="merk_tipe"
                value="${asetHTML(asset?.merk_tipe || '')}">
            </div>
            <div>
              <label>Spesifikasi</label>
              <input name="spesifikasi"
                value="${asetHTML(asset?.spesifikasi || '')}">
            </div>
          </div>
        </div>

        <div class="aset-form-section">
          <h3>Informasi Perolehan</h3>

          <div class="aset-form-grid">
            <div>
              <label>Tahun Perolehan *</label>
              <input type="number" name="tahun_perolehan"
                min="1900" max="2200" required
                value="${asetHTML(asset?.tahun_perolehan || new Date().getFullYear())}">
            </div>
            <div>
              <label>Asal Perolehan</label>
              <input name="asal_perolehan"
                value="${asetHTML(asset?.asal_perolehan || '')}">
            </div>
          </div>

          <label>Sumber Dana</label>
          <input name="sumber_dana"
            value="${asetHTML(asset?.sumber_dana || '')}">

          <div class="aset-form-grid">
            <div>
              <label>Jumlah *</label>
              <input type="number" name="jumlah" min="0.01"
                step="any" required value="${asetHTML(asset?.jumlah ?? 1)}">
            </div>
            <div>
              <label>Satuan *</label>
              <input name="satuan" required
                value="${asetHTML(asset?.satuan || 'Unit')}">
            </div>
          </div>

          <label>Harga Satuan (Rp) *</label>
          <input type="number" name="harga_satuan"
            min="0" step="any" required
            value="${asetHTML(asset?.harga_satuan ?? 0)}">

          <div class="aset-value-preview" id="assetValuePreview">
            Nilai perolehan: ${asetRupiah(asset?.nilai_perolehan || 0)}
          </div>
        </div>

        <div class="aset-form-section">
          <h3>Kondisi dan Penempatan</h3>

          <div class="aset-form-grid">
            <div>
              <label>Kondisi *</label>
              <select name="kondisi" required>
                ${['Baik', 'Rusak Ringan', 'Rusak Berat'].map(x => `
                  <option ${asset?.kondisi === x ? 'selected' : ''}>${x}</option>
                `).join('')}
              </select>
            </div>

            <div>
              <label>Lokasi *</label>
              <select name="lokasi_id" required>
                <option value="">Pilih lokasi</option>
                ${locationOptions}
              </select>
            </div>
          </div>

          <label>Penanggung Jawab</label>
          <input name="penanggung_jawab"
            value="${asetHTML(asset?.penanggung_jawab || '')}">

          <label>Status Penggunaan</label>
          <input name="status_penggunaan"
            value="${asetHTML(asset?.status_penggunaan || 'Digunakan')}">

          <label>Keterangan</label>
          <textarea name="keterangan">${asetHTML(asset?.keterangan || '')}</textarea>
        </div>

        <div class="aset-form-actions">
          <button type="button" class="aset-secondary-btn"
            id="cancelAssetForm">Batal</button>
          <button type="submit" class="aset-primary-btn"
            id="saveAssetButton">
            ${editing ? 'Simpan Perubahan' : 'Simpan Aset'}
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();

  document.getElementById('closeAssetModal')
    .addEventListener('click', close);

  document.getElementById('cancelAssetForm')
    .addEventListener('click', close);

  const form = document.getElementById('assetForm');

  const updateValue = () => {
    const quantity = Number(form.elements.jumlah.value || 0);
    const price = Number(form.elements.harga_satuan.value || 0);

    document.getElementById('assetValuePreview').textContent =
      'Nilai perolehan: ' + asetRupiah(quantity * price);
  };

  form.elements.jumlah.addEventListener('input', updateValue);
  form.elements.harga_satuan.addEventListener('input', updateValue);

  document.getElementById('assetMasterCode')
    .addEventListener('change', event => {
      const selected = asetMasterCode(event.target.value);

      if (selected) {
        form.elements.nama_barang.value = selected.nama_barang || '';
      }
    });

  form.addEventListener('submit', async event => {
    event.preventDefault();

    const button = document.getElementById('saveAssetButton');
    button.disabled = true;
    button.textContent = 'Menyimpan...';

    const data = Object.fromEntries(new FormData(form).entries());

    data.jumlah = Number(data.jumlah);
    data.harga_satuan = Number(data.harga_satuan);

    try {
      setStatus('Menyimpan data aset...');

      await apiRequest('saveAsset', data);

      SIMASET_ASET.assets = await apiRequest('assets') || [];

      close();

      if (SIMASET_ASET.activeGroup) {
        showAssetList(SIMASET_ASET.activeGroup);
      } else {
        showAssetGroups();
      }

      setStatus('Data aset berhasil disimpan.', 'success');

    } catch (error) {
      button.disabled = false;
      button.textContent = editing
        ? 'Simpan Perubahan'
        : 'Simpan Aset';

      setStatus(error.message, 'error');
      alert('Gagal menyimpan aset:\n' + error.message);
    }
  });
}
/* =====================================================
   DETAIL ASET
===================================================== */

function showAssetDetail(id) {
  const asset = SIMASET_ASET.assets.find(
    x => String(x.aset_id) === String(id)
  );

  if (!asset) {
    alert('Data aset tidak ditemukan.');
    return;
  }

  const modal = document.createElement('div');
  modal.className = 'aset-modal';

  const fields = [
    ['Kode Barang', asset.kode_barang],
    ['Nomor Register', asset.kode_register],
    ['Nama Barang', asset.nama_barang],
    ['Klasifikasi', asset.klasifikasi_kode],
    ['Kategori', asetCategoryName(asset.kategori_id)],
    ['Merek / Tipe', asset.merk_tipe],
    ['Spesifikasi', asset.spesifikasi],
    ['Tahun Perolehan', asset.tahun_perolehan],
    ['Asal Perolehan', asset.asal_perolehan],
    ['Sumber Dana', asset.sumber_dana],
    ['Jumlah', asset.jumlah + ' ' + (asset.satuan || '')],
    ['Harga Satuan', asetRupiah(asset.harga_satuan)],
    ['Nilai Perolehan', asetRupiah(asset.nilai_perolehan)],
    ['Kondisi', asset.kondisi],
    ['Lokasi', asetLocationName(asset.lokasi_id)],
    ['Penanggung Jawab', asset.penanggung_jawab],
    ['Status Penggunaan', asset.status_penggunaan],
    ['Keterangan', asset.keterangan]
  ];

  modal.innerHTML = `
    <div class="aset-modal-card">
      <div class="aset-modal-header">
        <div>
          <h2>Detail Aset</h2>
          <p>Informasi lengkap inventaris barang.</p>
        </div>
        <button type="button" id="closeAssetDetail">×</button>
      </div>

      <div class="aset-detail-grid">
        ${fields.map(([label, value]) => `
          <div class="aset-detail-item">
            <small>${asetHTML(label)}</small>
            <strong>${asetHTML(value || '-')}</strong>
          </div>
        `).join('')}
      </div>

      <div class="aset-form-actions">
        <button type="button" class="aset-secondary-btn"
          id="closeAssetDetailBottom">Tutup</button>

        <button type="button" class="aset-primary-btn"
          id="editAssetDetail">Edit Aset</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();

  document.getElementById('closeAssetDetail')
    .addEventListener('click', close);

  document.getElementById('closeAssetDetailBottom')
    .addEventListener('click', close);

  document.getElementById('editAssetDetail')
    .addEventListener('click', () => {
      close();
      openAssetForm(asset);
    });
}

/* =====================================================
   HAPUS ASET
===================================================== */

async function deleteAssetRecord(id) {
  const asset = SIMASET_ASET.assets.find(
    x => String(x.aset_id) === String(id)
  );

  if (!asset) return;

  const confirmed = confirm(
    'Apakah Anda yakin ingin menghapus aset berikut?\n\n' +
    asset.nama_barang +
    '\n\nTindakan ini akan menghapus data dari database.'
  );

  if (!confirmed) return;

  try {
    setStatus('Menghapus data aset...');

    await apiRequest('deleteAsset', {
      aset_id: id
    });

    SIMASET_ASET.assets = await apiRequest('assets') || [];

    showAssetList(SIMASET_ASET.activeGroup);

    setStatus('Data aset berhasil dihapus.', 'success');

  } catch (error) {
    setStatus(error.message, 'error');
    alert('Gagal menghapus aset:\n' + error.message);
  }
}

/* =====================================================
   CSS MODUL DATA ASET
===================================================== */

function injectAssetStyles() {
  if (document.getElementById('simasetAssetStyles')) return;

  const style = document.createElement('style');
  style.id = 'simasetAssetStyles';

  style.textContent = `

    .aset-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      margin-bottom: 24px;
    }

    .aset-breadcrumb {
      color: #8290a0;
      font-size: 11px;
      letter-spacing: .6px;
      margin-bottom: 9px;
    }

    .aset-heading h1 {
      color: #17365D;
      font-size: 25px;
      margin-bottom: 7px;
    }

    .aset-heading p {
      color: #778496;
      font-size: 13px;
    }

    .aset-primary-btn,
    .aset-secondary-btn {
      border: 0;
      border-radius: 7px;
      padding: 11px 16px;
      font-size: 13px;
      cursor: pointer;
    }

    .aset-primary-btn {
      background: #138C89;
      color: white;
      font-weight: 600;
    }

    .aset-primary-btn:hover {
      background: #087875;
    }

    .aset-primary-btn:disabled {
      opacity: .6;
      cursor: wait;
    }

    .aset-secondary-btn {
      background: #edf1f6;
      color: #17365D;
    }

    .aset-summary-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 15px;
      margin-bottom: 22px;
    }

    .aset-summary-card {
      display: flex;
      align-items: center;
      gap: 13px;
      background: white;
      border: 1px solid #e8edf3;
      border-radius: 11px;
      padding: 18px;
      min-width: 0;
      box-shadow: 0 3px 12px rgba(20,40,70,.035);
    }

    .aset-summary-icon {
      width: 42px;
      height: 42px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      border-radius: 10px;
      font-size: 18px;
      font-weight: bold;
    }

    .aset-summary-icon.blue {
      background: #e8f1fb;
      color: #2878b9;
    }

    .aset-summary-icon.teal {
      background: #e4f5f3;
      color: #138c89;
    }

    .aset-summary-icon.green {
      background: #e6f5eb;
      color: #278451;
    }

    .aset-summary-icon.orange {
      background: #fff2df;
      color: #bb8129;
    }

    .aset-summary-card span,
    .aset-summary-card small {
      display: block;
      color: #778496;
      font-size: 11px;
    }

    .aset-summary-card strong {
      display: block;
      color: #17365D;
      font-size: 20px;
      margin: 5px 0;
      overflow-wrap: anywhere;
    }

    .aset-panel {
      background: white;
      border: 1px solid #e8edf3;
      border-radius: 12px;
      padding: 22px;
      margin-bottom: 20px;
      box-shadow: 0 3px 12px rgba(20,40,70,.035);
    }

    .aset-panel-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 20px;
    }

    .aset-panel-heading h2 {
      color: #17365D;
      font-size: 17px;
      margin-bottom: 6px;
    }

    .aset-panel-heading p {
      color: #778496;
      font-size: 12px;
    }

    .aset-total-badge {
      background: #e5f4f2;
      color: #087875;
      padding: 7px 11px;
      border-radius: 20px;
      font-size: 11px;
    }

    .aset-group-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 15px;
    }

    .aset-group-card {
      border: 1px solid #e5eaf0;
      background: white;
      color: #263445;
      border-radius: 10px;
      padding: 19px;
      text-align: left;
      cursor: pointer;
      transition: .2s;
      min-width: 0;
    }

    .aset-group-card:hover {
      border-color: #138c89;
      background: #f8fcfc;
      transform: translateY(-2px);
      box-shadow: 0 5px 16px rgba(20,40,70,.06);
    }

    .aset-group-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 15px;
    }

    .aset-group-icon {
      font-size: 25px;
    }

    .aset-group-number {
      color: #b58a36;
      font-size: 15px;
      font-weight: bold;
    }

    .aset-group-card > strong {
      display: block;
      min-height: 40px;
      color: #17365D;
      font-size: 14px;
      line-height: 1.5;
    }

    .aset-group-bottom {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-top: 14px;
      color: #778496;
      font-size: 11px;
    }

    .aset-group-link {
      border-top: 1px solid #edf0f4;
      margin-top: 14px;
      padding-top: 12px;
      color: #138c89;
      font-size: 12px;
      font-weight: 600;
    }

    .aset-group-link span {
      float: right;
    }

    .aset-toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
    }

    .aset-toolbar input {
      flex: 1;
      min-width: 0;
      padding: 11px 13px;
      border: 1px solid #dce3eb;
      border-radius: 7px;
      font: inherit;
      font-size: 13px;
    }

    .aset-table-wrap {
      width: 100%;
      overflow-x: auto;
    }

    .aset-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      white-space: nowrap;
    }

    .aset-table th {
      background: #f1f5f9;
      color: #17365D;
      font-weight: 600;
    }

    .aset-table th,
    .aset-table td {
      border-bottom: 1px solid #e8edf3;
      padding: 12px 10px;
      text-align: left;
    }

    .aset-table tbody tr:hover {
      background: #f8fafc;
    }

    .aset-name-cell {
      font-weight: 600;
      color: #263445;
    }

    .aset-condition {
      display: inline-block;
      background: #e7f5ec;
      color: #278451;
      padding: 5px 9px;
      border-radius: 20px;
      font-size: 11px;
    }

    .aset-actions {
      display: flex;
      gap: 5px;
    }

    .aset-actions button {
      border: 0;
      border-radius: 5px;
      background: #e8f1fb;
      color: #245b91;
      padding: 6px 8px;
      font-size: 11px;
      cursor: pointer;
    }

    .aset-actions button.danger {
      background: #fcebea;
      color: #b42318;
    }

    .aset-table-footer {
      padding-top: 15px;
      color: #778496;
      font-size: 12px;
    }

    .aset-empty {
      text-align: center !important;
      color: #8290a0;
      padding: 35px !important;
    }

    .aset-modal {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(13,32,53,.58);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      overflow-y: auto;
    }

    .aset-modal-card {
      background: white;
      width: 100%;
      max-width: 760px;
      max-height: 94vh;
      overflow-y: auto;
      border-radius: 13px;
      padding: 24px;
      box-shadow: 0 15px 50px rgba(0,0,0,.2);
    }

    .aset-modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 15px;
      margin-bottom: 22px;
    }

    .aset-modal-header h2 {
      color: #17365D;
      font-size: 19px;
      margin-bottom: 6px;
    }

    .aset-modal-header p {
      color: #778496;
      font-size: 12px;
    }

    .aset-modal-header button {
      border: 0;
      background: #edf1f6;
      color: #17365D;
      width: 32px;
      height: 32px;
      border-radius: 7px;
      font-size: 22px;
      cursor: pointer;
    }

    .aset-form-section {
      border-top: 1px solid #e8edf3;
      padding-top: 17px;
      margin-top: 17px;
    }

    .aset-form-section h3 {
      color: #17365D;
      font-size: 14px;
      margin-bottom: 15px;
    }

    .aset-modal label {
      display: block;
      color: #526273;
      font-size: 12px;
      font-weight: 600;
      margin: 12px 0 6px;
    }

    .aset-modal input,
    .aset-modal select,
    .aset-modal textarea {
      width: 100%;
      border: 1px solid #dce3eb;
      border-radius: 7px;
      padding: 10px 11px;
      color: #263445;
      background: white;
      font: inherit;
      font-size: 13px;
    }

    .aset-modal textarea {
      min-height: 75px;
      resize: vertical;
    }

    .aset-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 13px;
    }

    .aset-value-preview {
      background: #eaf5f4;
      color: #087875;
      padding: 12px;
      margin-top: 12px;
      border-radius: 7px;
      font-size: 13px;
      font-weight: 600;
    }

    .aset-form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 22px;
      border-top: 1px solid #e8edf3;
      padding-top: 17px;
    }

    .aset-detail-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1px;
      background: #e8edf3;
      border: 1px solid #e8edf3;
    }

    .aset-detail-item {
      background: white;
      padding: 12px;
      min-width: 0;
    }

    .aset-detail-item small {
      display: block;
      color: #778496;
      font-size: 11px;
      margin-bottom: 6px;
    }

    .aset-detail-item strong {
      color: #263445;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    @media(max-width:1100px) {
      .aset-summary-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .aset-group-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media(max-width:600px) {
      .aset-heading {
        align-items: flex-start;
        flex-direction: column;
      }

      .aset-heading h1 {
        font-size: 21px;
      }

      .aset-summary-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
      }

      .aset-summary-card {
        padding: 12px;
        gap: 8px;
      }

      .aset-summary-icon {
        width: 32px;
        height: 32px;
        font-size: 14px;
      }

      .aset-summary-card strong {
        font-size: 15px;
      }

      .aset-group-grid {
        grid-template-columns: 1fr;
      }

      .aset-panel {
        padding: 15px;
      }

      .aset-toolbar {
        flex-direction: column;
        align-items: stretch;
      }

      .aset-form-grid,
      .aset-detail-grid {
        grid-template-columns: 1fr;
      }

      .aset-modal-card {
        padding: 17px;
      }
    }

  `;

  document.head.appendChild(style);
}

/* =====================================================
   SELESAI MODUL DATA ASET
===================================================== */

console.log('SIMASET: File aset.js berhasil dimuat.');
