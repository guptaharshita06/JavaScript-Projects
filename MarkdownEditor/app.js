// DOM elements

const editor = document.querySelector("#editor");
const preview = document.querySelector("#preview");
const titleInput = document.querySelector("#doc-title");
const documentList = document.querySelector("#document-list");

const newDocBtn = document.querySelector("#new-doc");
const copyBtn = document.querySelector("#copy-btn");
const exportBtn = document.querySelector("#export-btn");

const themeBtn = document.querySelector("#theme-btn");
const focusBtn = document.querySelector("#focus-btn");

const studio = document.querySelector("#studio");
const saveStatus = document.querySelector("#save-status");

const wordCount = document.querySelector("#word-count");
const charCount = document.querySelector("#char-count");
const lineCount = document.querySelector("#line-count");

const editTab = document.querySelector("#edit-tab");
const previewTab = document.querySelector("#preview-tab");

const STORAGE_KEY = "markstudio-documents-v1";
const THEME_KEY = "markstudio-theme";

let saveTimer;
let documents = [];
let activeId = null;

const starterText = `# Welcome to MarkStudio

Your personal Markdown writing workspace.

## JavaScript Notes

Here are some concepts to revise

- Variables and data types
- Functions and closures
- Promises and async/await

## Formatting

Write **bold text** or *italic text*.

Use inline code like \`console.log()\`.

> Keep learning and keep building.

## Example

\`\`\`js
const message = "Hello GSoC";
console.log(message);
\`\`\`

Start editing to see the live preview!
`;

// Generate a document ID

function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 10);
}

// Load documents

function loadDocuments() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    if (Array.isArray(saved)) {
      documents = saved.filter(doc =>
        doc &&
        typeof doc.id === "string" &&
        typeof doc.title === "string" &&
        typeof doc.content === "string"
      );
    }
  } catch {
    documents = [];
  }

  if (documents.length === 0) {
    documents.push({
      id: createId(),
      title: "JavaScript Notes",
      content: starterText
    });
  }

  activeId = documents[0].id;
}

// Current document

function getActiveDocument() {
  return documents.find(doc => doc.id === activeId);
}

// Save documents

function saveDocuments() {
  clearTimeout(saveTimer);

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(documents)
    );

    saveStatus.textContent = "● Saved locally";
  } catch {
    saveStatus.textContent = "Unable to save locally";
  }
}

// Update current document

function updateDocument() {
  const doc = getActiveDocument();

  if (!doc) return;

  doc.title = titleInput.value;
  doc.content = editor.value;

  saveStatus.textContent = "● Saving...";

  clearTimeout(saveTimer);

  saveTimer = setTimeout(saveDocuments, 400);

  renderDocumentList();
}

// Render sidebar

function renderDocumentList() {
  documentList.replaceChildren();

  documents.forEach(doc => {
    const item = document.createElement("div");

    item.className = "doc-item";

    if (doc.id === activeId) {
      item.classList.add("active");
    }

    const selectBtn = document.createElement("button");

    selectBtn.type = "button";
    selectBtn.className = "doc-select";

    selectBtn.textContent =
      "▤  " + (doc.title.trim() || "Untitled");

    selectBtn.addEventListener("click", () => {
      openDocument(doc.id);
    });

    const deleteBtn = document.createElement("button");

    deleteBtn.type = "button";
    deleteBtn.className = "doc-delete";
    deleteBtn.textContent = "×";

    deleteBtn.setAttribute(
      "aria-label",
      "Delete " + (doc.title || "Untitled")
    );

    deleteBtn.addEventListener("click", () => {
      deleteDocument(doc.id);
    });

    item.append(selectBtn, deleteBtn);

    documentList.appendChild(item);
  });
}

// Open document

function openDocument(id) {
  const doc = documents.find(item => item.id === id);

  if (!doc) return;

  saveDocuments();

  activeId = id;

  titleInput.value = doc.title;
  editor.value = doc.content;

  renderDocumentList();
  renderPreview();
  updateCounts();
}

// New document

newDocBtn.addEventListener("click", () => {
  const doc = {
    id: createId(),
    title: "Untitled " + (documents.length + 1),
    content: ""
  };

  documents.push(doc);

  openDocument(doc.id);
  saveDocuments();

  titleInput.focus();
  titleInput.select();
});

// Delete document

function deleteDocument(id) {
  const confirmed = confirm(
    "Delete this document permanently?"
  );

  if (!confirmed) return;

  documents = documents.filter(doc => doc.id !== id);

  if (documents.length === 0) {
    documents.push({
      id: createId(),
      title: "Untitled",
      content: ""
    });
  }

  if (activeId === id) {
    activeId = documents[0].id;
  }

  openDocument(activeId);
  saveDocuments();
}

// Inline Markdown rendering

function renderInline(text, parent) {
  const pattern =
    /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^\s)]+\))/g;

  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const token = match[0];

    parent.appendChild(
      document.createTextNode(
        text.slice(lastIndex, match.index)
      )
    );

    if (token.startsWith("`")) {
      const code = document.createElement("code");

      code.textContent = token.slice(1, -1);

      parent.appendChild(code);

    } else if (token.startsWith("**")) {
      const strong = document.createElement("strong");

      strong.textContent = token.slice(2, -2);

      parent.appendChild(strong);

    } else if (token.startsWith("*")) {
      const em = document.createElement("em");

      em.textContent = token.slice(1, -1);

      parent.appendChild(em);

    } else {
      const linkMatch = token.match(
        /^\[([^\]]+)\]\(([^)]+)\)$/
      );

      if (linkMatch) {
        const label = linkMatch[1];
        const address = linkMatch[2];

        try {
          const url = new URL(address);

          if (
            url.protocol !== "https:" &&
            url.protocol !== "http:"
          ) {
            throw new Error("Unsupported link");
          }

          const link = document.createElement("a");

          link.href = url.href;
          link.textContent = label;

          link.target = "_blank";
          link.rel = "noopener noreferrer";

          parent.appendChild(link);

        } catch {
          parent.appendChild(
            document.createTextNode(token)
          );
        }
      }
    }

    lastIndex = match.index + token.length;
  }

  parent.appendChild(
    document.createTextNode(text.slice(lastIndex))
  );
}

// Markdown block parser

function renderPreview() {
  preview.replaceChildren();

  const lines = editor.value.split("\n");

  let codeBlock = null;
  let currentList = null;
  let listType = "";

  lines.forEach(line => {

    // Code fences

    if (line.trim().startsWith("```")) {
      if (codeBlock) {
        codeBlock = null;

      } else {
        const pre = document.createElement("pre");

        codeBlock = document.createElement("code");

        pre.appendChild(codeBlock);
        preview.appendChild(pre);
      }

      currentList = null;
      listType = "";

      return;
    }

    if (codeBlock) {
      codeBlock.textContent += line + "\n";

      return;
    }

    // Empty lines

    if (!line.trim()) {
      currentList = null;
      listType = "";

      return;
    }

    // Headings

    const heading = line.match(
      /^(#{1,6})\s+(.+)$/
    );

    if (heading) {
      const level = heading[1].length;

      const element = document.createElement(
        "h" + level
      );

      renderInline(heading[2], element);

      preview.appendChild(element);

      currentList = null;

      return;
    }

    // Lists

    const bullet = line.match(
      /^[-*]\s+(.+)$/
    );

    const numbered = line.match(
      /^\d+\.\s+(.+)$/
    );

    if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";

      if (!currentList || listType !== type) {
        currentList = document.createElement(type);

        listType = type;

        preview.appendChild(currentList);
      }

      const item = document.createElement("li");

      renderInline(
        (bullet || numbered)[1],
        item
      );

      currentList.appendChild(item);

      return;
    }

    currentList = null;
    listType = "";

    // Blockquotes

    if (line.startsWith("> ")) {
      const quote = document.createElement("blockquote");

      renderInline(line.slice(2), quote);

      preview.appendChild(quote);

      return;
    }

    // Horizontal line

    if (line.trim() === "---") {
      preview.appendChild(
        document.createElement("hr")
      );

      return;
    }

    // Normal paragraph

    const paragraph = document.createElement("p");

    renderInline(line, paragraph);

    preview.appendChild(paragraph);
  });

  if (!editor.value.trim()) {
    const empty = document.createElement("p");

    empty.textContent =
      "Your formatted preview will appear here.";

    preview.appendChild(empty);
  }
}

// Word, character and line count

function updateCounts() {
  const text = editor.value;

  const words = text.trim()
    ? text.trim().split(/\s+/).length
    : 0;

  wordCount.textContent = words;

  charCount.textContent = text.length;

  lineCount.textContent = text
    ? text.split("\n").length
    : 0;
}

// Live typing

editor.addEventListener("input", () => {
  renderPreview();
  updateCounts();
  updateDocument();
});

titleInput.addEventListener("input", updateDocument);

// Formatting toolbar

function insertFormatting(before, after, placeholder) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;

  const selected =
    editor.value.slice(start, end) || placeholder;

  const replacement = before + selected + after;

  editor.setRangeText(
    replacement,
    start,
    end,
    "end"
  );

  editor.focus();

  editor.setSelectionRange(
    start + before.length,
    start + before.length + selected.length
  );

  editor.dispatchEvent(new Event("input"));
}

document.querySelectorAll("[data-action]")
  .forEach(button => {

    button.addEventListener("click", () => {
      const action = button.dataset.action;

      switch (action) {

        case "bold":
          insertFormatting("**", "**", "bold text");
          break;

        case "italic":
          insertFormatting("*", "*", "italic text");
          break;

        case "heading":
          insertFormatting("\n## ", "\n", "Heading");
          break;

        case "list":
          insertFormatting("\n- ", "\n", "List item");
          break;

        case "numbered":
          insertFormatting("\n1. ", "\n", "List item");
          break;

        case "quote":
          insertFormatting("\n> ", "\n", "Quote");
          break;

        case "link":
          insertFormatting(
            "[",
            "](https://example.com)",
            "Link text"
          );
          break;

        case "code":
          insertFormatting(
            "\x60",
            "\x60",
            "code"
          );
          break;

        case "block":
          insertFormatting(
            "\n\x60\x60\x60\n",
            "\n\x60\x60\x60\n",
            "console.log('Hello');"
          );
          break;
      }
    });
  });

// Export Markdown file

exportBtn.addEventListener("click", () => {
  const title = titleInput.value.trim() || "document";

  const filename = title
    .replace(/[<>:"/\\|?*]/g, "-")
    .replace(/\s+/g, "-");

  const blob = new Blob(
    [editor.value],
    { type: "text/markdown;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename + ".md";

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
});

// Copy Markdown

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(
      editor.value
    );

    copyBtn.textContent = "Copied ✓";

  } catch {
    editor.focus();
    editor.select();

    copyBtn.textContent = "Selected — Ctrl/Cmd+C";
  }

  setTimeout(() => {
    copyBtn.textContent = "Copy";
  }, 2000);
});

// Theme switch

function applyTheme(theme) {
  const dark = theme === "dark";

  document.body.classList.toggle("dark", dark);

  themeBtn.textContent = dark
    ? "☾ Dark Mode"
    : "☀ Light Mode";
}

themeBtn.addEventListener("click", () => {
  const theme = document.body.classList.contains("dark")
    ? "light"
    : "dark";

  applyTheme(theme);

  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    saveStatus.textContent = "Theme could not be saved";
  }
});

// Focus preview

focusBtn.addEventListener("click", () => {
  const focused = studio.classList.toggle(
    "focus-mode"
  );

  focusBtn.textContent = focused
    ? "Split View"
    : "Focus Preview";
});

// Mobile tabs

function setMobileTab(tab) {
  studio.classList.toggle(
    "mobile-edit",
    tab === "edit"
  );

  studio.classList.toggle(
    "mobile-preview",
    tab === "preview"
  );

  editTab.classList.toggle(
    "selected",
    tab === "edit"
  );

  previewTab.classList.toggle(
    "selected",
    tab === "preview"
  );
}

editTab.addEventListener("click", () => {
  setMobileTab("edit");
});

previewTab.addEventListener("click", () => {
  setMobileTab("preview");
});

// Keyboard shortcuts

editor.addEventListener("keydown", event => {

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "b"
  ) {
    event.preventDefault();

    insertFormatting("**", "**", "bold text");
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "i"
  ) {
    event.preventDefault();

    insertFormatting("*", "*", "italic text");
  }
});

// Save before leaving

window.addEventListener(
  "pagehide",
  saveDocuments
);

// Initial setup

loadDocuments();

const firstDoc = getActiveDocument();

titleInput.value = firstDoc.title;
editor.value = firstDoc.content;

renderDocumentList();
renderPreview();
updateCounts();

setMobileTab("edit");

try {
  applyTheme(
    localStorage.getItem(THEME_KEY) || "light"
  );
} catch {
  applyTheme("light");
}

saveDocuments();