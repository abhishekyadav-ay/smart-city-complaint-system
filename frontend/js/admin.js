/* ==========================================
   SMART CITY — ADMIN PANEL JS
   ========================================== */

// Resolve API base with fallbacks useful for local dev (file:// or localhost) and deployed environments.
const API_BASE = (() => {
  const configured = window.SMART_CITY_API_BASE || localStorage.getItem('SMART_CITY_API_BASE');
  if (configured) {
    return configured.replace(/\/$/, '');
  }

  const host = (window.location.hostname || '').replace(/^\[|\]$/g, '');
  const isLocalHost = ['localhost', '127.0.0.1', '::1', '0.0.0.0'].includes(host);

  if (window.location.protocol === 'file:' || isLocalHost) {
    return 'http://localhost:5000/api';
  }

  return '/api';
})();

const API_ORIGIN = (() => {
  if (API_BASE.startsWith('http')) {
    return API_BASE.endsWith('/api') ? API_BASE.slice(0, -4) : API_BASE;
  }
  return window.location.origin;
})();

// ── State ─────────────────────────────────
let authToken = localStorage.getItem('sc_token');
let currentAdmin = null;
let currentPage = 1;
let totalPages = 1;
let charts = {};
let currentComplaintId = null;

const STATUS_ICONS = {
  Pending: '⏳',
  'In Progress': '🔧',
  Resolved: '✅',
};
const CAT_ICONS = {
  Pothole: '🕳️',
  Garbage: '🗑️',
  Streetlight: '💡',
  'Water Issue': '💧',
  Others: '📋',
};

// ── Boot ──────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (authToken) {
    verifyAndBoot();
  } else {
    showLogin();
  }
  setupLoginForm();
  setupSidebar();
  setupModals();
  setupRefresh();
  setupFilters();
  setupAdminManagement();
  setupLanguageSwitcher();
});

// ── Auth ──────────────────────────────────
function showLogin() {
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('adminLayout').style.display = 'none';
}

function showAdmin(admin) {
  currentAdmin = admin || {};
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminLayout').style.display = 'flex';
  document.getElementById('adminName').textContent = currentAdmin.name || currentAdmin.username || 'Admin';
  document.getElementById('adminRole').dataset.role = currentAdmin.role === 'super' ? 'super' : 'city';
  document.getElementById('adminRole').textContent = getAdminRoleLabel();
  document.getElementById('adminIdDisplay').textContent = currentAdmin.adminId
    ? `ID: ${currentAdmin.adminId}`
    : '';

  const adminsNav = document.getElementById('adminsNavLink');
  if (adminsNav) {
    adminsNav.style.display = currentAdmin.role === 'super' ? 'flex' : 'none';
  }

  loadDashboard();
  loadComplaintsTable();
  loadAnalytics();
  if (currentAdmin.role === 'super') {
    loadAdminsTable();
  }
}

async function verifyAndBoot() {
  try {
    const res = await apiFetch('/auth/verify');
    if (res.valid) {
      showAdmin(res.admin);
    } else {
      throw new Error('Invalid');
    }
  } catch {
    authToken = null;
    currentAdmin = null;
    localStorage.removeItem('sc_token');
    showLogin();
  }
}

function setupLoginForm() {
  const form = document.getElementById('loginForm');
  const toggleBtn = document.getElementById('togglePass');
  const passInput = document.getElementById('loginPass');

  toggleBtn?.addEventListener('click', () => {
    const isText = passInput.type === 'text';
    passInput.type = isText ? 'password' : 'text';
    toggleBtn.textContent = isText ? '👁️' : '🙈';
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const loginId = document.getElementById('loginUser').value.trim();
    const password = document.getElementById('loginPass').value;
    const errEl = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');
    const isHindi = localStorage.getItem('smartcity-lang') === 'hi';

    errEl.style.display = 'none';
    btn.querySelector('.btn-text').textContent = isHindi ? 'साइन इन हो रहा है...' : 'Signing in...';
    btn.disabled = true;

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Login failed');

      authToken = data.token;
      localStorage.setItem('sc_token', authToken);
      showAdmin(data.admin || { username: data.username });
    } catch (err) {
      errEl.textContent = err.message;
      errEl.style.display = 'block';
    } finally {
      btn.querySelector('.btn-text').textContent = isHindi ? 'साइन इन करें' : 'Sign In';
      btn.disabled = false;
    }
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    authToken = null;
    currentAdmin = null;
    localStorage.removeItem('sc_token');
    showLogin();
    showToast('Logged out successfully');
  });
}

function setupLanguageSwitcher() {
  const switchers = document.querySelectorAll('.lang-switch .lang-btn');
  const translations = {
    en: {
      'admin.loginTitle': 'SmartCity Admin',
      'admin.loginSubtitle': 'City Issue Management Portal',
      'admin.loginUserLabel': 'Admin ID or Username',
      'admin.loginUserPlaceholder': 'e.g. ADM-ABC123 or your username',
      'admin.loginPassLabel': 'Password',
      'admin.loginPassPlaceholder': 'Enter password',
      'admin.signIn': 'Sign In',
      'admin.loginHint': 'Each admin has a unique Admin ID and password. Contact super admin if you need access.',
      'admin.backToForm': '← Back to Complaint Form',
      'admin.tabs.dashboard': 'Dashboard',
      'admin.tabs.complaints': 'Complaints',
      'admin.tabs.analytics': 'Analytics',
      'admin.tabs.admins': 'Manage Admins',
      'admin.viewPublicForm': 'View Public Form ↗',
      'admin.overviewTitle': 'Overview',
      'admin.overviewSubtitle': 'Real-time city issue monitoring',
      'admin.kpi.total': 'Total Complaints',
      'admin.kpi.pending': 'Pending',
      'admin.kpi.inProgress': 'In Progress',
      'admin.kpi.resolved': 'Resolved',
      'admin.charts.dailyTrend': 'Daily Trend',
      'admin.charts.last14Days': '(Last 14 days)',
      'admin.charts.byCategory': 'By Category',
      'admin.recentComplaints': 'Recent Complaints',
      'admin.viewAll': 'View All',
      'admin.table.complainant': 'Complainant',
      'admin.table.issue': 'Issue',
      'admin.table.location': 'Location',
      'admin.table.status': 'Status',
      'admin.table.date': 'Date',
      'admin.table.action': 'Action',
      'admin.allComplaintsTitle': 'All Complaints',
      'admin.allComplaintsSubtitle': 'Manage and update citizen reported issues',
      'admin.filters.status': 'Status',
      'admin.filters.category': 'Category',
      'admin.filters.search': 'Search',
      'admin.filters.apply': 'Apply Filters',
      'admin.filters.clear': 'Clear',
      'admin.table.name': 'Name',
      'admin.table.email': 'Email',
      'admin.table.category': 'Category',
      'admin.table.submitted': 'Submitted',
      'admin.table.actions': 'Actions',
      'admin.analyticsTitle': 'Analytics',
      'admin.analyticsSubtitle': 'Data insights and reporting metrics',
      'admin.analytics.totalIssues': 'Total Issues',
      'admin.analytics.resolutionRate': 'Resolution Rate',
      'admin.analytics.mostFrequent': 'Most Frequent Issue',
      'admin.analytics.avgResolutionTime': 'Avg Resolution Time',
      'admin.charts.categoryDistribution': 'Category Distribution',
      'admin.charts.categoryComparison': 'Category Comparison',
      'admin.charts.complaintTrend': '30-Day Complaint Trend',
      'admin.charts.last7Days': 'Last 7 days',
      'admin.charts.last30Days': 'Last 30 days',
      'admin.kpi.awaiting': 'Awaiting action',
      'admin.kpi.working': 'Being worked on',
      'admin.filters.allStatus': 'All Status',
      'admin.filters.allCategories': 'All Categories',
      'admin.status.pending': 'Pending',
      'admin.status.inProgress': 'In Progress',
      'admin.status.resolved': 'Resolved',
      'admin.category.pothole': 'Pothole',
      'admin.category.garbage': 'Garbage',
      'admin.category.streetlight': 'Streetlight',
      'admin.category.water': 'Water Issue',
      'admin.category.others': 'Others',
      'admin.statusBreakdown': 'Status Breakdown',
      'admin.table.adminId': 'Admin ID',
      'admin.table.username': 'Username',
      'admin.table.role': 'Role',
    },
    hi: {
      'admin.loginTitle': 'स्मार्टसिटी प्रशासन',
      'admin.loginSubtitle': 'शहर समस्या प्रबंधन पोर्टल',
      'admin.loginUserLabel': 'एडमिन आईडी या उपयोगकर्ता नाम',
      'admin.loginUserPlaceholder': 'जैसे ADM-ABC123 या आपका उपयोगकर्ता नाम',
      'admin.loginPassLabel': 'पासवर्ड',
      'admin.loginPassPlaceholder': 'पासवर्ड दर्ज करें',
      'admin.signIn': 'साइन इन करें',
      'admin.loginHint': 'हर एडमिन की एक विशिष्ट आईडी और पासवर्ड है। एक्सेस के लिए सुपर एडमिन से संपर्क करें।',
      'admin.backToForm': '← शिकायत फ़ॉर्म पर वापस जाएँ',
      'admin.tabs.dashboard': 'डैशबोर्ड',
      'admin.tabs.complaints': 'शिकायतें',
      'admin.tabs.analytics': 'विश्लेषण',
      'admin.tabs.admins': 'एडमिन प्रबंधन',
      'admin.viewPublicForm': 'नागरिक फ़ॉर्म देखें ↗',
      'admin.overviewTitle': 'अवलोकन',
      'admin.overviewSubtitle': 'शहर की समस्याओं की रियल-टाइम निगरानी',
      'admin.kpi.total': 'कुल शिकायतें',
      'admin.kpi.pending': 'लंबित',
      'admin.kpi.inProgress': 'प्रगति में',
      'admin.kpi.resolved': 'हल की गईं',
      'admin.charts.dailyTrend': 'दैनिक रुझान',
      'admin.charts.last14Days': '(पिछले 14 दिन)',
      'admin.charts.byCategory': 'श्रेणी के अनुसार',
      'admin.recentComplaints': 'हाल की शिकायतें',
      'admin.viewAll': 'सभी देखें',
      'admin.table.complainant': 'शिकायतकर्ता',
      'admin.table.issue': 'समस्या',
      'admin.table.location': 'स्थान',
      'admin.table.status': 'स्थिति',
      'admin.table.date': 'तारीख',
      'admin.table.action': 'कार्रवाई',
      'admin.allComplaintsTitle': 'सभी शिकायतें',
      'admin.allComplaintsSubtitle': 'नागरिकों की दर्ज समस्याओं का प्रबंधन और अपडेट करें',
      'admin.filters.status': 'स्थिति',
      'admin.filters.category': 'श्रेणी',
      'admin.filters.search': 'खोजें',
      'admin.filters.apply': 'फ़िल्टर लागू करें',
      'admin.filters.clear': 'साफ़ करें',
      'admin.table.name': 'नाम',
      'admin.table.email': 'ईमेल',
      'admin.table.category': 'श्रेणी',
      'admin.table.submitted': 'दर्ज की गई',
      'admin.table.actions': 'कार्रवाइयाँ',
      'admin.analyticsTitle': 'विश्लेषण',
      'admin.analyticsSubtitle': 'डेटा जानकारी और रिपोर्टिंग मेट्रिक्स',
      'admin.analytics.totalIssues': 'कुल समस्याएँ',
      'admin.analytics.resolutionRate': 'समाधान दर',
      'admin.analytics.mostFrequent': 'सबसे आम समस्या',
      'admin.analytics.avgResolutionTime': 'औसत समाधान समय',
      'admin.charts.categoryDistribution': 'श्रेणी वितरण',
      'admin.charts.categoryComparison': 'श्रेणी तुलना',
      'admin.charts.complaintTrend': '30-दिन की शिकायत प्रवृत्ति',
      'admin.charts.last7Days': 'पिछले 7 दिन',
      'admin.charts.last30Days': 'पिछले 30 दिन',
      'admin.kpi.awaiting': 'कार्रवाई की प्रतीक्षा में',
      'admin.kpi.working': 'काम जारी है',
      'admin.filters.allStatus': 'सभी स्थितियाँ',
      'admin.filters.allCategories': 'सभी श्रेणियाँ',
      'admin.status.pending': 'लंबित',
      'admin.status.inProgress': 'प्रगति में',
      'admin.status.resolved': 'हल की गई',
      'admin.category.pothole': 'गड्ढा',
      'admin.category.garbage': 'कचरा',
      'admin.category.streetlight': 'सड़क की लाइट',
      'admin.category.water': 'पानी की समस्या',
      'admin.category.others': 'अन्य',
      'admin.statusBreakdown': 'स्थिति का विवरण',
      'admin.table.adminId': 'एडमिन आईडी',
      'admin.table.username': 'उपयोगकर्ता नाम',
      'admin.table.role': 'भूमिका',
    },
  };
  const placeholders = {
    en: { 'admin.searchPlaceholder': 'Name, location...' },
    hi: { 'admin.searchPlaceholder': 'नाम, स्थान...' },
  };

  const applyLanguage = (language) => {
    const lang = language === 'hi' ? 'hi' : 'en';
    const dictionary = translations[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const text = dictionary[element.dataset.i18n];
      if (text) element.textContent = text;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
      const key = element.dataset.i18nPlaceholder;
      const text = dictionary[key] || placeholders[lang][key];
      if (text) element.setAttribute('placeholder', text);
    });
    document.querySelectorAll('.status-badge[data-status]').forEach((element) => {
      element.textContent = translateStatus(element.dataset.status, lang);
    });
    const role = document.getElementById('adminRole');
    if (role) role.textContent = getAdminRoleLabel(lang);
    switchers.forEach((button) => {
      const active = button.dataset.lang === lang;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    const activeTab = document.querySelector('.sidebar-link.active .link-text');
    const title = document.getElementById('topbarTitle');
    if (activeTab && title) title.textContent = activeTab.textContent;
    localStorage.setItem('smartcity-lang', lang);
  };

  switchers.forEach((button) => {
    button.addEventListener('click', () => applyLanguage(button.dataset.lang));
  });

  applyLanguage(localStorage.getItem('smartcity-lang') || 'en');
}

// ── API Helper ─────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ── Sidebar / Tab Navigation ───────────────
function setupSidebar() {
  document.querySelectorAll('.sidebar-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.dataset.tab;
      switchTab(tab);

      // Mobile: close sidebar
      document.getElementById('sidebar').classList.remove('open');
    });
  });

  document.getElementById('menuToggle')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  document.getElementById('viewAllBtn')?.addEventListener('click', () => {
    switchTab('complaints');
  });
}

function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach((el) => el.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach((el) => el.classList.remove('active'));
  document.getElementById(`tab-${tab}`)?.classList.add('active');
  const activeLink = document.querySelector(`[data-tab="${tab}"]`);
  activeLink?.classList.add('active');
  const titles = {
    dashboard: 'Dashboard',
    complaints: 'Complaints',
    analytics: 'Analytics',
    admins: 'Manage Admins',
  };
  const translatedTitle = activeLink?.querySelector('.link-text')?.textContent || titles[tab] || tab;
  document.getElementById('topbarTitle').textContent = translatedTitle;

  if (tab === 'admins' && currentAdmin?.role === 'super') {
    loadAdminsTable();
  }
}

// ── Dashboard ─────────────────────────────
async function loadDashboard() {
  try {
    const [analytics, complaints] = await Promise.all([
      apiFetch('/analytics'),
      apiFetch('/complaints?page=1&limit=8'),
    ]);

    // KPI cards
    const total = analytics.summary?.total || 0;
    const pending = analytics.byStatus?.find((s) => s._id === 'Pending')?.count || 0;
    const inprogress = analytics.byStatus?.find((s) => s._id === 'In Progress')?.count || 0;
    const resolved = analytics.byStatus?.find((s) => s._id === 'Resolved')?.count || 0;
    const recent = analytics.summary?.recentCount || 0;
    const rate = analytics.summary?.resolutionRate || 0;

    setEl('kpi-total', total);
    setEl('kpi-pending', pending);
    setEl('kpi-inprogress', inprogress);
    setEl('kpi-resolved', resolved);
    setEl('kpi-recent', `+${recent} this week`);
    setEl('kpi-rate', `${rate}% resolution rate`);
    setEl('pendingBadge', pending);

    // Render charts
    renderTrendChart(analytics.dailyTrend?.slice(-14));
    renderCategoryPieChart('categoryChart', analytics.byCategory);

    // Recent table
    renderRecentTable(complaints.data || complaints.complaints || []);
  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

function renderRecentTable(complaints) {
  const tbody = document.getElementById('recentTableBody');
  if (!complaints?.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-empty">No complaints yet</td></tr>`;
    return;
  }
  tbody.innerHTML = complaints.map((c) => `
    <tr>
      <td>
        <div class="td-name">${esc(c.name)}</div>
        <div class="td-email">${esc(c.email)}</div>
      </td>
      <td><span class="cat-tag">${CAT_ICONS[c.issueType] || '📋'} ${esc(c.issueType)}</span></td>
      <td style="max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${esc(c.location?.address || c.address || '—')}</td>
      <td>${statusBadge(c.status)}</td>
      <td>${formatDate(c.createdAt)}</td>
      <td><button class="action-btn" onclick="openModal('${c._id}')">View</button></td>
    </tr>
  `).join('');
}

// ── Complaints Table ───────────────────────
async function loadComplaintsTable() {
  const status = document.getElementById('filterStatus').value;
  const issueType = document.getElementById('filterCategory').value;
  const search = document.getElementById('searchInput').value.trim();

  const params = new URLSearchParams({
    page: currentPage,
    limit: 15,
    ...(status && { status }),
    ...(issueType && { issueType }),
    ...(search && { search }),
  });

  try {
    const data = await apiFetch(`/complaints?${params}`);
    const complaints = data.data || data.complaints || [];
    totalPages = data.pages || 1;
    renderComplaintsTable(complaints);
    renderPagination({ page: data.page || currentPage, pages: totalPages, total: data.total || complaints.length });
  } catch (err) {
    document.getElementById('complaintsTableBody').innerHTML =
      `<tr><td colspan="8" class="table-empty">Failed to load complaints</td></tr>`;
  }
}

function renderComplaintsTable(complaints) {
  const tbody = document.getElementById('complaintsTableBody');
  if (!complaints?.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="table-empty">No complaints found for the selected filters</td></tr>`;
    return;
  }
  tbody.innerHTML = complaints.map((c, i) => `
    <tr>
      <td style="font-size:12px; color:var(--gray-400); font-family:monospace">#${String(c._id).slice(-6).toUpperCase()}</td>
      <td>
        <div class="td-name">${esc(c.name)}</div>
      </td>
      <td style="font-size:12px; color:var(--gray-500)">${esc(c.email)}</td>
      <td><span class="cat-tag">${CAT_ICONS[c.issueType] || '📋'} ${esc(c.issueType)}</span></td>
      <td style="max-width:140px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px">${esc(c.location?.address || c.address || '—')}</td>
      <td>${statusBadge(c.status)}</td>
      <td style="font-size:12px; color:var(--gray-500)">${formatDate(c.createdAt)}</td>
      <td>
        <div style="display:flex; gap:6px;">
          <button class="action-btn" onclick="openModal('${c._id}')">View</button>
          <button class="action-btn danger" onclick="deleteComplaint('${c._id}')">Del</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderPagination(pagination) {
  const { page, pages, total } = pagination;
  const el = document.getElementById('pagination');
  if (pages <= 1) { el.innerHTML = ''; return; }

  let btns = `<button class="page-btn" onclick="goPage(${page - 1})" ${page === 1 ? 'disabled' : ''}>←</button>`;
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  if (start > 1) btns += `<button class="page-btn" onclick="goPage(1)">1</button><span style="padding:0 4px;color:var(--gray-400)">…</span>`;
  for (let i = start; i <= end; i++) {
    btns += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
  }
  if (end < pages) btns += `<span style="padding:0 4px;color:var(--gray-400)">…</span><button class="page-btn" onclick="goPage(${pages})">${pages}</button>`;
  btns += `<button class="page-btn" onclick="goPage(${page + 1})" ${page === pages ? 'disabled' : ''}>→</button>`;

  el.innerHTML = btns;
}

window.goPage = (p) => {
  if (p < 1 || p > totalPages) return;
  currentPage = p;
  loadComplaintsTable();
};

// ── Filters ────────────────────────────────
function setupFilters() {
  document.getElementById('applyFilters')?.addEventListener('click', () => {
    currentPage = 1;
    loadComplaintsTable();
  });
  document.getElementById('clearFilters')?.addEventListener('click', () => {
    document.getElementById('filterStatus').value = '';
    document.getElementById('filterCategory').value = '';
    document.getElementById('searchInput').value = '';
    currentPage = 1;
    loadComplaintsTable();
  });
  document.getElementById('searchInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { currentPage = 1; loadComplaintsTable(); }
  });
}

// ── Analytics ──────────────────────────────
async function loadAnalytics(days = 30) {
  try {
    const data = await apiFetch(`/analytics?days=${days}`);
    const { summary, byCategory, byStatus, dailyTrend } = data;

    // KPI
    setEl('an-total', summary.total || 0);
    setEl('an-rate', `${summary.resolutionRate || 0}%`);
    setEl('an-frequent', summary.mostFrequent || '—');
    setEl('an-avgtime', summary.avgResolutionHours != null ? `${summary.avgResolutionHours}h` : 'N/A');

    renderCategoryPieChart('categoryPieChart', byCategory);
    renderCategoryBarChart(byCategory);
    renderAreaChart(dailyTrend);
    renderStatusBars(byStatus, summary.total);
  } catch (err) {
    console.error('Analytics error:', err);
  }
}

// Chart: Trend line (dashboard)
function renderTrendChart(trend = []) {
  const ctx = document.getElementById('trendChart');
  if (!ctx) return;
  destroyChart('trendChart');
  const labels = trend.map((d) => formatShortDate(d.date));
  const values = trend.map((d) => d.count);
  charts['trendChart'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Complaints',
        data: values,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37,99,235,0.08)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#2563eb',
      }],
    },
    options: chartOptions(),
  });
}

// Chart: Pie (category)
function renderCategoryPieChart(canvasId, byCategory = []) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  destroyChart(canvasId);
  const labels = byCategory.map((c) => c._id);
  const values = byCategory.map((c) => c.count);
  const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#64748b'];
  charts[canvasId] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 12 } },
      },
      cutout: '60%',
    },
  });
}

// Chart: Bar (category)
function renderCategoryBarChart(byCategory = []) {
  const ctx = document.getElementById('categoryBarChart');
  if (!ctx) return;
  destroyChart('categoryBarChart');
  const labels = byCategory.map((c) => c._id);
  const values = byCategory.map((c) => c.count);
  const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#64748b'];
  charts['categoryBarChart'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Complaints',
        data: values,
        backgroundColor: colors,
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: {
      ...chartOptions(),
      plugins: { legend: { display: false } },
    },
  });
}

// Chart: Area (analytics trend)
function renderAreaChart(trend = []) {
  const ctx = document.getElementById('trendAreaChart');
  if (!ctx) return;
  destroyChart('trendAreaChart');
  const labels = trend.map((d) => formatShortDate(d.date));
  const values = trend.map((d) => d.count);
  charts['trendAreaChart'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Complaints',
        data: values,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37,99,235,0.1)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointHoverRadius: 5,
        pointBackgroundColor: '#2563eb',
      }],
    },
    options: chartOptions({ showLegend: false }),
  });

  document.getElementById('trendDays')?.addEventListener('change', (e) => {
    loadAnalytics(parseInt(e.target.value));
  });
}

// Status bars
function renderStatusBars(byStatus = [], total = 0) {
  const container = document.getElementById('statusBars');
  if (!container) return;
  const statuses = [
    { key: 'Pending', cls: 'fill-pending' },
    { key: 'In Progress', cls: 'fill-inprogress' },
    { key: 'Resolved', cls: 'fill-resolved' },
  ];
  container.innerHTML = statuses.map(({ key, cls }) => {
    const count = byStatus.find((s) => s._id === key)?.count || 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return `
      <div class="status-bar-item">
        <div class="status-bar-label">
          <span>${STATUS_ICONS[key]} ${key}</span>
          <span>${count} (${pct}%)</span>
        </div>
        <div class="status-bar-track">
          <div class="status-bar-fill ${cls}" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function chartOptions({ showLegend = false } = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: 'index' },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: '#94a3b8', maxRotation: 0 },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { font: { size: 11 }, color: '#94a3b8', stepSize: 1 },
      },
    },
    plugins: {
      legend: { display: showLegend },
      tooltip: {
        backgroundColor: '#0f172a',
        titleFont: { size: 12 },
        bodyFont: { size: 12 },
        padding: 10,
        cornerRadius: 8,
      },
    },
  };
}

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// ── Modal ──────────────────────────────────
function setupModals() {
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('modalSave')?.addEventListener('click', saveStatus);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

window.openModal = async (id) => {
  currentComplaintId = id;
  document.getElementById('modalOverlay').classList.add('open');
  document.getElementById('modalBody').innerHTML = '<p style="color:var(--gray-400);padding:20px">Loading...</p>';

  try {
    const response = await apiFetch(`/complaints/${id}`);
    const c = response.data || response;
    document.getElementById('modalTitle').textContent = `Complaint — ${c.issueType}`;
    document.getElementById('modalStatus').value = c.status;
    document.getElementById('modalNotes').value = c.adminNotes || '';

    document.getElementById('modalBody').innerHTML = `
      <div class="detail-grid">
        <div class="detail-item">
          <div class="detail-label">Complainant</div>
          <div class="detail-value">${esc(c.name)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Email</div>
          <div class="detail-value">${esc(c.email)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Category</div>
          <div class="detail-value">${CAT_ICONS[c.issueType] || '📋'} ${esc(c.issueType)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Status</div>
          <div class="detail-value">${statusBadge(c.status)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Submitted</div>
          <div class="detail-value">${new Date(c.createdAt).toLocaleString()}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Location</div>
          <div class="detail-value" style="font-size:13px">${esc(c.location?.address || '—')}</div>
        </div>
        ${c.location?.lat ? `
        <div class="detail-item">
          <div class="detail-label">Coordinates</div>
          <div class="detail-value" style="font-size:12px;font-family:monospace">${c.location.lat.toFixed(5)}, ${c.location.lng.toFixed(5)}</div>
        </div>` : ''}
        ${c.aiConfidence ? `
        <div class="detail-item">
          <div class="detail-label">AI Confidence</div>
          <div class="detail-value">${Math.round(c.aiConfidence * 100)}%</div>
        </div>` : ''}
      </div>
      <div class="detail-label" style="margin-bottom:6px">Description</div>
      <div class="detail-desc">${esc(c.description)}</div>
      ${c.adminNotes ? `
        <div class="detail-label" style="margin-bottom:6px">Admin Notes</div>
        <div class="detail-desc" style="background:#fffbeb;border-color:#fde68a;">${esc(c.adminNotes)}</div>
      ` : ''}
      ${c.image ? `
        <div class="detail-label" style="margin-bottom:6px">Uploaded Image</div>
        <img src="${API_ORIGIN}${c.image}" alt="Complaint image" class="modal-img" />
      ` : ''}
    `;
  } catch (err) {
    document.getElementById('modalBody').innerHTML = `<p style="color:#ef4444;padding:20px">Failed to load complaint details</p>`;
  }
};

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  currentComplaintId = null;
}

async function saveStatus() {
  if (!currentComplaintId) return;
  const status = document.getElementById('modalStatus').value;
  const adminNotes = document.getElementById('modalNotes').value.trim();
  const btn = document.getElementById('modalSave');

  btn.textContent = 'Saving...';
  btn.disabled = true;

  try {
    await apiFetch(`/complaints/${currentComplaintId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, adminNotes }),
    });

    showToast(`✅ Status updated to "${status}"`, 'success');
    closeModal();
    loadDashboard();
    loadComplaintsTable();
    loadAnalytics();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.textContent = 'Update';
    btn.disabled = false;
  }
}

// ── Delete ─────────────────────────────────
window.deleteComplaint = async (id) => {
  if (!confirm('Are you sure you want to delete this complaint? This cannot be undone.')) return;
  try {
    await apiFetch(`/complaints/${id}`, { method: 'DELETE' });
    showToast('Complaint deleted', 'success');
    loadDashboard();
    loadComplaintsTable();
    loadAnalytics();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ── Admin Management (super admin) ────────
function setupAdminManagement() {
  document.getElementById('createAdminForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (currentAdmin?.role !== 'super') {
      showToast('Super admin access required', 'error');
      return;
    }

    const name = document.getElementById('newAdminName').value.trim();
    const username = document.getElementById('newAdminUsername').value.trim();
    const email = document.getElementById('newAdminEmail').value.trim();
    const password = document.getElementById('newAdminPassword').value;

    try {
      const data = await apiFetch('/auth/admins', {
        method: 'POST',
        body: JSON.stringify({ name, username, email, password }),
      });

      const resultEl = document.getElementById('newAdminResult');
      resultEl.style.display = 'block';
      resultEl.innerHTML = `
        <div style="background:#ecfdf5;border:1px solid #86efac;border-radius:10px;padding:16px;">
          <strong>Admin created successfully</strong>
          <p style="margin:8px 0 0;font-size:14px;">Share these credentials securely with <strong>${esc(data.admin.name)}</strong>:</p>
          <ul style="margin:10px 0 0;font-size:14px;line-height:1.8;">
            <li><strong>Admin ID:</strong> <code>${esc(data.admin.adminId)}</code></li>
            <li><strong>Username:</strong> <code>${esc(data.admin.username)}</code></li>
            <li><strong>Password:</strong> (the one you just set)</li>
          </ul>
        </div>
      `;

      document.getElementById('createAdminForm').reset();
      loadAdminsTable();
      showToast('New admin account created', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function loadAdminsTable() {
  const tbody = document.getElementById('adminsTableBody');
  if (!tbody || currentAdmin?.role !== 'super') return;

  try {
    const data = await apiFetch('/auth/admins');
    const admins = data.data || [];

    if (!admins.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="table-empty">No admin accounts yet</td></tr>`;
      return;
    }

    tbody.innerHTML = admins.map((admin) => `
      <tr>
        <td style="font-family:monospace;font-weight:700;">${esc(admin.adminId)}</td>
        <td>${esc(admin.name || '—')}</td>
        <td>${esc(admin.username)}</td>
        <td style="font-size:12px;">${esc(admin.email || '—')}</td>
        <td>${admin.role === 'super' ? 'Super Admin' : 'Admin'}</td>
        <td>${admin.isActive ? '<span class="status-badge badge-resolved">Active</span>' : '<span class="status-badge badge-pending">Inactive</span>'}</td>
        <td>
          ${admin.role === 'super' ? '—' : `
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="action-btn" onclick="resetAdminPassword('${admin._id}', '${esc(admin.adminId)}')">Reset Pass</button>
              <button class="action-btn ${admin.isActive ? 'danger' : ''}" onclick="toggleAdminActive('${admin._id}', ${!admin.isActive})">
                ${admin.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          `}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="table-empty">${esc(err.message)}</td></tr>`;
  }
}

window.resetAdminPassword = async (id, adminId) => {
  const password = prompt(`Enter new password for admin ${adminId} (min 6 characters):`);
  if (!password) return;
  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'error');
    return;
  }

  try {
    await apiFetch(`/auth/admins/${id}/password`, {
      method: 'PUT',
      body: JSON.stringify({ password }),
    });
    showToast('Password updated', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.toggleAdminActive = async (id, isActive) => {
  try {
    await apiFetch(`/auth/admins/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
    loadAdminsTable();
    showToast(isActive ? 'Admin activated' : 'Admin deactivated', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ── Refresh Button ─────────────────────────
function setupRefresh() {
  document.getElementById('refreshBtn')?.addEventListener('click', async () => {
    const btn = document.getElementById('refreshBtn');
    btn.classList.add('spinning');
    await Promise.all([loadDashboard(), loadComplaintsTable(), loadAnalytics()]);
    btn.classList.remove('spinning');
    showToast('Data refreshed', 'success');
  });
}

// ── Helpers ────────────────────────────────
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function statusBadge(status) {
  const cls = {
    Pending: 'badge-pending',
    'In Progress': 'badge-inprogress',
    Resolved: 'badge-resolved',
  }[status] || 'badge-pending';
  return `<span class="status-badge ${cls}" data-status="${esc(status)}">${translateStatus(status)}</span>`;
}

function translateStatus(status, lang = localStorage.getItem('smartcity-lang') || 'en') {
  if (lang !== 'hi') return status;
  return {
    Pending: 'लंबित',
    'In Progress': 'प्रगति में',
    Resolved: 'हल की गई',
  }[status] || status;
}

function getAdminRoleLabel(lang = localStorage.getItem('smartcity-lang') || 'en') {
  const role = document.getElementById('adminRole')?.dataset.role;
  if (lang === 'hi') {
    return role === 'super' ? 'सुपर एडमिन' : 'शहर प्रशासक';
  }
  return role === 'super' ? 'Super Administrator' : 'City Administrator';
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatShortDate(d) {
  if (!d) return '';
  const date = new Date(d);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

let toastTimer;
function showToast(message, type = 'default') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}
