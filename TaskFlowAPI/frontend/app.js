//This is a JavaScript file
const dialog = document.querySelector("#task-dialog");
const form = document.querySelector("#task-form");

const createBtn = document.querySelector("#create-btn");
const closeBtn = document.querySelector("#close-dialog");
const saveBtn = document.querySelector("#save-btn");

const titleInput = document.querySelector("#title");
const descriptionInput = document.querySelector("#description");
const priorityInput = document.querySelector("#priority");
const statusInput = document.querySelector("#status");
const dateInput = document.querySelector("#due-date");

const searchInput = document.querySelector("#search");
const message = document.querySelector("#message");
const formError = document.querySelector("#form-error");

let tasks = [];
let editingId = null;

// API request
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

// Load tasks
async function loadTasks() {
  message.textContent = "Loading tasks...";

  try {
    tasks = await apiRequest("/api/tasks");

    renderBoard();

    message.textContent = "";
  } catch (error) {
    message.textContent = error.message;
  }
}

// Update statistics
function updateStats() {
  const pending = tasks.filter(
    task => task.status === "pending"
  ).length;

  const active = tasks.filter(
    task => task.status === "active"
  ).length;

  const completed = tasks.filter(
    task => task.status === "completed"
  ).length;

  document.querySelector("#total-count").textContent =
    tasks.length;

  document.querySelector("#pending-count").textContent =
    pending;

  document.querySelector("#active-count").textContent =
    active;

  document.querySelector("#completed-count").textContent =
    completed;

  const percentage = tasks.length
    ? Math.round(completed / tasks.length * 100)
    : 0;

  document.querySelector("#progress-text").textContent =
    percentage + "%";

  document.querySelector("#progress-fill").style.width =
    percentage + "%";
}

// Create a task card
function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";

  const priority = document.createElement("span");
  priority.className = "priority " + task.priority;
  priority.textContent = task.priority.toUpperCase();

  const title = document.createElement("h4");
  title.textContent = task.title;

  const description = document.createElement("p");
  description.textContent =
    task.description || "No description.";

  const date = document.createElement("div");
  date.className = "task-date";
  date.textContent = task.due_date
    ? "Due: " + task.due_date
    : "No due date";

  const statusSelect = document.createElement("select");

  statusSelect.setAttribute(
    "aria-label",
    "Status for " + task.title
  );

  const statuses = [
    ["pending", "To Do"],
    ["active", "In Progress"],
    ["completed", "Completed"]
  ];

  statuses.forEach(([value, label]) => {
    const option = document.createElement("option");

    option.value = value;
    option.textContent = label;

    statusSelect.appendChild(option);
  });

  statusSelect.value = task.status;

  // Change task status
  statusSelect.addEventListener("change", async () => {
    statusSelect.disabled = true;

    try {
      await apiRequest(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: statusSelect.value
        })
      });

      await loadTasks();
    } catch (error) {
      message.textContent = error.message;
      statusSelect.value = task.status;
    } finally {
      statusSelect.disabled = false;
    }
  });

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.textContent = "Edit";

  editBtn.addEventListener("click", () => {
    openEditDialog(task);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "Delete";

  deleteBtn.addEventListener("click", () => {
    deleteTask(task.id);
  });

  actions.append(editBtn, deleteBtn);

  card.append(
    priority,
    title,
    description,
    date,
    statusSelect,
    actions
  );

  return card;
}

// Render Kanban board
function renderBoard() {
  const statuses = ["pending", "active", "completed"];

  const search = searchInput.value
    .trim()
    .toLowerCase();

  const filtered = tasks.filter(task =>
    task.title.toLowerCase().includes(search) ||
    task.description.toLowerCase().includes(search)
  );

  statuses.forEach(status => {
    const list = document.querySelector(
      `#${status}-list`
    );

    const badge = document.querySelector(
      `#${status}-badge`
    );

    list.replaceChildren();

    const matching = filtered.filter(
      task => task.status === status
    );

    badge.textContent = matching.length;

    if (!matching.length) {
      const empty = document.createElement("div");

      empty.className = "empty";
      empty.textContent = "No tasks here yet.";

      list.appendChild(empty);
      return;
    }

    matching.forEach(task => {
      list.appendChild(createTaskCard(task));
    });
  });

  updateStats();
}

// Create dialog
function openCreateDialog() {
  editingId = null;

  form.reset();
  formError.textContent = "";

  document.querySelector("#dialog-title").textContent =
    "Create Task";

  saveBtn.textContent = "Save Task";

  dialog.showModal();
  titleInput.focus();
}

// Edit dialog
function openEditDialog(task) {
  editingId = task.id;

  titleInput.value = task.title;
  descriptionInput.value = task.description;
  priorityInput.value = task.priority;
  statusInput.value = task.status;
  dateInput.value = task.due_date;

  formError.textContent = "";

  document.querySelector("#dialog-title").textContent =
    "Edit Task";

  saveBtn.textContent = "Save Changes";

  dialog.showModal();
  titleInput.focus();
}

// Add or update task
form.addEventListener("submit", async event => {
  event.preventDefault();

  const task = {
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim(),
    priority: priorityInput.value,
    status: statusInput.value,
    due_date: dateInput.value
  };

  if (!task.title) {
    formError.textContent = "Enter a task title.";
    return;
  }

  const url = editingId === null
    ? "/api/tasks"
    : `/api/tasks/${editingId}`;

  const method = editingId === null
    ? "POST"
    : "PATCH";

  saveBtn.disabled = true;
  formError.textContent = "";

  try {
    await apiRequest(url, {
      method,
      body: JSON.stringify(task)
    });

    dialog.close();

    await loadTasks();
  } catch (error) {
    formError.textContent = error.message;
  } finally {
    saveBtn.disabled = false;
  }
});

// Delete task
async function deleteTask(id) {
  if (!confirm("Delete this task?")) return;

  try {
    await apiRequest(`/api/tasks/${id}`, {
      method: "DELETE"
    });

    await loadTasks();
  } catch (error) {
    message.textContent = error.message;
  }
}

// Events
createBtn.addEventListener(
  "click",
  openCreateDialog
);

closeBtn.addEventListener("click", () => {
  dialog.close();
});

searchInput.addEventListener(
  "input",
  renderBoard
);

// Initial load
loadTasks();
