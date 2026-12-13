// Ключи для хранения состояния в браузере (LocalStorage)
const STORAGE_KEY = "taskflow_todos_v1";
const THEME_KEY = "taskflow_theme_v1";

// Состояние приложения
let tasks = loadTasks();
let currentFilter = "all"; // 'all' | 'active' | 'completed'

// Ссылки на DOM-элементы
const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const formHint = document.getElementById("form-hint");
const todoList = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyDesc = document.getElementById("empty-desc");

const statTotal = document.getElementById("stat-total");
const statActive = document.getElementById("stat-active");
const statCompleted = document.getElementById("stat-completed");
const progressBar = document.getElementById("progress-bar");

const filterButtons = document.querySelectorAll(".filter-chip");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const themeToggleBtn = document.getElementById("theme-toggle");
const currentDateEl = document.getElementById("current-date");

// 1. Загрузка и сохранение задач в LocalStorage
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Не удалось прочитать список задач из LocalStorage:", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.warn("Не удалось сохранить задачи в LocalStorage:", error);
  }
}

// Генерация простого уникального ID для каждой задачи
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// 2. Основные операции со списком задач
function addTask(rawText) {
  const text = rawText.trim();

  if (!text) {
    todoInput.classList.add("is-invalid");
    formHint.textContent = "Введите текст задачи перед добавлением";
    todoInput.focus();
    return;
  }

  const newTask = {
    id: generateId(),
    text: text,
    completed: false,
    createdAt: Date.now(),
  };

  tasks.unshift(newTask);
  saveTasks();

  todoInput.value = "";
  clearValidationError();

  // Если был открыт фильтр "Выполненные", переключаем на "Все", чтобы новую задачу было сразу видно
  if (currentFilter === "completed") {
    setFilter("all");
  } else {
    render();
  }
}

function toggleTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(taskId) {
  tasks = tasks.filter((item) => item.id !== taskId);
  saveTasks();
  render();
}

function clearCompletedTasks() {
  tasks = tasks.filter((item) => !item.completed);
  saveTasks();
  render();
}

function setFilter(filterName) {
  currentFilter = filterName;
  filterButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === filterName;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  render();
}

function clearValidationError() {
  todoInput.classList.remove("is-invalid");
  formHint.textContent = "";
}

// 3. Отрисовка интерфейса
function createTodoElement(task, index) {
  const li = document.createElement("li");
  li.className = "todo-item" + (task.completed ? " is-completed" : "");
  li.dataset.id = task.id;

  // Чекбокс выполнения
  const label = document.createElement("label");
  label.className = "todo-check-wrap";
  label.setAttribute("aria-label", "Отметить задачу выполненной");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "todo-checkbox";
  checkbox.checked = Boolean(task.completed);

  const checkmark = document.createElement("span");
  checkmark.className = "todo-checkmark";
  checkmark.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  label.append(checkbox, checkmark);

  // Порядковый номер (01, 02...)
  const numBadge = document.createElement("span");
  numBadge.className = "todo-num";
  numBadge.textContent = String(index + 1).padStart(2, "0");

  // Текст задачи (через textContent для защиты от вставки HTML/скриптов)
  const textSpan = document.createElement("span");
  textSpan.className = "todo-text";
  textSpan.textContent = task.text;

  // Кнопка удаления
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "todo-delete-btn";
  deleteBtn.setAttribute("aria-label", "Удалить задачу");
  deleteBtn.title = "Удалить";
  deleteBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"></path>' +
    "</svg>";

  li.append(label, numBadge, textSpan, deleteBtn);
  return li;
}

function updateEmptyState(filteredCount) {
  if (filteredCount > 0) {
    emptyState.classList.add("hidden");
    return;
  }

  emptyState.classList.remove("hidden");

  if (tasks.length === 0) {
    emptyTitle.textContent = "Список задач пока пуст";
    emptyDesc.textContent = "Добавьте первую задачу в поле выше и нажмите Enter.";
  } else if (currentFilter === "active") {
    emptyTitle.textContent = "Все задачи выполнены!";
    emptyDesc.textContent = "Активных задач сейчас нет — отличная работа.";
  } else if (currentFilter === "completed") {
    emptyTitle.textContent = "Пока нет выполненных задач";
    emptyDesc.textContent = "Отметьте галочкой любую задачу, и она появится здесь.";
  }
}

function render() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Обновляем счётчики и полосу прогресса
  statTotal.textContent = String(total);
  statActive.textContent = String(active);
  statCompleted.textContent = String(completed);
  progressBar.style.width = percent + "%";

  // Показываем кнопку очистки только если есть выполненные задачи
  clearCompletedBtn.classList.toggle("hidden", completed === 0);

  // Фильтрация списка
  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  todoList.innerHTML = "";
  filteredTasks.forEach((task, idx) => {
    todoList.appendChild(createTodoElement(task, idx));
  });

  updateEmptyState(filteredTasks.length);
}

// 4. Тема оформления и текущая дата
function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (_) {}
}

function renderCurrentDate() {
  const formatter = new Intl.DateTimeFormat("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });
  currentDateEl.textContent = formatter.format(new Date());
}

// 5. Обработчики событий
todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(todoInput.value);
});

todoInput.addEventListener("input", () => {
  if (todoInput.classList.contains("is-invalid")) {
    clearValidationError();
  }
});

// Делегирование событий клика и чекбокса на весь список
todoList.addEventListener("change", (event) => {
  if (event.target.classList.contains("todo-checkbox")) {
    const item = event.target.closest(".todo-item");
    if (item) toggleTask(item.dataset.id);
  }
});

todoList.addEventListener("click", (event) => {
  const deleteBtn = event.target.closest(".todo-delete-btn");
  if (deleteBtn) {
    const item = deleteBtn.closest(".todo-item");
    if (item) deleteTask(item.dataset.id);
  }
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => setFilter(btn.dataset.filter));
});

clearCompletedBtn.addEventListener("click", clearCompletedTasks);
themeToggleBtn.addEventListener("click", toggleTheme);

// Первый запуск при открытии страницы
initTheme();
renderCurrentDate();
render();
