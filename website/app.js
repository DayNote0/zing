const DEFAULT_PACKS = [
  { coins: 100, priceUsd: 0.99, label: 'Starter', productId: 'com.eyvazco.zing.coins.100' },
  { coins: 350, priceUsd: 2.99, label: 'Popular', productId: 'com.eyvazco.zing.coins.350', featured: true },
  { coins: 800, priceUsd: 6.99, label: 'Plus', productId: 'com.eyvazco.zing.coins.800' },
  { coins: 2000, priceUsd: 14.99, label: 'Best', productId: 'com.eyvazco.zing.coins.2000' },
];

function readCms() {
  try {
    return JSON.parse(localStorage.getItem('zing_cms_state') || '{}');
  } catch {
    return {};
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function applyCms() {
  const cms = readCms();

  if (cms.heroTitle) document.getElementById('heroTitle').textContent = cms.heroTitle;
  if (cms.heroSubtitle) document.getElementById('heroSubtitle').textContent = cms.heroSubtitle;
  if (cms.iosUrl) document.getElementById('iosLink').href = cms.iosUrl;
  if (cms.androidUrl) document.getElementById('androidLink').href = cms.androidUrl;

  const packs = Array.isArray(cms.packs) && cms.packs.length ? cms.packs : DEFAULT_PACKS;
  document.getElementById('packGrid').innerHTML = packs
    .map(
      (p) => `
      <div class="pack ${p.featured ? 'featured' : ''}">
        <span class="tag">${escapeHtml(p.label || '')}</span>
        <div class="coins">${Number(p.coins).toLocaleString('en-US')} <small>coins</small></div>
        <div class="price">$${Number(p.priceUsd).toFixed(2)}</div>
        <a href="#download" class="btn ${p.featured ? 'btn-primary' : 'btn-outline'}">Buy in app</a>
      </div>`
    )
    .join('');
}

document.querySelectorAll('.screen-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.screen-item').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('screenImg').src = btn.dataset.img;
  });
});

applyCms();
window.addEventListener('storage', applyCms);
