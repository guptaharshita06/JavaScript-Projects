//This is a JavaScript file
const express = require("express");
const path = require("node:path");

const taskRoutes = require("./routes/taskRoutes");

const app = express();
const PORT = 3000;

app.use(express.json());

// API routes
app.use("/api/tasks", taskRoutes);

// Serve frontend
app.use(
  express.static(
    path.join(__dirname, "../frontend")
  )
);

// Error handling
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error(error.message);

  const status = error.status || 500;

  res.status(status).json({
    error: status < 500
      ? "Invalid request."
      : "Server error."
  });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`TaskFlow running at http://localhost:${PORT}`);
});
