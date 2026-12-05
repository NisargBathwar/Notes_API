const API = "/api";
const TOKEN_KEY = "noted_access_token";
const NAME_KEY = "noted_username";
const $ = (selector) => document.querySelector(selector);
const state = { notes: [], mode: "login", toastTimer: null, authEpoch: 0, summarySequence: 0, activeSummaryNoteId: null };

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove("visible"), 3000);
}
function openModal(id) {
  const modal = document.getElementById(id);
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  const input = modal.querySelector("input:not([type=hidden]), textarea");
  if (input) setTimeout(() => input.focus(), 70);
}
function closeModal(id) {
  const modal = document.getElementById(id);
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}
async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) throw new Error(data?.detail || data?.message || `Request failed (${response.status})`);
  return data;
}
function registrationId() {
  // The current API requires the client to send an id. Keep it in PostgreSQL's
  // signed 32-bit Integer range and away from the small demo seed ids.
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return 1000000000 + (value[0] % 1000000000);
}
function signedIn() { return Boolean(sessionStorage.getItem(TOKEN_KEY)); }
function profile() {
  const name = sessionStorage.getItem(NAME_KEY) || "Guest";
  $("#account-name").textContent = name;
  $("#pill-name").textContent = name;
  $("#avatar").textContent = name === "Guest" ? "N" : name.slice(0, 1).toUpperCase();
  $("#signout").style.visibility = signedIn() ? "visible" : "hidden";
}
function signOut(show = true) {
  state.authEpoch += 1;
  state.summarySequence += 1;
  state.activeSummaryNoteId = null;
  closeModal("summary-modal");
  closeModal("note-modal");
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(NAME_KEY);
  state.notes = [];
  render();
  profile();
  if (show) toast("Signed out.");
}
function localDate(date) {
  if (!date) return "A saved thought";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "A saved thought" : parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
function render() {
  const query = $("#search").value.trim().toLowerCase();
  const notes = [...state.notes].filter((note) => !query || `${note.title} ${note.content}`.toLowerCase().includes(query)).sort((a, b) => Number(b.id) - Number(a.id));
  $("#note-count").textContent = state.notes.length;
  $("#heading-count").textContent = state.notes.length ? `· ${state.notes.length}` : "";
  $("#empty").style.display = notes.length ? "none" : "block";
  const grid = $("#note-grid");
  grid.innerHTML = notes.map((note) => `<article class="note-card">
    <div class="note-card-top"><span class="note-mark">✳</span><div class="card-actions"><button class="icon-btn" data-edit="${Number(note.id)}" title="Edit note" aria-label="Edit ${escapeHTML(note.title)}">✎</button><button class="icon-btn" data-delete="${Number(note.id)}" title="Delete note" aria-label="Delete ${escapeHTML(note.title)}">×</button></div></div>
    <h3 class="note-title">${escapeHTML(note.title)}</h3><p class="note-preview">${escapeHTML(note.content)}</p>
    <div class="note-card-footer"><span>${escapeHTML(localDate(note.created_at))}</span><button class="summary-btn" data-summary="${Number(note.id)}"><span>✧</span> Summarize</button></div>
  </article>`).join("");
}
async function loadNotes() {
  if (!signedIn()) {
    render();
    openModal("auth-modal");
    return;
  }
  const authEpoch = state.authEpoch;
  const token = sessionStorage.getItem(TOKEN_KEY);
  try {
    const notes = await request("/notes");
    if (authEpoch !== state.authEpoch || token !== sessionStorage.getItem(TOKEN_KEY)) return;
    state.notes = Array.isArray(notes) ? notes : [];
    render();
  } catch (error) {
    if (authEpoch !== state.authEpoch || token !== sessionStorage.getItem(TOKEN_KEY)) return;
    if (error.message.includes("401")) signOut(false);
    toast(error.message || "Couldn't load your notes.");
  }
}
function setMode(mode) {
  state.mode = mode;
  $("#auth-title").textContent = mode === "login" ? "Welcome back." : "A fresh start.";
  $("#auth-copy").textContent = mode === "login" ? "Sign in to your notes." : "Create an account for your ideas.";
  $("#auth-submit").innerHTML = mode === "login" ? 'Sign in <span>→</span>' : 'Create account <span>→</span>';
  $("#password").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("#auth-error").textContent = "";
  document.querySelectorAll("[data-mode]").forEach((tab) => tab.classList.toggle("selected", tab.dataset.mode === mode));
}
async function submitAuth(event) {
  event.preventDefault();
  const username = $("#username").value.trim();
  const password = $("#password").value;
  const submit = $("#auth-submit");
  const error = $("#auth-error");
  error.textContent = "";
  submit.disabled = true;
  submit.textContent = state.mode === "login" ? "Signing in…" : "Creating account…";
  try {
    if (state.mode === "register") {
      // The current API schema requires a client-supplied id and names the plain password field hashed_password.
      await request("/notes/RegisterUser", { method: "POST", body: JSON.stringify({ id: registrationId(), username, hashed_password: password }) });
    }
    const result = await request("/notes/LoginUser", { method: "POST", body: JSON.stringify({ id: 0, username, hashed_password: password }) });
    state.authEpoch += 1;
    state.summarySequence += 1;
    sessionStorage.setItem(TOKEN_KEY, result.access_token);
    sessionStorage.setItem(NAME_KEY, username);
    closeModal("auth-modal");
    profile();
    await loadNotes();
    toast(state.mode === "register" ? "Account created. Welcome to Noted." : "Welcome back.");
  } catch (err) {
    error.textContent = err.message || "Couldn't sign in.";
  } finally {
    submit.disabled = false;
    submit.innerHTML = state.mode === "login" ? 'Sign in <span>→</span>' : 'Create account <span>→</span>';
  }
}
function openNote(note = null) {
  $("#note-form").reset();
  $("#note-error").textContent = "";
  $("#note-id").value = note?.id ?? "";
  $("#note-modal-title").textContent = note ? "Edit note" : "New note";
  $("#note-submit").innerHTML = note ? 'Save changes <span>→</span>' : 'Save note <span>→</span>';
  $("#note-title").value = note?.title || "";
  $("#note-content").value = note?.content || "";
  openModal("note-modal");
}
async function saveNote(event) {
  event.preventDefault();
  const id = $("#note-id").value;
  const note = state.notes.find((item) => Number(item.id) === Number(id));
  const body = {
    id: id ? Number(id) : 0,
    title: $("#note-title").value.trim(),
    content: $("#note-content").value.trim(),
    // The existing request schema requires this; the API replaces it with the authenticated user's id on create.
    owner_id: note?.owner_id ?? 0,
  };
  const submit = $("#note-submit");
  submit.disabled = true;
  submit.textContent = id ? "Saving…" : "Saving…";
  $("#note-error").textContent = "";
  try {
    await request(id ? `/notes/update?id=${encodeURIComponent(id)}` : "/notes/add", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    closeModal("note-modal");
    await loadNotes();
    toast(id ? "Note updated." : "Note saved.");
  } catch (error) {
    $("#note-error").textContent = error.message || "Couldn't save this note.";
  } finally {
    submit.disabled = false;
    submit.innerHTML = id ? 'Save changes <span>→</span>' : 'Save note <span>→</span>';
  }
}
async function removeNote(id) {
  const note = state.notes.find((item) => Number(item.id) === Number(id));
  if (!note || !window.confirm(`Delete “${note.title}”? This can't be undone.`)) return;
  if (Number(state.activeSummaryNoteId) === Number(id)) {
    state.summarySequence += 1;
    state.activeSummaryNoteId = null;
    closeModal("summary-modal");
  }
  try {
    await request(`/notes/delete?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadNotes();
    toast("Note deleted.");
  } catch (error) { toast(error.message || "Couldn't delete this note."); }
}
async function summarize(id) {
  const note = state.notes.find((item) => Number(item.id) === Number(id));
  if (!note) return;
  const authEpoch = state.authEpoch;
  const token = sessionStorage.getItem(TOKEN_KEY);
  const summarySequence = ++state.summarySequence;
  state.activeSummaryNoteId = Number(id);
  const button = document.querySelector(`[data-summary="${Number(id)}"]`);
  if (button) { button.disabled = true; button.innerHTML = "Thinking…"; }
  try {
    const result = await request(`/notes/${encodeURIComponent(id)}/summary`);
    if (authEpoch !== state.authEpoch || token !== sessionStorage.getItem(TOKEN_KEY) || summarySequence !== state.summarySequence) return;
    const summary = typeof result === "string" ? result : JSON.stringify(result, null, 2);
    $("#summary-note-title").textContent = note.title;
    $("#summary-content").textContent = summary || "No summary was returned.";
    openModal("summary-modal");
  } catch (error) {
    if (authEpoch !== state.authEpoch || token !== sessionStorage.getItem(TOKEN_KEY) || summarySequence !== state.summarySequence) return;
    toast(error.message || "Couldn't summarize this note.");
  } finally {
    if (authEpoch === state.authEpoch && token === sessionStorage.getItem(TOKEN_KEY) && summarySequence === state.summarySequence && button) {
      button.disabled = false;
      button.innerHTML = "<span>✧</span> Summarize";
    }
  }
}
function init() {
  $("#today").textContent = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  profile();
  setMode("login");
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => closeModal(button.dataset.close)));
  document.querySelectorAll(".backdrop").forEach((backdrop) => backdrop.addEventListener("click", (event) => { if (event.target === backdrop) closeModal(backdrop.id); }));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") document.querySelectorAll(".backdrop.open").forEach((modal) => closeModal(modal.id)); });
  document.querySelectorAll("[data-mode]").forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.mode)));
  $("#auth-form").addEventListener("submit", submitAuth);
  $("#note-form").addEventListener("submit", saveNote);
  $("#new-note").addEventListener("click", () => signedIn() ? openNote() : openModal("auth-modal"));
  $("#first-note").addEventListener("click", () => signedIn() ? openNote() : openModal("auth-modal"));
  $("#signout").addEventListener("click", () => signOut());
  $("#user-pill").addEventListener("click", () => { if (!signedIn()) openModal("auth-modal"); });
  $("#search").addEventListener("input", render);
  $("#note-grid").addEventListener("click", (event) => {
    const edit = event.target.closest("[data-edit]");
    const del = event.target.closest("[data-delete]");
    const summary = event.target.closest("[data-summary]");
    if (edit) openNote(state.notes.find((item) => Number(item.id) === Number(edit.dataset.edit)));
    if (del) removeNote(del.dataset.delete);
    if (summary) summarize(summary.dataset.summary);
  });
  loadNotes();
}
init();
