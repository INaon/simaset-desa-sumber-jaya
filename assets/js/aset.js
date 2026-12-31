
/* =====================================================
   SIMASET - MODUL DATA ASET
===================================================== */

const ASET_MODULE = {
  data: [],
  categories: [],
  selectedCategory: null,
  search: ''
};

const ASET_GROUPS = [
  'Tanah',
  'Peralatan dan Mesin',
  'Gedung dan Bangunan',
  'Jalan, Irigasi dan Jaringan',
  'Aset Tetap Lainnya',
  'Konstruksi Dalam Pengerjaan'
];

function initAssetModule(bootstrap) {
  ASET_MODULE.data = bootstrap.assets || [];
  ASET_MODULE.categories = bootstrap.categories || [];

  renderAssetGroups();
}

function assetCategoryName(categoryId) {
  const category = ASET_MODULE.categories.find(
    item => String(item.kategori_id) === String(categoryId)
  );

  return category ? category.nama_kategori : 'Belum dikategorikan';
}

function assetGroupData(groupName) {
  return ASET_MODULE.data.filter(asset =>
    assetCategoryName(asset.kategori_id)
      .trim().toLowerCase() === groupName.toLowerCase()
  );
}

function assetCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function renderAssetGroups() {
  const content = document.getElementById('contentArea');
  if (!content) return;

  const groups = ASET_GROUPS.map(name => {
    const assets = assetGroupData(name);

    return {
      name,
      count: assets.length,
      value: assets.reduce(
        (total, asset) =>
          total + Number(asset.nilai_perolehan || 0),
        0
      )
    };
  });

  const totalCount = ASET_MODULE.data.length;
  const totalValue = ASET_MODULE.data.reduce(
    (total, asset) =>
      total + Number(asset.nilai_perolehan || 0),
    0
  );

  content.innerHTML = `
    <div class="welcome">
      <h1>Data Aset Desa</h1>
      <p>Pengelolaan inventaris aset Desa Sumber Jaya</p>
    </div>

    <div class="cards">
      <div class="card">
        <div class="card-label">Total Data Aset</div>
        <div class="card-value">${totalCount}</div>
        <div class="card-note">Seluruh kelompok inventaris</div>
      </div>

      <div class="card">
        <div class="card-label">Total Nilai Perolehan</div>
        <div class="card-value">${assetCurrency(totalValue)}</div>
        <div class="card-note">Nilai seluruh aset tercatat</div>
      </div>
    </div>

    <section class="section">
      <h3>Kelompok Inventaris Aset</h3>

      <div class="asset-groups">
        ${groups.map((group, index) => `
          <button
            class="asset-group"
            data-group="${group.name}"
            type="button"
          >
            <span class="asset-group-number">
              ${String(index + 1).padStart(2, '0')}
            </span>

            <span class="asset-group-info">
              <strong>${group.name}</strong>
              <small>${group.count} data aset</small>
              <small>${assetCurrency(group.value)}</small>
            </span>

            <span class="asset-arrow">›</span>
          </button>
        `).join('')}
      </div>
    </section>
  `;

  content.querySelectorAll('[data-group]').forEach(button => {
    button.addEventListener('click', () => {
      showAssetList(button.dataset.group);
    });
  });
}

function showAssetList(groupName) {
  ASET_MODULE.selectedCategory = groupName;

  const content = document.getElementById('contentArea');
  if (!content) return;

  const assets = assetGroupData(groupName);

  content.innerHTML = `
    <div class="welcome">
      <button id="backAssetGroups" class="back-button">
        ← Kembali ke kelompok aset
      </button>

      <h1>${groupName}</h1>
      <p>Daftar inventaris ${groupName}</p>
    </div>

    <section class="section">
      <div class="asset-toolbar">
        <input
          type="search"
          id="assetSearch"
          placeholder="Cari kode atau nama barang..."
        >

        <button id="refreshAssets" type="button">
          Muat ulang
        </button>
      </div>

      <div class="table-wrap">
        <table class="asset-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Kode Barang</th>
              <th>Nama Barang</th>
              <th>Tahun</th>
              <th>Jumlah</th>
              <th>Nilai Perolehan</th>
              <th>Kondisi</th>
            </tr>
          </thead>

          <tbody id="assetTableBody"></tbody>
        </table>
      </div>

      <div class="asset-count" id="assetCount"></div>
    </section>
  `;

  document.getElementById('backAssetGroups')
    .addEventListener('click', renderAssetGroups);

  document.getElementById('refreshAssets')
    .addEventListener('click', reloadAssets);

  document.getElementById('assetSearch')
    .addEventListener('input', event => {
      ASET_MODULE.search = event.target.value.toLowerCase();
      renderAssetTable(groupName);
    });

  renderAssetTable(groupName);
}

function renderAssetTable(groupName) {
  const body = document.getElementById('assetTableBody');
  if (!body) return;

  const assets = assetGroupData(groupName).filter(asset => {
    const text = [
      asset.kode_barang,
      asset.kode_register,
      asset.nama_barang
    ].join(' ').toLowerCase();

    return text.includes(ASET_MODULE.search);
  });

  if (!assets.length) {
    body.innerHTML = `
      <tr>
        <td colspan="7" class="empty">
          Belum ada data aset pada kelompok ini.
        </td>
      </tr>
    `;
  } else {
    body.innerHTML = assets.map((asset, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeAssetHTML(asset.kode_barang)}</td>
        <td>${escapeAssetHTML(asset.nama_barang)}</td>
        <td>${escapeAssetHTML(asset.tahun_perolehan)}</td>
        <td>${escapeAssetHTML(asset.jumlah)} ${escapeAssetHTML(asset.satuan)}</td>
        <td>${assetCurrency(asset.nilai_perolehan)}</td>
        <td>${escapeAssetHTML(asset.kondisi)}</td>
      </tr>
    `).join('');
  }

  const count = document.getElementById('assetCount');
  if (count) count.textContent = `${assets.length} data ditampilkan`;
}

function escapeAssetHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}

async function reloadAssets() {
  try {
    setStatus('Memuat ulang data aset...');

    const assets = await apiRequest('assets');

    ASET_MODULE.data = assets || [];

    if (ASET_MODULE.selectedCategory) {
      showAssetList(ASET_MODULE.selectedCategory);
    } else {
      renderAssetGroups();
    }

    setStatus('Data aset berhasil diperbarui.', 'success');
  } catch (error) {
    setStatus(error.message, 'error');
    alert(error.message);
  }
}
