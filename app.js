// Адрес API сервера (включается в config.yml Core: web.enabled: true). Для сайта по https нужен https-адрес.
const API = window.WSMP_API || "https://api.w-smp.in";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const get = (p) => fetch(API + p).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const lvl = (n, c) => `<span class="lvl" style="color:${c};border-color:${c}">${n}</span>`;
const icon = (p) => p.icon ? `<span style="color:${p.titleColor}">${esc(p.icon)}</span> ` : "";

async function overview() {
  try {
    const o = await get("/api/overview");
    $("#stats").innerHTML = [["Онлайн", o.online], ["В поиске", o.inQueue], ["Матчей идёт", o.activeMatches], ["Игроков", o.players]]
      .map(([l, v]) => `<div class="stat"><small>${l}</small><b>${v}</b></div>`).join("");
  } catch { $("#stats").innerHTML = ""; }
}

let mode = "1v1";
const tabs = () => ["1v1", "2v2", "3v3"].map(m => `<a href="#/" data-m="${m}" class="badge" style="cursor:pointer;${m === mode ? "border-color:var(--orange)" : ""}">${m}</a>`).join("");

async function top() {
  $("#view").innerHTML = `<div class="card"><h2>Рейтинг игроков</h2><div class="empty">Загрузка…</div></div>`;
  try {
    const d = await get("/api/top?limit=100&mode=" + mode);
    const rows = d.players.map(p => `<tr class="row" onclick="location.hash='#/player/${encodeURIComponent(p.name)}'">
      <td class="num muted">${p.rank}</td><td>${lvl(p.level, p.levelColor)}</td>
      <td class="name">${icon(p)}${esc(p.name)}</td><td class="num"><b>${p.elo}</b></td>
      <td class="num win">${p.wins}</td><td class="num loss">${p.losses}</td><td class="num">${p.winRate}%</td></tr>`).join("");
    $("#view").innerHTML = `<div class="card"><h2>Рейтинг игроков</h2><div class="pad" id="modes">${tabs()}</div><table>
      <tr><th>#</th><th>Ур.</th><th>Игрок</th><th>Elo</th><th>Победы</th><th>Пораж.</th><th>Винрейт</th></tr>${rows}</table></div>`;
    document.querySelectorAll("#modes a").forEach(a => a.onclick = (e) => { e.preventDefault(); mode = a.dataset.m; top(); });
  } catch { $("#view").innerHTML = `<div class="card"><div class="empty">Не удалось загрузить рейтинг. Сервер недоступен.</div></div>`; }
}

async function player(name) {
  $("#view").innerHTML = `<div class="card"><div class="empty">Загрузка…</div></div>`;
  try {
    const p = await get("/api/player/" + encodeURIComponent(name));
    const badges = p.badges.filter(b => b.icon).map(b =>
      `<span class="badge" style="color:${b.color}">${esc(b.icon)} ${esc(b.title)} <span class="muted">сезон ${b.season}</span></span>`).join("")
      || `<span class="muted">Значков пока нет</span>`;
    const recent = p.recent.map(r => `<tr><td class="muted">#${r.id}</td>
      <td class="${r.result === "win" ? "win" : r.result === "loss" ? "loss" : "muted"}">${r.result === "win" ? "Победа" : r.result === "loss" ? "Поражение" : "Ничья"}</td>
      <td>${esc(r.opponents.join(", "))}</td><td class="num ${r.delta >= 0 ? "win" : "loss"}">${r.delta >= 0 ? "+" : ""}${r.delta}</td>
      <td class="muted">${esc(r.mode)} · ${esc(r.kit)}</td><td class="muted">${new Date(r.time).toLocaleDateString("ru-RU")}</td></tr>`).join("");
    $("#view").innerHTML = `<div class="card"><div class="hero">${lvl(p.level, p.levelColor)}
      <div><h1>${icon(p)}${esc(p.name)}</h1><span class="muted">Место в рейтинге: #${p.rank}</span></div>
      <div style="margin-left:auto;text-align:right"><div class="elo">${p.elo}</div><span class="muted">Elo</span></div></div>
      <div class="grid">
        <div><small>Победы</small><b class="win">${p.wins}</b></div><div><small>Поражения</small><b class="loss">${p.losses}</b></div>
        <div><small>Ничьи</small><b>${p.draws}</b></div><div><small>Винрейт</small><b>${p.winRate}%</b></div>
        <div><small>Серия</small><b>${p.streak}</b></div><div><small>Лучшая серия</small><b>${p.bestStreak}</b></div>
        <div><small>Матчей</small><b>${p.games}</b></div>
        ${Object.entries(p.teams || {}).map(([m, t]) => `<div><small>${m}</small><b>${t.elo}</b> <span class="muted">${t.wins}/${t.losses}</span></div>`).join("")}</div></div>
      <div class="card"><h2>Значки сезонов</h2><div class="pad">${badges}</div></div>
      <div class="card"><h2>Последние матчи</h2>${recent ? `<table>${recent}</table>` : `<div class="empty">Матчей пока нет</div>`}</div>`;
  } catch { $("#view").innerHTML = `<div class="card"><div class="empty">Игрок «${esc(name)}» не найден.</div></div>`; }
}

async function season() {
  $("#view").innerHTML = `<div class="card"><div class="empty">Загрузка…</div></div>`;
  try {
    const s = await get("/api/season");
    let html = `<div class="card"><h2>Сезон ${s.current}</h2><div class="pad">До конца сезона: <b>${s.daysLeft} дн.</b>
      (до ${new Date(s.endsAt).toLocaleDateString("ru-RU")}). В конце сезона рейтинг мягко сбрасывается, а лучшие получают титул и значок.</div></div>`;
    for (let n = s.current - 1; n >= Math.max(1, s.current - 5); n--) {
      const t = await get("/api/season/" + n);
      if (!t.top.length) continue;
      html += `<div class="card"><h2>Итоги сезона ${n}</h2><table>${t.top.map(b => `<tr class="row" onclick="location.hash='#/player/${encodeURIComponent(b.name)}'">
        <td class="num muted">${b.place}</td><td class="name">${b.icon ? `<span style="color:${b.color}">${esc(b.icon)}</span> ` : ""}${esc(b.name)}</td>
        <td class="num"><b>${b.elo}</b></td><td class="muted">${esc(b.title || "")}</td></tr>`).join("")}</table></div>`;
    }
    $("#view").innerHTML = html;
  } catch { $("#view").innerHTML = `<div class="card"><div class="empty">Сезон недоступен.</div></div>`; }
}

function find() {
  $("#view").innerHTML = `<div class="card"><h2>Поиск игрока</h2><div class="search"><input id="q" maxlength="16" placeholder="Ник в Minecraft" autofocus><button id="go">Найти</button></div></div>`;
  const go = () => { const v = $("#q").value.trim(); if (v) location.hash = "#/player/" + encodeURIComponent(v); };
  $("#go").onclick = go; $("#q").onkeydown = (e) => e.key === "Enter" && go();
}

function route() {
  const h = location.hash || "#/";
  document.querySelectorAll("nav a").forEach(a => a.classList.remove("on"));
  if (h.startsWith("#/player/")) player(decodeURIComponent(h.slice(9)));
  else if (h === "#/season") { $("#n-season").classList.add("on"); season(); }
  else if (h === "#/find") { $("#n-find").classList.add("on"); find(); }
  else { $("#n-top").classList.add("on"); top(); }
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
overview(); setInterval(overview, 15000); route();
