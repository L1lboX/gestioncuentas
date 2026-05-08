const config = window.APP_CONFIG || {};

function assertConfig() {
  const missing = [];
  if (!config.SUPABASE_URL || config.SUPABASE_URL.includes('TU-PROYECTO')) missing.push('SUPABASE_URL');
  if (!config.SUPABASE_ANON_KEY || config.SUPABASE_ANON_KEY.includes('TU_SUPABASE')) missing.push('SUPABASE_ANON_KEY');
  if (!config.WHATSAPP_NUMBER || config.WHATSAPP_NUMBER === '51999999999') missing.push('WHATSAPP_NUMBER');
  return missing;
}

function getSupabaseClient() {
  return window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function money(value) {
  return Number(value || 0).toFixed(0);
}

function normalizeProduct(product) {
  return {
    id: product.id,
    name: product.name || '',
    desc: product.description || product.desc || '',
    category: product.category || '',
    price: Number(product.price) || 0,
    oldPrice: Number(product.old_price ?? product.oldPrice) || 0,
    details: Array.isArray(product.details) ? product.details : [],
    badge: product.badge || '',
    color: {
      accent: product.accent || product.color?.accent || '#e50914',
      bg1: product.bg1 || product.color?.bg1 || '#1a0000',
      bg2: product.bg2 || product.color?.bg2 || '#0d0d0d'
    },
    featured: Boolean(product.featured),
    img: product.image_url || product.img || null,
    active: product.active !== false,
    createdAt: product.created_at || product.createdAt
  };
}

function productImage(product, large) {
  if (product.img) {
    return `<img src="${escapeHtml(product.img)}" alt="${escapeHtml(product.name)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;">`;
  }

  const size = large ? 56 : 44;
  return `<div class="img-placeholder">
    <svg width="${size}" height="${size}" viewBox="0 0 56 56" fill="none"><rect width="56" height="56" rx="8" fill="rgba(255,255,255,0.08)"/><path d="M14 12h8l6 16 6-16h8L30 44h-4L14 12z" fill="white" opacity="0.7"/></svg>
    <span>FOTO DEL PRODUCTO</span>
  </div>`;
}

function getCategoriesFromProducts(products) {
  return [...new Set(products
    .map(product => normalizeProduct(product).category)
    .filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

function renderCategoryFilters(products, selectedCategory = '') {
  const categories = getCategoriesFromProducts(products);
  if (!categories.length) return '';
  const allActive = selectedCategory ? '' : ' active';
  const buttons = categories.map(category => {
    const active = category === selectedCategory ? ' active' : '';
    return `<button class="filter-btn${active}" type="button" data-category-filter="${escapeHtml(category)}">${escapeHtml(category)}</button>`;
  }).join('');
  return `<div class="filter-row">
    <button class="filter-btn${allActive}" type="button" data-category-filter="">Todo</button>
    ${buttons}
  </div>`;
}

function whatsappUrl(product) {
  const deliveryText = config.DELIVERY_TEXT && !config.DELIVERY_TEXT.includes('...')
    ? config.DELIVERY_TEXT.replace(/\{(?:product|name)\}/gi, product.name)
    : '';
  const lines = [
    'Hola, quiero comprar este producto:',
    `Producto: ${product.name}`,
    product.category ? `Categoria: ${product.category}` : '',
    `Precio: S/ ${money(product.price)}`,
    product.badge ? `Etiqueta: ${product.badge}` : '',
    product.desc ? `Detalle: ${product.desc}` : '',
    deliveryText ? `Entrega: ${deliveryText}` : ''
  ].filter(Boolean);
  return `https://wa.me/${config.WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function renderFeatured(product) {
  const safe = {
    name: escapeHtml(product.name),
    desc: escapeHtml(product.desc || 'Producto disponible en catalogo.'),
    badge: escapeHtml(product.badge || 'Destacado'),
    category: escapeHtml(product.category)
  };
  const a = product.color.accent;
  const b1 = product.color.bg1;
  const b2 = product.color.bg2;
  const displayPrice = Number(money(product.price));
  const displayOldPrice = Number(money(product.oldPrice));
  const oldPrice = product.oldPrice > 0 ? `<div class="feat-old">S/ ${money(product.oldPrice)}</div>` : '';
  const savings = displayOldPrice > displayPrice ? `<div class="feat-save" style="color:${a};">Ahorras S/ ${displayOldPrice - displayPrice}</div>` : '';
  const details = product.details.map(detail => `<div class="det"><div class="dot" style="background:${a};"></div>${escapeHtml(detail)}</div>`).join('');

  return `<div class="card full" style="background:${b1}; border: 0.5px solid ${a}44;">
    <div class="feat-inner">
      <div class="feat-img" style="background: linear-gradient(135deg, ${a} 0%, ${b1} 100%);">
        ${productImage(product, true)}
      </div>
      <div class="feat-info" style="background: linear-gradient(135deg, ${b1} 0%, ${b2} 60%);">
        <div>
          <div class="feat-badge" style="background:${a}22; color:${a}; border: 0.5px solid ${a}55;">${safe.badge}</div>
          ${product.category ? `<div class="cat-label">${safe.category}</div>` : ''}
          <div class="feat-name">${safe.name}</div>
          <div class="feat-desc">${safe.desc}</div>
          <div class="details">${details}</div>
        </div>
        <div>
          ${oldPrice}
          <div class="feat-price" style="color:${a};">S/ <span>${displayPrice}</span></div>
          ${savings}
          <a class="feat-btn" href="${whatsappUrl(product)}" target="_blank" rel="noopener" style="background:${a};">Pedir ahora</a>
        </div>
      </div>
    </div>
  </div>`;
}

function renderStandard(product) {
  const safe = {
    name: escapeHtml(product.name),
    desc: escapeHtml(product.desc || 'Producto disponible en catalogo.'),
    badge: escapeHtml(product.badge),
    category: escapeHtml(product.category)
  };
  const a = product.color.accent;
  const b1 = product.color.bg1;
  const b2 = product.color.bg2;
  const details = product.details.map(detail => `<div class="det"><div class="dot" style="background:${a};"></div>${escapeHtml(detail)}</div>`).join('');
  const badge = product.badge ? `<div class="img-label" style="background:${a}22; color:${a}; border:0.5px solid ${a}55;">${safe.badge}</div>` : '';
  const oldPrice = product.oldPrice > 0 ? `<span class="p-old">S/ ${money(product.oldPrice)}</span>` : '';
  const buttonText = a.toLowerCase() === '#1db954' ? 'color:#000;' : '';

  return `<div class="card" style="background:${b1}; border: 0.5px solid ${a}44;">
    <div class="img-wrap" style="background: linear-gradient(160deg, ${b1} 0%, ${b2} 100%);">
      ${productImage(product, false)}
      <div class="img-overlay" style="background: linear-gradient(to bottom, transparent 40%, ${b1} 100%);"></div>
      ${badge}
      ${product.category ? `<div class="cat-chip">${safe.category}</div>` : ''}
    </div>
    <div class="card-body" style="background:${b1};">
      <div class="prod-name">${safe.name}</div>
      <div class="prod-desc">${safe.desc}</div>
      <div class="details">${details}</div>
      <div class="footer-row">
        <div class="price-tag">
          <span class="p-lbl">Precio</span>
          ${oldPrice}
          <span class="p-val" style="color:${a};"><span class="p-cur" style="color:${a};">S/</span> ${money(product.price)}</span>
        </div>
        <a class="btn" href="${whatsappUrl(product)}" target="_blank" rel="noopener" style="background:${a};${buttonText}">Pedir</a>
      </div>
    </div>
  </div>`;
}

function renderProductLayout(products) {
  const active = products.map(normalizeProduct).filter(product => product.active);
  const featured = active.filter(product => product.featured);
  const normal = active.filter(product => !product.featured);
  return [
    ...featured.map(renderFeatured),
    ...normal.map(renderStandard)
  ].join('');
}

function renderFilteredProductLayout(products, selectedCategory = '') {
  const normalized = products.map(normalizeProduct);
  const filtered = selectedCategory
    ? normalized.filter(product => product.category === selectedCategory)
    : normalized;
  return renderProductLayout(filtered);
}

async function fetchProducts(client) {
  const { data, error } = await client
    .from('products')
    .select('*')
    .eq('active', true)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

window.CatalogApp = {
  assertConfig,
  getSupabaseClient,
  escapeHtml,
  normalizeProduct,
  renderProductLayout,
  renderFilteredProductLayout,
  renderCategoryFilters,
  renderFeatured,
  renderStandard,
  fetchProducts,
  money,
  config
};
