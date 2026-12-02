// localStorage helpers (classic script, works from file:// too)
const Store = (() => {
// localStorage helpers (all reads/writes are guarded)
const PREFIX = "taskflow:";
function load(key, fallback) {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v ? JSON.parse(v) : fallback;
  } catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
}
function clearAll() {
  try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
}

return { load, save, clearAll };
})();
