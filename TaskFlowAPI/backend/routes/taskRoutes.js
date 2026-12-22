const express = require("express");
const db = require("../database");

const router = express.Router();

const statuses = ["pending", "active", "completed"];
const priorities = ["low", "medium", "high"];

function validateTask(body) {
  const {
    title,
    description = "",
    status = "pending",
    priority = "medium",
    due_date = ""
  } = body || {};

  if (typeof title !== "string" ||
      !title.trim() || title.trim().length > 120) {
    return { error: "Enter a title of up to 120 characters." };
  }

  if (typeof description !== "string" ||
      description.length > 1000) {
    return { error: "Invalid description." };
  }

  if (!statuses.includes(status) ||
      !priorities.includes(priority)) {
    return { error: "Invalid status or priority." };
  }

  if (typeof due_date !== "string" ||
      (due_date && !/^\d{4}-\d{2}-\d{2}$/.test(due_date))) {
    return { error: "Use YYYY-MM-DD for the date." };
  }

  return {
    task: {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      due_date
    }
  };
}

// Get all tasks
router.get("/", (req, res) => {
  const tasks = db.prepare(
    "SELECT * FROM tasks ORDER BY id DESC"
  ).all();

  res.json(tasks);
});

// Get one task
router.get("/:id", (req, res) => {
  const task = db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(req.params.id);

  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }

  res.json(task);
});

// Create task
router.post("/", (req, res) => {
  const result = validateTask(req.body);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const t = result.task;

  const info = db.prepare(`
    INSERT INTO tasks
      (title, description, status, priority, due_date)
    VALUES (?, ?, ?, ?, ?)
  `).run(t.title, t.description, t.status, t.priority, t.due_date);

  const created = db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(info.lastInsertRowid);

  res.status(201).json(created);
});

// Update task
router.patch("/:id", (req, res) => {
  const existing = db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(req.params.id);

  if (!existing) {
    return res.status(404).json({ error: "Task not found." });
  }

  const result = validateTask({ ...existing, ...req.body });

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const t = result.task;

  db.prepare(`
    UPDATE tasks
    SET title = ?, description = ?, status = ?,
        priority = ?, due_date = ?
    WHERE id = ?
  `).run(
    t.title, t.description, t.status,
    t.priority, t.due_date, req.params.id
  );

  res.json(db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(req.params.id));
});

// Delete task
router.delete("/:id", (req, res) => {
  const result = db.prepare(
    "DELETE FROM tasks WHERE id = ?"
  ).run(req.params.id);

  if (!result.changes) {
    return res.status(404).json({ error: "Task not found." });
  }

  res.json({ message: "Task deleted." });
});

module.exports = router;