const form = document.querySelector("#transaction-form");
const monthFilter = document.querySelector("#month-filter");
const typeInput = document.querySelector("#type");
const categoryInput = document.querySelector("#category");
const list = document.querySelector("#transaction-list");

const titleInput = document.querySelector("#title");
const amountInput = document.querySelector("#amount");
const dateInput = document.querySelector("#date");

const STORAGE_KEY = "moneyflow-transactions-v1";
const BUDGET_KEY = "moneyflow-budgets-v1";

const categories = {
  expense: [
    "Food",
    "Travel",
    "Shopping",
    "Bills",
    "Health",
    "Other"
  ],

  income: [
    "Salary",
    "Pocket Money",
    "Freelance",
    "Gift",
    "Other"
  ]
};

const colors = {
  Food: "#c76b80",
  Travel: "#e8a47c",
  Shopping: "#8a628a",
  Bills: "#c6a45e",
  Health: "#78a78e",
  Other: "#91a0b4"
};

function loadData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

let transactions = loadData(STORAGE_KEY, []);
let budgets = loadData(BUDGET_KEY, {});

if (!Array.isArray(transactions)) {
  transactions = [];
}

if (!budgets || typeof budgets !== "object" ||
    Array.isArray(budgets)) {
  budgets = {};
}

let editingId = null;

// Local date in YYYY-MM-DD format
function todayString() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatMoney(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(paise / 100);
}

function toPaise(value) {
  return Math.round(Number(value) * 100);
}

function saveData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(transactions)
  );

  localStorage.setItem(
    BUDGET_KEY,
    JSON.stringify(budgets)
  );
}

// Update category options
function updateCategories() {
  categoryInput.innerHTML = "";

  categories[typeInput.value].forEach(category => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    categoryInput.appendChild(option);
  });
}

function getMonthTransactions() {
  return transactions.filter(item =>
    item.date.startsWith(monthFilter.value)
  );
}

// Calculate summary
function renderSummary(items) {
  const income = items
    .filter(item => item.type === "income")
    .reduce((total, item) => total + item.paise, 0);

  const expense = items
    .filter(item => item.type === "expense")
    .reduce((total, item) => total + item.paise, 0);

  document.querySelector("#total-income").textContent =
    formatMoney(income);

  document.querySelector("#total-expense").textContent =
    formatMoney(expense);

  document.querySelector("#balance").textContent =
    formatMoney(income - expense);

  return expense;
}

// Draw donut using CSS conic-gradient
function renderChart(items, totalExpense) {
  const chart = document.querySelector("#donut-chart");
  const legend = document.querySelector("#chart-legend");

  legend.innerHTML = "";

  document.querySelector("#chart-total").textContent =
    formatMoney(totalExpense);

  const spending = {};

  items
    .filter(item => item.type === "expense")
    .forEach(item => {
      spending[item.category] =
        (spending[item.category] || 0) + item.paise;
    });

  if (totalExpense === 0) {
    chart.style.background = "#eaded7";
    chart.setAttribute("aria-label", "No expenses");

    legend.textContent = "No expenses for this month.";
    return;
  }

  const segments = [];
  const descriptions = [];
  let start = 0;

  Object.entries(spending).forEach(([category, amount]) => {
    const percentage = amount / totalExpense * 100;
    const end = start + percentage;

    const color = colors[category] || colors.Other;

    segments.push(`${color} ${start}% ${end}%`);

    descriptions.push(
      `${category}: ${Math.round(percentage)}%`
    );

    start = end;

    const row = document.createElement("div");
    row.className = "legend-row";

    const dot = document.createElement("span");
    dot.className = "legend-dot";
    dot.style.background = color;

    const name = document.createElement("span");
    name.textContent = category;

    const value = document.createElement("strong");
    value.textContent = formatMoney(amount);

    row.append(dot, name, value);
    legend.appendChild(row);
  });

  chart.style.background =
    `conic-gradient(${segments.join(", ")})`;

  chart.setAttribute(
    "aria-label",
    descriptions.join(", ")
  );
}

// Monthly budget
function renderBudget(expense) {
  const budget = budgets[monthFilter.value] || 0;

  const text = document.querySelector("#budget-text");
  const percent = document.querySelector("#budget-percent");
  const fill = document.querySelector("#progress-fill");

  const budgetInput = document.querySelector("#budget-input");

  budgetInput.value = budget ? budget / 100 : "";

  if (!budget) {
    text.textContent = "Set a monthly budget";
    percent.textContent = "0%";
    fill.style.width = "0%";
    return;
  }

  const usage = Math.round(expense / budget * 100);

  text.textContent =
    `${formatMoney(expense)} of ${formatMoney(budget)}`;

  if (expense > budget) {
    text.textContent +=
      ` · Over budget by ${formatMoney(expense - budget)}`;
  }

  percent.textContent = `${usage}%`;
  fill.style.width = `${Math.min(usage, 100)}%`;

  fill.style.background = usage > 100
    ? "#bd4057"
    : "linear-gradient(90deg, #9c5270, #e79b7b)";
}

// Reset form
function resetForm() {
  editingId = null;
  form.reset();

  dateInput.value = todayString();

  updateCategories();

  document.querySelector("#submit-btn").textContent =
    "＋ Add Transaction";

  document.querySelector("#cancel-edit").hidden = true;
}

// Edit transaction
function editTransaction(id) {
  const item = transactions.find(t => t.id === id);

  if (!item) return;

  editingId = id;

  titleInput.value = item.title;
  amountInput.value = item.paise / 100;
  typeInput.value = item.type;

  updateCategories();

  categoryInput.value = item.category;
  dateInput.value = item.date;

  document.querySelector("#submit-btn").textContent =
    "Save Changes";

  document.querySelector("#cancel-edit").hidden = false;

  form.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  titleInput.focus();
}

// Delete transaction
function deleteTransaction(id) {
  if (!confirm("Delete this transaction?")) return;

  transactions = transactions.filter(item => item.id !== id);

  if (editingId === id) {
    resetForm();
  }

  saveData();
  renderDashboard();
}

// Transaction table
function renderTransactions(items) {
  list.innerHTML = "";

  if (items.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.textContent = "No transactions for this month.";

    row.appendChild(cell);
    list.appendChild(row);

    return;
  }

  const sorted = [...items].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  sorted.forEach(item => {
    const row = document.createElement("tr");

    const title = document.createElement("td");
    title.textContent = item.title;

    const category = document.createElement("td");
    const pill = document.createElement("span");

    pill.className = "category-pill";
    pill.textContent = item.category;

    category.appendChild(pill);

    const date = document.createElement("td");
    date.textContent = item.date;

    const amount = document.createElement("td");

    amount.className = item.type === "income"
      ? "income-text"
      : "expense-text";

    const sign = item.type === "income" ? "+" : "−";

    amount.textContent = sign + formatMoney(item.paise);

    const actions = document.createElement("td");

    const editBtn = document.createElement("button");

    editBtn.className = "action-btn";
    editBtn.textContent = "Edit";

    editBtn.addEventListener("click", () => {
      editTransaction(item.id);
    });

    const deleteBtn = document.createElement("button");

    deleteBtn.className = "action-btn delete-btn";
    deleteBtn.textContent = "Delete";

    deleteBtn.addEventListener("click", () => {
      deleteTransaction(item.id);
    });

    actions.append(editBtn, deleteBtn);

    row.append(title, category, date, amount, actions);

    list.appendChild(row);
  });
}

// Render everything
function renderDashboard() {
  const items = getMonthTransactions();

  const expense = renderSummary(items);

  renderChart(items, expense);
  renderBudget(expense);
  renderTransactions(items);
}

// Add or edit transaction
form.addEventListener("submit", event => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const paise = toPaise(amountInput.value);

  if (!title || !Number.isSafeInteger(paise) ||
      paise <= 0 || !dateInput.value) {
    alert("Please enter valid transaction details.");
    return;
  }

  const item = {
    id: editingId || crypto.randomUUID(),
    title,
    paise,
    type: typeInput.value,
    category: categoryInput.value,
    date: dateInput.value
  };

  if (editingId) {
    transactions = transactions.map(t =>
      t.id === editingId ? item : t
    );
  } else {
    transactions.push(item);
  }

  monthFilter.value = item.date.slice(0, 7);

  saveData();
  resetForm();
  renderDashboard();
});

// Set monthly budget
document.querySelector("#budget-form")
  .addEventListener("submit", event => {
    event.preventDefault();

    const amount = toPaise(
      document.querySelector("#budget-input").value
    );

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      alert("Enter a valid budget.");
      return;
    }

    budgets[monthFilter.value] = amount;

    saveData();
    renderDashboard();
  });

// Export current month as CSV
document.querySelector("#export-btn")
  .addEventListener("click", () => {
    const items = getMonthTransactions();

    if (!items.length) {
      alert("No transactions to export.");
      return;
    }

    function csvCell(value) {
      let text = String(value);

      if (/^\s*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = [
      ["Description", "Type", "Category", "Date", "Amount"]
    ];

    items.forEach(item => {
      rows.push([
        item.title,
        item.type,
        item.category,
        item.date,
        (item.paise / 100).toFixed(2)
      ]);
    });

    const csv = rows
      .map(row => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `MoneyFlow-${monthFilter.value}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

// Event listeners
typeInput.addEventListener("change", updateCategories);

monthFilter.addEventListener("change", () => {
  if (!monthFilter.value) {
    monthFilter.value = todayString().slice(0, 7);
  }

  renderDashboard();
});

document.querySelector("#cancel-edit")
  .addEventListener("click", resetForm);

// Sidebar navigation
document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(item => {
      item.classList.remove("active");
    });

    link.classList.add("active");
  });
});

// Initial setup
monthFilter.value = todayString().slice(0, 7);

resetForm();
renderDashboard();