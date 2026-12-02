// Entry point: state, routing, events (team mode: 1-5 members on one device)
const { load, save, clearAll } = Store;
const ui = UI;
const COLORS = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#06b6d4"];
const PAGES = ["home", "tasks", "analytics", "team", "settings"];
const uid = () => Math.random().toString(36).slice(2, 9);

const state = { user: load("user", null), members: load("members", []), me: load("me", null), tasks: load("tasks", []), act: load("act", []), theme: load("theme", "auto") };
const filters = { q: "", st: "all", cat: "All", so: "due", who: "all", scope: "me" };
const $ = s => document.querySelector(s), view = $("#view"), overlay = $("#overlay"), whoBar = $("#who");

// Migrate data saved by the single-user version
if (state.user && !state.members.length) {
  const m = { id: uid(), name: state.user.name, color: COLORS[0] };
  state.members = [m]; state.me = m.id;
  state.tasks = state.tasks.map(t => ({ ...t, assignee: t.assignee || m.id }));
}
const persist = () => { save("user", state.user); save("members", state.members); save("me", state.me); save("tasks", state.tasks); save("act", state.act); save("theme", state.theme); };
const meMember = () => state.members.find(m => m.id === state.me) || state.members[0];
const log = text => { const m = meMember(); state.act = [{ text: `${m.name} — ${text}`, at: Date.now(), by: m.id }, ...state.act].slice(0, 40); };
const page = () => PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
const newMember = (name, i) => ({ id: uid(), name, color: COLORS[i % COLORS.length] });

function vstate(p) {
  const me = meMember(), mine = (p === "home" || p === "analytics") && filters.scope !== "all";
  return { ...state, me: me.id, scope: filters.scope, user: { ...state.user, name: me.name },
    tasks: mine ? state.tasks.filter(t => t.assignee === me.id) : state.tasks,
    act: mine ? state.act.filter(a => !a.by || a.by === me.id) : state.act };
}
function render() {
  document.documentElement.dataset.theme = state.theme === "auto" ? "" : state.theme;
  if (state.theme === "auto") document.documentElement.removeAttribute("data-theme");
  const p = page();
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === p));
  if (!state.user || !state.members.length) { overlay.innerHTML = ui.welcome(); view.innerHTML = ""; whoBar.innerHTML = ""; return; }
  ui.setMembers(state.members);
  overlay.innerHTML = "";
  const vs = vstate(p);
  whoBar.innerHTML = ui.who(vs);
  view.innerHTML = ui[p](vs, filters);
  view.classList.remove("fade"); void view.offsetWidth; view.classList.add("fade");
  ui.charts(p, vs);
  if (p === "settings") $("#s-goal").addEventListener("input", e => $("#s-gv").textContent = e.target.value);
}
function seed(members) {
  const d = o => { const x = new Date(); x.setDate(x.getDate() + o); return ui.ds(x); };
  const day = 864e5;
  const rows = [["Finish project proposal", "High", "Work", 0], ["Revise JavaScript notes", "Medium", "Study", 1], ["Morning run", "Low", "Health", 0, 1],
    ["Pay electricity bill", "High", "Finance", -1], ["Plan weekend trip", "Low", "Personal", 4], ["Submit assignment", "High", "Study", 2],
    ["Read 20 pages", "Low", "Personal", -2, 1], ["Team stand-up notes", "Medium", "Work", -3, 1], ["Design login screen", "Medium", "Work", 3], ["Write README", "Low", "Study", 5]];
  return rows.map(([title, priority, category, o, done], i) => ({ id: uid(), title, note: "", priority, category, due: d(o), done: !!done,
    assignee: members[i % members.length].id, created: Date.now() - (done ? 3 * day : 0), doneAt: done ? Date.now() - (i % 3) * day : null }));
}
function saveTask(id) {
  const title = $("#m-title").value.trim();
  if (title.length < 3 || title.length > 80) { $("#m-err").textContent = "Title must be 3 to 80 characters"; return; }
  const f = { title, note: $("#m-note").value.trim(), priority: $("#m-pri").value, category: $("#m-cat").value, due: $("#m-due").value, assignee: $("#m-asg") ? $("#m-asg").value : state.me };
  if (id) { state.tasks = state.tasks.map(t => t.id === id ? { ...t, ...f } : t); log("Edited: " + title); }
  else { state.tasks = [{ ...f, id: uid(), done: false, created: Date.now(), doneAt: null }, ...state.tasks]; log("Added: " + title); }
  overlay.innerHTML = ""; persist(); render();
}
function addMember() {
  const i = $("#tm-name"), n = i && i.value.trim();
  if (!n || state.members.length >= 5) return;
  state.members.push(newMember(n, state.members.length)); persist(); render();
}
const actions = {
  add: () => { overlay.innerHTML = ui.modal(null, state.members, page() === "tasks" && filters.who !== "all" ? filters.who : state.me); $("#m-title").focus(); },
  edit: el => { const t = state.tasks.find(x => x.id === el.dataset.id); overlay.innerHTML = ui.modal(t, state.members, t.assignee); $("#m-title").focus(); },
  close: () => overlay.innerHTML = "",
  overlay: (el, e) => { if (e.target === el) overlay.innerHTML = ""; },
  save: el => saveTask(el.dataset.id),
  toggle: el => { const t = state.tasks.find(x => x.id === el.dataset.id); t.done = !t.done; t.doneAt = t.done ? Date.now() : null; log((t.done ? "Completed: " : "Reopened: ") + t.title); persist(); render(); },
  del: el => { const t = state.tasks.find(x => x.id === el.dataset.id); if (!confirm(`Delete "${t.title}"?`)) return; state.tasks = state.tasks.filter(x => x.id !== t.id); log("Deleted: " + t.title); persist(); render(); },
  status: el => { filters.st = el.dataset.v; render(); },
  scope: el => { filters.scope = el.dataset.v; render(); },
  who: el => { state.me = el.dataset.id; persist(); render(); },
  addmember: addMember,
  rmmember: el => {
    const m = state.members.find(x => x.id === el.dataset.id); if (!m || state.members.length < 2) return;
    if (!confirm(`Remove ${m.name}? Their tasks will move to the next member.`)) return;
    state.members = state.members.filter(x => x.id !== m.id);
    const heir = state.members[0].id;
    state.tasks = state.tasks.map(t => t.assignee === m.id ? { ...t, assignee: heir } : t);
    if (state.me === m.id) state.me = heir;
    if (filters.who === m.id) filters.who = "all";
    persist(); render();
  },
  theme: el => { state.theme = el.dataset.v; persist(); render(); },
  profile: () => {
    const n = $("#s-name").value.trim(); if (!n) return;
    state.members = state.members.map(m => m.id === state.me ? { ...m, name: n } : m);
    state.user = { ...state.user, name: n, goal: +$("#s-goal").value }; persist();
    $("#saved").textContent = "Saved ✓"; setTimeout(() => { const s = $("#saved"); if (s) s.textContent = ""; }, 1800);
  },
  reset: () => { if (confirm("Delete all tasks, team and profile?")) { clearAll(); state.user = null; state.members = []; state.me = null; state.tasks = []; state.act = []; state.theme = "auto"; render(); } },
  start: () => {
    const name = $("#w-name").value.trim(); if (!name) { $("#w-err").textContent = "Please enter your name"; return; }
    const mates = $("#w-team").value.split(",").map(s => s.trim()).filter(Boolean).slice(0, 4);
    state.members = [name, ...mates].map(newMember); state.me = state.members[0].id;
    state.user = { name, role: $("#w-role").value, goal: +$("#w-goal").value };
    state.tasks = $("#w-sample").checked ? seed(state.members) : [];
    persist(); location.hash = "home"; render();
  }
};
document.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (el && actions[el.dataset.act]) actions[el.dataset.act](el, e); });
document.addEventListener("input", e => {
  if (e.target.id === "q") { filters.q = e.target.value; $("#list").innerHTML = ui.listHTML(state.tasks, filters); $("#count").textContent = ui.filtered(state.tasks, filters).length; }
  if (e.target.id === "w-goal") $("#w-gv").textContent = e.target.value;
});
document.addEventListener("change", e => { if (e.target.dataset.f) { filters[e.target.dataset.f] = e.target.value; render(); } });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") overlay.innerHTML = "";
  if (e.key === "Enter" && e.target.id === "m-title") actions.save($("[data-act=save]"));
  if (e.key === "Enter" && e.target.id === "w-name") actions.start();
  if (e.key === "Enter" && e.target.id === "tm-name") addMember();
});
window.addEventListener("hashchange", render);
render();
