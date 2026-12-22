// Правила шахмат. Этот же код встроен в worker.js: ходы проверяет сервер. Клетка 0 = a8, 63 = h1.
export const Chess = (() => {
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const name = (i) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
  const index = (s) => (8 - Number(s[1])) * 8 + "abcdefgh".indexOf(s[0]);
  const colorOf = (p) => (p === p.toUpperCase() ? "w" : "b");
  const other = (c) => (c === "w" ? "b" : "w");
  const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const STAR = [...LINE, ...DIAG];

  function fromFen(fen) {
    const [rows, turn, castle, ep, half, full] = fen.split(" ");
    const b = [];
    for (const c of rows) {
      if (c === "/") continue;
      if (c >= "1" && c <= "8") for (let i = 0; i < Number(c); i++) b.push(null);
      else b.push(c);
    }
    return { b, turn, castle: castle === "-" ? "" : castle, ep: ep === "-" ? -1 : index(ep), half: Number(half) || 0, full: Number(full) || 1 };
  }

  function toFen(p) {
    let rows = "";
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const c = p.b[r * 8 + f];
        if (!c) { empty++; continue; }
        if (empty) { rows += empty; empty = 0; }
        rows += c;
      }
      if (empty) rows += empty;
      if (r < 7) rows += "/";
    }
    return `${rows} ${p.turn} ${p.castle || "-"} ${p.ep < 0 ? "-" : name(p.ep)} ${p.half} ${p.full}`;
  }

  function step(i, df, dr) {
    const f = (i % 8) + df, r = Math.floor(i / 8) + dr;
    return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f;
  }

  /** Бьёт ли сторона by клетку sq. */
  function attacked(b, sq, by) {
    const is = (i, types) => i >= 0 && b[i] && colorOf(b[i]) === by && types.includes(b[i].toLowerCase());
    const pawnRow = by === "w" ? 1 : -1;
    if (is(step(sq, -1, pawnRow), "p") || is(step(sq, 1, pawnRow), "p")) return true;
    if (KNIGHT.some(([df, dr]) => is(step(sq, df, dr), "n"))) return true;
    if (STAR.some(([df, dr]) => is(step(sq, df, dr), "k"))) return true;
    for (const [dirs, types] of [[LINE, "rq"], [DIAG, "bq"]]) {
      for (const [df, dr] of dirs) {
        let i = step(sq, df, dr);
        while (i >= 0 && !b[i]) i = step(i, df, dr);
        if (is(i, types)) return true;
      }
    }
    return false;
  }

  const kingOf = (b, c) => b.indexOf(c === "w" ? "K" : "k");
  const inCheck = (p, c = p.turn) => attacked(p.b, kingOf(p.b, c), other(c));

  function pseudo(p) {
    const out = [], { b, turn } = p;
    const add = (from, to, promo) => out.push(promo ? { from, to, promo } : { from, to });
    for (let from = 0; from < 64; from++) {
      const piece = b[from];
      if (!piece || colorOf(piece) !== turn) continue;
      const t = piece.toLowerCase();
      const free = (i) => i >= 0 && (!b[i] || colorOf(b[i]) !== turn);
      if (t === "p") {
        const dir = turn === "w" ? -1 : 1, home = turn === "w" ? 6 : 1, last = turn === "w" ? 0 : 7;
        const push = (to) => {
          if (Math.floor(to / 8) === last) for (const q of "qrbn") add(from, to, q);
          else add(from, to);
        };
        const one = step(from, 0, dir);
        if (one >= 0 && !b[one]) {
          push(one);
          const two = step(from, 0, dir * 2);
          if (Math.floor(from / 8) === home && !b[two]) add(from, two);
        }
        for (const df of [-1, 1]) {
          const to = step(from, df, dir);
          if (to >= 0 && ((b[to] && colorOf(b[to]) !== turn) || to === p.ep)) push(to);
        }
      } else if (t === "n" || t === "k") {
        for (const [df, dr] of t === "n" ? KNIGHT : STAR) {
          const to = step(from, df, dr);
          if (free(to)) add(from, to);
        }
        if (t === "k") {
          const base = turn === "w" ? 56 : 0, enemy = other(turn);
          const [ks, qs] = turn === "w" ? ["K", "Q"] : ["k", "q"];
          const rook = turn === "w" ? "R" : "r";
          const safe = (...sq) => sq.every((i) => !attacked(b, base + i, enemy));
          const empty = (...sq) => sq.every((i) => !b[base + i]);
          if (from === base + 4) {
            if (p.castle.includes(ks) && b[base + 7] === rook && empty(5, 6) && safe(4, 5, 6)) add(from, base + 6);
            if (p.castle.includes(qs) && b[base] === rook && empty(1, 2, 3) && safe(4, 3, 2)) add(from, base + 2);
          }
        }
      } else {
        for (const [df, dr] of t === "r" ? LINE : t === "b" ? DIAG : STAR) {
          let to = step(from, df, dr);
          while (free(to)) {
            add(from, to);
            if (b[to]) break;
            to = step(to, df, dr);
          }
        }
      }
    }
    return out;
  }

  function apply(p, m) {
    const b = p.b.slice(), piece = b[m.from], t = piece.toLowerCase();
    let capture = !!b[m.to];
    b[m.to] = m.promo ? (p.turn === "w" ? m.promo.toUpperCase() : m.promo) : piece;
    b[m.from] = null;
    if (t === "p" && m.to === p.ep) { b[m.to + (p.turn === "w" ? 8 : -8)] = null; capture = true; }
    if (t === "k" && Math.abs(m.to - m.from) === 2) {
      const [rf, rt] = m.to > m.from ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1];
      b[rt] = b[rf];
      b[rf] = null;
    }
    let castle = p.castle;
    const lose = { 60: "KQ", 4: "kq", 63: "K", 56: "Q", 7: "k", 0: "q" };
    for (const sq of [m.from, m.to]) for (const c of lose[sq] || "") castle = castle.replace(c, "");
    let ep = -1;
    if (t === "p" && Math.abs(m.to - m.from) === 16) {
      const enemy = p.turn === "w" ? "p" : "P";
      if ([-1, 1].some((df) => { const i = step(m.to, df, 0); return i >= 0 && b[i] === enemy; })) ep = (m.from + m.to) / 2;
    }
    return { b, turn: other(p.turn), castle, ep, half: t === "p" || capture ? 0 : p.half + 1, full: p.full + (p.turn === "b" ? 1 : 0) };
  }

  const legal = (p) => pseudo(p).filter((m) => !inCheck(apply(p, m), p.turn));

  /** Ключ позиции для троекратного повторения. */
  const key = (p) => toFen(p).split(" ").slice(0, 4).join(" ");

  /** Может ли сторона c в принципе поставить мат (одного коня или слона мало). */
  function canMate(b, c) {
    const own = b.filter((x) => x && colorOf(x) === c).map((x) => x.toLowerCase()).filter((x) => x !== "k");
    return own.length > 1 || own.some((x) => "pqr".includes(x));
  }

  /** null, пока партия идёт. keys — ключи всех позиций партии. */
  function result(p, keys = []) {
    if (!legal(p).length) return inCheck(p) ? { winner: other(p.turn), reason: "mate" } : { winner: null, reason: "stalemate" };
    if (!canMate(p.b, "w") && !canMate(p.b, "b")) return { winner: null, reason: "material" };
    if (p.half >= 100) return { winner: null, reason: "fifty" };
    const k = key(p);
    if (keys.filter((x) => x === k).length >= 3) return { winner: null, reason: "repeat" };
    return null;
  }

  /** Краткая запись хода: e4, Nf3, O-O, exd5, a8=Q+. */
  function san(p, m) {
    const t = p.b[m.from].toLowerCase(), next = apply(p, m);
    let s;
    if (t === "k" && Math.abs(m.to - m.from) === 2) s = m.to > m.from ? "O-O" : "O-O-O";
    else {
      const capture = !!p.b[m.to] || (t === "p" && m.to === p.ep);
      if (t === "p") s = capture ? name(m.from)[0] + "x" : "";
      else {
        const twins = legal(p).filter((x) => x.to === m.to && x.from !== m.from && p.b[x.from] === p.b[m.from]);
        let which = "";
        if (twins.length) {
          if (!twins.some((x) => x.from % 8 === m.from % 8)) which = name(m.from)[0];
          else if (!twins.some((x) => Math.floor(x.from / 8) === Math.floor(m.from / 8))) which = name(m.from)[1];
          else which = name(m.from);
        }
        s = t.toUpperCase() + which + (capture ? "x" : "");
      }
      s += name(m.to) + (m.promo ? "=" + m.promo.toUpperCase() : "");
    }
    if (inCheck(next)) s += legal(next).length ? "+" : "#";
    return s;
  }

  return { START, name, index, colorOf, fromFen, toFen, legal, apply, inCheck, key, result, canMate, san };
})();
