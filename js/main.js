
let tasks = [];
let categories = ['İş', 'Kişisel', 'Okul', 'Acil', 'Sağlık'];
let activityLog = [];
let darkMode = true;
let editingTaskId = null;
let currentFilter = 'all';
let searchQuery = '';


document.addEventListener('DOMContentLoaded', async () => {
  const loggedIn = initAuth();
  if (loggedIn) {
    await loadData();
    showApp();
  } else {
    showLogin();
  }
  setupTheme();
  setupLoginForm();
  setupModal();
  setupEventListeners();
});


function setupTheme() {
  const saved = localStorage.getItem('sp_theme');
  darkMode = saved !== 'light';
  applyTheme();
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = darkMode ? '☀️' : '🌙';
}

function toggleTheme() {
  darkMode = !darkMode;
  localStorage.setItem('sp_theme', darkMode ? 'dark' : 'light');
  applyTheme();
}


function showLogin() {
  document.getElementById('loginPage').classList.add('active');
  document.getElementById('appShell').classList.remove('active');
}

function showApp() {
  document.getElementById('loginPage').classList.remove('active');
  document.getElementById('appShell').classList.add('active');
  renderSidebar();
  

  if (isAdmin()) {
    navigateTo('admin');
  } else {
    navigateTo('dashboard');
  }
}

function navigateTo(panel) {
  document.querySelectorAll('.content-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const target = document.getElementById('panel_' + panel);
  if (target) target.classList.add('active');
  const nav = document.querySelector(`[data-nav="${panel}"]`);
  if (nav) nav.classList.add('active');
  if (panel === 'dashboard') renderDashboard();
  if (panel === 'archive') renderArchive();
  if (panel === 'admin') renderAdmin();
}


function renderSidebar() {
  const user = getCurrentUser();
  document.getElementById('sidebarUserName').textContent = user.name;
  document.getElementById('sidebarUserRole').textContent = user.role === 'admin' ? '⚡ Admin' : '👤 Kullanıcı';
  document.getElementById('sidebarUserAvatar').textContent = user.name.charAt(0).toUpperCase();
  
  const adminNav = document.getElementById('adminNavSection');
  const userNavSection = document.getElementById('userNavSection');
  
  if (isAdmin()) {
    if (adminNav) adminNav.style.display = 'block';
    if (userNavSection) userNavSection.style.display = 'none';
  } else {
    if (adminNav) adminNav.style.display = 'none';
    if (userNavSection) userNavSection.style.display = 'block'; 
  }
}

async function loadData() {
  const stored = localStorage.getItem('sp_tasks');
  if (stored) {
    tasks = JSON.parse(stored);
  } else {
    try {
      const res = await fetch('data/tasks.json');
      tasks = await res.json();
      saveTasks();
    } catch {
      tasks = [];
    }
  }
  const storedCats = localStorage.getItem('sp_categories');
  if (storedCats) categories = JSON.parse(storedCats);
  const storedLog = localStorage.getItem('sp_activity');
  if (storedLog) activityLog = JSON.parse(storedLog);
}

function saveTasks() {
  localStorage.setItem('sp_tasks', JSON.stringify(tasks));
}

function saveCategories() {
  localStorage.setItem('sp_categories', JSON.stringify(categories));
}

function saveActivity() {
  localStorage.setItem('sp_activity', JSON.stringify(activityLog.slice(0, 50)));
}

function logActivity(msg) {
  activityLog.unshift({ msg, time: new Date().toLocaleTimeString('tr-TR') });
  saveActivity();
}


function setupLoginForm() {
  const form = document.getElementById('loginForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const user = login(username, password);
    if (user) {
      logActivity(`${user.name} giriş yaptı`);
      await loadData();
      showApp();
      showToast(`Hoş geldin, ${user.name}! 👋`, 'success');
    } else {
      document.getElementById('loginError').textContent = 'Kullanıcı adı veya şifre hatalı!';
      setTimeout(() => document.getElementById('loginError').textContent = '', 3000);
    }
  });
}

  document.getElementById('toRegisterBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    document.querySelector('.login-subtitle').textContent = 'Yeni bir hesap oluşturun.';
  });

  document.getElementById('toLoginBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('loginForm').style.display = 'block';
    document.querySelector('.login-subtitle').textContent = 'Lütfen hesap bilgilerinizle giriş yapın.';
  });

 
  const regForm = document.getElementById('registerForm');
  regForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;

    const result = register(username, password, name);

    if (result.success) {
      const user = login(username, password);
      if (user) {
        logActivity(`Yeni kullanıcı kaydoldu ve giriş yaptı: ${user.name}`);
        await loadData();
        showApp();
        showToast(`Hesabınız oluşturuldu! Hoş geldin, ${user.name}! 🎉`, 'success');
        
     
        regForm.reset();
        document.getElementById('registerForm').style.style.display = 'none';
        document.getElementById('loginForm').style.display = 'block';
      }
    } else {
    
      const errEl = document.getElementById('registerError');
      errEl.textContent = result.message;
      setTimeout(() => errEl.textContent = '', 3000);
    }
  });
document.getElementById('btnLogout')?.addEventListener('click', doLogout);
function doLogout() {
  const user = getCurrentUser();
  if (user) logActivity(`${user.name} çıkış yaptı`);
  logout();
  showLogin();
  showToast('Çıkış yapıldı.', 'info');
}


function getMyTasks() {
  const user = getCurrentUser();
  if (!user) return [];
  if (isAdmin()) return tasks;
  return tasks.filter(t => t.userId === user.id);
}

function addTask(data) {
  const user = getCurrentUser();
  const task = {
    id: Date.now(),
    title: data.title,
    category: data.category,
    priority: data.priority,
    status: 'pending',
    userId: user.id,
    createdAt: new Date().toISOString().split('T')[0]
  };
  tasks.unshift(task);
  saveTasks();
  logActivity(`Görev eklendi: "${task.title}"`);
  showToast('Görev eklendi ✓', 'success');
  renderDashboard();
}

function updateTask(id, data) {
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], ...data };
  saveTasks();
  logActivity(`Görev güncellendi: "${tasks[idx].title}"`);
  showToast('Görev güncellendi ✓', 'success');
  renderDashboard();
}

function deleteTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  if (!confirm(`"${task.title}" silinsin mi?`)) return;
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  logActivity(`Görev silindi: "${task.title}"`);
  showToast('Görev silindi', 'info');
  renderDashboard();
  renderArchive();
}

function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.status = task.status === 'completed' ? 'pending' : 'completed';
  saveTasks();
  if (task.status === 'completed') {
    logActivity(`Görev tamamlandı: "${task.title}"`);
    showToast('Görev tamamlandı! 🎉', 'success');
  } else {
    logActivity(`Görev yeniden açıldı: "${task.title}"`);
  }
  renderDashboard();
}


function renderDashboard() {
  const all = getMyTasks();
  const pending = all.filter(t => t.status === 'pending');
  const completed = all.filter(t => t.status === 'completed');
  const high = all.filter(t => t.priority === 'high' && t.status === 'pending');

  document.getElementById('statTotal').textContent = all.length;
  document.getElementById('statPending').textContent = pending.length;
  document.getElementById('statDone').textContent = completed.length;
  document.getElementById('statHigh').textContent = high.length;

  const pct = all.length ? Math.round((completed.length / all.length) * 100) : 0;
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressLabel').textContent = pct + '%';

  renderCategorySelect('taskCategory');
  renderCategorySelect('editTaskCategory');

  let filtered = all.filter(t => t.status === 'pending');
  if (currentFilter !== 'all') {
    filtered = filtered.filter(t => t.category === currentFilter || t.priority === currentFilter);
  }
  if (searchQuery) {
    filtered = filtered.filter(t =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  renderTaskList(filtered, 'tasksList');
  updateFilterButtons();
}

function renderCategorySelect(id) {
  const sel = document.getElementById(id);
  if (!sel) return;
  const val = sel.value;
  sel.innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join('');
  if (val) sel.value = val;
}

function renderTaskList(list, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <h3>Görev bulunamadı</h3>
        <p>Yeni bir görev ekleyerek başlayın!</p>
      </div>`;
    return;
  }

  container.innerHTML = list.map(task => renderTaskCard(task)).join('');
}

function renderTaskCard(task) {
  const priorityColors = { high: '#ff6584', medium: '#ffd166', low: '#43e97b' };
  const priorityLabels = { high: 'Yüksek', medium: 'Orta', low: 'Düşük' };
  const color = priorityColors[task.priority] || '#6c63ff';
  const checked = task.status === 'completed' ? 'checked' : '';
  return `
    <div class="task-card ${task.status === 'completed' ? 'completed' : ''}" data-id="${task.id}">
      <div class="task-left-accent" style="background:${color}"></div>
      <div class="task-checkbox ${task.status === 'completed' ? 'checked' : ''}"
           onclick="toggleComplete(${task.id})" title="Tamamlandı olarak işaretle">
        ${task.status === 'completed' ? '✓' : ''}
      </div>
      <div class="task-body">
        <div class="task-title">${escHtml(task.title)}</div>
        <div class="task-meta">
          <span class="tag tag-category">${escHtml(task.category)}</span>
          <span class="tag tag-${task.priority}">${priorityLabels[task.priority] || task.priority}</span>
          <span class="task-date">📅 ${task.createdAt}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn btn-ghost btn-sm btn-icon" onclick="openEditModal(${task.id})" title="Düzenle">✏️</button>
        <button class="btn btn-danger btn-sm btn-icon" onclick="deleteTask(${task.id})" title="Sil">🗑️</button>
      </div>
    </div>`;
}

function updateFilterButtons() {
  document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === currentFilter);
  });
}

function renderArchive() {
  const all = getMyTasks();
  const completed = all.filter(t => t.status === 'completed');
  document.getElementById('archiveCount').textContent = completed.length;
  renderTaskList(completed, 'archiveList');
}

function setupModal() {
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });
}

function openAddModal() {
  editingTaskId = null;
  document.getElementById('modalTitle').textContent = 'Yeni Görev Ekle';
  document.getElementById('taskTitleInput').value = '';
  document.getElementById('taskCategory').value = categories[0] || '';
  document.getElementById('taskPriority').value = 'medium';
  document.getElementById('modalOverlay').classList.add('open');
  setTimeout(() => document.getElementById('taskTitleInput').focus(), 100);
}

function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  editingTaskId = id;
  document.getElementById('modalTitle').textContent = 'Görevi Düzenle';
  document.getElementById('taskTitleInput').value = task.title;
  renderCategorySelect('taskCategory');
  document.getElementById('taskCategory').value = task.category;
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  editingTaskId = null;
}

function saveTaskModal() {
  const title = document.getElementById('taskTitleInput').value.trim();
  const category = document.getElementById('taskCategory').value;
  const priority = document.getElementById('taskPriority').value;
  if (!title) { showToast('Görev başlığı boş olamaz!', 'error'); return; }
  if (editingTaskId) {
    updateTask(editingTaskId, { title, category, priority });
  } else {
    addTask({ title, category, priority });
  }
  closeModal();
}


function renderAdmin() {
  if (!isAdmin()) return;


  const all = tasks;
  document.getElementById('adminStatTotal').textContent = all.length;
  document.getElementById('adminStatPending').textContent = all.filter(t => t.status === 'pending').length;
  document.getElementById('adminStatDone').textContent = all.filter(t => t.status === 'completed').length;

 
  const users = getAllUsers();
  const userStatsHtml = users.map(u => {
    const ut = tasks.filter(t => t.userId === u.id);
    return `
      <div class="user-stat-row">
        <div class="user-stat-name">${u.name}</div>
        <div style="display:flex;gap:16px;align-items:center">
          <span style="font-size:0.78rem;color:var(--text2)">${ut.length} görev</span>
          <span class="user-stat-val">${ut.filter(t=>t.status==='completed').length} ✓</span>
        </div>
      </div>`;
  }).join('');
  document.getElementById('userStatsList').innerHTML = userStatsHtml;

 
  const catCounts = {};
  categories.forEach(c => { catCounts[c] = tasks.filter(t => t.category === c).length; });
  const max = Math.max(...Object.values(catCounts), 1);
  const colors = ['#6c63ff','#ff6584','#43e97b','#ffd166','#38bdf8','#f97316'];
  const chartHtml = categories.map((c, i) => {
    const count = catCounts[c] || 0;
    const pct = Math.round((count / max) * 100);
    return `
      <div class="chart-row">
        <div class="chart-label">${c}</div>
        <div class="chart-bar-bg">
          <div class="chart-bar-fill" style="width:${pct}%;background:${colors[i % colors.length]}"></div>
        </div>
        <div class="chart-count">${count}</div>
      </div>`;
  }).join('');
  document.getElementById('categoryChart').innerHTML = chartHtml;


  renderCategoryEditor();


  const logHtml = activityLog.slice(0, 10).map(a => `
    <div class="activity-item">
      <div class="activity-dot"></div>
      <div style="flex:1">${escHtml(a.msg)}</div>
      <div class="activity-time">${a.time}</div>
    </div>`).join('') || '<div style="color:var(--text2);font-size:0.85rem">Henüz aktivite yok.</div>';
  document.getElementById('activityLogList').innerHTML = logHtml;
}

function renderCategoryEditor() {
  const html = categories.map((c, i) => `
    <div class="category-item" id="catItem_${i}">
      <span class="category-item-name" id="catName_${i}">${escHtml(c)}</span>
      <div style="display:flex;gap:6px">
        <button class="btn btn-ghost btn-sm" onclick="editCategory(${i})">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCategory(${i})">🗑️</button>
      </div>
    </div>`).join('');
  document.getElementById('categoryList').innerHTML = html;
}

function editCategory(idx) {
  const nameEl = document.getElementById(`catName_${idx}`);
  const oldName = categories[idx];
  nameEl.innerHTML = `<input class="cat-edit-input" id="catEditInput_${idx}" value="${escHtml(oldName)}" />`;
  const input = document.getElementById(`catEditInput_${idx}`);
  input.focus();
  input.select();
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') saveCategoryEdit(idx, oldName);
    if (e.key === 'Escape') renderCategoryEditor();
  });
  input.addEventListener('blur', () => saveCategoryEdit(idx, oldName));
}

function saveCategoryEdit(idx, oldName) {
  const input = document.getElementById(`catEditInput_${idx}`);
  if (!input) return;
  const newName = input.value.trim();
  if (!newName || newName === oldName) { renderCategoryEditor(); return; }
  tasks.forEach(t => { if (t.category === oldName) t.category = newName; });
  categories[idx] = newName;
  saveTasks(); saveCategories();
  logActivity(`Kategori güncellendi: "${oldName}" → "${newName}"`);
  showToast('Kategori güncellendi', 'success');
  renderCategoryEditor();
}

function deleteCategory(idx) {
  if (categories.length <= 1) { showToast('En az 1 kategori olmalı!', 'error'); return; }
  if (!confirm(`"${categories[idx]}" kategorisi silinsin mi?`)) return;
  const removed = categories.splice(idx, 1)[0];
  saveCategories();
  logActivity(`Kategori silindi: "${removed}"`);
  showToast('Kategori silindi', 'info');
  renderCategoryEditor();
}

function addCategory() {
  const input = document.getElementById('newCategoryInput');
  const name = input.value.trim();
  if (!name) { showToast('Kategori adı boş olamaz!', 'error'); return; }
  if (categories.includes(name)) { showToast('Bu kategori zaten mevcut!', 'error'); return; }
  categories.push(name);
  saveCategories();
  logActivity(`Yeni kategori eklendi: "${name}"`);
  showToast('Kategori eklendi', 'success');
  input.value = '';
  renderCategoryEditor();
}

function simulateFakeUser() {
  const fakeTasks = [
    { title: 'Haftalık rapor hazırla', category: 'İş', priority: 'high' },
    { title: 'E-posta cevapla', category: 'İş', priority: 'medium' },
    { title: 'Kitap oku', category: 'Kişisel', priority: 'low' },
    { title: 'Proje toplantısı', category: 'Okul', priority: 'high' },
  ];
  const random = fakeTasks[Math.floor(Math.random() * fakeTasks.length)];
  const task = {
    id: Date.now(),
    title: random.title,
    category: random.category,
    priority: random.priority,
    status: Math.random() > 0.5 ? 'pending' : 'completed',
    userId: 'user2',
    createdAt: new Date().toISOString().split('T')[0]
  };
  tasks.unshift(task);
  saveTasks();
  logActivity(`Simüle edilmiş görev eklendi: "${task.title}" (user2)`);
  showToast('Fiktif kullanıcı verisi simüle edildi!', 'info');
  renderAdmin();
}


function setupEventListeners() {
  // Search
  const searchEl = document.getElementById('taskSearch');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderDashboard();
    });
  }


  document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      renderDashboard();
    });
  });

  
  document.getElementById('taskTitleInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveTaskModal();
  });


  document.getElementById('newCategoryInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCategory();
  });
}


function showToast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${escHtml(msg)}</span>`;
  document.getElementById('toastContainer').appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'none';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}


function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function simulateFakeUser() {
  const fakeTasks = [
    { title: 'Haftalık rapor hazırla', category: 'İş', priority: 'high' },
    { title: 'E-posta cevapla', category: 'İş', priority: 'medium' },
    { title: 'Kitap oku', category: 'Kişisel', priority: 'low' },
    { title: 'Proje toplantısı', category: 'Okul', priority: 'high' },
    { title: 'Kod refaktörü yap', category: 'Okul', priority: 'medium' },
    { title: 'Fitness antrenmanı', category: 'Sağlık', priority: 'low' }
  ];
  

  const random = fakeTasks[Math.floor(Math.random() * fakeTasks.length)];
  
  const task = {
    id: Date.now(),
    title: random.title,
    category: random.category,
    priority: random.priority,
    status: Math.random() > 0.5 ? 'pending' : 'completed', 
    userId: 'user2', 
    createdAt: new Date().toISOString().split('T')[0]
  };
  
  tasks.unshift(task);
  saveTasks(); 
  logActivity(`Simüle edilmiş görev eklendi: "${task.title}" (user2)`);
  showToast('Fiktif kullanıcı verisi simüle edildi! 🤖', 'info');
  renderAdmin(); // Admin panelini anlık güncelle
}