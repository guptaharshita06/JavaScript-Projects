import {
  h,
  useState,
  render,
  refresh
} from "./framework/miniui.js";


// --------------------------------
// Reusable Button Component
// --------------------------------

function Button({
  label,
  onClick,
  variant = "primary"
}) {
  return h(
    "button",
    {
      className: "btn " + variant,
      type: "button",
      onClick
    },
    label
  );
}


// --------------------------------
// Reusable Stat Card
// --------------------------------

function StatCard({ title, value, tone }) {
  return h(
    "article",
    { className: "stat-card " + tone },

    h("span", {}, title),

    h("strong", {}, value)
  );
}


// --------------------------------
// Counter Component
// --------------------------------

function Counter() {

  const [count, setCount] = useState(0);

  return h(
    "section",
    { className: "panel" },

    h("div", { className: "eyebrow" }, "STATE DEMO"),

    h("h2", {}, "Interactive Counter"),

    h(
      "p",
      { className: "muted" },
      "This counter uses our custom useState hook."
    ),

    h(
      "div",
      { className: "counter-value" },
      count
    ),

    h(
      "div",
      { className: "actions" },

      h(Button, {
        label: "− Decrease",
        variant: "secondary",
        onClick: () => setCount(n => n - 1)
      }),

      h(Button, {
        label: "+ Increase",
        onClick: () => setCount(n => n + 1)
      }),

      h(Button, {
        label: "Reset",
        variant: "secondary",
        onClick: () => setCount(0)
      })
    )
  );
}


// --------------------------------
// Load Saved Tasks
// --------------------------------

function loadSavedTasks() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("miniui-tasks") || "[]"
    );

    return Array.isArray(saved) ? saved : [];

  } catch {
    return [];
  }
}


// --------------------------------
// Task Card
// --------------------------------

function TaskCard({
  task,
  onToggle,
  onDelete
}) {
  return h(
    "article",
    {
      className: task.completed
        ? "task-card finished"
        : "task-card"
    },

    h("h3", {}, task.title),

    h(
      "p",
      { className: "muted" },
      task.completed ? "Completed" : "Pending"
    ),

    h(
      "div",
      { className: "actions" },

      h(Button, {
        label: task.completed ? "Undo" : "Complete",
        variant: "secondary",
        onClick: onToggle
      }),

      h(Button, {
        label: "Delete",
        variant: "danger",
        onClick: onDelete
      })
    )
  );
}


// --------------------------------
// Tasks Page
// --------------------------------

function TasksPage() {

  const [tasks, setTasks] = useState(loadSavedTasks);

  function updateTasks(nextTasks) {
    setTasks(nextTasks);

    try {
      localStorage.setItem(
        "miniui-tasks",
        JSON.stringify(nextTasks)
      );
    } catch {
      console.warn("Tasks could not be saved locally.");
    }
  }

  function addTask(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const title = String(
      data.get("title") || ""
    ).trim();

    if (!title) return;

    const task = {
      id: crypto.randomUUID(),
      title,
      completed: false
    };

    updateTasks([...tasks, task]);

    form.reset();
  }

  function toggleTask(id) {
    const updated = tasks.map(task =>
      task.id === id
        ? { ...task, completed: !task.completed }
        : task
    );

    updateTasks(updated);
  }

  function deleteTask(id) {
    const updated = tasks.filter(
      task => task.id !== id
    );

    updateTasks(updated);
  }

  return h(
    "section",
    { className: "panel" },

    h("div", { className: "eyebrow" }, "TASK COMPONENT"),

    h("h2", {}, "Task Workspace"),

    h(
      "form",
      {
        className: "task-form",
        onSubmit: addTask
      },

      h("input", {
        name: "title",
        placeholder: "Enter a task",
        required: true,
        maxlength: 120,
        "aria-label": "Task title"
      }),

      h(
        "button",
        {
          type: "submit",
          className: "btn primary"
        },
        "+ Add Task"
      )
    ),

    h(
      "div",
      { className: "task-grid" },

      tasks.length === 0
        ? h("p", { className: "muted" }, "No tasks yet.")
        : tasks.map(task =>
            h(TaskCard, {
              task,
              onToggle: () => toggleTask(task.id),
              onDelete: () => deleteTask(task.id)
            })
          )
    )
  );
}


// --------------------------------
// Dashboard Page
// --------------------------------

function DashboardPage() {
  return h(
    "div",
    { className: "page-content" },

    h(
      "header",
      { className: "hero" },

      h("div", { className: "eyebrow" }, "MINIUI FRAMEWORK"),

      h("h1", {}, "Developer Studio"),

      h(
        "p",
        {},
        "A workspace powered by your own JavaScript framework."
      )
    ),

    h(
      "section",
      { className: "stats-grid" },

      h(StatCard, {
        title: "Framework",
        value: "MiniUI",
        tone: "lavender"
      }),

      h(StatCard, {
        title: "State Hook",
        value: "Ready",
        tone: "mint"
      }),

      h(StatCard, {
        title: "Routing",
        value: "Active",
        tone: "peach"
      })
    ),

    h(Counter)
  );
}


// --------------------------------
// About Page
// --------------------------------

function AboutPage() {
  return h(
    "section",
    { className: "panel" },

    h("div", { className: "eyebrow" }, "FRAMEWORK INFO"),

    h("h2", {}, "About MiniUI"),

    h(
      "p",
      { className: "muted" },
      "MiniUI is a small JavaScript framework built for learning components, state, rendering and routing."
    ),

    h("h3", {}, "Supported features"),

    h(
      "ul",
      { className: "feature-list" },

      h("li", {}, "Functional components"),

      h("li", {}, "Custom useState hook"),

      h("li", {}, "DOM rendering"),

      h("li", {}, "Event handling"),

      h("li", {}, "Hash-based routing"),

      h("li", {}, "Reusable UI components")
    )
  );
}


// --------------------------------
// Navigation
// --------------------------------

function NavLink({ label, route, current }) {

  return h(
    "a",
    {
      href: "#" + route,

      className:
        current === route
          ? "nav-link active"
          : "nav-link"
    },

    label
  );
}


// --------------------------------
// Main Application
// --------------------------------

function App() {

  const route = location.hash.slice(1) || "dashboard";

  let page;

  if (route === "tasks") {
    page = h(TasksPage);

  } else if (route === "about") {
    page = h(AboutPage);

  } else {
    page = h(DashboardPage);
  }

  const currentRoute = [
    "dashboard",
    "tasks",
    "about"
  ].includes(route)
    ? route
    : "dashboard";

  return h(
    "div",
    { className: "layout" },

    h(
      "aside",
      { className: "sidebar" },

      h(
        "div",
        { className: "brand" },

        h("div", { className: "logo" }, "◈"),

        h(
          "div",
          {},
          h("strong", {}, "MiniUI"),
          h("small", {}, "Framework Studio")
        )
      ),

      h("div", { className: "nav-label" }, "WORKSPACE"),

      h(
        "nav",
        {},

        h(NavLink, {
          label: "◫ Dashboard",
          route: "dashboard",
          current: currentRoute
        }),

        h(NavLink, {
          label: "▤ Tasks",
          route: "tasks",
          current: currentRoute
        }),

        h(NavLink, {
          label: "ⓘ About",
          route: "about",
          current: currentRoute
        })
      ),

      h(
        "div",
        { className: "sidebar-note" },

        h("strong", {}, "MiniUI v1.0"),

        h(
          "p",
          {},
          "Built with vanilla JavaScript."
        )
      )
    ),

    h(
      "main",
      { className: "main" },

      h(
        "div",
        { className: "topbar" },

        h(
          "span",
          { className: "status" },
          "● Framework Ready"
        )
      ),

      page,

      h(
        "footer",
        {},
        "MiniUI Studio · JavaScript Framework"
      )
    )
  );
}


// --------------------------------
// Start Application
// --------------------------------

render(
  App,
  document.querySelector("#app")
);


// Update page when URL hash changes

window.addEventListener("hashchange", refresh);