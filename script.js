const taskForm = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const filterStatus = document.getElementById('filterStatus');
const filterCategory = document.getElementById('filterCategory');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');

let tasks = JSON.parse(localStorage.getItem('todoTasks')) || [];
let editingId = null;

function saveTasks() {
  localStorage.setItem('todoTasks', JSON.stringify(tasks));
}

function getTaskDateTime(task) {
  if (!task.date) return null;
  return new Date(`${task.date}T${task.time || '23:59'}`);
}

function isOverdue(task) {
  const due = getTaskDateTime(task);
  return due && due < new Date() && !task.completed;
}

function isToday(task) {
  if (!task.date) return false;
  return task.date === new Date().toISOString().split('T')[0];
}

function formatDate(task) {
  if (!task.date) return 'No due date';
  const date = new Date(`${task.date}T${task.time || '00:00'}`);
  return `${date.toLocaleDateString()}${task.time ? ` at ${task.time}` : ''}`;
}

function updateStats() {
  document.getElementById('totalCount').textContent = tasks.length;
  document.getElementById('pendingCount').textContent = tasks.filter(t => !t.completed).length;
  document.getElementById('completedCount').textContent = tasks.filter(t => t.completed).length;
  document.getElementById('overdueCount').textContent = tasks.filter(isOverdue).length;
}

function renderTasks() {
  const search = searchInput.value.toLowerCase();
  const status = filterStatus.value;
  const category = filterCategory.value;

  const filtered = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(search) || task.description.toLowerCase().includes(search);
    const matchesCategory = category === 'all' || task.category === category;
    let matchesStatus = true;

    if (status === 'pending') matchesStatus = !task.completed;
    if (status === 'completed') matchesStatus = task.completed;
    if (status === 'today') matchesStatus = isToday(task);
    if (status === 'overdue') matchesStatus = isOverdue(task);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  taskList.innerHTML = '';
  emptyState.classList.toggle('hidden', filtered.length > 0);

  filtered.forEach(task => {
    const card = document.createElement('article');
    card.className = `task-card ${task.completed ? 'completed' : ''} ${isOverdue(task) ? 'overdue' : ''}`;

    card.innerHTML = `
      <div class="task-content">
        <div class="task-top">
          <h3>${escapeHtml(task.title)}</h3>
          <span class="badge">${task.category}</span>
        </div>
        <p>${escapeHtml(task.description || 'No description')}</p>
        <div class="meta">Due: ${formatDate(task)} ${isOverdue(task) ? '• Overdue' : ''}</div>
      </div>
      <div class="actions">
        <button class="complete-btn" onclick="toggleTask('${task.id}')">${task.completed ? 'Undo' : 'Complete'}</button>
        <button class="edit-btn" onclick="editTask('${task.id}')">Edit</button>
        <button class="delete-btn" onclick="deleteTask('${task.id}')">Delete</button>
      </div>
    `;

    taskList.appendChild(card);
  });

  updateStats();
}

function escapeHtml(text) {
  return text.replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

taskForm.addEventListener('submit', event => {
  event.preventDefault();

  const title = document.getElementById('taskTitle').value.trim();
  if (!title) return;

  const taskData = {
    title,
    description: document.getElementById('taskDescription').value.trim(),
    category: document.getElementById('taskCategory').value,
    date: document.getElementById('taskDate').value,
    time: document.getElementById('taskTime').value
  };

  if (editingId) {
    tasks = tasks.map(task => task.id === editingId ? { ...task, ...taskData } : task);
  } else {
    tasks.unshift({ id: crypto.randomUUID(), ...taskData, completed: false, createdAt: Date.now() });
  }

  saveTasks();
  resetForm();
  renderTasks();
});

window.toggleTask = function(id) {
  tasks = tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
  saveTasks();
  renderTasks();
};

window.editTask = function(id) {
  const task = tasks.find(task => task.id === id);
  if (!task) return;

  editingId = id;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDescription').value = task.description;
  document.getElementById('taskCategory').value = task.category;
  document.getElementById('taskDate').value = task.date;
  document.getElementById('taskTime').value = task.time;
  document.getElementById('formTitle').textContent = 'Edit Task';
  document.getElementById('saveBtn').textContent = 'Update Task';
  cancelEditBtn.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteTask = function(id) {
  if (!confirm('Delete this task?')) return;
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderTasks();
};

function resetForm() {
  editingId = null;
  taskForm.reset();
  document.getElementById('formTitle').textContent = 'Add New Task';
  document.getElementById('saveBtn').textContent = 'Add Task';
  cancelEditBtn.classList.add('hidden');
}

cancelEditBtn.addEventListener('click', resetForm);
clearCompletedBtn.addEventListener('click', () => {
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
});

[searchInput, filterStatus, filterCategory].forEach(element => {
  element.addEventListener('input', renderTasks);
  element.addEventListener('change', renderTasks);
});

renderTasks();
