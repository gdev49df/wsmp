// Звуки партии синтезируются на лету, без файлов.
let ctx;
const KEY = "chess.mute";
export const soundOn = () => { try { return localStorage.getItem(KEY) !== "1"; } catch { return true; } };
export const toggleSound = () => { try { localStorage.setItem(KEY, soundOn() ? "1" : "0"); } catch {} };

const NOTES = {
  move: [[220, 0]], capture: [[160, 0], [110, 0.04]], check: [[520, 0], [660, 0.08]],
  start: [[440, 0], [660, 0.1]], end: [[520, 0], [390, 0.12], [260, 0.24]],
};

export function sound(kind) {
  if (!soundOn()) return;
  try {
    ctx ||= new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    for (const [freq, at] of NOTES[kind] || []) {
      const o = ctx.createOscillator(), v = ctx.createGain(), start = ctx.currentTime + at;
      o.type = "triangle";
      o.frequency.value = freq;
      v.gain.setValueAtTime(0.18, start);
      v.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      o.connect(v).connect(ctx.destination);
      o.start(start);
      o.stop(start + 0.12);
    }
  } catch {}
}
