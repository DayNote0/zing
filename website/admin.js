/** Live Convex website admin — same deployment as the mobile APK (.env.local). */
const CONVEX_SITE =
  localStorage.getItem('zing_convex_site') ||
  'https://optimistic-partridge-307.convex.site';

const CMS_KEY = 'zing_cms_state';
const SESSION_KEY = 'zing_admin_session';

const DEFAULT_PACKS = [
  { coins: 100, priceUsd: 0.99, label: 'Starter', productId: 'com.eyvazco.zing.coins.100' },
  { coins: 350, priceUsd: 2.99, label: 'Popular', productId: 'com.eyvazco.zing.coins.350' },
  { coins: 800, priceUsd: 6.99, label: 'Plus', productId: 'com.eyvazco.zing.coins.800' },
  { coins: 2000, priceUsd: 14.99, label: 'Best', productId: 'com.eyvazco.zing.coins.2000' },
];

let session = null;
let users = [];
let reports = [];
let dashboard = null;
let uiBusy = false;

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function readCms() {
  try {
    return JSON.parse(localStorage.getItem(CMS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeCms(patch) {
  localStorage.setItem(CMS_KEY, JSON.stringify({ ...readCms(), ...patch }));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function loadSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

function saveSession(s) {
  session = s;
  if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else sessionStorage.removeItem(SESSION_KEY);
}

async function api(path, body = {}) {
  if (!session) throw new Error('Not signed in');
  const res = await fetch(`${CONVEX_SITE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...body,
      email: session.email,
      password: session.password,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function showApp() {
  $('login').style.display = 'none';
  $('app').classList.add('active');
  $('notice').className = 'notice ok';
  $('notice').textContent = `Connected to Convex · ${CONVEX_SITE.replace(/^https:\/\//, '')}`;
  fillSiteForm();
  await refreshAll();
}

async function refreshAll() {
  try {
    dashboard = await api('/website-admin/dashboard');
    const u = await api('/website-admin/users', { search: $('userSearch')?.value || '' });
    users = u.users || [];
    const r = await api('/website-admin/reports', { status: 'all' });
    reports = r.reports || [];
    renderAll();
  } catch (e) {
    toast(e.message || 'Failed to load');
    $('notice').className = 'notice';
    $('notice').textContent = e.message || 'Convex connection failed';
  }
}

session = loadSession();
if (session) showApp();

$('loginBtn').addEventListener('click', async () => {
  const email = $('email').value.trim();
  const password = $('pass').value;
  $('loginBtn').disabled = true;
  try {
    const res = await fetch(`${CONVEX_SITE}/website-admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Login failed');
    saveSession({ email, password });
    await showApp();
  } catch (e) {
    toast(e.message || 'Invalid email or password');
  } finally {
    $('loginBtn').disabled = false;
  }
});

$('logoutBtn').addEventListener('click', () => {
  saveSession(null);
  $('app').classList.remove('active');
  $('login').style.display = 'grid';
});

const TITLES = {
  overview: 'Overview',
  users: 'Users',
  reports: 'Reports',
  packs: 'Coin Packs',
  site: 'Site Content',
};
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === `tab-${btn.dataset.tab}`));
    $('pageTitle').textContent = TITLES[btn.dataset.tab];
  });
});

function renderAll() {
  renderStats();
  renderUiMode();
  renderUsers();
  renderReports();
  renderPacks();
}

function renderStats() {
  if (!dashboard) return;
  $('statUsers').textContent = dashboard.totalUsers ?? 0;
  $('statOnline').textContent = dashboard.online ?? 0;
  $('statReports').textContent = dashboard.openReports ?? 0;
  $('statPacks').textContent = (readCms().packs || DEFAULT_PACKS).length;
}

function renderUiMode() {
  const enabled = !!dashboard?.randomVideoMatchEnabled;
  $('uiModeLabel').textContent = enabled
    ? 'Random video match ON (classic Azar-style home)'
    : 'Safe mode ON (people list + messaging home)';
  $('uiModeHint').textContent = enabled
    ? 'Users see the original random video discovery UI.'
    : 'App Store safe home: named people list and DMs. Toggle to restore random video.';
  $('toggleUiBtn').textContent = enabled ? 'Switch to safe mode' : 'Enable random video UI';
  $('toggleUiBtn').disabled = uiBusy;
  $('uiModeBadge').textContent = enabled ? 'VIDEO' : 'SAFE';
  $('uiModeBadge').className = enabled ? 'tag red' : 'tag ok';
}

$('toggleUiBtn').addEventListener('click', async () => {
  if (!dashboard || uiBusy) return;
  const next = !dashboard.randomVideoMatchEnabled;
  uiBusy = true;
  renderUiMode();
  try {
    const data = await api('/website-admin/set-random-video', { enabled: next });
    dashboard.randomVideoMatchEnabled = data.randomVideoMatchEnabled;
    toast(next ? 'Random video UI enabled' : 'Safe mode enabled');
    renderUiMode();
  } catch (e) {
    toast(e.message || 'Toggle failed');
  } finally {
    uiBusy = false;
    renderUiMode();
  }
});

$('refreshBtn').addEventListener('click', () => refreshAll());

function renderUsers() {
  const term = ($('userSearch').value || '').toLowerCase();
  const filtered = users.filter((u) => {
    const hay = `${u.displayName} ${u.email ?? ''} ${u.country ?? ''}`.toLowerCase();
    return !term || hay.includes(term);
  });
  $('usersBody').innerHTML = filtered
    .map(
      (u) => `<tr>
        <td>${esc(u.displayName)}</td>
        <td>${esc(u.country || '—')}</td>
        <td>${u.coins ?? 0}</td>
        <td>${
          u.banned
            ? '<span class="tag red">Banned</span>'
            : u.online
              ? '<span class="tag ok">Online</span>'
              : '<span class="tag">Offline</span>'
        }</td>
        <td><div class="row-actions">
          <button class="btn" data-ban="${esc(u.userId)}" data-banned="${u.banned ? '1' : '0'}">
            ${u.banned ? 'Unban' : 'Ban'}
          </button>
        </div></td>
      </tr>`
    )
    .join('') || `<tr><td colspan="5" style="color:var(--muted)">No users</td></tr>`;

  $('usersBody').querySelectorAll('[data-ban]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const userId = btn.getAttribute('data-ban');
      const banned = btn.getAttribute('data-banned') === '1';
      btn.disabled = true;
      try {
        if (banned) {
          await api('/website-admin/unban', { userId });
          toast('User unbanned');
        } else {
          const reason = prompt('Ban reason', 'Policy violation') || 'Policy violation';
          await api('/website-admin/ban', { userId, reason });
          toast('User banned');
        }
        await refreshAll();
      } catch (e) {
        toast(e.message || 'Action failed');
        btn.disabled = false;
      }
    });
  });
}

$('userSearch').addEventListener('input', () => renderUsers());

function renderReports() {
  $('reportsBody').innerHTML = reports
    .map(
      (r) => `<tr>
        <td>${esc(r.target)}</td>
        <td>${esc(r.reason)}</td>
        <td>${
          r.status === 'open'
            ? '<span class="tag red">Open</span>'
            : `<span class="tag ok">${esc(r.status)}</span>`
        }</td>
        <td>${
          r.status === 'open'
            ? `<button class="btn" data-report="${esc(r.reportId)}">Resolve</button>`
            : ''
        }</td>
      </tr>`
    )
    .join('') || `<tr><td colspan="4" style="color:var(--muted)">No reports</td></tr>`;

  $('reportsBody').querySelectorAll('[data-report]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await api('/website-admin/resolve-report', {
          reportId: btn.getAttribute('data-report'),
          status: 'reviewed',
        });
        toast('Report resolved');
        await refreshAll();
      } catch (e) {
        toast(e.message || 'Failed');
        btn.disabled = false;
      }
    });
  });
}

function renderPacks() {
  const packs = readCms().packs || DEFAULT_PACKS;
  $('packsEditor').innerHTML = packs
    .map(
      (p, i) => `<div class="pack-box">
        <div class="field" style="margin:0"><label>Label</label><input value="${esc(p.label)}" data-i="${i}" data-k="label" /></div>
        <div class="field" style="margin:0"><label>Coins</label><input type="number" value="${p.coins}" data-i="${i}" data-k="coins" /></div>
        <div class="field" style="margin:0"><label>Price (USD)</label><input type="number" step="0.01" value="${p.priceUsd}" data-i="${i}" data-k="priceUsd" /></div>
        <div style="font-size:11px;color:var(--muted);word-break:break-all;">${esc(p.productId)}</div>
      </div>`
    )
    .join('');
}

$('savePacksBtn').addEventListener('click', () => {
  const packs = structuredClone(readCms().packs || DEFAULT_PACKS);
  document.querySelectorAll('#packsEditor input').forEach((input) => {
    const p = packs[Number(input.dataset.i)];
    const k = input.dataset.k;
    p[k] = k === 'label' ? input.value : Number(input.value);
  });
  writeCms({ packs });
  renderStats();
  toast('Coin packs saved locally (website preview)');
});

function fillSiteForm() {
  const cms = readCms();
  $('cmsTitle').value = cms.heroTitle || '';
  $('cmsSub').value = cms.heroSubtitle || '';
  $('cmsIos').value = cms.iosUrl || '';
  $('cmsAndroid').value = cms.androidUrl || '';
}

$('saveSiteBtn').addEventListener('click', () => {
  writeCms({
    heroTitle: $('cmsTitle').value.trim(),
    heroSubtitle: $('cmsSub').value.trim(),
    iosUrl: $('cmsIos').value.trim(),
    androidUrl: $('cmsAndroid').value.trim(),
  });
  toast('Site content saved locally');
});
