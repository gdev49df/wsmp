import { post, token, apiBase } from "./api.js";
import { t } from "./i18n.js";
import { $, esc, enc, head, toast } from "./ui.js";

// ---- друзья: блок на своей странице и кнопка на чужой ----
async function list() {
  const r = await fetch(apiBase + "/friends", { headers: { Authorization: "Bearer " + token() } });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
const act = (op, nick) => post("/friends/" + op, { nick }, true);
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

const row = (x, btns) => `<div class="frrow"><a href="/player/${enc(x.nick)}" data-link class="frp"><img src="${head(x.nick, 32)}" alt="" width="32" height="32"><span>${esc(x.name)}</span>${x.elo != null ? `<em class="muted">${x.elo} Elo</em>` : ""}</a><div class="frb">${btns}</div></div>`;

// своя страница: список друзей и заявки
export async function friendsPanel(u) {
  const host = $("#view");
  let d;
  try { d = await list(); } catch { return; }
  const draw = () => {
    const sec = (title, arr, fn) => arr.length ? `<h3 class="frh">${title}</h3>${arr.map(fn).join("")}` : "";
    const body =
      sec(t("fr.inc"), d.incoming, (x) => row(x, `<button class="btn2" data-a="accept" data-n="${esc(x.nick)}">${t("fr.acc")}</button><button class="btn2" data-a="remove" data-n="${esc(x.nick)}">${t("fr.cancel")}</button>`)) +
      sec(t("fr.title"), d.friends, (x) => row(x, `<button class="btn2" data-a="remove" data-n="${esc(x.nick)}">${t("fr.rm")}</button>`)) +
      sec(t("fr.out"), d.outgoing, (x) => row(x, `<button class="btn2" data-a="remove" data-n="${esc(x.nick)}">${t("fr.cancel")}</button>`));
    let box = $("#frbox");
    if (!box) { host.insertAdjacentHTML("beforeend", `<div class="panel" id="frbox"></div>`); box = $("#frbox"); }
    box.innerHTML = `<h2>${t("fr.title")}</h2><div class="pad">${body || `<div class="empty">${t("fr.none")}</div>`}</div>`;
    box.querySelectorAll("button[data-a]").forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await act(b.dataset.a, b.dataset.n); d = await list(); draw(); if (b.dataset.a === "accept") toast(t("fr.ok2")); }
      catch { toast(t("fr.err")); b.disabled = false; }
    });
  };
  draw();
}

// чужая страница: кнопка добавить / в друзьях / заявка
export async function friendButton(u, p) {
  const acts = $("#view .cover .nm");
  if (!acts) return;
  const btn = document.createElement("button");
  btn.className = "btn2"; btn.id = "frbtn"; btn.type = "button";
  btn.style.marginTop = "10px";
  acts.append(btn);
  let d;
  try { d = await list(); } catch { btn.remove(); return; }
  const paint = () => {
    const isF = d.friends.some((x) => same(x.nick, p.mcName || p.name));
    const sent = d.outgoing.some((x) => same(x.nick, p.mcName || p.name));
    const inc = d.incoming.some((x) => same(x.nick, p.mcName || p.name));
    btn.textContent = isF ? t("fr.is") : sent ? t("fr.sent") : inc ? t("fr.acc") : t("fr.add");
    btn.dataset.op = isF ? "remove" : sent ? "remove" : inc ? "accept" : "add";
    btn.classList.toggle("on", isF || sent);
  };
  paint();
  btn.onclick = async () => {
    btn.disabled = true;
    const op = btn.dataset.op;
    try {
      const r = await act(op, p.mcName || p.name);
      d = await list(); paint();
      if (op === "add") toast(r.state === "friends" ? t("fr.ok2") : t("fr.ok1"));
      else if (op === "accept") toast(t("fr.ok2"));
    } catch { toast(t("fr.err")); }
    btn.disabled = false;
  };
}
