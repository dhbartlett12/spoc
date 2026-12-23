/** Menu and era music. credits.json is fetched on demand; each OGG loads only when it starts. */

export interface TrackCredit {
  filename: string;
  role: string;
  title: string;
  composer: string;
  performer: string;
  source_url: string;
  composition_license: string;
  recording_license: string;
}

type SetName = "menu" | "ancient" | "medieval";

const VOL_KEY = "spoc-music";
const ON_KEY = "spoc-music-on";

let tracks: TrackCredit[] = [];
let loading: Promise<void> | null = null;
let musicVol = 0.55;
let masterVol = 1;
let musicOn = true;
let current: HTMLAudioElement | null = null;
let fading: HTMLAudioElement | null = null;
let want: SetName = "menu";
let index = 0;
let fadeTimer = 0;
let onCredits: (() => void) | null = null;

export function loadMusicPrefs() {
  try {
    const raw = localStorage.getItem(VOL_KEY);
    const n = raw == null || raw === "" ? NaN : Number(raw);
    if (Number.isFinite(n)) musicVol = Math.max(0, Math.min(1, n));
    musicOn = localStorage.getItem(ON_KEY) !== "0";
  } catch { /* private mode */ }
}

export function musicVolume() {
  return musicVol;
}

export function musicEnabled() {
  return musicOn;
}

export function setMusicVolume(n: number) {
  musicVol = Math.max(0, Math.min(1, n));
  try { localStorage.setItem(VOL_KEY, String(musicVol)); } catch { /* ignore */ }
  if (current) current.volume = musicOn ? musicVol * masterVol : 0;
}

export function setMusicMaster(n: number) {
  masterVol = Math.max(0, Math.min(1, n));
  if (current) current.volume = musicOn ? musicVol * masterVol : 0;
}

function heard() {
  return musicOn ? musicVol * masterVol : 0;
}

export function setMusicOn(on: boolean) {
  musicOn = on;
  try { localStorage.setItem(ON_KEY, on ? "1" : "0"); } catch { /* ignore */ }
  if (!on) stopMusic();
  else cue(want);
}

export function trackCredits(): TrackCredit[] {
  return tracks;
}

export function onCreditsLoaded(fn: () => void) {
  onCredits = fn;
}

function roleSet(role: string): SetName | null {
  if (role === "main menu" || role === "menu") return "menu";
  if (role === "ancient") return "ancient";
  if (role === "medieval") return "medieval";
  return null;
}

export function loadTracks() {
  if (tracks.length) return Promise.resolve();
  if (loading) return loading;
  loading = fetch("./music/credits.json")
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { tracks?: TrackCredit[] } | null) => {
      tracks = Array.isArray(data?.tracks) ? data!.tracks.filter((t) => t && t.filename) : [];
      onCredits?.();
    })
    .catch(() => { tracks = []; });
  return loading;
}

function pool(set: SetName) {
  return tracks.filter((t) => roleSet(t.role) === set);
}

function stopMusic() {
  window.clearInterval(fadeTimer);
  if (current) { current.pause(); current.removeAttribute("src"); current.load(); current = null; }
  if (fading) { fading.pause(); fading.removeAttribute("src"); fading.load(); fading = null; }
}

function cue(set: SetName) {
  want = set;
  if (heard() <= 0) return;
  void loadTracks().then(() => start(set));
}

function start(set: SetName) {
  if (heard() <= 0 || want !== set) return;
  const list = pool(set);
  if (!list.length) return;
  const pick = list[index % list.length];
  if (current && current.dataset.file === pick.filename && !current.paused) return;
  const audio = new Audio();
  audio.preload = "none";
  audio.dataset.file = pick.filename;
  audio.src = `./music/${pick.filename}`;
  audio.loop = false;
  audio.volume = 0;
  audio.addEventListener("ended", () => {
    index += 1;
    cue(want);
  });
  const prev = current;
  current = audio;
  void audio.play().catch(() => { /* autoplay waits for a click */ });
  const started = performance.now();
  window.clearInterval(fadeTimer);
  fadeTimer = window.setInterval(() => {
    const t = Math.min(1, (performance.now() - started) / 1200);
    audio.volume = heard() * t;
    if (prev) prev.volume = heard() * (1 - t);
    if (t >= 1) {
      window.clearInterval(fadeTimer);
      if (prev) {
        prev.pause();
        prev.removeAttribute("src");
        prev.load();
      }
      fading = null;
    }
  }, 40);
  fading = prev;
}

export function playMenuMusic() {
  if (want !== "menu") index = 0;
  cue("menu");
}

export function playGameMusic(turn: number) {
  const set: SetName = turn >= 121 ? "medieval" : "ancient";
  if (want !== set) index = 0;
  cue(set);
}

export function unlockMusic() {
  if (current?.paused) void current.play().catch(() => undefined);
  else if (!current) cue(want);
}
