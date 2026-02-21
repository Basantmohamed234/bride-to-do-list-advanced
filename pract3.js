
AOS.init({ duration: 600, once: true });

//  Color picker
let selectedColor = "#f87fa0";

document.querySelectorAll(".color-dot").forEach((dot) => {
  dot.addEventListener("click", () => {
    document.querySelectorAll(".color-dot").forEach((d) => d.classList.remove("selected"));
    dot.classList.add("selected");
    selectedColor = dot.dataset.color;
  });
});

// Add Category
const addCategoryBtn = document.getElementById("add-category-btn");
const categoryInput  = document.getElementById("categoryInput");

addCategoryBtn.addEventListener("click", () => addCategory());
categoryInput.addEventListener("keydown", (e) => { if (e.key === "Enter") addCategory(); });

function addCategory() {
  const name = categoryInput.value.trim();
  if (!name) { alert("اكتبي اسم الـ category!"); return; }

  const category = {
    id: Date.now(),
    name,
    color: selectedColor,
    tasks: [],
  };

  saveCategory(category);
  renderCategory(category);
  categoryInput.value = "";
}

// ─── Render Category Card ─────────────────────────────────
function renderCategory(category) {
  const container = document.getElementById("categories-container");

  // Remove "no categories" placeholder if exists
  const placeholder = container.querySelector(".no-categories");
  if (placeholder) placeholder.remove();

  // Lighten color for task item border
  const card = document.createElement("div");
  card.className = "category-card";
  card.dataset.id = category.id;
  card.setAttribute("data-aos", "fade-up");

  card.innerHTML = `
    <div class="category-header" style="background-color: ${category.color};">
      <div class="category-header-left">
        <span class="category-title">${escapeHtml(category.name)}</span>
        <span class="category-count">${category.tasks.length}</span>
      </div>
      <div class="category-header-right">
        <span class="toggle-icon">▾</span>
        <button class="delete-category-btn">🗑</button>
      </div>
    </div>
    <div class="category-body">
      <div class="task-input-row">
        <input type="text" class="cat-task-input" placeholder="Add a task..." />
        <button class="task-add-btn" style="background-color: ${category.color};">Add</button>
      </div>
      <ul class="task-list" id="task-list-${category.id}"></ul>
    </div>
  `;

  // ── Apply saved collapsed state
  if (category.collapsed) card.classList.add("collapsed");

  // ── Toggle collapse
  const header = card.querySelector(".category-header");
  header.addEventListener("click", (e) => {
    if (e.target.closest(".delete-category-btn")) return;
    card.classList.toggle("collapsed");
    // Save collapsed state
    const categories = getCategories();
    const cat = categories.find((c) => c.id === category.id);
    if (cat) {
      cat.collapsed = card.classList.contains("collapsed");
      localStorage.setItem("categories", JSON.stringify(categories));
    }
  });

  // ── Delete category
  card.querySelector(".delete-category-btn").addEventListener("click", () => {
    if (confirm(`حذف الـ category "${category.name}"؟`)) {
      card.remove();
      deleteCategoryFromStorage(category.id);
      checkEmpty();
    }
  });

  // ── Add task inside category
  const taskInput = card.querySelector(".cat-task-input");
  const taskAddBtn = card.querySelector(".task-add-btn");

  taskAddBtn.addEventListener("click", () => addTaskToCategory(category.id, taskInput, card, category.color));
  taskInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTaskToCategory(category.id, taskInput, card, category.color);
  });

  // ── Load existing tasks
  category.tasks.forEach((task) => renderTask(task, category.id, card, category.color));

  container.appendChild(card);
  updateCount(card, category.id);
}

// ─── Add Task to Category ─────────────────────────────────
function addTaskToCategory(categoryId, inputEl, card, color) {
  const text = inputEl.value.trim();
  if (!text) { alert("اكتبي المهمة!"); return; }

  const task = { id: Date.now(), text, completed: false };

  // Save
  const categories = getCategories();
  const cat = categories.find((c) => c.id === categoryId);
  if (!cat) return;
  cat.tasks.push(task);
  localStorage.setItem("categories", JSON.stringify(categories));

  renderTask(task, categoryId, card, color);
  inputEl.value = "";
  updateCount(card, categoryId);
}

// ─── Render Task ──────────────────────────────────────────
function renderTask(task, categoryId, card, color) {
  const list = card.querySelector(`#task-list-${categoryId}`);

  // Remove empty state if exists
  const empty = list.querySelector(".empty-state");
  if (empty) empty.remove();

  const li = document.createElement("li");
  li.className = "task-item";
  li.dataset.id = task.id;
  li.style.borderRightColor = color;
  li.setAttribute("data-aos", "fade-right");

  li.innerHTML = `
    <input type="checkbox" class="task-checkbox" ${task.completed ? "checked" : ""} />
    <span class="task-text ${task.completed ? "completed" : ""}">${escapeHtml(task.text)}</span>
    <button class="delete-btn">Delete</button>
  `;

  // Checkbox
  const checkbox = li.querySelector(".task-checkbox");
  checkbox.addEventListener("change", () => {
    li.querySelector(".task-text").classList.toggle("completed", checkbox.checked);
    updateTaskStatus(categoryId, task.id, checkbox.checked);
  });

  // Delete task
  li.querySelector(".delete-btn").addEventListener("click", () => {
    li.remove();
    deleteTaskFromCategory(categoryId, task.id);
    updateCount(card, categoryId);
  });

  list.appendChild(li);
}

// ─── Storage Helpers ──────────────────────────────────────
function getCategories() {
  return JSON.parse(localStorage.getItem("categories")) || [];
}

function saveCategory(category) {
  const categories = getCategories();
  categories.push(category);
  localStorage.setItem("categories", JSON.stringify(categories));
}

function deleteCategoryFromStorage(categoryId) {
  const categories = getCategories().filter((c) => c.id !== categoryId);
  localStorage.setItem("categories", JSON.stringify(categories));
}

function deleteTaskFromCategory(categoryId, taskId) {
  const categories = getCategories();
  const cat = categories.find((c) => c.id === categoryId);
  if (cat) {
    cat.tasks = cat.tasks.filter((t) => t.id !== taskId);
    localStorage.setItem("categories", JSON.stringify(categories));
  }
}

function updateTaskStatus(categoryId, taskId, completed) {
  const categories = getCategories();
  const cat = categories.find((c) => c.id === categoryId);
  if (cat) {
    const task = cat.tasks.find((t) => t.id === taskId);
    if (task) task.completed = completed;
    localStorage.setItem("categories", JSON.stringify(categories));
  }
}

// ─── UI Helpers ───────────────────────────────────────────
function updateCount(card, categoryId) {
  const list = card.querySelector(`#task-list-${categoryId}`);
  const count = list.querySelectorAll(".task-item").length;
  card.querySelector(".category-count").textContent = count;

  if (count === 0) {
    list.innerHTML = '<div class="empty-state">No tasks yet ✨</div>';
  }
}

function checkEmpty() {
  const container = document.getElementById("categories-container");
  if (!container.querySelector(".category-card")) {
    container.innerHTML = '<p class="no-categories">No categories yet — add one above! 💍</p>';
  }
}

function escapeHtml(text) {
  return text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// ─── Load on startup ──────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  const categories = getCategories();
  if (categories.length === 0) {
    document.getElementById("categories-container").innerHTML =
      '<p class="no-categories">No categories yet — add one above! 💍</p>';
  } else {
    categories.forEach((cat) => renderCategory(cat));
  }
});