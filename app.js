
"use strict";

// ==========================================
// PROJECT: REBIRTH — CORE SYSTEM
// ==========================================

const KEY = "rebirth_v1";

const defaults = [
  ["CAT preparation (focused study)", "intelligence", 40],
  ["Read / VARC practice for 20 minutes", "intelligence", 15],
  ["Mental maths or reasoning for 10 minutes", "intelligence", 10],
  ["Workout or planned active recovery", "physique", 20],
  ["Skincare: cleanse, moisturise, sunscreen", "appearance", 10],
  ["Practise speaking / communication for 10 minutes", "charisma", 15],
  ["Complete tomorrow's plan; avoid time-wasting scrolling", "discipline", 15],
  ["Sleep on time (aim for 7–9 hours)", "discipline", 15]
];

const categories = {
  intelligence: { name: "INTELLIGENCE", icon: "🧠" },
  physique: { name: "PHYSIQUE", icon: "⚔️" },
  appearance: { name: "APPEARANCE", icon: "✨" },
  charisma: { name: "CHARISMA", icon: "👑" },
  discipline: { name: "DISCIPLINE", icon: "🔥" }
};

const quotes = [
  "Discipline is choosing what you want most over what you want now.",
  "Your future is built by what you do today.",
  "Small progress every day creates extraordinary results.",
  "Become someone your future self will be proud of.",
  "Consistency beats temporary motivation.",
  "The strongest version of you is built in silence.",
  "Don't wish for an easier journey. Build a stronger character.",
  "Every completed mission is a vote for the person you want to become.",
  "Your competition is the person you were yesterday.",
  "Greatness is earned through ordinary actions repeated daily.",
  "Focus on progress, not applause.",
  "A disciplined mind creates an exceptional life.",
  "You don't need to feel ready. You need to begin.",
  "Make your habits reflect your ambitions.",
  "One day or day one. You decide."
];

const achievements = [
  { id: "first", name: "First Step", desc: "Complete your first mission.", test: s => s.totalCompletions >= 1 },
  { id: "ten", name: "Getting Serious", desc: "Complete 10 missions.", test: s => s.totalCompletions >= 10 },
  { id: "fifty", name: "Mission Machine", desc: "Complete 50 missions.", test: s => s.totalCompletions >= 50 },
  { id: "hundred", name: "Centurion", desc: "Complete 100 missions.", test: s => s.totalCompletions >= 100 },
  { id: "streak3", name: "Consistency", desc: "Maintain a 3-day streak.", test: s => s.streak >= 3 },
  { id: "streak7", name: "Unbreakable", desc: "Maintain a 7-day streak.", test: s => s.streak >= 7 },
  { id: "xp1000", name: "Rising Legend", desc: "Earn 1,000 total XP.", test: s => s.total >= 1000 }
];

// ==========================================
// DATA MANAGEMENT
// ==========================================

function freshData() {
  return {
    quests: defaults.map((q, i) => ({
      id: i + 1,
      text: q[0],
      cat: q[1],
      xp: q[2]
    })),
    logs: {},
    total: 0,
    achievements: []
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));

    if (!saved || !Array.isArray(saved.quests) || !saved.logs) {
      return freshData();
    }

    const d = {
      ...freshData(),
      ...saved,
      quests: saved.quests,
      logs: saved.logs
    };

    if (!Number.isFinite(d.total)) d.total = 0;
    if (!Array.isArray(d.achievements)) d.achievements = [];

    // Migrate old completion records safely.
    for (const day of Object.keys(d.logs)) {
      const log = d.logs[day];

      if (!log || typeof log !== "object") {
        d.logs[day] = {};
        continue;
      }

      for (const id of Object.keys(log)) {
        if (log[id] === true) {
          const q = d.quests.find(
            x => String(x.id) === String(id)
          );

          log[id] = {
            xp: q ? Number(q.xp) || 0 : 0,
            cat: q && categories[q.cat] ? q.cat : "discipline"
          };
        }
      }
    }

    return d;

  } catch (error) {
    console.error("Could not load saved data:", error);
    return freshData();
  }
}

let data = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error("Could not save progress:", error);
    alert("Unable to save. Please export your backup and check device storage.");
    return false;
  }
}

// ==========================================
// GENERAL HELPERS
// ==========================================

function get(id) {
  return document.getElementById(id);
}

function dateKey(d = new Date()) {
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

function todayLog() {
  const key = dateKey();

  if (!data.logs[key]) data.logs[key] = {};

  return data.logs[key];
}

function completed(entry) {
  return !!entry;
}

function entryXP(entry) {
  return entry && typeof entry === "object"
    ? Math.max(0, Number(entry.xp) || 0)
    : 0;
}

function entryCat(entry) {
  return entry && typeof entry === "object"
    ? entry.cat
    : null;
}

function levelFromXP(xp) {
  return Math.floor(Math.max(0, xp) / 100) + 1;
}

function rankFromLevel(level) {
  if (level >= 50) return "IMMORTAL";
  if (level >= 35) return "MYTHIC";
  if (level >= 25) return "LEGEND";
  if (level >= 15) return "ELITE";
  if (level >= 10) return "MASTER";
  if (level >= 5) return "VETERAN";
  if (level >= 3) return "WARRIOR";
  return "ROOKIE";
}

// ==========================================
// XP CALCULATIONS
// ==========================================

function allStats() {
  const stats = {};
  Object.keys(categories).forEach(k => stats[k] = 0);

  let completions = 0;

  for (const log of Object.values(data.logs)) {
    for (const entry of Object.values(log)) {
      if (!completed(entry)) continue;

      completions++;

      const cat = entryCat(entry);

      if (cat && stats[cat] !== undefined) {
        stats[cat] += entryXP(entry);
      }
    }
  }

  return { stats, completions };
}

function dailyXP() {
  return Object.values(todayLog()).reduce(
    (sum, entry) => sum + entryXP(entry), 0
  );
}

function weeklyXP() {
  let sum = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);

    const log = data.logs[dateKey(d)] || {};

    sum += Object.values(log).reduce(
      (n, entry) => n + entryXP(entry), 0
    );
  }

  return sum;
}

function streakCount() {
  let streak = 0;

  for (let i = 0; i < 365; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);

    const log = data.logs[dateKey(d)];

    if (log && Object.values(log).some(completed)) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

function dailyQuote() {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const today = new Date();
  const day = Math.floor((today - start) / 86400000);

  return quotes[day % quotes.length];
}

// ==========================================
// PLAYER PROFILE AND ATTRIBUTES
// ==========================================

function renderProfile(stats, streak, completions) {
  const lvl = levelFromXP(data.total);
  const progress = data.total % 100;

  const values = {
    "rb-level": lvl,
    "rb-rank": rankFromLevel(lvl),
    "rb-levelxp": progress + " / 100 XP",
    "rb-total": data.total,
    "rb-today": dailyXP(),
    "rb-week": weeklyXP()
  };

  Object.entries(values).forEach(([id, value]) => {
    const el = get(id);
    if (el) el.textContent = value;
  });

  const bar = get("rb-levelbar");
  if (bar) bar.style.width = progress + "%";

  renderAttributes(stats);
  renderAchievements(streak, completions);
}

function renderAttributes(stats) {
  const grid = get("rb-attribute-grid");
  if (!grid) return;

  grid.innerHTML = "";

  Object.entries(categories).forEach(([key, info]) => {
    const xp = stats[key] || 0;
    const lvl = levelFromXP(xp);
    const progress = xp % 100;

    const card = document.createElement("div");
    card.className = "rb-stat";

    const icon = document.createElement("div");
    icon.className = "rb-stat-icon";
    icon.textContent = info.icon;

    const name = document.createElement("div");
    name.className = "rb-stat-name";
    name.textContent = info.name;

    const level = document.createElement("div");
    level.className = "rb-stat-xp";
    level.textContent = "LVL " + lvl;

    const detail = document.createElement("div");
    detail.className = "rb-small";
    detail.textContent = xp + " XP · " + progress + "/100 TO NEXT";

    const track = document.createElement("div");
    track.className = "rb-track";
    track.style.marginTop = "8px";

    const fill = document.createElement("span");
    fill.style.width = progress + "%";

    track.appendChild(fill);
    card.append(icon, name, level, detail, track);
    grid.appendChild(card);
  });
}

// ==========================================
// ACHIEVEMENTS
// ==========================================

function renderAchievements(streak, completions) {
  const list = get("rb-achievement-list");
  if (!list) return;

  list.innerHTML = "";

  const state = {
    total: data.total,
    streak,
    totalCompletions: completions
  };

  achievements.forEach(a => {
    const unlocked = a.test(state);

    if (unlocked && !data.achievements.includes(a.id)) {
      data.achievements.push(a.id);
      save();
    }

    const item = document.createElement("div");

    item.className =
      "rb-achievement" + (unlocked ? "" : " locked");

    item.textContent =
      (unlocked ? "🏆 " : "🔒 ") +
      a.name + " — " + a.desc;

    list.appendChild(item);
  });
}

// ==========================================
// MISSION MANAGEMENT
// ==========================================

function editQuest(id) {
  const q = data.quests.find(
    x => String(x.id) === String(id)
  );

  if (!q) return;

  const text = prompt("Mission name:", q.text);

  if (text === null || !text.trim()) return;

  const xpInput = prompt("XP reward (1–500):", q.xp);

  if (xpInput === null) return;

  const xp = Number(xpInput);

  if (!Number.isInteger(xp) || xp < 1 || xp > 500) {
    alert("Enter a whole number between 1 and 500.");
    return;
  }

  const catInput = prompt(
    "Category: intelligence, physique, appearance, charisma, discipline",
    q.cat
  );

  if (catInput === null) return;

  const cat = catInput.trim().toLowerCase();

  if (!categories[cat]) {
    alert("Invalid category.");
    return;
  }

  q.text = text.trim();
  q.xp = xp;
  q.cat = cat;

  save();
  render();
}

function addQuest() {
  const input = get("newquest");
  const category = get("category");

  if (!input || !category) return;

  const text = input.value.trim();

  if (!text) {
    alert("Enter a mission name first.");
    input.focus();
    return;
  }

  const xpInput = prompt(
    "How much XP should this mission reward?",
    "10"
  );

  if (xpInput === null) return;

  const xp = Number(xpInput);

  if (!Number.isInteger(xp) || xp < 1 || xp > 500) {
    alert("Enter a whole number between 1 and 500.");
    return;
  }

  const cat = category.value;

  if (!categories[cat]) {
    alert("Please select a valid category.");
    return;
  }

  data.quests.push({
    id: Date.now(),
    text,
    cat,
    xp
  });

  input.value = "";

  save();
  render();
}

// ==========================================
// DRAG AND DROP
// ==========================================

function saveOrder() {
  const list = get("quests");
  if (!list) return;

  const ids = [...list.querySelectorAll(".quest")]
    .map(el => el.dataset.id);

  data.quests.sort((a, b) =>
    ids.indexOf(String(a.id)) -
    ids.indexOf(String(b.id))
  );

  save();
}

function setupDragging(list) {
  let dragged = null;
  let startY = 0;
  let active = false;

  list.querySelectorAll(".quest").forEach(item => {

    // Desktop drag
    item.addEventListener("dragstart", e => {
      dragged = item;
      item.classList.add("rb-dragging");
      e.dataTransfer.effectAllowed = "move";
    });

    item.addEventListener("dragover", e => {
      e.preventDefault();

      if (!dragged || dragged === item) return;

      const rect = item.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;

      list.insertBefore(
        dragged,
        after ? item.nextSibling : item
      );
    });

    item.addEventListener("dragend", () => {
      if (dragged) {
        dragged.classList.remove("rb-dragging");
      }

      dragged = null;
      saveOrder();
    });

    // Touch drag using the handle
    const handle = item.querySelector(".rb-handle");
    if (!handle) return;

    handle.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse") return;

      dragged = item;
      startY = e.clientY;
      active = false;

      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    handle.addEventListener("pointermove", e => {
      if (dragged !== item) return;

      if (Math.abs(e.clientY - startY) > 8) {
        active = true;
      }

      if (!active) return;

      const target = document.elementFromPoint(
        e.clientX,
        e.clientY
      );

      const over = target && target.closest(".quest");

      if (!over || over === dragged || over.parentElement !== list) {
        return;
      }

      const rect = over.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;

      list.insertBefore(
        dragged,
        after ? over.nextSibling : over
      );
    });

    const finish = () => {
      if (dragged === item) {
        dragged = null;
        active = false;
        saveOrder();
      }
    };

    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel", finish);
  });
}

// ==========================================
// MAIN RENDER FUNCTION
// ==========================================

function render() {
  const quote = get("rb-quote");

  if (quote) {
    quote.textContent = "❝ " + dailyQuote() + " ❞";
  }

  const log = todayLog();

  const done = data.quests.filter(
    q => completed(log[q.id])
  ).length;

  const stats = allStats();
  const streak = streakCount();

  const today = get("today");
  if (today) {
    today.textContent = new Date().toLocaleDateString(
      undefined,
      {
        weekday: "long",
        day: "numeric",
        month: "long"
      }
    );
  }

  const score = get("score");
  if (score) score.textContent = done + "/" + data.quests.length;

  const doneEl = get("done");
  if (doneEl) doneEl.textContent = done;

  const streakEl = get("streak");
  if (streakEl) streakEl.textContent = streak + " days";

  const activeDays = Object.values(data.logs).filter(
    l => Object.values(l).some(completed)
  ).length;

  const days = get("days");
  if (days) days.textContent = activeDays;

  renderProfile(stats.stats, streak, stats.completions);

  // Render missions
  const list = get("quests");
  if (!list) return;

  list.innerHTML = "";

  data.quests.forEach(q => {
    const entry = log[q.id];
    const isDone = completed(entry);

    const label = document.createElement("label");
    label.className = "quest";
    label.dataset.id = q.id;
    label.draggable = true;

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = isDone;

    cb.addEventListener("change", () => {
      const currentLog = todayLog();

      if (cb.checked) {
        currentLog[q.id] = {
          xp: Number(q.xp),
          cat: q.cat
        };

        data.total += Number(q.xp);

      } else {
        const oldEntry = currentLog[q.id];

        data.total = Math.max(
          0,
          data.total - entryXP(oldEntry)
        );

        delete currentLog[q.id];
      }

      save();
      render();
    });

    const wrap = document.createElement("div");
    wrap.className = "qtext" + (isDone ? " done" : "");
    wrap.textContent = q.text;

    const meta = document.createElement("div");
    meta.className = "qmeta";
    meta.textContent =
      q.cat.toUpperCase() + " · " + q.xp + " XP";

    wrap.appendChild(meta);

    const tools = document.createElement("div");
    tools.className = "rb-tools";

    const handle = document.createElement("span");
    handle.className = "rb-handle";
    handle.textContent = "⠿";
    handle.title = "Drag to reorder";

    const edit = document.createElement("button");
    edit.className = "rb-edit";
    edit.type = "button";
    edit.textContent = "Edit";

    edit.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();
      editQuest(q.id);
    });

    const del = document.createElement("button");
    del.className = "delete";
    del.type = "button";
    del.textContent = "×";
    del.title = "Remove mission";

    del.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();

      if (confirm(
        "Remove this mission? Past XP will remain in your records."
      )) {
        data.quests = data.quests.filter(
          x => String(x.id) !== String(q.id)
        );

        save();
        render();
      }
    });

    tools.append(handle, edit, del);
    label.append(cb, wrap, tools);
    list.appendChild(label);
  });

  setupDragging(list);

  // Weekly activity
  const week = get("week");

  if (week) {
    week.innerHTML = "";

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);

      const dayLog = data.logs[dateKey(d)] || {};

      const n = Object.values(dayLog).filter(
        completed
      ).length;

      const el = document.createElement("div");
      el.className = "day";

      el.textContent = d.toLocaleDateString(
        undefined,
        { weekday: "short" }
      );

      const b = document.createElement("b");
      b.textContent = n;

      el.appendChild(b);
      week.appendChild(el);
    }
  }
}

// ==========================================
// BACKUP AND RESTORE
// ==========================================

function exportBackup() {
  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "project-rebirth-backup.json";
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);

      if (
        !Array.isArray(imported.quests) ||
        !imported.logs ||
        typeof imported.logs !== "object"
      ) {
        throw new Error("Invalid backup");
      }

      if (!confirm(
        "Import this backup? Your current progress will be replaced."
      )) {
        event.target.value = "";
        return;
      }

      data = {
        ...freshData(),
        ...imported,
        achievements: Array.isArray(imported.achievements)
          ? imported.achievements
          : []
      };

      save();
      render();

      alert("Backup imported successfully.");

    } catch (error) {
      alert("That backup file is not valid.");
    }

    event.target.value = "";
  };

  reader.readAsText(file);
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function initialize() {

  const add = get("add");
  if (add) {
    add.addEventListener("click", addQuest);
  }

  const input = get("newquest");
  if (input) {
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") addQuest();
    });
  }

  const reset = get("reset");
  if (reset) {
    reset.addEventListener("click", () => {
      if (confirm(
        "Restore the suggested missions? Your past progress remains."
      )) {
        data.quests = defaults.map((q, i) => ({
          id: Date.now() + i,
          text: q[0],
          cat: q[1],
          xp: q[2]
        }));

        save();
        render();
      }
    });
  }

  const exportButton = get("export");
  if (exportButton) {
    exportButton.addEventListener("click", exportBackup);
  }

  const importInput = get("import");
  if (importInput) {
    importInput.addEventListener("change", importBackup);
  }

  // Register service worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => {
        console.error("Service Worker registration failed:", error);
      });
  }

  render();
}

// Start after the document is ready.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize);
} else {
  initialize();
}
