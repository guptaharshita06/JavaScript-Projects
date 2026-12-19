// Load saved tasks
let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
let currentFilter = "all";

// Select HTML elements
const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const filterButtons = document.querySelectorAll("[data-filter]");

// Save tasks
function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

// Display tasks
function renderTasks() {
  taskList.innerHTML = "";

  let filteredTasks = tasks;

  if (currentFilter === "pending") {
    filteredTasks = tasks.filter(task => !task.completed);
  }

  if (currentFilter === "completed") {
    filteredTasks = tasks.filter(task => task.completed);
  }

  taskCount.textContent = `Total tasks: ${tasks.length}`;

  if (filteredTasks.length === 0) {
    const message = document.createElement("li");
    message.textContent = "No tasks to show.";
    taskList.appendChild(message);
  }

  filteredTasks.forEach(function (task) {
    const li = document.createElement("li");

    // Task title
    const title = document.createElement("span");
    title.textContent = task.title;
    title.classList.add("task-title");

    if (task.completed) {
      title.classList.add("done");
    }

    // Complete button
    const completeBtn = document.createElement("button");
    completeBtn.textContent = task.completed ? "Undo" : "Complete";
    completeBtn.classList.add("complete-btn");

    completeBtn.addEventListener("click", function () {
      task.completed = !task.completed;
      saveTasks();
      renderTasks();
    });

    // Delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.classList.add("delete-btn");

    deleteBtn.addEventListener("click", function () {
      tasks = tasks.filter(item => item.id !== task.id);
      saveTasks();
      renderTasks();
    });

    li.append(title, completeBtn, deleteBtn);
    taskList.appendChild(li);
  });

  filterButtons.forEach(function (button) {
    button.classList.toggle(
      "active",
      button.dataset.filter === currentFilter
    );
  });
}

// Add task
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const title = input.value.trim();

  if (!title) return;

  const task = {
    id: Date.now(),
    title: title,
    completed: false
  };

  tasks.push(task);

  saveTasks();
  currentFilter = "all";
  renderTasks();
  form.reset();
  input.focus();
});

// Filter tasks
filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    renderTasks();
  });
});

// Show saved tasks on page load
renderTasks();