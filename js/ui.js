// DOM rendering + charts (classic script, exposes global UI)
const UI = (() => {
// DOM rendering functions (return HTML strings) + chart drawing
const CATS = ["Work", "Study", "Personal", "Health", "Finance", "Other"];
const PRI = ["High", "Medium", "Low"];
const PW = { High: 0, Medium: 1, Low: 2 };
let MEM = [];
const setMembers = m => { MEM = m; };
const mem = id => MEM.find(m => m.id === id) || { name: "?", color: "#94a3b8" };
const avatar = (m, s = 26) => `<span class="av" style="background:${m.color};width:${s}px;height:${s}px;font-size:${Math.round(s * 0.45)}px" title="${esc(m.name)}">${esc(m.name.charAt(0).toUpperCase())}</span>`;
const PATHS = {
  home: "M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z", list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  chart: "M3 3v18h18M7 15l4-5 3 3 5-7", gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2 1-2 3-2-1-2 1-1 2h-4l-1-2-2-1-2 1-2-3 2-1-2-1 2-3 2 1 2-1 1-2h4l1 2 2 1 2-1 2 3z",
  plus: "M12 5v14M5 12h14", check: "M5 12l5 5 9-10", trash: "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14", edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", alert: "M12 9v4m0 4h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5", bolt: "M13 2L4 14h7l-1 8 9-12h-7z", inbox: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5",
  trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8"
};
const icon = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ds = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const today = () => ds(new Date());
const fmt = d => d ? new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "No date";
const isOver = t => !t.done && t.due && t.due < today();
const lastDays = n => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; });
const dayLabel = d => d.toLocaleDateString(undefined, { weekday: "short" });

function stats(tasks) {
  const done = tasks.filter(t => t.done).length, overdue = tasks.filter(isOver).length;
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const score = tasks.length ? Math.max(0, Math.round(pct * 0.7 + (1 - overdue / tasks.length) * 30)) : 0;
  return { total: tasks.length, done, pending: tasks.length - done, overdue, pct, score };
}
function filtered(tasks, f) {
  return tasks.filter(t => (f.st === "all" || (f.st === "done") === t.done) && (f.cat === "All" || t.category === f.cat) && (!f.who || f.who === "all" || t.assignee === f.who) &&
    (t.title + " " + t.note).toLowerCase().includes(f.q.toLowerCase()))
    .sort((a, b) => f.so === "priority"
      ? PW[a.priority] - PW[b.priority] || (a.due || "9").localeCompare(b.due || "9")
      : (a.due || "9").localeCompare(b.due || "9") || PW[a.priority] - PW[b.priority]);
}
function taskRow(t, editable) {
  return `<div class="row ${t.done ? "done" : ""}">
    <button class="chk ${t.done ? "on" : ""}" data-act="toggle" data-id="${t.id}" aria-label="Toggle complete">${t.done ? icon("check", 14) : ""}</button>
    <div class="t"><b>${esc(t.title)}</b><small>${t.note ? esc(t.note) + " · " : ""}<span class="${isOver(t) ? "late" : ""}">${fmt(t.due)}${isOver(t) ? " · overdue" : ""}</span></small></div>
    ${MEM.length > 1 ? avatar(mem(t.assignee), 24) : ""}<span class="tag cat">${esc(t.category)}</span><span class="tag ${t.priority}">${t.priority}</span>
    ${editable ? `<button class="ib" data-act="edit" data-id="${t.id}" aria-label="Edit task">${icon("edit", 18)}</button><button class="ib" data-act="del" data-id="${t.id}" aria-label="Delete task">${icon("trash", 18)}</button>` : ""}</div>`;
}
const empty = (msg, ic = "inbox") => `<div class="empty">${icon(ic, 44)}<div>${msg}</div></div>`;

function listHTML(tasks, f) {
  const l = filtered(tasks, f);
  return l.length ? l.map(t => taskRow(t, true)).join("") : empty(tasks.length ? "No tasks match your filters" : "Nothing here yet — add your first task");
}
function home({ tasks, act, user, scope }) {
  const s = stats(tasks), t0 = today(), hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const pri = tasks.filter(t => !t.done && (t.due === t0 || t.priority === "High")).sort((a, b) => PW[a.priority] - PW[b.priority]).slice(0, 5);
  const up = tasks.filter(t => !t.done && t.due > t0).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  const doneToday = tasks.filter(t => t.doneAt && ds(t.doneAt) === t0).length;
  const cards = [["list", "Total", "var(--pr)", s.total], ["check", "Completed", "var(--ok)", s.done], ["clock", "Pending", "var(--wa)", s.pending], ["alert", "Overdue", "var(--er)", s.overdue]];
  return `<div class="top"><div><h1>${greet}, ${esc(user.name)} 👋</h1><p class="sub">${new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${doneToday}/${user.goal} daily goal</p></div>
    <div class="topr">${scopeTabs(scope)}<button class="btn p" data-act="add">${icon("plus")}Quick Add Task</button></div></div>
  <div class="grid g4">${cards.map(([i, l, c, v]) => `<div class="card stat"><div class="ic" style="background:${c}">${icon(i)}</div><div><b>${v}</b><span>${l}</span></div></div>`).join("")}</div>
  <div class="card gap"><div class="between"><h2>Overall progress</h2><b>${s.pct}%</b></div><div class="bar"><i style="width:${s.pct}%"></i></div></div>
  <div class="grid g2 gap"><div class="card"><h2>Weekly productivity</h2><div class="cv"><canvas id="c-week"></canvas></div></div>
    <div class="card"><h2>Today’s priority tasks</h2>${pri.length ? pri.map(t => taskRow(t, false)).join("") : empty("All clear for today 🎉", "check")}</div></div>
  <div class="grid g2e gap"><div class="card"><h2>Upcoming deadlines</h2>${up.length ? up.map(t => taskRow(t, false)).join("") : empty("No upcoming deadlines", "clock")}</div>
    <div class="card"><h2>Recent activity</h2>${act.length ? act.slice(0, 6).map(a => `<div class="row"><span class="tag cat">${icon("bolt", 12)}</span><div class="t"><b class="plain">${esc(a.text)}</b><small>${new Date(a.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div></div>`).join("") : empty("No activity yet")}</div></div>`;
}
function tasks({ tasks: all, members }, f) {
  return `<div class="top"><div><h1>My Tasks</h1><p class="sub"><span id="count">${filtered(all, f).length}</span> of ${all.length} tasks shown</p></div><button class="btn p" data-act="add">${icon("plus")}New Task</button></div>
  <div class="tools"><div class="sbox"><input class="in" id="q" placeholder="Search tasks…" value="${esc(f.q)}" aria-label="Search tasks"><span>${icon("search", 18)}</span></div>
    <select class="in" data-f="cat" aria-label="Category">${["All", ...CATS].map(c => `<option ${f.cat === c ? "selected" : ""}>${c}</option>`).join("")}</select>
    ${members.length > 1 ? `<select class="in" data-f="who" aria-label="Assignee"><option value="all">All members</option>${members.map(m => `<option value="${m.id}" ${f.who === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>` : ""}<select class="in" data-f="so" aria-label="Sort"><option value="due" ${f.so === "due" ? "selected" : ""}>Sort: Deadline</option><option value="priority" ${f.so === "priority" ? "selected" : ""}>Sort: Priority</option></select>
    <div class="tabs">${[["all", "All"], ["pending", "Pending"], ["done", "Done"]].map(([k, l]) => `<button class="${f.st === k ? "on" : ""}" data-act="status" data-v="${k}">${l}</button>`).join("")}</div></div>
  <div class="card" id="list">${listHTML(all, f)}</div>`;
}
function analytics({ tasks: all, user, scope }) {
  const s = stats(all);
  const msg = s.score >= 80 ? "Outstanding focus!" : s.score >= 50 ? "Solid progress, keep going" : "Let us pick up the pace";
  const mini = [["trophy", "var(--ok)", s.pct + "%", "Completion rate"], ["check", "var(--pr)", s.done, "Tasks completed"], ["alert", "var(--er)", s.overdue, "Overdue"]];
  return `<div class="top"><div><h1>Analytics</h1><p class="sub">How ${scope === "all" ? "the team is" : "you are"} performing, ${esc(user.name)}</p></div>${scopeTabs(scope)}</div>
  <div class="grid g4"><div class="card score"><div class="ring" style="background:conic-gradient(var(--pr) ${s.score * 3.6}deg,var(--bg) 0)"><div>${s.score}</div></div><b>Productivity score</b><small class="sub">${msg}</small></div>
    ${mini.map(([i, c, v, l]) => `<div class="card stat"><div class="ic" style="background:${c}">${icon(i)}</div><div><b>${v}</b><span>${l}</span></div></div>`).join("")}</div>
  <div class="grid g2e gap"><div class="card"><h2>Weekly task completion</h2><div class="cv"><canvas id="c-comp"></canvas></div></div>
    <div class="card"><h2>Completed vs pending</h2><div class="cv"><canvas id="c-pie"></canvas></div></div>
    <div class="card"><h2>Daily activity</h2><div class="cv"><canvas id="c-act"></canvas></div></div>
    <div class="card"><h2>Category breakdown</h2><div class="cv"><canvas id="c-cat"></canvas></div></div></div>`;
}
function settings({ user, theme, members, me }) {
  return `<div class="top"><div><h1>Settings</h1><p class="sub">Your profile and preferences</p></div></div>
  <div class="card narrow"><label class="lb" for="s-name">Name</label><input class="in" id="s-name" value="${esc(user.name)}">
    <label class="lb" for="s-goal">Daily goal: <span id="s-gv">${user.goal}</span> tasks</label><input type="range" id="s-goal" min="1" max="10" value="${user.goal}" class="full">
    <label class="lb">Theme</label><div class="tabs fit">${["auto", "light", "dark"].map(x => `<button class="${theme === x ? "on" : ""}" data-act="theme" data-v="${x}">${x}</button>`).join("")}</div>
    <div class="btns"><button class="btn p" data-act="profile">Save profile</button><button class="btn d" data-act="reset">Reset all data</button><span id="saved" class="ok"></span></div></div>
  <div class="card narrow gap"><h2>Team members</h2><p class="sub">Add up to 5 people. Switch between them using the “Viewing as” bar.</p>
    ${members.map(m => `<div class="row">${avatar(m, 30)}<div class="t"><b>${esc(m.name)}${m.id === me ? " (you)" : ""}</b></div>${members.length > 1 ? `<button class="ib" data-act="rmmember" data-id="${m.id}" aria-label="Remove ${esc(m.name)}">${icon("trash", 18)}</button>` : ""}</div>`).join("")}
    ${members.length < 5 ? `<div class="btns"><input class="in grow" id="tm-name" placeholder="Teammate name" maxlength="30" aria-label="Teammate name"><button class="btn p" data-act="addmember">Add</button></div>` : ""}</div>`;
}
function welcome() {
  return `<div class="ov"><div class="md" role="dialog" aria-modal="true"><div class="logo"><i>${icon("bolt")}</i>TaskFlow Pro</div>
    <h2 class="big">Welcome! Let us set you up</h2><p class="sub">A few details to personalise your workspace.</p>
    <label class="lb" for="w-name">Your name</label><input class="in" id="w-name" placeholder="e.g. Arun" maxlength="30" autofocus>
    <label class="lb" for="w-role">I am a</label><select class="in" id="w-role"><option>Student</option><option>Professional</option><option>Freelancer</option><option>Other</option></select>
    <label class="lb" for="w-goal">Daily goal: <span id="w-gv">3</span> tasks</label><input type="range" id="w-goal" min="1" max="10" value="3" class="full">
    <label class="lb" for="w-team">Teammates (optional, comma separated)</label><input class="in" id="w-team" placeholder="e.g. Priya, Karthik" maxlength="80">
    <label class="lb chkl"><input type="checkbox" id="w-sample" checked> Add sample tasks so I can explore</label>
    <div class="err" id="w-err"></div><button class="btn p wide" data-act="start">Get started</button></div></div>`;
}
function modal(t, members, asg) {
  const v = t || { title: "", note: "", priority: "Medium", category: "Work", due: today() };
  const opt = (arr, cur) => arr.map(x => `<option ${x === cur ? "selected" : ""}>${x}</option>`).join("");
  return `<div class="ov" data-act="overlay"><div class="md" role="dialog" aria-modal="true"><h2>${t ? "Edit task" : "New task"}</h2>
    <label class="lb" for="m-title">Title</label><input class="in" id="m-title" value="${esc(v.title)}" placeholder="What needs doing?" maxlength="80" autofocus>
    <div class="err" id="m-err"></div>
    <label class="lb" for="m-note">Note (optional)</label><input class="in" id="m-note" value="${esc(v.note)}">
    <div class="two"><div><label class="lb" for="m-pri">Priority</label><select class="in" id="m-pri">${opt(PRI, v.priority)}</select></div>
    <div><label class="lb" for="m-cat">Category</label><select class="in" id="m-cat">${opt(CATS, v.category)}</select></div></div>
    ${members.length > 1 ? `<label class="lb" for="m-asg">Assign to</label><select class="in" id="m-asg">${members.map(m => `<option value="${m.id}" ${m.id === asg ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>` : ""}
    <label class="lb" for="m-due">Due date</label><input type="date" class="in" id="m-due" value="${v.due}">
    <div class="btns end"><button class="btn g" data-act="close">Cancel</button><button class="btn p" data-act="save" data-id="${t ? t.id : ""}">${t ? "Save changes" : "Add task"}</button></div></div></div>`;
}
/* ---------- Charts (Chart.js, loaded via CDN in index.html) ---------- */
const live = {};
function draw(id, type, data, opts = {}) {
  const el = document.getElementById(id); if (!el || typeof Chart === "undefined") return;
  if (live[id]) live[id].destroy();
  const mu = getComputedStyle(document.documentElement).getPropertyValue("--mu").trim() || "#888", ring = type === "doughnut";
  live[id] = new Chart(el, { type, data, options: { responsive: true, maintainAspectRatio: false, ...opts,
    plugins: { legend: { display: ring || data.datasets.length > 1, labels: { color: mu, usePointStyle: true } } },
    scales: ring ? {} : { x: { stacked: !!opts.stacked, ticks: { color: mu }, grid: { display: false } }, y: { stacked: !!opts.stacked, beginAtZero: true, ticks: { color: mu, precision: 0 }, grid: { color: "rgba(128,128,160,.15)" } } } } });
}
function charts(page, { tasks: all, members }) {
  const wk = lastDays(7), labels = wk.map(dayLabel), s = stats(all);
  const comp = wk.map(d => all.filter(t => t.doneAt && ds(t.doneAt) === ds(d)).length);
  const made = wk.map(d => all.filter(t => ds(t.created) === ds(d)).length);
  if (page === "team") {
    draw("c-team", "bar", { labels: members.map(m => m.name), datasets: [
      { label: "Completed", data: members.map(m => all.filter(t => t.assignee === m.id && t.done).length), backgroundColor: "#10b981", borderRadius: 6 },
      { label: "Pending", data: members.map(m => all.filter(t => t.assignee === m.id && !t.done).length), backgroundColor: "#f59e0b", borderRadius: 6 }] }, { stacked: true });
  }
  if (page === "home") draw("c-week", "bar", { labels, datasets: [{ label: "Completed", data: comp, backgroundColor: "#6366f1", borderRadius: 8 }] });
  if (page === "analytics") {
    draw("c-comp", "bar", { labels, datasets: [{ label: "Completed", data: comp, backgroundColor: "#10b981", borderRadius: 8 }] });
    draw("c-pie", "doughnut", { labels: ["Completed", "Pending"], datasets: [{ data: [s.done, s.pending], backgroundColor: ["#10b981", "#f59e0b"], borderWidth: 0 }] }, { cutout: "68%" });
    draw("c-act", "line", { labels, datasets: [{ label: "Created", data: made, borderColor: "#6366f1", tension: .4 }, { label: "Completed", data: comp, borderColor: "#10b981", tension: .4 }] });
    draw("c-cat", "doughnut", { labels: CATS, datasets: [{ data: CATS.map(c => all.filter(t => t.category === c).length), backgroundColor: ["#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"], borderWidth: 0 }] }, { cutout: "55%" });
  }
}

function who({ members, me }) {
  if (members.length < 2) return "";
  return `<div class="who" role="group" aria-label="Viewing as"><span>Viewing as</span>${members.map(m => `<button class="chip ${m.id === me ? "on" : ""}" data-act="who" data-id="${m.id}">${avatar(m, 22)}${esc(m.name)}</button>`).join("")}</div>`;
}
function scopeTabs(scope) {
  if (MEM.length < 2) return "";
  return `<div class="tabs"><button class="${scope !== "all" ? "on" : ""}" data-act="scope" data-v="me">My tasks</button><button class="${scope === "all" ? "on" : ""}" data-act="scope" data-v="all">Team</button></div>`;
}
function team({ tasks: all, members, me, act }) {
  const head = `<div class="top"><div><h1>Team</h1><p class="sub">${members.length} member${members.length > 1 ? "s" : ""} · track each other’s progress</p></div><button class="btn p" data-act="add">${icon("plus")}Assign Task</button></div>`;
  if (members.length < 2) return head + `<div class="card">${empty("Add teammates in Settings to track progress together", "list")}<div class="btns center"><a class="btn p" href="#settings">Go to Settings</a></div></div>`;
  const rows = members.map(m => { const ts = all.filter(t => t.assignee === m.id); return { m, s: stats(ts), next: ts.filter(t => !t.done).sort((a, b) => (a.due || "9").localeCompare(b.due || "9"))[0] }; })
    .sort((a, b) => b.s.score - a.s.score || b.s.done - a.s.done);
  const medal = ["🥇", "🥈", "🥉"];
  return head + `<div class="grid g3">${rows.map(({ m, s, next }, i) => `<div class="card">
      <div class="mhead">${avatar(m, 42)}<div class="t"><b>${esc(m.name)}${m.id === me ? ' <span class="tag cat">You</span>' : ""}</b><small>${s.total} tasks</small></div><span class="medal">${medal[i] || ""}</span></div>
      <div class="between mt"><span class="sub">Productivity score</span><b>${s.score}</b></div>
      <div class="bar"><i style="width:${s.pct}%"></i></div><div class="mini"><span>${s.pct}% done</span><span>✔ ${s.done}</span><span>⏳ ${s.pending}</span><span class="${s.overdue ? "late" : ""}">⚠ ${s.overdue}</span></div>
      <small class="sub">${next ? "Next: " + esc(next.title) + " (" + fmt(next.due) + ")" : "Nothing pending 🎉"}</small></div>`).join("")}</div>
  <div class="grid g2 gap"><div class="card"><h2>Workload by member</h2><div class="cv"><canvas id="c-team"></canvas></div></div>
    <div class="card"><h2>Team activity</h2>${act.length ? act.slice(0, 7).map(a => `<div class="row"><span class="tag cat">${icon("bolt", 12)}</span><div class="t"><b class="plain">${esc(a.text)}</b><small>${new Date(a.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div></div>`).join("") : empty("No activity yet")}</div></div>`;
}
return { CATS, PRI, icon, esc, ds, today, stats, filtered, taskRow, listHTML, home, tasks, analytics, team, settings, welcome, modal, charts, who, setMembers };
})();
