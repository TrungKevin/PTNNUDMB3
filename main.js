// ==================== CONSTANTS ====================
const API_URL = 'https://api.escuelajs.co/api/v1/products';
const API_URL_CATEGORIES = 'https://api.escuelajs.co/api/v1/categories';
/** Dữ liệu dự phòng khi API chính lỗi - file JSON cùng cấu trúc API */
const DATA_FALLBACK_URL = 'data-fallback.json';

// ==================== STATE ====================
/** Số sản phẩm mỗi trang (yêu cầu: 5) */
const PER_PAGE_DEFAULT = 5;
/** Số trang tối đa hiển thị (yêu cầu: 3 trang) */
const MAX_PAGES = 3;

let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let perPage = PER_PAGE_DEFAULT;
let sortBy = null; // 'priceAsc' | 'priceDesc' | 'titleAsc' | 'titleDesc'

// ==================== GET ALL PRODUCTS ====================

/**
 * Lấy toàn bộ sản phẩm từ API (hàm getAll theo yêu cầu).
 * Thử API chính trước; nếu lỗi thì lấy từ data-fallback.json (dữ liệu từ file local).
 */
function getAll() {
  return fetch(API_URL)
    .then(function (res) {
      if (!res.ok) {
        throw new Error('Không thể tải dữ liệu từ API');
      }
      return res.json();
    })
    .then(function (data) {
      allProducts = Array.isArray(data) ? data : [];
      return allProducts;
    })
    .catch(function () {
      return fetch(DATA_FALLBACK_URL)
        .then(function (res) {
          if (!res.ok) {
            throw new Error('Không thể tải dữ liệu từ API và từ file dự phòng');
          }
          return res.json();
        })
        .then(function (data) {
          allProducts = Array.isArray(data) ? data : [];
          return allProducts;
        });
    });
}

/**
 * Lấy danh sách danh mục để fill select
 */
function loadCategories() {
  return fetch(API_URL_CATEGORIES)
    .then(function (res) {
      return res.ok ? res.json() : [];
    })
    .then(function (data) {
      const select = document.getElementById('productCategoryId');
      const currentVal = select.value;
      select.innerHTML = '<option value="">-- Chọn danh mục --</option>';
      (Array.isArray(data) ? data : []).forEach(function (c) {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name || 'Category ' + c.id;
        select.appendChild(opt);
      });
      if (currentVal) select.value = currentVal;
    })
    .catch(function () {});
}

/**
 * Thêm mới sản phẩm (POST)
 */
function saveProduct() {
  var title = document.getElementById('productTitle').value.trim();
  var price = parseFloat(document.getElementById('productPrice').value);
  var description = document.getElementById('productDescription').value.trim();
  var categoryId = document.getElementById('productCategoryId').value;
  var imagesStr = document.getElementById('productImages').value.trim();

  if (!title) {
    alert('Vui lòng nhập Title!');
    return;
  }
  if (isNaN(price) || price < 0) {
    alert('Vui lòng nhập Giá hợp lệ!');
    return;
  }
  if (!categoryId) {
    alert('Vui lòng chọn Danh mục!');
    return;
  }

  var images = parseImagesInput(imagesStr);
  if (images.length === 0) {
    images = ['https://placehold.co/600x400'];
  }

  var body = {
    title: title,
    price: price,
    description: description || 'A description',
    categoryId: parseInt(categoryId, 10),
    images: images
  };

  showError('');
  fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
    .then(function (res) {
      if (!res.ok) {
        return res.json().then(function (e) {
          throw new Error(e.message || 'Tạo sản phẩm thất bại');
        });
      }
      return res.json();
    })
    .then(function () {
      resetForm();
      return getAll();
    })
    .then(function () {
      loadAndRender();
      showError('');
      alert('Thêm sản phẩm thành công!');
    })
    .catch(function (err) {
      showError('Lỗi: ' + (err.message || 'Thêm thất bại'));
    });
}

/**
 * Cập nhật sản phẩm (PUT)
 */
function updateProduct() {
  var id = document.getElementById('productId').value;
  if (!id) return;

  var title = document.getElementById('productTitle').value.trim();
  var price = parseFloat(document.getElementById('productPrice').value);
  var description = document.getElementById('productDescription').value.trim();
  var categoryId = document.getElementById('productCategoryId').value;
  var imagesStr = document.getElementById('productImages').value.trim();

  if (!title) {
    alert('Vui lòng nhập Title!');
    return;
  }
  if (isNaN(price) || price < 0) {
    alert('Vui lòng nhập Giá hợp lệ!');
    return;
  }

  var images = parseImagesInput(imagesStr);
  if (images.length === 0) images = ['https://placehold.co/600x400'];

  var category = { id: parseInt(categoryId, 10) || 1, name: '', slug: '', image: '' };
  var product = allProducts.find(function (p) {
    return String(p.id) === String(id);
  });
  if (product && product.category) {
    category = { id: product.category.id, name: product.category.name, slug: product.category.slug || '', image: product.category.image || '' };
  }
  if (categoryId) {
    category.id = parseInt(categoryId, 10);
  }

  var body = {
    id: parseInt(id, 10),
    title: title,
    price: price,
    description: description || 'A description',
    category: category,
    images: images
  };

  showError('');
  fetch(API_URL + '/' + id, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
    .then(function (res) {
      if (!res.ok) {
        return res.json().then(function (e) {
          throw new Error(e.message || 'Cập nhật thất bại');
        });
      }
      return res.json();
    })
    .then(function (updated) {
      var idx = allProducts.findIndex(function (p) {
        return String(p.id) === String(id);
      });
      if (idx !== -1) allProducts[idx] = updated;
      resetForm();
      loadAndRender();
      showError('');
      alert('Cập nhật thành công!');
    })
    .catch(function (err) {
      showError('Lỗi: ' + (err.message || 'Cập nhật thất bại'));
    });
}

/**
 * Xóa sản phẩm (DELETE)
 */
function deleteProduct(productId) {
  if (!confirm('Bạn có chắc muốn xóa sản phẩm ID: ' + productId + '?')) {
    return;
  }
  showError('');
  fetch(API_URL + '/' + productId, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' }
  })
    .then(function (res) {
      if (!res.ok) {
        throw new Error('Xóa thất bại');
      }
      allProducts = allProducts.filter(function (p) {
        return String(p.id) !== String(productId);
      });
      loadAndRender();
      alert('Đã xóa sản phẩm!');
    })
    .catch(function (err) {
      showError('Lỗi: ' + (err.message || 'Xóa thất bại'));
    });
}

/**
 * Mở form sửa: load dữ liệu sản phẩm theo id
 */
function editProduct(productId) {
  fetch(API_URL + '/' + productId)
    .then(function (res) {
      if (!res.ok) throw new Error('Không tìm thấy sản phẩm');
      return res.json();
    })
    .then(function (p) {
      document.getElementById('productId').value = p.id;
      document.getElementById('productTitle').value = p.title || '';
      document.getElementById('productPrice').value = p.price ?? '';
      document.getElementById('productDescription').value = p.description || '';
      document.getElementById('productCategoryId').value = p.category ? p.category.id : '';
      document.getElementById('productImages').value = Array.isArray(p.images) ? p.images.join(', ') : (p.images || '');
      document.getElementById('formTitle').textContent = 'Sửa sản phẩm (ID: ' + p.id + ')';
      document.getElementById('btnSave').style.display = 'none';
      document.getElementById('btnUpdate').style.display = 'inline-block';
      document.getElementById('btnCancel').style.display = 'inline-block';
      showError('');
    })
    .catch(function (err) {
      showError('Lỗi: ' + (err.message || 'Không tải được sản phẩm'));
    });
}

/**
 * Parse chuỗi URL hình ảnh (cách nhau bởi dấu phẩy)
 */
function parseImagesInput(str) {
  if (!str || !str.trim()) return [];
  return str
    .split(',')
    .map(function (s) {
      return s.trim();
    })
    .filter(function (s) {
      return s.length > 0;
    });
}

/**
 * Reset form về chế độ thêm mới
 */
function resetForm() {
  document.getElementById('productId').value = '';
  document.getElementById('productTitle').value = '';
  document.getElementById('productPrice').value = '';
  document.getElementById('productDescription').value = '';
  document.getElementById('productCategoryId').value = '';
  document.getElementById('productImages').value = '';
  document.getElementById('formTitle').textContent = 'Thêm sản phẩm mới';
  document.getElementById('btnSave').style.display = 'inline-block';
  document.getElementById('btnUpdate').style.display = 'none';
  document.getElementById('btnCancel').style.display = 'none';
}

// ==================== FILTER & SORT ====================

function filterByTitle(title) {
  const keyword = (title || '').trim().toLowerCase();
  if (!keyword) {
    filteredProducts = [...allProducts];
  } else {
    filteredProducts = allProducts.filter(function (p) {
      return (p.title || '').toLowerCase().includes(keyword);
    });
  }
  currentPage = 1;
  applySort();
}

function applySort() {
  if (!sortBy) return;
  if (sortBy === 'priceAsc') {
    filteredProducts.sort(function (a, b) {
      return (a.price || 0) - (b.price || 0);
    });
  } else if (sortBy === 'priceDesc') {
    filteredProducts.sort(function (a, b) {
      return (b.price || 0) - (a.price || 0);
    });
  } else if (sortBy === 'titleAsc') {
    filteredProducts.sort(function (a, b) {
      return (a.title || '').localeCompare(b.title || '');
    });
  } else if (sortBy === 'titleDesc') {
    filteredProducts.sort(function (a, b) {
      return (b.title || '').localeCompare(a.title || '');
    });
  }
}

// ==================== PAGINATION ====================

/** Danh sách hiển thị: chỉ lấy tối đa 3 trang (5 x 3 = 15 sản phẩm) */
function getDisplayProducts() {
  const maxItems = perPage * MAX_PAGES;
  return filteredProducts.slice(0, maxItems);
}

function getPaginatedData() {
  const display = getDisplayProducts();
  const start = (currentPage - 1) * perPage;
  return display.slice(start, start + perPage);
}

function getTotalPages() {
  const display = getDisplayProducts();
  return Math.max(1, Math.min(MAX_PAGES, Math.ceil(display.length / perPage)));
}

// ==================== RENDER ====================

function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderImages(images) {
  if (!images || !images.length) return '<span>-</span>';
  const urls = Array.isArray(images) ? images : [images];
  return urls
    .map(function (url) {
      const src = escapeHtml(url);
      return '<img src="' + src + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">';
    })
    .join('');
}

function renderTable() {
  const tbody = document.getElementById('tableBody');
  const data = getPaginatedData();

  tbody.innerHTML = data
    .map(function (p) {
      const categoryName = p.category ? (p.category.name || '-') : '-';
      const imagesHtml = renderImages(p.images);
      const desc = (p.description || '').substring(0, 150);
      return (
        '<tr>' +
        '<td class="col-checkbox"><input type="checkbox" class="product-checkbox" value="' + escapeHtml(p.id) + '" data-id="' + escapeHtml(p.id) + '"></td>' +
        '<td>' + escapeHtml(p.id) + '</td>' +
        '<td>' + escapeHtml(p.title) + '</td>' +
        '<td>' + escapeHtml(String(p.price)) + '</td>' +
        '<td class="category-name">' + escapeHtml(categoryName) + '</td>' +
        '<td><div class="product-images">' + imagesHtml + '</div></td>' +
        '<td><div class="description-cell">' + escapeHtml(desc) + (p.description && p.description.length > 150 ? '...' : '') + '</div></td>' +
        '<td><button type="button" class="btn-edit" onclick="editProduct(' + p.id + ')">Sửa</button><button type="button" class="btn-delete" onclick="deleteProduct(' + p.id + ')">Xóa</button></td>' +
        '</tr>'
      );
    })
    .join('');

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Không có dữ liệu</td></tr>';
  }

  bindCheckAll();

  renderPagination();
}

function renderPagination() {
  const totalPages = getTotalPages();
  const prevBtn = document.getElementById('prevPage');
  const nextBtn = document.getElementById('nextPage');
  const pageInfo = document.getElementById('pageInfo');

  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;

  const display = getDisplayProducts();
  const start = (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, display.length);
  pageInfo.textContent =
    'Trang ' + currentPage + ' / ' + totalPages + ' (hiển thị ' + start + '-' + end + ' / ' + display.length + ' sản phẩm)';
}

/**
 * Chọn/bỏ chọn tất cả checkbox theo trạng thái "Chọn tất cả"
 */
function bindCheckAll() {
  var checkAllEl = document.getElementById('checkAll');
  if (!checkAllEl) return;
  checkAllEl.checked = false;
  document.querySelectorAll('.product-checkbox').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var total = document.querySelectorAll('.product-checkbox').length;
      var checked = document.querySelectorAll('.product-checkbox:checked').length;
      checkAllEl.checked = total > 0 && total === checked;
    });
  });
}

/**
 * Xóa nhiều sản phẩm đã chọn (gọi DELETE từng id)
 */
function deleteSelectedProducts() {
  var checkboxes = document.querySelectorAll('.product-checkbox:checked');
  if (!checkboxes || checkboxes.length === 0) {
    alert('Vui lòng chọn ít nhất một sản phẩm để xóa.');
    return;
  }
  var ids = Array.prototype.map.call(checkboxes, function (cb) {
    return cb.getAttribute('data-id');
  }).filter(Boolean);
  if (!confirm('Bạn có chắc muốn xóa ' + ids.length + ' sản phẩm đã chọn?')) {
    return;
  }
  showError('');
  var promises = ids.map(function (id) {
    return fetch(API_URL + '/' + id, { method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
  });
  Promise.all(promises)
    .then(function () {
      ids.forEach(function (id) {
        allProducts = allProducts.filter(function (p) {
          return String(p.id) !== String(id);
        });
      });
      loadAndRender();
      alert('Đã xóa ' + ids.length + ' sản phẩm.');
    })
    .catch(function (err) {
      showError('Lỗi khi xóa: ' + (err.message || 'Thử lại sau'));
    });
}

function setActiveSortButton() {
  document.querySelectorAll('.sort-buttons button').forEach(function (btn) {
    btn.classList.remove('active');
  });
  const id =
    sortBy === 'priceAsc'
      ? 'sortPriceAsc'
      : sortBy === 'priceDesc'
        ? 'sortPriceDesc'
        : sortBy === 'titleAsc'
          ? 'sortTitleAsc'
          : sortBy === 'titleDesc'
            ? 'sortTitleDesc'
            : null;
  if (id) {
    var el = document.getElementById(id);
    if (el) el.classList.add('active');
  }
}

function showError(msg) {
  var el = document.getElementById('message');
  el.textContent = msg;
  el.style.display = msg ? 'block' : 'none';
}

function showLoading(show) {
  document.getElementById('loading').style.display = show ? 'block' : 'none';
  document.querySelector('.table-wrapper').style.display = show ? 'none' : 'block';
  document.getElementById('pagination').style.display = show ? 'none' : 'flex';
}

// ==================== INIT & EVENTS ====================

function loadAndRender() {
  showError('');
  filterByTitle(document.getElementById('searchInput').value);
  renderTable();
  setActiveSortButton();
}

function init() {
  loadCategories();
  showLoading(true);
  getAll()
    .then(function () {
      loadAndRender();
    })
    .catch(function (err) {
      showError('Lỗi: ' + (err.message || 'Không thể tải dữ liệu'));
      document.getElementById('tableBody').innerHTML =
        '<tr><td colspan="8" style="text-align: center;">Không thể tải dữ liệu</td></tr>';
    })
    .finally(function () {
      showLoading(false);
    });
}

// Search: thay đổi khi onChange
document.getElementById('searchInput').addEventListener('input', function () {
  loadAndRender();
});

// Số dòng mỗi trang
document.getElementById('perPage').addEventListener('change', function () {
  perPage = parseInt(this.value, 10) || PER_PAGE_DEFAULT;
  currentPage = 1;
  loadAndRender();
});

// Sắp xếp
document.getElementById('sortPriceAsc').addEventListener('click', function () {
  sortBy = 'priceAsc';
  loadAndRender();
});
document.getElementById('sortPriceDesc').addEventListener('click', function () {
  sortBy = 'priceDesc';
  loadAndRender();
});
document.getElementById('sortTitleAsc').addEventListener('click', function () {
  sortBy = 'titleAsc';
  loadAndRender();
});
document.getElementById('sortTitleDesc').addEventListener('click', function () {
  sortBy = 'titleDesc';
  loadAndRender();
});

// Phân trang
document.getElementById('prevPage').addEventListener('click', function () {
  if (currentPage > 1) {
    currentPage--;
    renderTable();
  }
});
document.getElementById('nextPage').addEventListener('click', function () {
  if (currentPage < getTotalPages()) {
    currentPage++;
    renderTable();
  }
});

// Form: Lưu (thêm mới)
document.getElementById('btnSave').addEventListener('click', saveProduct);

// Form: Cập nhật (sửa)
document.getElementById('btnUpdate').addEventListener('click', updateProduct);

// Form: Hủy (về chế độ thêm mới)
document.getElementById('btnCancel').addEventListener('click', resetForm);

// Xóa nhiều sản phẩm đã chọn
document.getElementById('btnDeleteSelected').addEventListener('click', deleteSelectedProducts);

// Chọn tất cả / bỏ chọn tất cả (gắn một lần)
document.addEventListener('DOMContentLoaded', function () {
  var checkAllEl = document.getElementById('checkAll');
  if (checkAllEl) {
    checkAllEl.addEventListener('click', function () {
      document.querySelectorAll('.product-checkbox').forEach(function (cb) {
        cb.checked = checkAllEl.checked;
      });
    });
  }
});

// Chạy khi load trang
document.addEventListener('DOMContentLoaded', init);
