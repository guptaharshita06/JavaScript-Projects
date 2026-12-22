// DOM elements

const form = document.querySelector("#search-form");
const usernameInput = document.querySelector("#username");
const searchBtn = document.querySelector("#search-btn");

const message = document.querySelector("#message");
const results = document.querySelector("#results");

const repoGrid = document.querySelector("#repo-grid");
const languageFilter = document.querySelector("#language-filter");
const sortFilter = document.querySelector("#sort-filter");

const loadMoreBtn = document.querySelector("#load-more");
const themeBtn = document.querySelector("#theme-btn");

const recentContainer = document.querySelector("#recent-searches");

// Application state

let repositories = [];
let currentUsername = "";
let currentPage = 1;
let hasMore = false;
let loading = false;

const PER_PAGE = 30;

const languageColors = {
  JavaScript: "#f7df58",
  TypeScript: "#3178c6",
  Python: "#4b9cd3",
  HTML: "#e76f3c",
  CSS: "#a778d1",
  Java: "#e66c35",
  C: "#8298c6",
  "C++": "#f080ad",
  "C#": "#7cbe6c",
  Go: "#00add8",
  Rust: "#dea584",
  Ruby: "#d84545",
  PHP: "#8988bc",
  Swift: "#f28749",
  Kotlin: "#a78bfa"
};

// Text helper

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function getLanguageColor(language) {
  return languageColors[language] || "#94a3b8";
}

// Local storage helpers

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // App can continue if browser storage is unavailable.
  }
}

// Fetch GitHub data

async function fetchGitHub(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json"
    }
  });

  if (response.status === 404) {
    throw new Error("GitHub user not found.");
  }

  if (response.status === 403 || response.status === 429) {
    throw new Error(
      "GitHub request limit reached or access restricted. Try again later."
    );
  }

  if (!response.ok) {
    throw new Error("GitHub data could not be loaded.");
  }

  return await response.json();
}

// Get public profile

async function getProfile(username) {
  const url =
    `https://api.github.com/users/${encodeURIComponent(username)}`;

  return await fetchGitHub(url);
}

// Get repository page

async function getRepos(username, page) {
  const url = new URL(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos`
  );

  url.searchParams.set("per_page", PER_PAGE);
  url.searchParams.set("page", page);
  url.searchParams.set("sort", "updated");
  url.searchParams.set("direction", "desc");

  return await fetchGitHub(url);
}

// Loading state

function setLoading(value) {
  loading = value;

  searchBtn.disabled = value;
  usernameInput.disabled = value;

  loadMoreBtn.disabled = value;

  searchBtn.textContent = value
    ? "Loading..."
    : "Search Developer →";
}

// Display profile

function renderProfile(profile) {
  const avatar = document.querySelector("#avatar");

  avatar.src = profile.avatar_url;

  setText(
    "#display-name",
    profile.name || profile.login
  );

  setText("#handle", "@" + profile.login);

  setText(
    "#bio",
    profile.bio || "No bio available."
  );

  setText(
    "#location",
    profile.location
      ? "📍 " + profile.location
      : ""
  );

  setText("#repo-count", profile.public_repos);
  setText("#followers", profile.followers);
  setText("#following", profile.following);

  document.querySelector("#profile-link").href =
    profile.html_url;
}

// Recent searches

function saveRecent(username) {
  let recent = readStorage("devscope-recent", []);

  if (!Array.isArray(recent)) {
    recent = [];
  }

  recent = recent.filter(name =>
    typeof name === "string" &&
    name.toLowerCase() !== username.toLowerCase()
  );

  recent.unshift(username);

  writeStorage("devscope-recent", recent.slice(0, 5));

  renderRecent();
}

function renderRecent() {
  const recent = readStorage("devscope-recent", []);

  recentContainer.replaceChildren();

  if (!Array.isArray(recent)) return;

  recent.slice(0, 5).forEach(name => {
    if (typeof name !== "string") return;

    const button = document.createElement("button");

    button.type = "button";
    button.className = "recent-btn";

    button.textContent = "@" + name;

    button.addEventListener("click", () => {
      if (loading) return;

      usernameInput.value = name;
      searchDeveloper(name);
    });

    recentContainer.appendChild(button);
  });
}

// Update language dropdown

function updateLanguageFilter() {
  const selected = languageFilter.value;

  const languages = [
    ...new Set(
      repositories
        .map(repo => repo.language)
        .filter(Boolean)
    )
  ].sort();

  languageFilter.replaceChildren();

  const allOption = document.createElement("option");

  allOption.value = "all";
  allOption.textContent = "All Languages";

  languageFilter.appendChild(allOption);

  languages.forEach(language => {
    const option = document.createElement("option");

    option.value = language;
    option.textContent = language;

    languageFilter.appendChild(option);
  });

  if (languages.includes(selected)) {
    languageFilter.value = selected;
  }
}

// Language chart

function renderLanguageChart() {
  const chart = document.querySelector("#language-chart");

  chart.replaceChildren();

  const counts = {};

  repositories.forEach(repo => {
    if (!repo.language) return;

    counts[repo.language] =
      (counts[repo.language] || 0) + 1;
  });

  const entries = Object.entries(counts)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce(
    (sum, entry) => sum + entry[1],
    0
  );

  if (total === 0) {
    chart.textContent = "No language data available.";
    return;
  }

  entries.slice(0, 6).forEach(([language, count]) => {

    const percentage = Math.round(
      (count / total) * 100
    );

    const row = document.createElement("div");
    row.className = "language-row";

    const label = document.createElement("div");
    label.className = "language-label";

    const name = document.createElement("span");
    name.className = "language-name";

    const dot = document.createElement("span");
    dot.className = "language-dot";
    dot.style.background = getLanguageColor(language);

    const text = document.createElement("span");
    text.textContent = language;

    name.append(dot, text);

    const percent = document.createElement("strong");
    percent.textContent = percentage + "%";

    label.append(name, percent);

    const track = document.createElement("div");
    track.className = "language-track";

    const fill = document.createElement("div");
    fill.className = "language-fill";

    fill.style.width = percentage + "%";
    fill.style.background = getLanguageColor(language);

    track.appendChild(fill);

    row.append(label, track);

    chart.appendChild(row);

  });
}

// Filter and sort repositories

function getVisibleRepos() {
  let filtered = [...repositories];

  const language = languageFilter.value;

  if (language !== "all") {
    filtered = filtered.filter(
      repo => repo.language === language
    );
  }

  const sort = sortFilter.value;

  if (sort === "stars") {

    filtered.sort(
      (a, b) =>
        b.stargazers_count - a.stargazers_count
    );

  } else if (sort === "name") {

    filtered.sort(
      (a, b) => a.name.localeCompare(b.name)
    );

  } else {

    filtered.sort(
      (a, b) =>
        b.updated_at.localeCompare(a.updated_at)
    );

  }

  return filtered;
}

// Create repository card

function createRepoCard(repo) {
  const card = document.createElement("article");
  card.className = "repo-card";

  const title = document.createElement("div");
  title.className = "repo-title";

  const icon = document.createElement("span");
  icon.className = "repo-icon";
  icon.textContent = "▣";

  const link = document.createElement("a");

  link.textContent = repo.name;
  link.href = repo.html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  title.append(icon, link);

  const description = document.createElement("p");

  description.className = "repo-description";

  description.textContent =
    repo.description || "No description provided.";

  const meta = document.createElement("div");
  meta.className = "repo-meta";

  // Language

  if (repo.language) {

    const language = document.createElement("span");
    language.className = "repo-language";

    const dot = document.createElement("span");

    dot.className = "language-dot";
    dot.style.background = getLanguageColor(repo.language);

    const name = document.createElement("span");
    name.textContent = repo.language;

    language.append(dot, name);

    meta.appendChild(language);

  }

  // Stars

  const stars = document.createElement("span");

  stars.className = "star-count";

  stars.textContent =
    "★ " + repo.stargazers_count;

  // Forks

  const forks = document.createElement("span");

  forks.textContent =
    "⑂ " + repo.forks_count;

  meta.append(stars, forks);

  card.append(title, description, meta);

  return card;
}

// Display repositories

function renderRepos() {
  repoGrid.replaceChildren();

  const visible = getVisibleRepos();

  setText(
    "#repo-count-label",
    `${visible.length} matching repositories · ${repositories.length} loaded`
  );

  if (visible.length === 0) {

    const empty = document.createElement("p");

    empty.className = "muted";

    empty.textContent =
      "No repositories match this filter.";

    repoGrid.appendChild(empty);

  } else {

    visible.forEach(repo => {

      const card = createRepoCard(repo);

      repoGrid.appendChild(card);

    });

  }

  loadMoreBtn.hidden = !hasMore;
}

// Search developer

async function searchDeveloper(username) {
  if (loading) return;

  const cleanName = username.trim();

  if (!cleanName) {
    message.textContent = "Enter a GitHub username.";
    return;
  }

  setLoading(true);

  message.textContent = "Fetching developer profile...";

  results.hidden = true;

  try {

    // Parallel requests

    const [profile, repos] = await Promise.all([

      getProfile(cleanName),

      getRepos(cleanName, 1)

    ]);

    currentUsername = profile.login;
    currentPage = 1;

    repositories = repos;

    hasMore =
      repos.length === PER_PAGE &&
      repos.length < profile.public_repos;

    languageFilter.value = "all";
    sortFilter.value = "updated";

    renderProfile(profile);

    updateLanguageFilter();

    languageFilter.value = "all";

    renderLanguageChart();

    renderRepos();

    saveRecent(profile.login);

    results.hidden = false;

    message.textContent = "";

  } catch (error) {

    message.textContent =
      error.message || "Something went wrong.";

  } finally {

    setLoading(false);

  }
}

// Search form event

form.addEventListener("submit", event => {

  event.preventDefault();

  searchDeveloper(usernameInput.value);

});

// Language filter event

languageFilter.addEventListener(
  "change",
  renderRepos
);

// Sorting event

sortFilter.addEventListener(
  "change",
  renderRepos
);

// Load more repositories

loadMoreBtn.addEventListener("click", async () => {

  if (loading || !currentUsername || !hasMore) {
    return;
  }

  setLoading(true);

  loadMoreBtn.textContent = "Loading...";

  message.textContent = "Loading more repositories...";

  try {

    const nextPage = currentPage + 1;

    const newRepos = await getRepos(
      currentUsername,
      nextPage
    );

    repositories.push(...newRepos);

    currentPage = nextPage;

    hasMore = newRepos.length === PER_PAGE;

    updateLanguageFilter();

    renderLanguageChart();

    renderRepos();

    message.textContent = "";

  } catch (error) {

    message.textContent =
      error.message || "Unable to load more repositories.";

  } finally {

    setLoading(false);

    loadMoreBtn.textContent =
      "Load More Repositories";

  }

});

// Theme switch

function applyTheme(theme) {
  const light = theme === "light";

  document.body.classList.toggle(
    "light",
    light
  );

  themeBtn.textContent = light
    ? "☾"
    : "☀";
}

themeBtn.addEventListener("click", () => {

  const theme =
    document.body.classList.contains("light")
      ? "dark"
      : "light";

  applyTheme(theme);

  writeStorage("devscope-theme", theme);

});

// Initial setup

const savedTheme = readStorage(
  "devscope-theme",
  "dark"
);

applyTheme(savedTheme);

renderRecent();