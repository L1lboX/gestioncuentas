const missing = CatalogApp.assertConfig();
const client = missing.length ? null : CatalogApp.getSupabaseClient();

let products = [];
let session = null;
let currentColor = { accent: '#e50914', bg1: '#1a0000', bg2: '#0d0d0d' };
let currentBadge = 'Nuevo';
let isFeatured = false;
let selectedFile = null;
let draftImageUrl = null;
let editingProductId = null;
let categories = [];

const loginView = document.getElementById('loginView');
const adminView = document.getElementById('adminView');
const loginStatus = document.getElementById('loginStatus');
const adminStatus = document.getElementById('adminStatus');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const categoryModal = document.getElementById('categoryModal');
const categoryStatus = document.getElementById('categoryStatus');

function setStatus(el, text, type = '') {
  el.textContent = text || '';
  el.className = `status ${type}`.trim();
}

function showAdmin(user) {
  loginView.classList.add('hidden');
  adminView.classList.remove('hidden');
  document.getElementById('sessionEmail').textContent = user.email;
}

function showLogin() {
  adminView.classList.add('hidden');
  loginView.classList.remove('hidden');
}

async function ensureAdmin(user) {
  const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function init() {
  if (missing.length) {
    setStatus(loginStatus, `Falta configurar ${missing.join(', ')} en supabase-config.js.`, 'error');
    return;
  }

  const { data } = await client.auth.getSession();
  session = data.session;
  if (!session) {
    showLogin();
    return;
  }

  const allowed = await ensureAdmin(session.user);
  if (!allowed) {
    await client.auth.signOut();
    setStatus(loginStatus, 'Tu usuario no esta autorizado como admin.', 'error');
    showLogin();
    return;
  }

  showAdmin(session.user);
  await loadAdminData();
}

async function loadAdminData() {
  await loadCategories();
  await loadProducts();
}

async function loadCategories() {
  const { data, error } = await client
    .from('categories')
    .select('*')
    .order('name', { ascending: true });
  if (error) {
    setStatus(adminStatus, error.message, 'error');
    return;
  }
  categories = data || [];
  renderCategoryOptions();
}

async function loadProducts() {
  const { data, error } = await client
    .from('products')
    .select('*')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) {
    setStatus(adminStatus, error.message, 'error');
    return;
  }
  products = data || [];
  renderAdmin();
}

function renderCategoryOptions() {
  const select = document.getElementById('fCategory');
  const selected = select.value;
  const options = categories.map(category => (
    `<option value="${CatalogApp.escapeHtml(category.name)}">${CatalogApp.escapeHtml(category.name)}</option>`
  )).join('');
  select.innerHTML = `<option value="">Sin categoria</option>${options}`;
  select.value = categories.some(category => category.name === selected) ? selected : '';
}

function renderAdmin() {
  renderPreview();

  document.getElementById('prodItems').innerHTML = products.length
    ? products.map(product => {
      const p = CatalogApp.normalizeProduct(product);
      const statusText = p.active ? 'Activo' : 'Oculto';
      const toggleText = p.active ? 'Ocultar' : 'Activar';
      const toggleClass = p.active ? 'warn' : 'ok';
      const editingClass = p.id === editingProductId ? ' editing' : '';
      return `<div class="prod-item${p.active ? '' : ' inactive'}${editingClass}">
        <div class="prod-dot" style="background:${p.color.accent};"></div>
        <div class="prod-main">
          <span class="prod-item-name">${CatalogApp.escapeHtml(p.name)}</span>
          <span class="prod-item-meta">${statusText} &middot; ${CatalogApp.escapeHtml(p.category || 'Sin categoria')} &middot; S/ ${CatalogApp.money(p.price)}</span>
        </div>
        <button class="mini-btn" type="button" data-edit="${p.id}">Editar</button>
        <button class="mini-btn ${toggleClass}" type="button" data-toggle-active="${p.id}" data-active="${p.active ? 'false' : 'true'}">${toggleText}</button>
      </div>`;
    }).join('')
    : '<div style="font-size:12px;color:#777;padding:4px 0;">Aun no hay productos</div>';
}

function getDraftProduct() {
  const payload = getFormData(draftImageUrl);
  const hasDraft = payload.name
    || payload.description
    || payload.price
    || payload.old_price
    || payload.category
    || payload.details.length
    || payload.image_url
    || editingProductId;

  if (!hasDraft) return null;

  return {
    id: editingProductId || 'draft-preview',
    ...payload,
    name: payload.name || 'Nombre del producto',
    description: payload.description || 'Descripcion corta del producto.',
    badge: payload.badge,
    active: true,
    created_at: new Date().toISOString()
  };
}

function renderPreview() {
  const visibleProducts = products.filter(product => product.active !== false && product.id !== editingProductId);
  const draft = getDraftProduct();
  const previewProducts = draft ? [draft, ...visibleProducts] : visibleProducts;

  document.getElementById('catalog').innerHTML = previewProducts.length
    ? CatalogApp.renderProductLayout(previewProducts)
    : '<div class="empty-state"><div class="empty-title">Sin productos</div><div class="empty-copy">Agrega el primer producto desde el formulario.</div></div>';
}

function getDetails() {
  return Array.from(document.querySelectorAll('#detailList input'))
    .map(input => input.value.trim())
    .filter(Boolean);
}

function getFormData(imageUrl) {
  return {
    name: document.getElementById('fName').value.trim(),
    description: document.getElementById('fDesc').value.trim(),
    category: document.getElementById('fCategory').value.trim(),
    price: Number(document.getElementById('fPrice').value) || 0,
    old_price: Number(document.getElementById('fOldPrice').value) || 0,
    details: getDetails(),
    badge: currentBadge,
    accent: currentColor.accent,
    bg1: currentColor.bg1,
    bg2: currentColor.bg2,
    featured: isFeatured,
    image_url: imageUrl,
    active: true
  };
}

async function uploadImage() {
  if (!selectedFile) return null;
  const extension = selectedFile.name.split('.').pop() || 'jpg';
  const path = `${session.user.id}/${Date.now()}.${extension}`;
  const { error } = await client.storage.from('product-images').upload(path, selectedFile, {
    cacheControl: '3600',
    upsert: false
  });
  if (error) throw error;
  const { data } = client.storage.from('product-images').getPublicUrl(path);
  return data.publicUrl;
}

function resetForm() {
  editingProductId = null;
  document.getElementById('fName').value = '';
  document.getElementById('fDesc').value = '';
  document.getElementById('fPrice').value = '';
  document.getElementById('fOldPrice').value = '';
  document.getElementById('fCategory').value = '';
  document.querySelectorAll('#detailList input').forEach(input => input.value = '');
  selectedFile = null;
  if (draftImageUrl && draftImageUrl.startsWith('blob:')) URL.revokeObjectURL(draftImageUrl);
  draftImageUrl = null;
  const preview = document.getElementById('imgPreview');
  preview.removeAttribute('src');
  preview.style.display = 'none';
  document.getElementById('saveBtn').textContent = '+ Agregar al catalogo';
  cancelEditBtn.classList.add('hidden');
  renderPreview();
}

function setActiveBadge(value) {
  document.querySelectorAll('.badge-opt').forEach(item => {
    item.classList.toggle('active', (item.dataset.badge || '') === value);
  });
}

function setActiveColor(color) {
  document.querySelectorAll('.color-opt').forEach(item => {
    const isCurrent = item.dataset.accent === color.accent
      && item.dataset.bg1 === color.bg1
      && item.dataset.bg2 === color.bg2;
    item.classList.toggle('active', isCurrent);
  });
}

function setFeatured(value) {
  isFeatured = value;
  document.getElementById('toggleTrack').classList.toggle('on', isFeatured);
  document.getElementById('toggleLabel').textContent = isFeatured ? 'Card destacada (ancho completo)' : 'Card normal';
}

function setDetailInputs(details) {
  const values = details.length ? details : ['', ''];
  document.getElementById('detailList').innerHTML = values.map(detail => (
    `<div class="detail-row"><input type="text" placeholder="Ej: Cuenta 1 mes" value="${CatalogApp.escapeHtml(detail)}"><button class="rm-btn" type="button">x</button></div>`
  )).join('');
}

function editProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  const p = CatalogApp.normalizeProduct(product);
  editingProductId = id;
  selectedFile = null;
  if (draftImageUrl && draftImageUrl.startsWith('blob:')) URL.revokeObjectURL(draftImageUrl);
  draftImageUrl = p.img;

  document.getElementById('fName').value = p.name;
  document.getElementById('fDesc').value = p.desc;
  document.getElementById('fPrice').value = p.price || '';
  document.getElementById('fOldPrice').value = p.oldPrice || '';
  document.getElementById('fCategory').value = p.category || '';
  setDetailInputs(p.details);

  currentBadge = p.badge;
  currentColor = p.color;
  setActiveBadge(currentBadge);
  setActiveColor(currentColor);
  setFeatured(p.featured);

  const preview = document.getElementById('imgPreview');
  if (p.img) {
    preview.src = p.img;
    preview.style.display = 'block';
  } else {
    preview.removeAttribute('src');
    preview.style.display = 'none';
  }

  document.getElementById('saveBtn').textContent = 'Guardar cambios';
  cancelEditBtn.classList.remove('hidden');
  setStatus(adminStatus, `Editando: ${p.name}`, 'ok');
  renderAdmin();
}

async function saveProduct() {
  const saveBtn = document.getElementById('saveBtn');
  setStatus(adminStatus, '');
  const name = document.getElementById('fName').value.trim();
  if (!name) {
    document.getElementById('fName').focus();
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Guardando...';
  try {
    const wasEditing = Boolean(editingProductId);
    const currentProduct = editingProductId ? products.find(product => product.id === editingProductId) : null;
    const imageUrl = await uploadImage() || currentProduct?.image_url || null;
    const payload = getFormData(imageUrl);
    payload.active = currentProduct ? currentProduct.active !== false : true;
    const result = editingProductId
      ? await client.from('products').update(payload).eq('id', editingProductId)
      : await client.from('products').insert(payload);
    const { error } = result;
    if (error) throw error;
    resetForm();
    setStatus(adminStatus, wasEditing ? 'Producto actualizado.' : 'Producto guardado.', 'ok');
    await loadProducts();
  } catch (error) {
    console.error(error);
    setStatus(adminStatus, error.message || 'No se pudo guardar el producto.', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = editingProductId ? 'Guardar cambios' : '+ Agregar al catalogo';
  }
}

async function setProductActive(id, active) {
  const { error } = await client.from('products').update({ active }).eq('id', id);
  if (error) {
    setStatus(adminStatus, error.message, 'error');
    return;
  }
  if (editingProductId === id && !active) resetForm();
  setStatus(adminStatus, active ? 'Producto activado.' : 'Producto ocultado del catalogo.', 'ok');
  await loadProducts();
}

document.getElementById('loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!client) return;
  setStatus(loginStatus, 'Ingresando...');
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    setStatus(loginStatus, error.message, 'error');
    return;
  }
  const allowed = await ensureAdmin(data.user);
  if (!allowed) {
    await client.auth.signOut();
    setStatus(loginStatus, 'Tu usuario no esta autorizado como admin.', 'error');
    return;
  }
  session = data.session;
  showAdmin(data.user);
  await loadAdminData();
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await client.auth.signOut();
  showLogin();
});

document.getElementById('imgInput').addEventListener('change', event => {
  selectedFile = event.target.files[0] || null;
  const preview = document.getElementById('imgPreview');
  if (draftImageUrl && draftImageUrl.startsWith('blob:')) URL.revokeObjectURL(draftImageUrl);
  draftImageUrl = null;
  if (!selectedFile) {
    preview.style.display = 'none';
    renderPreview();
    return;
  }
  draftImageUrl = URL.createObjectURL(selectedFile);
  preview.src = draftImageUrl;
  preview.style.display = 'block';
  renderPreview();
});

document.querySelector('.form-wrap').addEventListener('input', event => {
  if (event.target.matches('#fName, #fDesc, #fPrice, #fOldPrice, #detailList input')) {
    renderPreview();
  }
});

document.getElementById('fCategory').addEventListener('change', renderPreview);

document.getElementById('badgeRow').addEventListener('click', event => {
  const option = event.target.closest('.badge-opt');
  if (!option) return;
  document.querySelectorAll('.badge-opt').forEach(item => item.classList.remove('active'));
  option.classList.add('active');
  currentBadge = option.dataset.badge || '';
  renderPreview();
});

document.getElementById('colorGrid').addEventListener('click', event => {
  const option = event.target.closest('.color-opt');
  if (!option) return;
  document.querySelectorAll('.color-opt').forEach(item => item.classList.remove('active'));
  option.classList.add('active');
  currentColor = {
    accent: option.dataset.accent,
    bg1: option.dataset.bg1,
    bg2: option.dataset.bg2
  };
  renderPreview();
});

document.getElementById('featToggle').addEventListener('click', () => {
  setFeatured(!isFeatured);
  renderPreview();
});

document.getElementById('addDetailBtn').addEventListener('click', () => {
  const row = document.createElement('div');
  row.className = 'detail-row';
  row.innerHTML = '<input type="text" placeholder="Nuevo detalle..."><button class="rm-btn" type="button">x</button>';
  document.getElementById('detailList').appendChild(row);
  renderPreview();
});

document.getElementById('detailList').addEventListener('click', event => {
  const btn = event.target.closest('.rm-btn');
  if (!btn) return;
  if (document.querySelectorAll('.detail-row').length > 1) btn.parentElement.remove();
  renderPreview();
});

document.getElementById('saveBtn').addEventListener('click', saveProduct);
cancelEditBtn.addEventListener('click', () => {
  resetForm();
  setStatus(adminStatus, '');
  renderAdmin();
});

document.getElementById('prodItems').addEventListener('click', event => {
  const editBtn = event.target.closest('[data-edit]');
  if (editBtn) {
    editProduct(editBtn.dataset.edit);
    return;
  }

  const toggleBtn = event.target.closest('[data-toggle-active]');
  if (toggleBtn) {
    setProductActive(toggleBtn.dataset.toggleActive, toggleBtn.dataset.active === 'true');
  }
});

function openCategoryModal() {
  categoryModal.classList.remove('hidden');
  categoryModal.setAttribute('aria-hidden', 'false');
  document.getElementById('categoryName').value = '';
  setStatus(categoryStatus, '');
  document.getElementById('categoryName').focus();
}

function closeCategoryModal() {
  categoryModal.classList.add('hidden');
  categoryModal.setAttribute('aria-hidden', 'true');
}

async function saveCategory() {
  const name = document.getElementById('categoryName').value.trim();
  const saveBtn = document.getElementById('saveCategoryBtn');
  if (!name) {
    document.getElementById('categoryName').focus();
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Creando...';
  try {
    const { error } = await client.from('categories').insert({ name });
    if (error) throw error;
    await loadCategories();
    document.getElementById('fCategory').value = name;
    closeCategoryModal();
    renderPreview();
    setStatus(adminStatus, 'Categoria creada.', 'ok');
  } catch (error) {
    console.error(error);
    setStatus(categoryStatus, error.message || 'No se pudo crear la categoria.', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Crear categoria';
  }
}

document.getElementById('openCategoryModalBtn').addEventListener('click', openCategoryModal);
document.getElementById('saveCategoryBtn').addEventListener('click', saveCategory);
categoryModal.addEventListener('click', event => {
  if (event.target.matches('[data-close-category-modal]')) closeCategoryModal();
});
document.getElementById('categoryName').addEventListener('keydown', event => {
  if (event.key === 'Enter') saveCategory();
});

init().catch(error => {
  console.error(error);
  setStatus(loginStatus, error.message || 'No se pudo iniciar el admin.', 'error');
});
