import { apiBase, post, token } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, loading, failDefault, setMeta, copy, fmtTime } from "../ui.js";
import { go } from "../router.js";
import { Chess } from "../chess/engine.js";
import { piece } from "../chess/pieces.js";
import { sound, soundOn, toggleSound } from "../chess/sound.js";

const api = async (path) => {
  const r = await fetch(apiBase + path, { headers: token() ? { Authorization: "Bearer " + token() } : {}, cache: "no-store" });
  if (!r.ok) { const e = new Error(String(r.status)); e.status = r.status; throw e; }
  return r.json();
};
const keyOf = (id) => { try { return localStorage.getItem("chess." + id) || ""; } catch { return ""; } };
const keep = (s) => { try { localStorage.setItem("chess." + s.id, s.key); } catch {} };
const errorText = (e) => e.message === "chess_off" || e.code === "chess_off" || e.status === 503 ? t("ch.off")
  : e.status === 401 ? t("ch.needLogin") : e.status === 429 ? t("lg.err.many") : e.code === "busy" ? t("ch.busy")
  : e.code === "full" ? t("ch.full") : t("lg.err.net");
const signed = (n) => (n > 0 ? "+" + n : String(n));

// ---- лобби ----
export async function chessLobby() {
  setMeta(t("ch.title"));
  $("#view").innerHTML = loading();
  let d;
  try { d = await api("/chess/lobby"); }
  catch (e) { $("#view").innerHTML = e.status === 503 ? `<div class="panel"><div class="empty">${t("ch.off")}</div></div>` : failDefault(); return; }
  const me = d.me;
  const play = d.active
    ? `<a class="ip" href="/chess/${d.active}" data-link>${t("ch.resume")}</a>`
    : me
      ? `<button class="ip" id="cs" type="button">${t("ch.find")}</button><button class="ghost" id="cf" type="button">${t("ch.friend")}</button>`
      : `<a class="ip" href="/login" data-link>${t("ch.needLogin")}</a>`;
  const top = d.top.length
    ? `<table><thead><tr><th>#</th><th>${t("ch.player")}</th><th>Elo</th><th>${t("ch.record")}</th></tr></thead><tbody>${d.top.map((p, i) =>
      `<tr><td class="num">${i + 1}</td><td>${esc(p.name)}</td><td class="num"><b>${p.elo}</b></td><td class="num"><span class="win">${p.wins}</span> / ${p.draws} / <span class="loss">${p.losses}</span></td></tr>`).join("")}</tbody></table>`
    : `<div class="empty">${t("ch.noTop")}</div>`;
  const history = d.history.length
    ? `<div class="panel ch-hist"><h2>${t("ch.history")}</h2><table><tbody>${d.history.map((g) =>
      `<tr><td><a href="/chess/${g.id}" data-link>${esc(g.foe)}</a></td><td class="${g.score === "w" ? "win" : g.score === "l" ? "loss" : "muted"}">${t("ch.s." + g.score)}</td><td class="num">${g.delta === null ? t("ch.casual") : signed(g.delta)}</td><td class="muted">${fmtTime(g.ended)}</td></tr>`).join("")}</tbody></table></div>`
    : "";
  $("#view").innerHTML = `<div class="title"><h1>${t("ch.title")}</h1><p>${t("ch.sub")}</p></div>
    <div class="ch-lobby">
      <div class="panel"><div class="pad">
        ${me ? `<div class="ch-me"><b>${esc(me.name)}</b><span class="ch-elo num">${me.elo}</span><span class="muted num">${t("ch.games")}: ${me.games}</span></div>` : ""}
        <div class="ch-play">${play}</div>
        <p class="muted" id="cmsg" role="alert"></p>
        <p class="muted">${t("ch.rules")}</p>
      </div></div>
      <div class="panel"><h2>${t("ch.top")}</h2>${top}</div>
    </div>${history}<p class="muted ch-credit">${t("ch.credit")}: Cburnett, Rfc1394 · CC BY-SA 3.0</p>`;
  const start = (mode) => async (e) => {
    e.currentTarget.disabled = true;
    const btn = e.currentTarget;
    try { const s = await post("/chess/new", { mode }, true); keep(s); go("/chess/" + s.id); }
    catch (err) { btn.disabled = false; $("#cmsg").textContent = errorText(err); }
  };
  const s = $("#cs"), f = $("#cf");
  if (s) s.onclick = start("search");
  if (f) f.onclick = start("link");
}

// ---- партия ----
const replay = (moves) => moves.reduce((list, m) => (list.push(Chess.apply(list[list.length - 1], m)), list), [Chess.fromFen(Chess.START)]);
const clockText = (ms) => {
  const s = Math.ceil(ms / 1000);
  return ms < 10000 ? (ms / 1000).toFixed(1) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export async function chessGame({ name: id }) {
  setMeta(t("ch.title"));
  $("#view").innerHTML = loading();
  const key = keyOf(id);
  const url = `/chess/game?id=${encodeURIComponent(id)}&key=${key}`;
  let g;
  try { g = await api(url); }
  catch (e) { $("#view").innerHTML = e.status === 404 ? `<div class="panel"><div class="empty">${t("ch.notFound")} <a href="/chess" data-link>${t("ch.title")}</a></div></div>` : failDefault(); return; }

  $("#view").innerHTML = `<div class="ch-game">
    <div class="ch-main">
      <div class="ch-bar" id="ptop"></div>
      <div class="ch-wrap"><div class="ch-board" id="board" dir="ltr" role="grid" aria-label="${esc(t("ch.title"))}"></div><div class="ch-over" id="over" hidden></div></div>
      <div class="ch-bar" id="pbot"></div>
    </div>
    <aside class="panel ch-side">
      <div class="ch-status" id="status" role="status"></div>
      <ol class="ch-moves num" id="moves" dir="ltr"></ol>
      <div class="ch-nav" dir="ltr">${[["first", "⏮"], ["prev", "◀"], ["next", "▶"], ["last", "⏭"]].map(([k, c]) => `<button type="button" class="btn2" data-nav="${k}" aria-label="${k}">${c}&#xFE0E;</button>`).join("")}</div>
      <div class="ch-acts" id="acts"></div>
    </aside></div>`;

  const root = $(".ch-game"), board = $("#board");
  let history = replay(g.moves), ply = g.moves.length, flip = g.you === "b", sel = -1, busy = false, got = performance.now();
  const last = () => ply === g.moves.length;
  const myTurn = () => g.status === "live" && g.you && history[history.length - 1].turn === g.you && last() && !busy;
  const targets = () => (sel < 0 || !myTurn() ? [] : Chess.legal(history[ply]).filter((m) => m.from === sel));

  function drawBoard() {
    const pos = history[ply], dots = targets(), move = g.moves[ply - 1];
    const check = Chess.inCheck(pos) ? pos.b.indexOf(pos.turn === "w" ? "K" : "k") : -1;
    let html = "";
    for (let v = 0; v < 64; v++) {
      const i = flip ? 63 - v : v, p = pos.b[i], n = Chess.name(i);
      const cls = ["ch-sq", (Math.floor(i / 8) + (i % 8)) % 2 ? "dk" : "lt"];
      if (move && (move.from === i || move.to === i)) cls.push("last");
      if (sel === i) cls.push("sel");
      if (check === i) cls.push("check");
      if (dots.some((m) => m.to === i)) cls.push(p ? "ch-cap" : "ch-mv");
      if (p && g.you && Chess.colorOf(p) === g.you) cls.push("own");
      html += `<button type="button" class="${cls.join(" ")}" data-i="${i}" aria-label="${n}${p ? " " + p : ""}">${p ? piece(p) : ""}${v % 8 === 0 ? `<i class="rk">${n[1]}</i>` : ""}${v >= 56 ? `<i class="fl">${n[0]}</i>` : ""}</button>`;
    }
    board.innerHTML = html;
  }

  // съеденные фигуры и перевес по материалу
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  function taken(color) {
    const enemy = color === "w" ? "b" : "w", left = history[ply].b.filter((p) => p && Chess.colorOf(p) === enemy).map((p) => p.toLowerCase());
    let html = "";
    for (const [type, count] of [["p", 8], ["n", 2], ["b", 2], ["r", 2], ["q", 1]]) {
      const gone = count - left.filter((x) => x === type).length;
      for (let i = 0; i < gone; i++) html += piece(enemy === "w" ? type.toUpperCase() : type);
    }
    const sum = (c) => history[ply].b.reduce((s, p) => s + (p && Chess.colorOf(p) === c ? VALUE[p.toLowerCase()] || 0 : 0), 0);
    const lead = sum(color) - sum(enemy);
    return html + (lead > 0 ? `<b>+${lead}</b>` : "");
  }

  function bar(color) {
    const p = g.players[color];
    return `<div class="ch-who"><b>${p ? esc(p.name) : "…"}</b>${p ? `<span class="muted num">${p.elo}${g.delta ? ` <em class="${g.delta[color] >= 0 ? "win" : "loss"}">${signed(g.delta[color])}</em>` : ""}</span>` : ""}<span class="ch-taken">${taken(color)}</span></div><span class="ch-clock num" data-c="${color}"></span>`;
  }

  function tick() {
    const turn = history[history.length - 1].turn;
    root.querySelectorAll(".ch-clock").forEach((el) => {
      const c = el.dataset.c, running = g.ticking && turn === c;
      const ms = Math.max(0, g.clock[c] - (running ? performance.now() - got : 0));
      el.textContent = clockText(ms);
      el.classList.toggle("run", running);
      el.classList.toggle("low", ms < 30000);
    });
  }

  function statusText() {
    if (g.status === "seek") return t("ch.seeking");
    if (g.status === "open") return g.you ? t("ch.waiting") : t("ch.invite");
    if (g.status === "aborted") return t("ch.aborted");
    if (g.status === "done") {
      const r = g.result;
      return `<b>${r.winner ? t(r.winner === "w" ? "ch.whiteWon" : "ch.blackWon") : t("ch.draw")}</b><span class="muted">${t("ch.r." + r.reason)}</span>`;
    }
    const turn = history[history.length - 1].turn;
    const main = g.you ? t(turn === g.you ? "ch.yourMove" : "ch.theirMove") : t(turn === "w" ? "ch.whiteMove" : "ch.blackMove");
    return `<b>${main}</b>${g.moves.length < 2 ? `<span class="muted">${t("ch.firstMove")}</span>` : ""}`;
  }

  function drawSide() {
    $("#status").innerHTML = statusText();
    const list = $("#moves");
    let html = "";
    for (let i = 0; i < g.moves.length; i += 2) {
      html += `<li><span class="muted">${i / 2 + 1}.</span>` + [i, i + 1].map((n) => g.moves[n]
        ? `<button type="button" data-ply="${n + 1}" class="${n + 1 === ply ? "on" : ""}">${esc(g.moves[n].san)}</button>` : "<span></span>").join("") + "</li>";
    }
    list.innerHTML = html;
    if (last()) list.scrollTop = list.scrollHeight;

    let acts = "";
    if (g.status === "live" && g.you) {
      acts = g.drawBy && g.drawBy !== g.you
        ? `<span>${t("ch.drawAsk")}</span><button class="btn2" data-act="draw">${t("ch.accept")}</button><button class="btn2" data-act="decline">${t("ch.decline")}</button>`
        : g.moves.length >= 2
          ? `<button class="btn2" data-act="draw" ${g.drawBy ? "disabled" : ""}>${t(g.drawBy ? "ch.drawSent" : "ch.offerDraw")}</button><button class="btn2" data-act="resign">${t("ch.resign")}</button>`
          : `<button class="btn2" data-act="resign">${t("ch.abort")}</button>`;
    } else if (g.status === "open" && !g.you) {
      acts = `<button class="ip" data-act="join">${t("ch.acceptGame")}</button>`;
    } else if (g.status === "open" || g.status === "seek") {
      if (g.you) acts = (g.status === "open" ? `<input class="ch-link" readonly value="${esc(location.origin + "/chess/" + g.id)}" aria-label="link"><button class="ip" data-act="copy">${t("ch.copy")}</button>` : "") + `<button class="btn2" data-act="cancel">${t("ch.cancel")}</button>`;
    } else {
      acts = `<a class="ip" href="/chess" data-link>${t("ch.newGame")}</a>`;
    }
    acts += `<button class="btn2" data-act="flip">${t("ch.flip")}</button><button class="btn2" data-act="sound" aria-pressed="${soundOn()}">${t(soundOn() ? "ch.soundOn" : "ch.soundOff")}</button>`;
    $("#acts").innerHTML = acts;
  }

  function draw() {
    const top = flip ? "w" : "b";
    drawBoard();
    $("#ptop").innerHTML = bar(top);
    $("#pbot").innerHTML = bar(top === "w" ? "b" : "w");
    drawSide();
    tick();
  }

  function sayMove(before) {
    const m = g.moves[g.moves.length - 1];
    if (g.status === "done") sound("end");
    else if (m) sound(/[+#]/.test(m.san) ? "check" : m.san.includes("x") ? "capture" : before < g.moves.length ? "move" : "start");
  }

  function update(next) {
    if (next.ver < g.ver) return;
    const count = g.moves.length, status = g.status, follow = last(), changed = next.ver !== g.ver;
    g = next;
    got = performance.now();
    if (g.moves.length !== count) { history = replay(g.moves); if (follow) ply = g.moves.length; sel = -1; sayMove(count); }
    else if (g.status !== status) sound(g.status === "live" ? "start" : "end");
    if (changed) draw(); else tick();
  }

  async function refresh() {
    try { update(await api(url)); } catch {}
  }

  async function send(from, to, promo) {
    const pos = history[history.length - 1], m = { from, to, ...(promo ? { promo } : {}) };
    // ход виден сразу; сервер подтверждает или откатывает
    const local = { ...m, san: Chess.san(pos, m) };
    busy = true; sel = -1;
    history.push(Chess.apply(pos, m));
    g.moves = [...g.moves, local];
    if (g.ticking) g.clock[pos.turn] = Math.max(0, g.clock[pos.turn] - (performance.now() - got));
    got = performance.now();
    ply = g.moves.length;
    sayMove(ply - 1);
    draw();
    try {
      const next = await post("/chess/move", { id: g.id, key, from, to, promo });
      g = next; got = performance.now(); history = replay(g.moves); ply = g.moves.length;
    } catch {
      g.ver = -1; g.moves = g.moves.slice(0, -1); history = replay(g.moves); ply = g.moves.length;
      await refresh();
    }
    busy = false;
    draw();
  }

  function tryMove(from, to) {
    const found = Chess.legal(history[ply]).filter((m) => m.from === from && m.to === to);
    if (!found.length) return false;
    if (!found[0].promo) { send(from, to); return true; }
    const over = $("#over"), mine = g.you === "w" ? (c) => c.toUpperCase() : (c) => c;
    over.hidden = false;
    over.innerHTML = `<div class="ch-promo">${[..."qrbn"].map((q) => `<button type="button" data-q="${q}" aria-label="${q}">${piece(mine(q))}</button>`).join("")}</div>`;
    over.onclick = (e) => {
      const b = e.target.closest("[data-q]");
      over.hidden = true;
      sel = -1;
      if (b && myTurn()) send(from, to, b.dataset.q); else draw();
    };
    return true;
  }

  // клик-клик и перетаскивание
  board.onpointerdown = (e) => {
    const cell = e.target.closest(".ch-sq");
    if (!cell || !myTurn() || e.button > 0) return;
    const i = Number(cell.dataset.i), p = history[ply].b[i];
    if (sel >= 0 && i !== sel && tryMove(sel, i)) return;
    if (!p || Chess.colorOf(p) !== g.you) { sel = -1; drawBoard(); return; }
    e.preventDefault();
    const again = sel === i, size = cell.offsetWidth; // до перерисовки: потом клетка уже другая
    sel = i;
    drawBoard();
    const ghost = document.createElement("div");
    ghost.className = "ch-ghost";
    ghost.style.width = ghost.style.height = size + "px";
    ghost.innerHTML = piece(p);
    const sx = e.clientX, sy = e.clientY;
    let dragged = false;
    const move = (ev) => {
      if (!dragged && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      if (!dragged) { dragged = true; root.appendChild(ghost); board.querySelector(`[data-i="${i}"]`)?.classList.add("lifted"); }
      ghost.style.transform = `translate(${ev.clientX - ghost.offsetWidth / 2}px, ${ev.clientY - ghost.offsetHeight / 2}px)`;
    };
    const up = (ev) => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      ghost.remove();
      const target = ev.type === "pointerup" ? document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".ch-sq") : null;
      const to = target && board.contains(target) ? Number(target.dataset.i) : -1;
      if (dragged && to >= 0 && to !== i && myTurn() && tryMove(i, to)) return;
      if (!dragged && again) sel = -1;
      drawBoard();
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };
  // клавиатура: Enter/пробел на клетке (click без указателя)
  board.onclick = (e) => {
    const cell = e.target.closest(".ch-sq");
    if (!cell || e.detail !== 0 || !myTurn()) return;
    const i = Number(cell.dataset.i), p = history[ply].b[i];
    if (sel >= 0 && tryMove(sel, i)) return;
    sel = p && Chess.colorOf(p) === g.you ? i : -1;
    drawBoard();
    board.querySelector(`[data-i="${i}"]`)?.focus();
  };

  const show = (n) => { ply = Math.max(0, Math.min(g.moves.length, n)); sel = -1; draw(); };

  root.querySelector(".ch-side").onclick = async (e) => {
    const nav = e.target.closest("[data-nav]"), mv = e.target.closest("[data-ply]"), btn = e.target.closest("[data-act]");
    if (mv) return show(Number(mv.dataset.ply));
    if (nav) return show({ first: 0, prev: ply - 1, next: ply + 1, last: g.moves.length }[nav.dataset.nav]);
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "flip") { flip = !flip; return draw(); }
    if (act === "sound") { toggleSound(); return drawSide(); }
    if (act === "copy") return copy(location.origin + "/chess/" + g.id);
    // сдача требует второго нажатия
    if (act === "resign" && !btn.dataset.sure) { btn.dataset.sure = "1"; btn.textContent = t("ch.sure"); return; }
    btn.disabled = true;
    try {
      if (act === "join") { const s = await post("/chess/join", { id: g.id }, true); keep(s); scrollTo(0, 0); return chessGame({ name: id }); }
      const next = await post("/chess/act", { id: g.id, key, act });
      if (act === "cancel") return go("/chess");
      update(next);
    } catch (err) {
      if (act === "join" && err.status === 401) return go("/login");
      $("#status").textContent = errorText(err);
    }
  };

  const onKey = (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft") show(ply - 1);
    else if (e.key === "ArrowRight") show(ply + 1);
  };
  addEventListener("keydown", onKey);

  draw();
  let polled = performance.now();
  const timer = setInterval(() => {
    // ушли со страницы партии — всё выключаем
    if (!root.isConnected) { clearInterval(timer); removeEventListener("keydown", onKey); return; }
    tick();
    const waiting = g.status === "live" || g.status === "seek" || g.status === "open";
    const every = document.hidden ? 4000 : g.status === "open" ? 2000 : 1000;
    if (waiting && !busy && performance.now() - polled >= every) { polled = performance.now(); refresh(); }
  }, 100);
}
