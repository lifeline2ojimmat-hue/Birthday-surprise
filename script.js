/* =====================================================================
   Atika's Birthday Surprise — script.js
   1) Secret lock screen   2) Birthday site   3) Built-in song
   ===================================================================== */
const $ = id => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- small helpers ---------- */
let toastTimer;
function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}


/* =====================================================================
   SOUND EFFECTS  (tiny synthesized sounds — no audio files needed)
   typing blip on every digit, soft buzz when wrong, chime on unlock
   ===================================================================== */
const sfx = (() => {
  let ctx = null;
  function ready() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch (e) { ctx = null; }
    return ctx;
  }
  function tone(freq, start, dur, type = "sine", vol = 0.12, slideTo = null) {
    const c = ready(); if (!c) return;
    const t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.03);
  }
  const notes = [659.25, 783.99, 880.0, 1046.5];            // E5 G5 A5 C6 (cute rising keys)
  return {
    wake: ready,
    tap()   { tone(520, 0, .09, "triangle", .10); tone(780, .05, .12, "sine", .08); },
    key(i)  { tone(notes[i % 4], 0, .16, "sine", .13); tone(notes[i % 4] * 2, 0, .07, "triangle", .04); },
    back()  { tone(330, 0, .07, "triangle", .08); },
    wrong() { tone(220, 0, .16, "square", .05, 150); tone(196, .17, .22, "square", .05, 120); },
    open()  { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, k) => tone(f, k * .09, .5, "sine", .12)); },
    pop()   { tone(700, 0, .08, "triangle", .07, 1100); }
  };
})();

/* =====================================================================
   1) SECRET LOCK SCREEN
   The code is never written in plain text here — only a scrambled
   fingerprint of it is stored. (Good enough for a surprise; it is not
   bank-level security.)
   ===================================================================== */
const CODE_FINGERPRINT = 9005501165648241;
function fingerprint(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
const isCorrect = code => fingerprint("atika-lock:" + code) === CODE_FINGERPRINT;

const lock = $("lock");
const lockBtn = $("lockBtn");
const lockPanel = $("lockPanel");
const lockMsg = $("lockMsg");
const pins = [0, 1, 2, 3].map(i => $("pin" + i));
let unlocking = false;

/* floating hearts / flowers / stars behind the lock */
function spawnLockItem() {
  if (!lock || lock.classList.contains("gone")) return;
  const layer = $("lockFloat");
  if (Math.random() < 0.35) {
    const pics = ["growing-heart", "pixel-heart", "mending-heart", "heart-hands", "envelope"];
    const img = document.createElement("img");
    img.className = "f-img";
    img.src = "assets/stickers/" + pics[Math.floor(Math.random() * pics.length)] + ".webp";
    img.alt = "";
    img.style.left = Math.random() * 90 + "%";
    img.style.width = 28 + Math.random() * 22 + "px";
    img.style.animationDuration = 8 + Math.random() * 6 + "s";
    img.style.setProperty("--sway", (Math.random() * 60 - 30) + "px");
    img.style.setProperty("--turn", (Math.random() * 120 - 60) + "deg");
    layer.appendChild(img);
    setTimeout(() => img.remove(), 15000);
    return;
  }
  const item = document.createElement("span");
  item.className = "f-item";
  const symbols = ["♥", "♡", "✦", "✧", "🌸", "🌷", "💗", "✨", "🌺"];
  item.textContent = symbols[Math.floor(Math.random() * symbols.length)];
  item.style.left = Math.random() * 96 + "%";
  item.style.fontSize = 14 + Math.random() * 20 + "px";
  item.style.animationDuration = 7 + Math.random() * 6 + "s";
  item.style.setProperty("--sway", (Math.random() * 60 - 30) + "px");
  item.style.setProperty("--turn", (Math.random() * 160 - 80) + "deg");
  layer.appendChild(item);
  setTimeout(() => item.remove(), 14000);
}
let lockFloatTimer = null;
if (!reduceMotion) {
  for (let i = 0; i < 8; i++) setTimeout(spawnLockItem, i * 350);
  lockFloatTimer = setInterval(spawnLockItem, window.innerWidth < 600 ? 700 : 480);
}

/* tap the lock -> shackle pops, panel slides in */
function armLock() {
  if (lock.classList.contains("armed")) return;
  lock.classList.add("armed");
  sfx.tap();
  primeSong();                                   // lets the song start later on phones
  setTimeout(() => pins[0].focus({ preventScroll: true }), 650);
}
lockBtn.addEventListener("click", armLock);

/* four digit boxes */
function readCode() { return pins.map(p => p.value).join(""); }
function clearPins() { pins.forEach(p => { p.value = ""; p.classList.remove("filled"); }); }

pins.forEach((input, i) => {
  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "").slice(-1);
    input.classList.toggle("filled", !!input.value);
    if (input.value) { sfx.key(i); if (navigator.vibrate) navigator.vibrate(12); }
    if (input.value && i < pins.length - 1) pins[i + 1].focus();
    if (readCode().length === 4) setTimeout(checkCode, 180);
  });
  input.addEventListener("keydown", e => {
    if (e.key === "Backspace" && !input.value && i > 0) {
      sfx.back();
      pins[i - 1].value = "";
      pins[i - 1].classList.remove("filled");
      pins[i - 1].focus();
    } else if (e.key === "ArrowLeft" && i > 0) pins[i - 1].focus();
    else if (e.key === "ArrowRight" && i < 3) pins[i + 1].focus();
    else if (e.key === "Enter") checkCode();
  });
  input.addEventListener("focus", () => input.select());
  input.addEventListener("paste", e => {
    e.preventDefault();
    const digits = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 4);
    digits.split("").forEach((d, k) => { pins[k].value = d; pins[k].classList.add("filled"); });
    (pins[Math.min(digits.length, 3)]).focus();
    if (digits.length === 4) setTimeout(checkCode, 180);
  });
});
$("unlockBtn").addEventListener("click", checkCode);

function wrongCode() {
  lockMsg.innerHTML = "";
  const img = document.createElement("img");
  img.src = "assets/stickers/crying-heart.webp";
  img.alt = "";
  lockMsg.appendChild(img);
  lockMsg.appendChild(document.createTextNode("Oops! That's not the secret code."));
  lockMsg.classList.add("error");
  lockPanel.classList.remove("shake");
  void lockPanel.offsetWidth;                    // restart the shake
  lockPanel.classList.add("shake");
  sfx.wrong();
  if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  setTimeout(() => { clearPins(); pins[0].focus(); }, 380);
}

function checkCode() {
  if (unlocking) return;
  const code = readCode();
  if (code.length < 4) {
    lockMsg.classList.add("error");
    lockMsg.textContent = "Enter all 4 digits, Atika ♡";
    return;
  }
  if (!isCorrect(code)) { wrongCode(); return; }

  /* correct! */
  unlocking = true;
  pins.forEach(p => p.blur());
  lockMsg.classList.remove("error");
  lockMsg.textContent = "Unlocked! 💗";
  lock.classList.add("unlocked");
  sfx.open();
  heartBurst();
  playSong();                                    // starts inside the user's own tap/typing
  setTimeout(() => {
    $("site").hidden = false;
    $("site").classList.add("reveal");
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    startSiteHearts();
    lock.classList.add("leaving");
  }, 1000);
  setTimeout(() => {
    lock.classList.add("gone");
    clearInterval(lockFloatTimer);
    $("lockFloat").innerHTML = "";
    if (!song.paused) return;
    $("musicBtn").classList.add("nudge");        // gentle hint if the browser blocked autoplay
    showToast("Tap the ♫ button to play your song 🎶");
  }, 2300);
}

function heartBurst() {
  const r = lockBtn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const bits = ["💗", "✨", "💖", "🌸", "✦", "💕", "🌷"];
  for (let i = 0; i < 26; i++) {
    const b = document.createElement("span");
    b.className = "burst";
    b.textContent = bits[i % bits.length];
    const a = (Math.PI * 2 * i) / 26 + Math.random() * .4;
    const d = 90 + Math.random() * 190;
    b.style.left = cx + "px";
    b.style.top = cy + "px";
    b.style.setProperty("--dx", Math.cos(a) * d + "px");
    b.style.setProperty("--dy", Math.sin(a) * d + "px");
    b.style.setProperty("--rot", (Math.random() * 120 - 60) + "deg");
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1600);
  }
}

/* =====================================================================
   3) BUILT-IN SONG  (assets/audio/song.mp3 — 02:50 to the end, ~45 s)
   The clip itself is cut from 02:50, so it can never start from the
   beginning of the full track. Set LOOP_SONG = true to repeat it.
   ===================================================================== */
const LOOP_SONG = false;
const song = $("song");
const musicBtn = $("musicBtn");
const playBtn = $("playBtn");
song.loop = LOOP_SONG;

const fmt = s => {
  s = Math.max(0, Math.floor(s || 0));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

function setPlayingUI(on) {
  [musicBtn, $("wavePlayer")].forEach(el => el && el.classList.toggle("is-playing", on));
  musicBtn.setAttribute("aria-label", on ? "Pause song" : "Play song");
  playBtn.setAttribute("aria-label", on ? "Pause song" : "Play song");
  if (on) musicBtn.classList.remove("nudge");
}

/* phones only allow audio after a tap, so we "warm up" the audio on the lock tap */
let primed = false;
function primeSong() {
  if (primed) return;
  primed = true;
  song.muted = true;
  const p = song.play();
  if (p && p.then) {
    p.then(() => { song.pause(); song.currentTime = 0; song.muted = false; })
     .catch(() => { song.muted = false; });
  } else { song.pause(); song.muted = false; }
}

function playSong() {
  song.muted = false;
  const p = song.play();
  if (p && p.catch) p.catch(() => { setPlayingUI(false); });
}
function toggleSong() {
  if (song.paused) {
    if (song.ended) song.currentTime = 0;
    playSong();
  } else {
    song.pause();
  }
}
musicBtn.addEventListener("click", toggleSong);
playBtn.addEventListener("click", toggleSong);

song.addEventListener("playing", () => setPlayingUI(true));
song.addEventListener("pause", () => setPlayingUI(false));
song.addEventListener("ended", () => {
  setPlayingUI(false);
  song.currentTime = 0;
  $("timeNow").textContent = "0:00";
  drawWave();
});
song.addEventListener("loadedmetadata", () => { $("timeTotal").textContent = fmt(song.duration); drawWave(); });
song.addEventListener("timeupdate", () => { $("timeNow").textContent = fmt(song.currentTime); });

/* ---------- pink heart-shaped waveform that follows the real song ----------
   AMP = loudness of the song (10 readings per second, measured from the clip),
   so the bars move exactly with the music. Works offline / on any host. */
const AMP = [0.02, 0.05, 0.1, 0.13, 0.16, 0.23, 0.32, 0.34, 0.36, 0.45, 0.57, 0.6, 0.56, 0.52, 0.45, 0.39, 0.42, 0.45, 0.43, 0.46, 0.51, 0.51, 0.56, 0.6, 0.58, 0.56, 0.57, 0.56, 0.53, 0.58, 0.67, 0.56, 0.49, 0.6, 0.71, 0.76, 0.79, 0.75, 0.64, 0.55, 0.5, 0.45, 0.39, 0.38, 0.39, 0.36, 0.43, 0.64, 0.74, 0.65, 0.61, 0.61, 0.57, 0.56, 0.6, 0.7, 0.76, 0.64, 0.52, 0.5, 0.57, 0.63, 0.71, 0.77, 0.63, 0.52, 0.66, 0.83, 0.77, 0.62, 0.65, 0.8, 0.84, 0.69, 0.55, 0.53, 0.54, 0.49, 0.53, 0.68, 0.79, 0.82, 0.8, 0.76, 0.77, 0.77, 0.71, 0.68, 0.77, 0.83, 0.7, 0.49, 0.51, 0.76, 0.79, 0.67, 0.63, 0.62, 0.63, 0.74, 0.73, 0.63, 0.68, 0.7, 0.63, 0.57, 0.5, 0.48, 0.68, 0.83, 0.75, 0.63, 0.64, 0.72, 0.77, 0.84, 0.75, 0.47, 0.44, 0.71, 0.82, 0.72, 0.64, 0.59, 0.58, 0.71, 0.8, 0.71, 0.64, 0.6, 0.51, 0.47, 0.51, 0.61, 0.75, 0.74, 0.61, 0.62, 0.73, 0.8, 0.81, 0.87, 0.82, 0.6, 0.44, 0.45, 0.49, 0.57, 0.66, 0.63, 0.59, 0.71, 0.79, 0.69, 0.66, 0.66, 0.55, 0.38, 0.36, 0.56, 0.78, 0.82, 0.66, 0.55, 0.67, 0.81, 0.84, 0.86, 0.77, 0.61, 0.66, 0.82, 0.83, 0.72, 0.61, 0.55, 0.54, 0.63, 0.74, 0.69, 0.57, 0.43, 0.37, 0.49, 0.73, 0.82, 0.71, 0.62, 0.61, 0.66, 0.75, 0.83, 0.87, 0.86, 0.68, 0.46, 0.45, 0.68, 0.81, 0.72, 0.66, 0.65, 0.59, 0.64, 0.78, 0.78, 0.67, 0.48, 0.26, 0.22, 0.34, 0.49, 0.66, 0.74, 0.64, 0.6, 0.68, 0.77, 0.81, 0.84, 0.85, 0.73, 0.62, 0.57, 0.52, 0.57, 0.69, 0.68, 0.54, 0.56, 0.75, 0.73, 0.63, 0.58, 0.53, 0.54, 0.67, 0.72, 0.59, 0.54, 0.55, 0.61, 0.72, 0.8, 0.82, 0.82, 0.75, 0.57, 0.47, 0.65, 0.82, 0.73, 0.63, 0.61, 0.58, 0.63, 0.77, 0.79, 0.71, 0.68, 0.65, 0.6, 0.56, 0.54, 0.62, 0.76, 0.67, 0.48, 0.51, 0.69, 0.83, 0.89, 0.86, 0.71, 0.6, 0.59, 0.59, 0.64, 0.66, 0.6, 0.55, 0.63, 0.75, 0.65, 0.46, 0.4, 0.41, 0.5, 0.62, 0.7, 0.69, 0.65, 0.6, 0.57, 0.57, 0.59, 0.57, 0.53, 0.51, 0.51, 0.49, 0.44, 0.45, 0.44, 0.39, 0.33, 0.36, 0.44, 0.46, 0.43, 0.45, 0.48, 0.47, 0.44, 0.41, 0.4, 0.41, 0.39, 0.39, 0.38, 0.35, 0.33, 0.31, 0.3, 0.29, 0.27, 0.26, 0.23, 0.2, 0.19, 0.18, 0.17, 0.17, 0.17, 0.16, 0.15, 0.15, 0.14, 0.13, 0.12, 0.11, 0.11, 0.1, 0.1, 0.1, 0.09, 0.08, 0.08, 0.11, 0.15, 0.18, 0.17, 0.17, 0.16, 0.15, 0.15, 0.15, 0.14, 0.14, 0.13, 0.12, 0.12, 0.11, 0.11, 0.11, 0.1, 0.09, 0.09, 0.09, 0.09, 0.09, 0.08, 0.08, 0.08, 0.09, 0.1, 0.09, 0.09, 0.09, 0.09, 0.08, 0.07, 0.06, 0.06, 0.06, 0.05, 0.05, 0.05, 0.05, 0.05, 0.04, 0.03, 0.03, 0.04, 0.04, 0.03, 0.03, 0.03, 0.04, 0.03, 0.02, 0.02, 0.02, 0.03, 0.04, 0.05, 0.04, 0.04, 0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
const wCanvas = $("waveCanvas");
const wCtx = wCanvas.getContext("2d");
const BARS = 54;

/* heart outline -> top/bottom of every bar in the middle of the wave */
const heartCols = (() => {
  const cols = Array.from({ length: BARS }, () => ({ top: Infinity, bot: -Infinity }));
  const zone = 0.42;                                   // heart takes the middle 42% of the width
  for (let t = 0; t < Math.PI * 2; t += 0.004) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const pos = 0.5 + (x / 17) * (zone / 2);
    const i = Math.round(pos * BARS - 0.5);
    if (i < 0 || i >= BARS) continue;
    cols[i].top = Math.min(cols[i].top, -y);           // screen y grows downward
    cols[i].bot = Math.max(cols[i].bot, -y);
  }
  return cols.map(c => (c.top === Infinity ? null : { top: c.top / 17, bot: c.bot / 17 }));
})();

function ampAt(t) {
  const f = Math.max(0, t) * 10, i = Math.floor(f), k = f - i;
  const a = AMP[Math.min(i, AMP.length - 1)] || 0, b = AMP[Math.min(i + 1, AMP.length - 1)] || 0;
  return a + (b - a) * k;
}

function sizeWave() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = wCanvas.clientWidth, h = wCanvas.clientHeight;
  if (!w || !h) return false;
  if (wCanvas.width !== Math.round(w * dpr)) { wCanvas.width = Math.round(w * dpr); wCanvas.height = Math.round(h * dpr); }
  wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return true;
}

function drawWave() {
  if (!sizeWave()) return;
  const w = wCanvas.clientWidth, h = wCanvas.clientHeight, mid = h / 2;
  const dur = song.duration || 45, now = song.currentTime || 0;
  const live = song.paused ? 0.35 : ampAt(now);        // current loudness
  const prog = now / dur;
  const slot = w / BARS, bw = Math.max(2.4, slot * 0.46);
  wCtx.clearRect(0, 0, w, h);

  for (let i = 0; i < BARS; i++) {
    const x = (i + 0.5) / BARS;
    const bar = ampAt(x * dur);
    let top, bot;
    const hc = heartCols[i];
    if (hc) {                                          // heart in the middle
      const boost = 0.86 + live * 0.3;
      top = mid + hc.top * (h * 0.46) * boost - h * 0.04;
      bot = mid + hc.bot * (h * 0.46) * boost - h * 0.04;
    } else {                                           // little bars at the sides follow the song
      const half = (0.07 + bar * 0.2 + (song.paused ? 0 : live * 0.07)) * h * (0.55 + 0.45 * Math.sin(x * 40) ** 2);
      top = mid - half; bot = mid + half;
    }
    const played = x <= prog;
    wCtx.fillStyle = played ? "#ffffff" : "rgba(255,255,255,.62)";
    const bx = i * slot + (slot - bw) / 2, bh = Math.max(bw, bot - top), r = bw / 2;
    wCtx.beginPath();
    if (wCtx.roundRect) wCtx.roundRect(bx, top, bw, bh, r); else wCtx.rect(bx, top, bw, bh);
    wCtx.fill();
  }
  /* thin playhead */
  if (prog > 0 && prog < 1) {
    wCtx.fillStyle = "rgba(255,255,255,.95)";
    wCtx.fillRect(prog * w - 1, mid - h * 0.5, 2, h);
  }
}
let waveRaf = null;
function waveLoop() { drawWave(); waveRaf = song.paused ? null : requestAnimationFrame(waveLoop); }
song.addEventListener("playing", () => { if (!waveRaf) waveLoop(); });
["pause", "ended", "seeked", "timeupdate"].forEach(ev => song.addEventListener(ev, () => { if (song.paused) drawWave(); }));
window.addEventListener("resize", drawWave);
if (window.ResizeObserver) new ResizeObserver(drawWave).observe(wCanvas);
/* tap / drag the wave to jump inside the song */
function seekFromEvent(e) {
  if (!song.duration) return;
  const r = wCanvas.getBoundingClientRect();
  song.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * song.duration;
  drawWave();
}
wCanvas.addEventListener("pointerdown", e => { seekFromEvent(e); wCanvas.setPointerCapture(e.pointerId); wCanvas.onpointermove = seekFromEvent; });
wCanvas.addEventListener("pointerup", () => { wCanvas.onpointermove = null; });

/* =====================================================================
   2) THE BIRTHDAY SITE (your original features, kept)
   ===================================================================== */
const hero = $("hero");
const letterSection = $("letterSection");
const giftSection = $("giftSection");
const cakeSection = $("cakeSection");

// Secret envelope
$("openLetter").addEventListener("click", () => {
  $("envelope").classList.add("open");
  createHearts(12);
  setTimeout(() => {
    hero.classList.add("hidden");
    letterSection.classList.remove("hidden");
    letterSection.scrollIntoView({ behavior: "smooth" });
  }, 500);
});

// Reveal gift
$("showGift").addEventListener("click", () => {
  giftSection.classList.remove("hidden");
  giftSection.scrollIntoView({ behavior: "smooth" });
});

// Open gift box
$("unwrap").addEventListener("click", () => {
  $("giftBox").classList.add("open");
  $("giftMessage").classList.remove("hidden");
  $("unwrap").textContent = "Gift Opened ❤️";
  $("unwrap").disabled = true;
  createHearts(30);
  setTimeout(() => {
    cakeSection.classList.remove("hidden");
    cakeSection.scrollIntoView({ behavior: "smooth" });
  }, 1400);
});

// Birthday candle
$("blowCandle").addEventListener("click", () => {
  $("flame").classList.add("off");
  $("candleMessage").textContent = "May all your beautiful wishes come true, Atika! ❤️";
  $("blowCandle").textContent = "Wish Made ✨";
  $("blowCandle").disabled = true;
  createHearts(40);
  showToast("Your wish has been sent with love! 💗");
});

// Countdown to 13 December 2026 (then to the next 13 December)
function updateCountdown() {
  const now = new Date();
  const target = new Date(2026, 11, 13, 0, 0, 0);
  const endOfDay = new Date(2026, 11, 14, 0, 0, 0);
  let next = target;
  let birthdayToday = false;

  if (now >= endOfDay) {
    next = new Date(now.getFullYear() + (now >= new Date(now.getFullYear(), 11, 14) ? 1 : 0), 11, 13);
  } else if (now >= target) {
    birthdayToday = true;
  }

  const diff = birthdayToday ? 0 : Math.max(0, next - now);
  $("days").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
  $("hours").textContent = String(Math.floor(diff / 3600000) % 24).padStart(2, "0");
  $("minutes").textContent = String(Math.floor(diff / 60000) % 60).padStart(2, "0");
  $("seconds").textContent = String(Math.floor(diff / 1000) % 60).padStart(2, "0");

  const title = $("countTitle");
  const note = $("countNote");
  if (birthdayToday) {
    title.innerHTML = "It's <span>Atika's Day!</span> 🎂";
    note.textContent = "Happy Birthday, Atika! Today is all yours ♡";
  } else {
    title.innerHTML = "Counting Down To <span>Atika's Day</span>";
    note.textContent = "Until " + next.getDate() + " December " + next.getFullYear() + " ♡";
  }
}
updateCountdown();
setInterval(updateCountdown, 1000);

// Floating hearts and flower sparkles (start after unlock)
function createHeart() {
  const heart = document.createElement("div");
  heart.className = "float-heart";
  const decorations = ["♥", "♡", "💗", "🌸", "✦", "✨", "🌷"];
  heart.textContent = decorations[Math.floor(Math.random() * decorations.length)];
  heart.style.left = Math.random() * 100 + "vw";
  heart.style.fontSize = (12 + Math.random() * 20) + "px";
  heart.style.animationDuration = (4 + Math.random() * 4) + "s";
  document.body.appendChild(heart);
  setTimeout(() => heart.remove(), 8000);
}
function createHearts(amount) {
  for (let i = 0; i < amount; i++) setTimeout(createHeart, i * 100);
}
let siteHeartTimer = null;
function startSiteHearts() {
  if (siteHeartTimer || reduceMotion) return;
  siteHeartTimer = setInterval(createHeart, 1100);
}

// Tap/click the background to make a tiny heart appear (ignore controls and cards)
document.addEventListener("click", event => {
  if (document.body.classList.contains("locked")) return;
  if (event.target.closest("button, a, input, label, audio, canvas, .letter-card, .music-card, .polaroid, .lightbox, .lock")) return;
  const heart = document.createElement("span");
  heart.className = "tap-heart";
  heart.textContent = ["💗", "♡", "✨"][Math.floor(Math.random() * 3)];
  heart.style.left = event.clientX + "px";
  heart.style.top = event.clientY + "px";
  document.body.appendChild(heart);
  setTimeout(() => heart.remove(), 1000);
});

// Back-to-top shortcut
const topBtn = $("topBtn");
window.addEventListener("scroll", () => {
  topBtn.classList.toggle("visible", window.scrollY > 450);
}, { passive: true });
topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));


/* Memories gallery: tap a picture to see it bigger */
const lightbox = $("lightbox");
document.querySelectorAll(".polaroid").forEach(card => {
  card.addEventListener("click", () => {
    const img = card.querySelector("img");
    $("lbImg").src = img.currentSrc || img.src;
    $("lbImg").alt = img.alt;
    $("lbCap").textContent = card.querySelector("figcaption").textContent;
    lightbox.hidden = false;
    sfx.pop();
  });
});
function closeLightbox() { lightbox.hidden = true; }
$("lbClose").addEventListener("click", closeLightbox);
lightbox.addEventListener("click", e => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeLightbox(); });
