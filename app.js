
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

function freshData() {
  return {
    quests: defaults.map((q, i) => ({
      id: i + 1, text: q[0], cat: q[1], xp: q[2]
    })),
    logs: {},
    total: 0,
    achievements: []
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || !Array.isArray(saved.quests) || !saved.logs) return freshData();

    const d = {
      ...freshData(),
      ...saved,
      quests: saved.quests,
      logs: saved.logs
    };

    // Migrate old true/false completion records into XP snapshots.
    for (const day of Object.keys(d.logs)) {
      const log = d.logs[day];
      for (const id of Object.keys(log)) {
        if (log[id] === true) {
          const q = d.quests.find(x => String(x.id) === String(id));
          log[id] = q ? { xp: Number(q.xp) || 0, cat: q.cat } : { xp: 0, cat: "discipline" };
        }
      }
    }

    if (!Array.isArray(d.achievements)) d.achievements = [];
    if (!Number.isFinite(d.total)) d.total = 0;

    return d;
  } catch (e) {
    return freshData();
  }
}

let data = load();

function save() {
  localStorage.setItem(KEY, JSON.stringify(data));
}

function dateKey(d = new Date()) {
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

function todayLog() {
  return data.logs[dateKey()] || (data.logs[dateKey()] = {});
}

function completed(entry) {
  return !!entry;
}

function entryXP(entry) {
  return typeof entry === "object" ? Number(entry.xp) || 0 : 0;
}

function entryCat(entry) {
  return typeof entry === "object" ? entry.cat : null;
}

function levelFromXP(xp) {
  return Math.floor(Math.max(0, xp) / 100) + 1;
}

function rankFromLevel(lvl) {
  if (lvl >= 50) return "IMMORTAL";
  if (lvl >= 35) return "MYTHIC";
  if (lvl >= 25) return "LEGEND";
  if (lvl >= 15) return "ELITE";
  if (lvl >= 10) return "MASTER";
  if (lvl >= 5) return "VETERAN";
  if (lvl >= 3) return "WARRIOR";
  return "ROOKIE";
}

function allStats() {
  const stats = {};
  Object.keys(categories).forEach(k => stats[k] = 0);

  let completions = 0;
  for (const log of Object.values(data.logs)) {
    for (const entry of Object.values(log)) {
      if (!completed(entry)) continue;
      completions++;
      const cat = entryCat(entry);
      if (cat && stats[cat] !== undefined) stats[cat] += entryXP(entry);
    }
  }

  return { stats, completions };
}

function streakCount() {
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const log = data.logs[dateKey(d)];
    if (log && Object.values(log).some(completed)) streak++;
    else if (i > 0) break;
    else break;
  }
  return streak;
}

function dailyXP() {
  return Object.values(todayLog()).reduce((sum, e) => sum + entryXP(e), 0);
}

function weeklyXP() {
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const log = data.logs[dateKey(d)] || {};
    sum += Object.values(log).reduce((n, e) => n + entryXP(e), 0);
  }
  return sum;
}

function ensureExtraUI() {
  if (!document.getElementById("rebirth-extra-style")) {
    const style = document.createElement("style");
    style.id = "rebirth-extra-style";
    style.textContent = `
      .rb-profile{background:linear-gradient(135deg,#202b43,#111827);border:1px solid #bd944d66;border-radius:18px;padding:18px;margin:14px 0;color:#f7e7c1}
      .rb-small{font-size:12px;opacity:.72;letter-spacing:1px}
      .rb-big{font-size:30px;font-weight:800;margin:4px 0}
      .rb-gold{color:#f2c66d}
      .rb-quote{border-left:3px solid #d9ad5b;padding:12px 14px;margin:12px 0;background:#d9ad5b12;border-radius:8px;font-style:italic}
      .rb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
      .rb-stat{background:linear-gradient(145deg,#202b40,#121a2a);border:1px solid #d6ad5b55;border-radius:13px;padding:13px;color:#f4e5c5;min-width:0}
      .rb-stat:last-child:nth-child(odd){grid-column:1/-1}
      .rb-stat-icon{font-size:22px}
      .rb-stat-name{font-size:11px;letter-spacing:1px;opacity:.8;margin-top:5px}
      .rb-stat-xp{font-size:19px;font-weight:800;margin:5px 0}
      .rb-track{height:7px;background:#ffffff20;border-radius:20px;overflow:hidden}
      .rb-track span{display:block;height:100%;background:linear-gradient(90deg,#bd8b37,#ffe29a);border-radius:20px}
      .rb-section{margin:16px 0}
      .rb-section h3{color:#eac778;letter-spacing:1px;font-size:14px}
      .rb-achievement{padding:10px;border:1px solid #d6ad5b44;border-radius:10px;margin:7px 0;background:#ffffff08}
      .rb-achievement.locked{opacity:.4}
      .quest{touch-action:pan-y}
      .quest.rb-dragging{opacity:.35;border:1px dashed #eac778}
      .quest.rb-over{outline:2px solid #eac778}
      .rb-tools{display:flex;gap:6px;align-items:center}
      .rb-tools button{border:0;border-radius:7px;padding:6px 9px;cursor:pointer}
      .rb-edit{background:#d6ad5b;color:#171717}
      .rb-handle{color:#d6ad5b;font-size:20px;cursor:grab;padding:0 4px;user-select:none}
      .rb-metrics{display:flex;gap:10px;flex-wrap:wrap}
      .rb-metric{flex:1;min-width:100px;background:#ffffff0c;padding:10px;border-radius:10px}
      .rb-metric strong{display:block;font-size:20px;color:#f2c66d}
    `;
    document.head.appendChild(style);
  }

  if (!document.getElementById("rb-quote")) {
    const quote = document.createElement("div");
    quote.id = "rb-quote";
    quote.className = "rb-quote";
    const first = document.body.firstElementChild;
    document.body.insertBefore(quote, first);
  }

  if (!document.getElementById("rb-profile")) {
    const profile = document.createElement("section");
    profile.id = "rb-profile";
    profile.className = "rb-profile";
    profile.innerHTML = `
      <div class="rb-small">PROJECT: REBIRTH · PLAYER PROFILE</div>
      <div class="rb-big">LEVEL <span id="rb-level">1</span></div>
      <div class="rb-gold" id="rb-rank">ROOKIE</div>
      <div class="rb-track" style="margin:12px 0 7px"><span id="rb-levelbar"></span></div>
      <div class="rb-small"><span id="rb-levelxp">0 / 100 XP</span> TO NEXT LEVEL</div>
      <div class="rb-metrics" style="margin-top:14px">
        <div class="rb-metric"><strong id="rb-total">0</strong><span class="rb-small">TOTAL XP</span></div>
        <div class="rb-metric"><strong id="rb-today">0</strong><span class="rb-small">TODAY XP</span></div>
        <div class="rb-metric"><strong id="rb-week">0</strong><span class="rb-small">7-DAY XP</span></div>
      </div>
    `;
    const quote = document.getElementById("rb-quote");
    quote.insertAdjacentElement("afterend", profile);
  }

  if (!document.getElementById("rb-attributes")) {
    const section = document.createElement("section");
    section.id = "rb-attributes";
    section.className = "rb-section";
    section.innerHTML = `<h3>✦ CHARACTER ATTRIBUTES</h3><div class="rb-grid" id="rb-attribute-grid"></div>`;
    const profile = document.getElementById("rb-profile");
    profile.insertAdjacentElement("afterend", section);
  }

  if (!document.getElementById("rb-achievements")) {
    const section = document.createElement("section");
    section.id = "rb-achievements";
    section.className = "rb-section";
    section.innerHTML = `<h3>🏆 ACHIEVEMENTS</h3><div id="rb-achievement-list"></div>`;
    document.getElementById("rb-attributes").insertAdjacentElement("afterend", section);
  }
}

function dailyQuote() {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const today = new Date();
  const day = Math.floor((today - start) / 86400000);
  return quotes[day % quotes.length];
}

function renderAttributes(stats) {
  const grid = document.getElementById("rb-attribute-grid");
  grid.innerHTML = "";

  Object.entries(categories).forEach(([key, info]) => {
    const xp = stats[key] || 0;
    const lvl = levelFromXP(xp);
    const progress = xp % 100;

    const card = document.createElement("div");
    card.className = "rb-stat";
    card.innerHTML = `
      <div class="rb-stat-icon">${info.icon}</div>
      <div class="rb-stat-name">${info.name}</div>
      <div class="rb-stat-xp">LVL ${lvl}</div>
      <div class="rb-small">${xp} XP · ${progress}/100 TO NEXT</div>
      <div class="rb-track" style="margin-top:8px"><span style="width:${progress}%"></span></div>
    `;
    grid.appendChild(card);

    const old = document.getElementById(key);
    if (old) old.textContent = lvl;
  });
}

function renderAchievements(stats, streak, completions) {
  const list = document.getElementById("rb-achievement-list");
  list.innerHTML = "";

  const state = { total: data.total, streak, totalCompletions: completions };
  achievements.forEach(a => {
    const unlocked = a.test(state);
    if (unlocked && !data.achievements.includes(a.id)) {
      data.achievements.push(a.id);
      save();
    }

    const item = document.createElement("div");
    item.className = "rb-achievement" + (unlocked ? "" : " locked");
    item.textContent = (unlocked ? "🏆 " : "🔒 ") + a.name + " — " + a.desc;
    list.appendChild(item);
  });
}

function render() {
  ensureExtraUI();

  const log = todayLog();
  const done = data.quests.filter(q => completed(log[q.id])).length;
  const lvl = levelFromXP(data.total);
  const xpProgress = data.total % 100;
  const stats = allStats();
  const streak = streakCount();

  document.getElementById("today").textContent =
    new Date().toLocaleDateString(undefined, {
      weekday: "long", day: "numeric", month: "long"
    });

  document.getElementById("level").textContent = lvl;
  document.getElementById("rank").textContent = rankFromLevel(lvl);
  document.getElementById("xp").textContent = xpProgress + " / 100";
  document.getElementById("xpbar").style.width = xpProgress + "%";
  document.getElementById("totalxp").textContent = data.total + " total XP earned";
  document.getElementById("score").textContent = done + "/" + data.quests.length;
  document.getElementById("done").textContent = done;
  document.getElementById("streak").textContent = streak + " days";

  const activeDays = Object.values(data.logs).filter(l =>
    Object.values(l).some(completed)
  ).length;
  document.getElementById("days").textContent = activeDays;

  document.getElementById("rb-quote").textContent = "❝ " + dailyQuote() + " ❞";
  document.getElementById("rb-level").textContent = lvl;
  document.getElementById("rb-rank").textContent = rankFromLevel(lvl);
  document.getElementById("rb-levelbar").style.width = xpProgress + "%";
  document.getElementById("rb-levelxp").textContent = xpProgress + " / 100 XP";
  document.getElementById("rb-total").textContent = data.total;
  document.getElementById("rb-today").textContent = dailyXP();
  document.getElementById("rb-week").textContent = weeklyXP();

  renderAttributes(stats.stats);
  renderAchievements(stats.stats, streak, stats.completions);

  const list = document.getElementById("quests");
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
    cb.onchange = () => {
      const currentLog = todayLog();

      if (cb.checked) {
        currentLog[q.id] = { xp: Number(q.xp), cat: q.cat };
        data.total += Number(q.xp);
      } else {
        const oldEntry = currentLog[q.id];
        data.total = Math.max(0, data.total - entryXP(oldEntry));
        delete currentLog[q.id];
      }

      save();
      render();
    };

    const wrap = document.createElement("div");
    wrap.className = "qtext" + (isDone ? " done" : "");
    wrap.textContent = q.text;

    const meta = document.createElement("div");
    meta.className = "qmeta";
    meta.textContent = q.cat.toUpperCase() + " · " + q.xp + " XP";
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
    edit.onclick = e => {
      e.preventDefault();
      editQuest(q.id);
    };

    const del = document.createElement("button");
    del.className = "delete";
    del.type = "button";
    del.textContent = "×";
    del.title = "Remove mission";
    del.onclick = e => {
      e.preventDefault();
      if (confirm("Remove this mission? Past XP will remain in your records.")) {
        data.quests = data.quests.filter(x => x.id !== q.id);
        save();
        render();
      }
    };

    tools.append(handle, edit, del);
    label.append(cb, wrap, tools);
    list.appendChild(label);
  });

  // Drag-and-drop reordering, including pointer/touch devices.
  setupDragging(list);

  const week = document.getElementById("week");
  week.innerHTML = "";

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const l = data.logs[dateKey(d)] || {};
    const n = Object.values(l).filter(completed).length;

    const el = document.createElement("div");
    el.className = "day";
    el.textContent = d.toLocaleDateString(undefined, { weekday: "short" });

    const b = document.createElement("b");
    b.textContent = n;
    el.appendChild(b);
    week.appendChild(el);
  }
}

function editQuest(id) {
  const q = data.quests.find(x => String(x.id) === String(id));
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

function setupDragging(list) {
  let dragged = null;
  let startY = 0;
  let active = false;

  list.querySelectorAll(".quest").forEach(item => {
    item.addEventListener("dragstart", e => {
      dragged = item;
      active = true;
      item.classList.add("rb-dragging");
      e.dataTransfer.effectAllowed = "move";
    });

    item.addEventListener("dragover", e => {
      e.preventDefault();
      if (!dragged || dragged === item) return;
      const rect = item.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      list.insertBefore(dragged, after ? item.nextSibling : item);
    });

    item.addEventListener("dragend", () => {
      if (dragged) dragged.classList.remove("rb-dragging");
      dragged = null;
      active = false;
      saveOrder();
    });

    // Touch-friendly pointer dragging using the handle.
    const handle = item.querySelector(".rb-handle");
    handle.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse") return;
      dragged = item;
      startY = e.clientY;
      active = false;
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    handle.addEventListener("pointermove", e => {
      if (!dragged || dragged !== item) return;
      if (Math.abs(e.clientY - startY) > 8) active = true;
      if (!active) return;

      const target = document.elementFromPoint(e.clientX, e.clientY);
      const over = target && target.closest(".quest");
      if (!over || over === dragged || over.parentElement !== list) return;

      const rect = over.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      list.insertBefore(dragged, after ? over.nextSibling : over);
    });

    handle.addEventListener("pointerup", () => {
      if (dragged === item) {
        dragged = null;
        active = false;
        saveOrder();
      }
    });

    handle.addEventListener("pointercancel", () => {
      dragged = null;
      active = false;
      saveOrder();
    });
  });
}

function saveOrder() {
  const ids = [...document.querySelectorAll("#quests .quest")]
    .map(el => el.dataset.id);

  data.quests.sort((a, b) =>
    ids.indexOf(String(a.id)) - ids.indexOf(String(b.id))
  );

  save();
}

document.getElementById("add").onclick = () => {
  const input = document.getElementById("newquest");
  const text = input.value.trim();
  if (!text) {
    alert("Enter a mission name first.");
    return;
  }

  const xpInput = prompt("How much XP should this mission reward?", "10");
  if (xpInput === null) return;

  const xp = Number(xpInput);
  if (!Number.isInteger(xp) || xp < 1 || xp > 500) {
    alert("Enter a whole number between 1 and 500.");
    return;
  }

  data.quests.push({
    id: Date.now(),
    text,
    cat: document.getElementById("category").value,
    xp
  });

  input.value = "";
  save();
  render();
};

document.getElementById("reset").onclick = () => {
  if (confirm("Restore the suggested missions? Your past progress remains.")) {
    data.quests = defaults.map((q, i) => ({
      id: Date.now() + i,
      text: q[0],
      cat: q[1],
      xp: q[2]
    }));
    save();
    render();
  }
};

document.getElementById("export").onclick = () => {
  const a = document.createElement("a");
  const u = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
  );
  a.href = u;
  a.download = "project-rebirth-backup.json";
  a.click();
  URL.revokeObjectURL(u);
};

document.getElementById("import").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;

  const r = new FileReader();
  r.onload = () => {
    try {
      const x = JSON.parse(r.result);
      if (!Array.isArray(x.quests) || !x.logs) throw Error();
      data = x;
      data.achievements ||= [];
      save();
      render();
      alert("Backup imported.");
    } catch (err) {
      alert("That backup file is not valid.");
    }
  };
  r.readAsText(f);
};

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js");
  });
}

render();
