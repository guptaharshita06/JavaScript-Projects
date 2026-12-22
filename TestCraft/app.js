// DOM Elements

const editor = document.querySelector("#code-editor");

const lineNumbers = document.querySelector("#line-numbers");

const runBtn = document.querySelector("#run-btn");

const sampleBtn = document.querySelector("#sample-btn");

const clearBtn = document.querySelector("#clear-btn");

const resultList = document.querySelector("#result-list");

const resultFilter = document.querySelector("#result-filter");

const historyList = document.querySelector("#history-list");

const clearHistoryBtn = document.querySelector("#clear-history");

const saveStatus = document.querySelector("#save-status");

// Storage keys

const CODE_KEY = "testcraft-editor-code";

const HISTORY_KEY = "testcraft-history-v2";

// State

let latestResults = [];

let running = false;

let saveTimer;

// Example code

const sampleCode = `// Write your JavaScript functions here

function add(a, b) {
  return a + b;
}

function subtract(a, b) {
  return a - b;
}

function multiply(a, b) {
  return a * b;
}

// Addition test

test("Addition works", () => {

  const result = add(5, 3);

  expect(result).toBe(8);

});

// Subtraction test

test("Subtraction works", () => {

  expect(subtract(10, 4)).toBe(6);

});

// Multiplication test

test("Multiplication works", () => {

  expect(multiply(4, 5)).toBe(20);

});

// Array test

test("Array equality", () => {

  expect([1, 2, 3]).toEqual([1, 2, 3]);

});

// String test

test("String contains", () => {

  expect("Hello JavaScript").toContain("JavaScript");

});

// Number comparison

test("Greater than", () => {

  expect(10).toBeGreaterThan(5);

});

// Async test

test("Async test works", async () => {

  const result = await Promise.resolve(42);

  expect(result).toBe(42);

});

// Intentional failure

test("Addition result check", () => {
  expect(add(2, 3)).toBe(5);
});

`;

// Load saved code

function loadCode() {

  try {

    const saved = localStorage.getItem(CODE_KEY);

    editor.value = saved !== null
      ? saved
      : sampleCode;

  } catch {

    editor.value = sampleCode;

  }

  updateLineNumbers();

}

// Save editor code

function saveCode() {

  try {

    localStorage.setItem(
      CODE_KEY,
      editor.value
    );

    saveStatus.textContent = "● Saved locally";

  } catch {

    saveStatus.textContent = "Unable to save";

  }

}

// Update line numbers

function updateLineNumbers() {

  const lines = editor.value.split("\n").length;

  const numbers = [];

  for (let i = 1; i <= lines; i++) {

    numbers.push(i);

  }

  lineNumbers.textContent = numbers.join("\n");

}

// Editor typing

editor.addEventListener("input", () => {

  updateLineNumbers();

  saveStatus.textContent = "● Saving...";

  clearTimeout(saveTimer);

  saveTimer = setTimeout(
    saveCode,
    400
  );

});

// Sync line number scrolling

editor.addEventListener("scroll", () => {

  lineNumbers.scrollTop = editor.scrollTop;

});

// Update dashboard statistics

function updateStats(results) {

  const total = results.length;

  const passed = results.filter(
    result => result.status === "passed"
  ).length;

  const failed = results.filter(
    result => result.status === "failed"
  ).length;

  const rate = total
    ? Math.round(passed / total * 100)
    : 0;

  document.querySelector("#total")
    .textContent = total;

  document.querySelector("#passed")
    .textContent = passed;

  document.querySelector("#failed")
    .textContent = failed;

  document.querySelector("#rate")
    .textContent = rate + "%";

  document.querySelector("#progress-fill")
    .style.width = rate + "%";

  document.querySelector("#progress-label")
    .textContent = `${passed} of ${total} tests passed`;

  return {
    total,
    passed,
    failed,
    rate
  };

}

// Render test results

function renderResults() {

  resultList.replaceChildren();

  const filter = resultFilter.value;

  const visible = latestResults.filter(result =>

    filter === "all" ||
    result.status === filter

  );

  if (visible.length === 0) {

    const empty = document.createElement("div");

    empty.className = "empty-state";

    empty.textContent = "No matching test results.";

    resultList.appendChild(empty);

    return;

  }

  visible.forEach(result => {

    const card = document.createElement("article");

    card.className = "result-card " + result.status;

    const heading = document.createElement("div");

    heading.className = "result-heading";

    const name = document.createElement("strong");

    name.className = "result-name";

    name.textContent = result.name;

    const badge = document.createElement("span");

    badge.className = "result-badge";

    badge.textContent = result.status === "passed"
      ? "✓ PASS"
      : "✗ FAIL";

    heading.append(name, badge);

    const time = document.createElement("small");

    time.className = "result-time";

    time.textContent =
      `Duration: ${result.duration.toFixed(2)} ms`;

    card.append(heading, time);

    if (result.error) {

      const detail = document.createElement("div");

      detail.className = "error-detail";

      detail.textContent = result.error;

      card.appendChild(detail);

    } else {

      const success = document.createElement("div");

      success.className = "success-detail";

      success.textContent = "✓ Test completed successfully";

      card.appendChild(success);

    }

    resultList.appendChild(card);

  });

}

// Show editor error

function showEditorError(error) {

  resultList.replaceChildren();

  const card = document.createElement("article");

  card.className = "result-card failed";

  const title = document.createElement("strong");

  title.textContent = "JavaScript Error";

  const detail = document.createElement("div");

  detail.className = "error-detail";

  detail.textContent = error.message || String(error);

  card.append(title, detail);

  resultList.appendChild(card);

}

// Read history

function loadHistory() {

  try {

    const history = JSON.parse(
      localStorage.getItem(HISTORY_KEY)
    );

    return Array.isArray(history)
      ? history
      : [];

  } catch {

    return [];

  }

}

// Save history

function saveHistory(stats) {

  const history = loadHistory();

  history.unshift({

    date: new Date().toLocaleString(),

    total: stats.total,

    passed: stats.passed,

    failed: stats.failed,

    rate: stats.rate

  });

  try {

    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(history.slice(0, 5))
    );

  } catch {

    // History storage may be unavailable.

  }

  renderHistory();

}

// Render recent runs

function renderHistory() {

  historyList.replaceChildren();

  const history = loadHistory();

  if (history.length === 0) {

    historyList.textContent = "No recent runs yet.";

    return;

  }

  history.forEach(run => {

    const row = document.createElement("div");

    row.className = "history-row";

    const date = document.createElement("span");

    date.textContent = run.date;

    const summary = document.createElement("strong");

    summary.textContent =
      `${run.passed}/${run.total} passed · ${run.rate}%`;

    row.append(date, summary);

    historyList.appendChild(row);

  });

}

// Execute code from editor

async function executeTests() {

  if (running) return;

  const code = editor.value.trim();

  if (!code) {

    resultList.textContent =
      "Write some test code first.";

    return;

  }

  running = true;

  runBtn.disabled = true;

  runBtn.textContent = "Running...";

  editor.readOnly = true;

  sampleBtn.disabled = true;

  clearBtn.disabled = true;

  resultList.textContent = "Executing tests...";

  // Remove previous registered tests

  TestCraft.resetTests();

  try {

    // Provide test() and expect() to editor code

    const runCode = new Function(

      "test",

      "expect",

      '"use strict";\n' + code

    );

    // Register tests from editor

    runCode(

      TestCraft.test,

      TestCraft.expect

    );

    const registered = TestCraft.getTests();

    if (registered.length === 0) {

      latestResults = [];

      updateStats([]);

      resultList.textContent =
        'No tests found. Use test("Name", () => { ... }).';

      return;

    }

    // Run registered tests

    latestResults = await TestCraft.runTests();

    // Update UI

    const stats = updateStats(latestResults);

    renderResults();

    saveHistory(stats);

    saveCode();

  } catch (error) {

    latestResults = [];

    updateStats([]);

    showEditorError(error);

  } finally {

    running = false;

    runBtn.disabled = false;

    runBtn.textContent = "▶ Run Tests";

    editor.readOnly = false;

    sampleBtn.disabled = false;

    clearBtn.disabled = false;

  }

}

// Run button

runBtn.addEventListener(
  "click",
  executeTests
);

// Filter results

resultFilter.addEventListener(
  "change",
  renderResults
);

// Load example

sampleBtn.addEventListener("click", () => {

  if (!confirm("Replace editor content with the example?")) {
    return;
  }

  editor.value = sampleCode;

  updateLineNumbers();

  saveCode();

  editor.focus();

});

// Clear editor

clearBtn.addEventListener("click", () => {

  if (!confirm("Clear the current editor content?")) {
    return;
  }

  editor.value = "";

  updateLineNumbers();

  saveCode();

  latestResults = [];

  updateStats([]);

  resultList.textContent = "Editor cleared.";

  editor.focus();

});

// Clear history

clearHistoryBtn.addEventListener("click", () => {

  try {

    localStorage.removeItem(HISTORY_KEY);

  } catch {

    historyList.textContent = "Unable to clear history.";

    return;

  }

  renderHistory();

});

// Keyboard shortcuts

editor.addEventListener("keydown", event => {

  // Ctrl/Cmd + Enter

  if (

    (event.ctrlKey || event.metaKey) &&

    event.key === "Enter"

  ) {

    event.preventDefault();

    executeTests();

    return;

  }

  // Tab indentation

  if (event.key === "Tab" && !editor.readOnly) {

    event.preventDefault();

    const start = editor.selectionStart;

    const end = editor.selectionEnd;

    editor.setRangeText(

      "  ",

      start,

      end,

      "end"

    );

    editor.dispatchEvent(new Event("input"));

  }

});

// Save before leaving

window.addEventListener(
  "pagehide",
  saveCode
);

// Initial setup

loadCode();

renderHistory();

updateStats([]);