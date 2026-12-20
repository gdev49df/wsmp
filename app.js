// Адрес API (воркер Cloudflare или встроенный API сервера)
const API = window.WSMP_API || "https://api.w-smp.in";
const LEVELS = [0, 300, 500, 700, 900, 1100, 1300, 1500, 1700, 2000]; // минимальный Elo уровней 1..10
const PODIUM = ["#ffd700", "#c0c0c0", "#cd7f32"];

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const get = (p) => fetch(API + p).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const head = (n, px = 64) => `https://minotar.net/helm/${encodeURIComponent(n)}/${px}.png`;
const mark = (p) => p.icon ? `<span style="color:${p.titleColor}">${esc(p.icon)}</span>` : "";

// значок уровня: кольцо, заполненное по номеру уровня, и цифра внутри
function lvl(n, color, size = 34) {
  const r = 15, c = 2 * Math.PI * r, f = (n / 10) * c;
  return `<span class="lvi" style="--s:${size}px"><svg viewBox="0 0 36 36">
    <circle cx="18" cy="18" r="${r}" fill="none" stroke="#3a3a3a" stroke-width="3"/>
    <circle cx="18" cy="18" r="${r}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${f} ${c}"/>
  </svg><b style="color:${color}">${n}</b></span>`;
}

function countUp(root = document) {
  root.querySelectorAll("[data-n]").forEach(el => {
    const to = +el.dataset.n, t0 = performance.now(), d = 700;
    const step = (t) => { const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function toast(t) { const e = document.createElement("div"); e.className = "toast"; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 1800); }
function copyIp() { (navigator.clipboard ? navigator.clipboard.writeText("w-smp.in") : Promise.reject()).then(() => toast("Адрес w-smp.in скопирован"), () => toast("w-smp.in")); }
function donut(w, l, d) {
  const r = 50, c = 2 * Math.PI * r, t = Math.max(1, w + l + d);
  const seg = (v, col, off) => `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-dasharray="${v / t * c} ${c}" stroke-dashoffset="${-off / t * c}"/>`;
  return `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#333" stroke-width="12"/>${seg(w, "#1CE400", 0)}${seg(l, "#FE1F00", w)}${seg(d, "#777", w + l)}</svg>`;
}

const loading = `<div class="panel"><div class="skel">Загрузка…</div></div>`;
const fail = (t, s) => `<div class="panel"><div class="err"><b>${t}</b><span class="muted">${s}</span></div></div>`;

let seasonInfo = null;
async function live() {
  try {
    const o = await get("/api/overview");
    seasonInfo = o.season;
    $("#live").innerHTML = `<div class="lv"><b><i class="dot"></i><span style="display:inline;margin:0;color:inherit;font-size:inherit;text-transform:none;letter-spacing:0" data-n="${o.online}">${o.online}</span></b><span>онлайн</span></div>
      <div class="lv"><b data-n="${o.inQueue}">${o.inQueue}</b><span>в поиске</span></div>
      <div class="lv"><b data-n="${o.activeMatches}">${o.activeMatches}</b><span>матчей идёт</span></div>
      <div class="lv"><b data-n="${o.players}">${o.players}</b><span>игроков</span></div>`;
    if (!live.done) { live.done = true; countUp($("#live")); }
    const ch = document.getElementById("seasonChip");
    if (ch) ch.textContent = `Сезон ${o.season.current} · ещё ${o.season.daysLeft} дн.`;
  } catch { $("#live").innerHTML = ""; }
}

let mode = "1v1";
const seg = () => `<div class="seg" id="modes">${["1v1", "2v2", "3v3"].map(m => `<a data-m="${m}" class="${m === mode ? "on" : ""}">${m}</a>`).join("")}</div>`;

async function pageTop() {
  $("#view").innerHTML = loading;
  try {
    const d = await get("/api/top?limit=100&mode=" + mode);
    const list = d.players;
    const go = (n) => `onclick="location.hash='#/player/${encodeURIComponent(n)}'"`;
    const pod = list.slice(0, 3).map((p, i) => `<div class="pod" style="--c:${PODIUM[i]}" ${go(p.name)}>
      ${i === 0 ? `<span class="crown">👑</span>` : ""}<span class="place">#${p.rank}</span><span class="lvlw">${lvl(p.level, p.levelColor, 30)}</span>
      <img class="av" src="${head(p.name, 96)}" alt="">
      <div class="pn">${mark(p)} ${esc(p.name)}</div><div class="pe" data-n="${p.elo}">${p.elo}</div>
      <div class="ps"><span class="win">${p.wins}П</span> · <span class="loss">${p.losses}Пор</span> · ${p.winRate}%</div></div>`).join("");
    const rows = list.map(p => `<tr class="row ${p.rank <= 3 ? "t" + p.rank : ""}" ${go(p.name)}>
      <td class="rk num ${p.rank <= 3 ? "top" : ""}">${p.rank}</td>
      <td><div class="who"><img src="${head(p.name, 32)}" alt="">${mark(p)}<span>${esc(p.name)}</span></div></td>
      <td>${lvl(p.level, p.levelColor, 30)}</td>
      <td class="num eloc">${p.elo}</td>
      <td class="num hide-m"><span class="win">${p.wins}</span> / <span class="loss">${p.losses}</span></td>
      <td class="num"><span class="bar2 hide-m"><i style="width:${p.winRate}%"></i></span>${p.winRate}%</td></tr>`).join("");
    $("#view").innerHTML = `<div class="hero"><span class="chip" id="seasonChip">${seasonInfo ? `Сезон ${seasonInfo.current} · ещё ${seasonInfo.daysLeft} дн.` : "Рейтинг W-SMP"}</span>
      <h1>World Skill <em>Matchmaking</em><br>Platform</h1>
      <p>Играй рейтинговые матчи, поднимай Elo, расти от 1 до 10 уровня и попади в топ сезона.</p>
      <div class="acts"><button class="ip" onclick="copyIp()">⧉ w-smp.in</button><a class="ghost" href="#/season">Сезон и награды</a></div></div>
      <div class="title"><h1>Рейтинг</h1><p>Лучшие игроки</p>${seg()}</div>
      ${list.length >= 3 ? `<div class="podium">${pod}</div>` : ""}
      <div class="panel">${list.length ? `<table><tr><th>#</th><th>Игрок</th><th>Ур.</th><th>Elo</th><th class="hide-m">П / Пор</th><th>Винрейт</th></tr>${rows}</table>`
        : `<div class="empty">В этом режиме ещё нет игроков</div>`}</div>`;
    countUp($("#view"));
    document.querySelectorAll("#modes a").forEach(a => a.onclick = () => { mode = a.dataset.m; pageTop(); });
  } catch { $("#view").innerHTML = fail("Не удалось загрузить рейтинг", "Сервер статистики недоступен. Попробуй позже."); }
}

async function player(name) {
  $("#view").innerHTML = loading;
  try {
    const p = await get("/api/player/" + encodeURIComponent(name));
    const lo = LEVELS[p.level - 1], hi = LEVELS[p.level];
    const prog = hi ? Math.max(0, Math.min(100, (p.elo - lo) / (hi - lo) * 100)) : 100;
    const progText = hi ? `${hi - p.elo} Elo до уровня ${p.level + 1}` : "Максимальный уровень";
    const kd = p.deaths ? (p.kills / p.deaths).toFixed(2) : p.kills;
    const badges = p.badges.filter(b => b.icon).map(b =>
      `<span class="badge" style="color:${b.color}">${esc(b.icon)} ${esc(b.title)} <span class="muted">сезон ${b.season}</span></span>`).join("")
      || `<span class="muted">Значков пока нет</span>`;
    const form = p.recent.slice(0, 5).map(r => r.result === "win" ? `<span class="w">П</span>` : r.result === "loss" ? `<span class="l">Пр</span>` : `<span class="d">Н</span>`).join("");
    const recent = p.recent.map(r => `<tr>
      <td><span class="tag ${r.result}">${r.result === "win" ? "Победа" : r.result === "loss" ? "Поражение" : "Ничья"}</span></td>
      <td>${esc(r.opponents.join(", "))}</td>
      <td class="num ${r.delta >= 0 ? "win" : "loss"}"><b>${r.delta >= 0 ? "+" : ""}${r.delta}</b></td>
      <td class="muted hide-m">${esc(r.mode)} · ${esc(r.kit)}</td>
      <td class="muted hide-m">${new Date(r.time).toLocaleDateString("ru-RU")}</td></tr>`).join("");
    const teams = Object.entries(p.teams || {}).map(([m, t]) =>
      `<div class="sc"><small>Elo ${m}</small><b>${t.elo}</b><em>${t.wins}П / ${t.losses}Пор</em></div>`).join("");
    $("#view").innerHTML = `<div class="cover"><div class="bg"></div>
      <div class="in"><img class="big" style="--lc:${p.levelColor}" src="${head(p.name, 128)}" alt="">
        <div class="nm"><h1>${mark(p)} ${esc(p.name)}</h1><div class="sub">Место в рейтинге: <b style="color:#fff">#${p.rank}</b></div></div>
        <div class="right">${lvl(p.level, p.levelColor, 64)}<div class="eloBox"><div class="e">${p.elo}</div><div class="l">Elo</div></div></div></div>
      <div class="prog"><div class="row2"><span>Уровень ${p.level}</span><span>${progText}</span></div><div class="track"><i style="width:${prog}%"></i></div></div></div>
      <div class="cards">
        <div class="sc"><small>Матчей</small><b>${p.games}</b></div>
        <div class="sc o"><small>Винрейт</small><b>${p.winRate}%</b></div>
        <div class="sc g"><small>Победы</small><b class="win">${p.wins}</b></div>
        <div class="sc r"><small>Поражения</small><b class="loss">${p.losses}</b></div>
        <div class="sc"><small>Серия</small><b>${p.streak}</b><em>лучшая ${p.bestStreak}</em></div>
        <div class="sc"><small>Убийств / смертей</small><b>${kd}</b><em>${p.kills} / ${p.deaths}</em></div>
        ${teams}</div>
      <div class="two"><div class="panel"><h2>Победы и поражения</h2><div class="donutw"><div class="dn">${donut(p.wins, p.losses, p.draws)}<b>${p.winRate}%</b></div>
        <div class="lg"><div><i style="background:#1CE400"></i>Победы: ${p.wins}</div><div><i style="background:#FE1F00"></i>Поражения: ${p.losses}</div><div><i style="background:#777"></i>Ничьи: ${p.draws}</div></div></div></div>
      <div class="panel"><h2>Форма</h2>${form ? `<div class="form">${form}</div>` : `<div class="empty">Матчей пока нет</div>`}<h2 style="border-top:1px solid var(--line)">Значки сезонов</h2><div class="pad">${badges}</div></div></div>
      <div class="panel"><h2>История матчей</h2>${recent ? `<table>${recent}</table>` : `<div class="empty">Матчей пока нет</div>`}</div>`;
  } catch { $("#view").innerHTML = fail(`Игрок «${esc(name)}» не найден`, "Проверь ник или сыграй первый рейтинговый матч."); }
}

async function season() {
  $("#view").innerHTML = loading;
  try {
    const s = await get("/api/season");
    const total = Math.max(1, Math.round((s.endsAt - s.startsAt) / 86400000));
    const done = Math.max(0, Math.min(100, (1 - s.daysLeft / total) * 100));
    let html = `<div class="title"><h1>Сезон ${s.current}</h1><p>До ${new Date(s.endsAt).toLocaleDateString("ru-RU")}</p></div>
      <div class="panel"><div class="pad"><div class="prog" style="padding:0"><div class="row2"><span>Прошло ${Math.round(done)}%</span><span>Осталось ${s.daysLeft} дн.</span></div>
      <div class="track"><i style="width:${done}%"></i></div></div>
      <p class="muted" style="margin:14px 0 0">В конце сезона рейтинг мягко сбрасывается, а лучшие получают титул, цвет ника и значок.</p></div></div>`;
    for (let n = s.current - 1; n >= Math.max(1, s.current - 5); n--) {
      const t = await get("/api/season/" + n);
      if (!t.top.length) continue;
      html += `<div class="panel"><h2>Итоги сезона ${n}</h2><table>${t.top.map(b => `<tr class="row" onclick="location.hash='#/player/${encodeURIComponent(b.name)}'">
        <td class="rk num ${b.place <= 3 ? "top" : ""}">${b.place}</td>
        <td><div class="who"><img src="${head(b.name, 32)}" alt="">${b.icon ? `<span style="color:${b.color}">${esc(b.icon)}</span>` : ""}<span>${esc(b.name)}</span></div></td>
        <td class="num eloc">${b.elo}</td><td class="muted hide-m">${esc(b.title || "")}</td></tr>`).join("")}</table></div>`;
    }
    $("#view").innerHTML = html;
  } catch { $("#view").innerHTML = fail("Сезон недоступен", "Сервер статистики не отвечает."); }
}

function find() {
  $("#view").innerHTML = `<div class="title"><h1>Поиск игрока</h1></div><div class="panel"><form class="sbox" id="sf">
    <input id="q" maxlength="16" placeholder="Ник в Minecraft" autofocus><button class="btn">Найти</button></form></div>`;
  $("#sf").onsubmit = (e) => { e.preventDefault(); const v = $("#q").value.trim(); if (v) location.hash = "#/player/" + encodeURIComponent(v); };
}

function route() {
  const h = location.hash || "#/";
  document.querySelectorAll("nav a").forEach(a => a.classList.remove("on"));
  if (h.startsWith("#/player/")) player(decodeURIComponent(h.slice(9)));
  else if (h === "#/season") { $("#n-season").classList.add("on"); season(); }
  else if (h === "#/find") { $("#n-find").classList.add("on"); find(); }
  else { $("#n-top").classList.add("on"); pageTop(); }
  window.scrollTo(0, 0);
}

$("#hs").onsubmit = (e) => { e.preventDefault(); const v = $("#hq").value.trim(); if (v) { location.hash = "#/player/" + encodeURIComponent(v); $("#hq").value = ""; } };
window.addEventListener("hashchange", route);
live(); setInterval(live, 15000); route();
