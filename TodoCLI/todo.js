const fs = require("node:fs");
const path = require("node:path");

const file = path.join(__dirname, "tasks.json");

// Load saved tasks
function loadTasks() {
  if (!fs.existsSync(file)) {
    return [];
  }

  const tasks = JSON.parse(fs.readFileSync(file, "utf8"));

  if (!Array.isArray(tasks)) {
    throw new Error("Invalid tasks.json format.");
  }

  return tasks;
}

// Save tasks
function saveTasks(tasks) {
  fs.writeFileSync(file, JSON.stringify(tasks, null, 2));
}

function addTask(tasks, title) {
  if (!title.trim()) {
    console.log("Please enter a task title.");
    return;
  }

  const id = Math.max(0, ...tasks.map(task => task.id)) + 1;

  tasks.push({
    id,
    title,
    completed: false
  });

  saveTasks(tasks);
  console.log("Task added successfully!");
}

function listTasks(tasks) {
  if (tasks.length === 0) {
    console.log("No tasks found.");
    return;
  }

  tasks.forEach(task => {
    const status = task.completed ? "✓" : " ";
    console.log(`${task.id}. [${status}] ${task.title}`);
  });
}

function completeTask(tasks, id) {
  const task = tasks.find(task => task.id === id);

  if (!task) {
    console.log("Task not found.");
    return;
  }

  task.completed = true;
  saveTasks(tasks);
  console.log("Task completed!");
}

function deleteTask(tasks, id) {
  const remaining = tasks.filter(task => task.id !== id);

  if (remaining.length === tasks.length) {
    console.log("Task not found.");
    return;
  }

  saveTasks(remaining);
  console.log("Task deleted!");
}

// Read terminal arguments
const command = process.argv[2];
const input = process.argv.slice(3).join(" ");

try {
  const tasks = loadTasks();

  switch (command) {
    case "add":
      addTask(tasks, input);
      break;

    case "list":
      listTasks(tasks);
      break;

    case "complete":
      completeTask(tasks, Number(input));
      break;

    case "delete":
      deleteTask(tasks, Number(input));
      break;

    case "pending":
    listTasks(tasks.filter(task => !task.completed));
    break;

    default:
      console.log("Commands: add, list, complete, delete, pending");
  }
} catch (error) {
  console.error("Error:", error.message);
  process.exitCode = 1;
}