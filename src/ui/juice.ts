/** Short, skippable feedback. Nothing here blocks the turn. */

export type Sound = "click" | "move" | "clash" | "coin" | "bell" | "error" | "research" | "build" | "turn";

const KEY = "spoc-effects";
const MASTER = "spoc-master";
const ANIM = "spoc-anim";

interface Pt { q: number; r: number }
interface Slide { id: string; pts: Pt[]; t0: number; dur: number }
interface Lunge { id: string; tq: number; tr: number; t0: number }
interface Ripple { q: number; r: number; t0: number; kind: "tile" | "burst" | "flash" }
export interface Ghost { kind: string; culture: string; color: string; q: number; r: number; t0: number }

let volume = 1;
let masterVol = 1;
let pace: "normal" | "fast" | "off" = "normal";
let ac: AudioContext | null = null;
let master: GainNode | null = null;
const slides: Slide[] = [];
const lunges: Lunge[] = [];
const ripples: Ripple[] = [];
const dead: Ghost[] = [];
let shakeAt = 0;

export function loadVolume() {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem("spoc-volume");
    const n = raw == null || raw === "" ? NaN : Number(raw);
    if (Number.isFinite(n)) volume = Math.max(0, Math.min(1, n));
    const mraw = localStorage.getItem(MASTER);
    const m = mraw == null || mraw === "" ? NaN : Number(mraw);
    if (Number.isFinite(m)) masterVol = Math.max(0, Math.min(1, m));
    const a = localStorage.getItem(ANIM);
    if (a === "fast" || a === "off" || a === "normal") pace = a;
  } catch { /* private mode */ }
}

export function animPace() {
  return pace;
}

export function cycleAnim() {
  pace = pace === "normal" ? "fast" : pace === "fast" ? "off" : "normal";
  try { localStorage.setItem(ANIM, pace); } catch { /* ignore */ }
  return pace;
}

export function animLabel() {
  return pace === "off" ? "Anim off" : pace === "fast" ? "Anim fast" : "Anim";
}

let voiceEnabled = false;
let voiceVol = 0.8;
let lastVoice = "";

export function loadVoice() {
  try {
    voiceEnabled = localStorage.getItem("spoc-voice") === "1";
    const raw = localStorage.getItem("spoc-voice-vol");
    const n = raw == null || raw === "" ? NaN : Number(raw);
    if (Number.isFinite(n)) voiceVol = Math.max(0, Math.min(1, n));
  } catch { /* private mode */ }
}

export function voiceOn() {
  return voiceEnabled;
}

export function voiceVolume() {
  return voiceVol;
}

export function setVoiceOn(on: boolean) {
  voiceEnabled = on;
  try { localStorage.setItem("spoc-voice", on ? "1" : "0"); } catch { /* ignore */ }
  if (!on) cancelVoice();
}

export function setVoiceVolume(n: number) {
  voiceVol = Math.max(0, Math.min(1, n));
  try { localStorage.setItem("spoc-voice-vol", String(voiceVol)); } catch { /* ignore */ }
}

export function cancelVoice() {
  try { window.speechSynthesis?.cancel(); } catch { /* unsupported */ }
}

export function speakPrompt(line: string) {
  if (!voiceEnabled || !line || line === lastVoice) return;
  lastVoice = line;
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(line);
    utter.volume = voiceVol * masterVol;
    utter.rate = 1;
    synth.speak(utter);
  } catch { /* unsupported */ }
}

export function volumeNow() {
  return volume;
}

export function masterNow() {
  return masterVol;
}

export function setMaster(n: number) {
  masterVol = Math.max(0, Math.min(1, n));
  try { localStorage.setItem(MASTER, String(masterVol)); } catch { /* ignore */ }
  if (master) master.gain.value = masterVol;
  return masterVol;
}

export function sfxGain() {
  return volume * masterVol;
}

export function setVolume(n: number) {
  volume = Math.max(0, Math.min(1, n));
  try { localStorage.setItem(KEY, String(volume)); } catch { /* ignore */ }
  if (master) master.gain.value = masterVol;
  return volume;
}

export function setAnim(next: "normal" | "fast" | "off") {
  pace = next;
  try { localStorage.setItem(ANIM, pace); } catch { /* ignore */ }
}

export function volumeLabel() {
  if (volume <= 0.05) return "Muted";
  if (volume < 0.7) return "Soft";
  return "Sound";
}

/** Cycle full, soft, muted. The choice stays in this browser. */
export function cycleVolume() {
  volume = volume > 0.7 ? 0.4 : volume > 0.05 ? 0 : 1;
  try { localStorage.setItem(KEY, String(volume)); } catch { /* ignore */ }
  if (master) master.gain.value = masterVol;
  return volume;
}

function audio(): { ctx: AudioContext; master: GainNode } | null {
  if (volume <= 0 || masterVol <= 0) return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ac) {
    ac = new Ctor();
    master = ac.createGain();
    master.connect(ac.destination);
  }
  master!.gain.value = masterVol;
  if (ac.state === "suspended") void ac.resume();
  return { ctx: ac, master: master! };
}

function tone(freq: number, dur: number, type: OscillatorType, gain = 0.2) {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const o = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain * volume * masterVol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(a.master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain = 0.15) {
  const a = audio();
  if (!a) return;
  const n = Math.floor(a.ctx.sampleRate * dur);
  const buf = a.ctx.createBuffer(1, n, a.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.ctx.createBufferSource();
  src.buffer = buf;
  const g = a.ctx.createGain();
  const filter = a.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  g.gain.value = gain * volume * masterVol;
  src.connect(filter);
  filter.connect(g);
  g.connect(a.master);
  src.start();
}

export function play(kind: Sound) {
  if (kind === "click") tone(720, 0.05, "sine", 0.12);
  else if (kind === "move") { tone(220, 0.09, "triangle", 0.1); tone(330, 0.07, "sine", 0.06); }
  else if (kind === "clash") { noise(0.12, 0.22); tone(96, 0.16, "square", 0.08); }
  else if (kind === "coin") { tone(880, 0.07, "sine", 0.14); setTimeout(() => tone(1320, 0.1, "sine", 0.12), 70); }
  else if (kind === "bell") { tone(523, 0.22, "sine", 0.16); tone(784, 0.18, "triangle", 0.06); }
  else if (kind === "research") { tone(660, 0.08, "sine", 0.12); setTimeout(() => tone(990, 0.12, "triangle", 0.1), 60); }
  else if (kind === "build") { tone(392, 0.07, "triangle", 0.12); setTimeout(() => tone(523, 0.1, "sine", 0.1), 55); }
  else if (kind === "turn") { tone(294, 0.1, "sine", 0.1); setTimeout(() => tone(440, 0.14, "triangle", 0.08), 80); }
  else { tone(140, 0.12, "sawtooth", 0.08); tone(110, 0.14, "square", 0.05); }
  if (volume <= 0.05 || !navigator.vibrate) return;
  const pat: Record<Sound, number | number[]> = {
    click: 12,
    move: 16,
    clash: 28,
    coin: 14,
    bell: 18,
    error: [18, 36, 18],
    research: 14,
    build: 14,
    turn: 16,
  };
  try { navigator.vibrate(pat[kind]); } catch { /* unsupported */ }
}

export function skip() {
  slides.length = 0;
  lunges.length = 0;
}

export function slide(id: string, pts: Pt[]) {
  if (pts.length < 2 || pace === "off") return;
  const per = pace === "fast" ? 110 : 250;
  slides.push({ id, pts, t0: performance.now(), dur: Math.max(per, (pts.length - 1) * per) });
}

export function motion(id: string, now: number): { a: Pt; b: Pt; t: number } | null {
  const s = slides.find((x) => x.id === id);
  if (!s) return null;
  const u = (now - s.t0) / s.dur;
  if (u >= 1) return null;
  const n = s.pts.length - 1;
  const f = u * n;
  const i = Math.min(n - 1, Math.floor(f));
  return { a: s.pts[i], b: s.pts[i + 1], t: f - i };
}

export function lunge(id: string, tq: number, tr: number) {
  if (pace === "off") return;
  lunges.push({ id, tq, tr, t0: performance.now() });
}

/** 0 at rest, peaks near 0.4 of the way to the target, back to 0. */
export function lungeAmount(id: string, now: number): number {
  const s = lunges.find((x) => x.id === id);
  if (!s) return 0;
  const u = (now - s.t0) / (pace === "fast" ? 120 : 220);
  if (u >= 1) return 0;
  return Math.sin(u * Math.PI) * 0.38;
}

export function lungeTarget(id: string): { tq: number; tr: number } | null {
  return lunges.find((x) => x.id === id) ?? null;
}

export function ripple(q: number, r: number) {
  ripples.push({ q, r, t0: performance.now(), kind: "tile" });
}

export function burst(q: number, r: number) {
  ripples.push({ q, r, t0: performance.now(), kind: "burst" });
}

interface Settle { q: number; r: number; t0: number; name: string; color: string; pop: number }
let settling: Settle | null = null;

export function beginSettle(q: number, r: number, name: string, color: string, pop: number) {
  settling = { q, r, t0: performance.now(), name, color, pop };
  foundFanfare();
}

export function liveSettle(now: number) {
  if (!settling) return null;
  const dur = pace === "off" ? 1 : pace === "fast" ? 700 : 1300;
  const t = (now - settling.t0) / dur;
  if (t >= 1) {
    settling = null;
    return null;
  }
  return { ...settling, t };
}

export function settleTarget() {
  return settling;
}

/** Drum hit, then a horn swell. Original synthesis, silent when muted. */
export function foundFanfare() {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const drum = a.ctx.createOscillator();
  const dg = a.ctx.createGain();
  drum.type = "sine";
  drum.frequency.setValueAtTime(92, t);
  drum.frequency.exponentialRampToValueAtTime(48, t + 0.18);
  dg.gain.setValueAtTime(0.28 * volume, t);
  dg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  drum.connect(dg);
  dg.connect(a.master);
  drum.start(t);
  drum.stop(t + 0.24);
  noise(0.08, 0.12);
  const horn = a.ctx.createOscillator();
  const hg = a.ctx.createGain();
  horn.type = "sawtooth";
  horn.frequency.setValueAtTime(196, t + 0.08);
  horn.frequency.linearRampToValueAtTime(294, t + 0.55);
  hg.gain.setValueAtTime(0.001, t + 0.08);
  hg.gain.exponentialRampToValueAtTime(0.12 * volume, t + 0.28);
  hg.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
  const filter = a.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  horn.connect(filter);
  filter.connect(hg);
  hg.connect(a.master);
  horn.start(t + 0.08);
  horn.stop(t + 1.1);
}

export function flash(q: number, r: number) {
  if (pace === "off") return;
  ripples.push({ q, r, t0: performance.now(), kind: "flash" });
  shakeAt = performance.now();
}

export function liveRipples(now: number) {
  return ripples.filter((r) => now - r.t0 < 280);
}

export function ghost(g: Ghost) {
  if (pace === "off") return;
  dead.push(g);
}

export function ghosts(now: number) {
  return dead.filter((g) => now - g.t0 < 520);
}

export function shakeOffset(now: number) {
  const age = now - shakeAt;
  if (shakeAt === 0 || age < 0 || age > 180) return { x: 0, y: 0 };
  const mag = (1 - age / 180) * 6;
  return { x: Math.sin(age * 0.9) * mag, y: Math.cos(age * 1.2) * mag * 0.55 };
}

export function nudge() {
  shakeAt = performance.now();
  const app = document.getElementById("app");
  if (!app) return;
  app.classList.remove("shake");
  void app.offsetWidth;
  app.classList.add("shake");
}

export function showToast(text: string, bad: boolean) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.toggle("bad", bad);
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
}

export function prune(now: number) {
  for (let i = slides.length - 1; i >= 0; i--) if (now - slides[i].t0 > slides[i].dur) slides.splice(i, 1);
  for (let i = lunges.length - 1; i >= 0; i--) if (now - lunges[i].t0 > 220) lunges.splice(i, 1);
  for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t0 > 280) ripples.splice(i, 1);
  for (let i = dead.length - 1; i >= 0; i--) if (now - dead[i].t0 > 520) dead.splice(i, 1);
}
