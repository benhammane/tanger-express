// Tanger Express — tout le son est synthetise ici (musique originale, moteur, effets)
let A = null, master, music, sfx, eng, engG, engF, skidG, noiseBuf, on = true, timer = null, step = 0, next = 0, heat = 0, playing = false;
const N = m => 440 * Math.pow(2, (m - 69) / 12);

export function init() {
  if (A) { A.resume?.(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { A = new C(); } catch { return; }
  master = A.createGain(); master.gain.value = on ? 0.8 : 0; const cp = A.createDynamicsCompressor(); master.connect(cp); cp.connect(A.destination);
  music = A.createGain(); music.gain.value = 0.42; music.connect(master); sfx = A.createGain(); sfx.gain.value = 0.75; sfx.connect(master);
  noiseBuf = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = A.createOscillator(); eng.type = 'sawtooth'; const e2 = A.createOscillator(); e2.type = 'square'; e2.detune.value = -1190; eng.frequency.value = e2.frequency.value = 60; engF = A.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 400; engG = A.createGain(); engG.gain.value = 0; eng.connect(engF); e2.connect(engF); engF.connect(engG); engG.connect(sfx); eng.start(); e2.start(); eng.b = e2;
  const sk = A.createBufferSource(); sk.buffer = noiseBuf; sk.loop = true; const bf = A.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1900; bf.Q.value = 3; skidG = A.createGain(); skidG.gain.value = 0; sk.connect(bf); bf.connect(skidG); skidG.connect(sfx); sk.start();
}
export function mute(m) { on = !m; if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, A.currentTime, 0.03); }
export function suspend(p) { if (A) p ? A.suspend() : A.resume(); }

function tone(f, t, d, type = 'sine', g = 0.3, to = null, out = sfx) { const o = A.createOscillator(), v = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(v); v.connect(out); o.start(t); o.stop(t + d + 0.02); }
function noise(t, d, f, g = 0.3, q = 1, type = 'bandpass', out = sfx) { const s = A.createBufferSource(), b = A.createBiquadFilter(), v = A.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b); b.connect(v); v.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); }

export const play = {
  pickup() { [62, 66, 69, 74].forEach((n, i) => tone(N(n + 12), A.currentTime + i * 0.055, 0.25, 'triangle', 0.3)); },
  deliver() { [69, 74, 78, 81, 86].forEach((n, i) => { tone(N(n), A.currentTime + i * 0.07, 0.45, 'triangle', 0.32); tone(N(n + 12), A.currentTime + i * 0.07, 0.3, 'sine', 0.14); }); },
  orange(k = 0) { tone(N(79 + Math.min(k, 12)), A.currentTime, 0.12, 'square', 0.09); tone(N(86 + Math.min(k, 12)), A.currentTime + 0.05, 0.14, 'square', 0.09); },
  near() { noise(A.currentTime, 0.32, 900, 0.5, 1.2); tone(520, A.currentTime, 0.14, 'triangle', 0.14, 900); },
  crash() { noise(A.currentTime, 0.4, 320, 1, 0.7, 'lowpass'); noise(A.currentTime, 0.25, 2600, 0.35, 1); tone(120, A.currentTime, 0.3, 'square', 0.3, 40); },
  knock() { noise(A.currentTime, 0.12, 1500, 0.4, 2); tone(320, A.currentTime, 0.1, 'triangle', 0.2, 150); },
  splash() { noise(A.currentTime, 0.9, 700, 0.9, 0.6); noise(A.currentTime + 0.08, 0.7, 2400, 0.35, 0.7); },
  jump() { tone(240, A.currentTime, 0.3, 'triangle', 0.25, 640); }, land() { noise(A.currentTime, 0.16, 180, 0.7, 0.8, 'lowpass'); },
  turbo() { noise(A.currentTime, 0.7, 1300, 0.4, 0.8); tone(180, A.currentTime, 0.5, 'sawtooth', 0.16, 720); },
  gresil() { const t = A.currentTime; noise(t, 0.7, 5200, 0.30, 0.7); noise(t + 0.05, 0.9, 7400, 0.14, 0.8); }, verse() { const t = A.currentTime; for (let k = 0; k < 6; k++) tone(700 + k * 95 + Math.random() * 60, t + k * 0.07, 0.09, 'sine', 0.10, 520 + k * 110); noise(t, 0.45, 1900, 0.10, 1.4); },
  gresille() { const t = A.currentTime; for (let k = 0; k < 5; k++) noise(t + Math.random() * 0.5, 0.05 + Math.random() * 0.1, 4200 + Math.random() * 4200, 0.05 + Math.random() * 0.06, 2); }, filet(n = 0) { const t = A.currentTime; noise(t, 0.16, 1300 + n * 1500, 0.10, 2.2); tone(480 + n * 520 + Math.random() * 90, t, 0.10, 'sine', 0.05, 560 + n * 600); }, pose() { const t = A.currentTime; noise(t, 0.05, 2600, 0.16, 2.5); tone(1150, t, 0.07, 'triangle', 0.09, 760); }, presse() { const t = A.currentTime; noise(t + 0.08, 0.3, 900, 0.22, 1.2); tone(210, t, 0.12, 'triangle', 0.12, 150); noise(t + 0.25, 0.35, 2100, 0.10, 1.6); },
  cloche() { const t = A.currentTime; tone(1568, t, 0.5, 'sine', 0.20); tone(3136, t, 0.25, 'sine', 0.07); }, caisse() { const t = A.currentTime; noise(t, 0.05, 3600, 0.22, 2); tone(1319, t + 0.05, 0.16, 'square', 0.07); tone(1760, t + 0.13, 0.4, 'triangle', 0.24); },
  meow() { const t = A.currentTime, o = A.createOscillator(), f = A.createBiquadFilter(), v = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(860, t + 0.12); o.frequency.linearRampToValueAtTime(430, t + 0.42); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2100, t + 0.15); f.frequency.linearRampToValueAtTime(800, t + 0.42); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.5, t + 0.06); v.gain.linearRampToValueAtTime(0, t + 0.45); o.connect(f); f.connect(v); v.connect(sfx); o.start(t); o.stop(t + 0.5); },
  honk() { for (const f of [392, 494]) tone(f, A.currentTime, 0.28, 'square', 0.06); }, tick() { tone(1250, A.currentTime, 0.05, 'square', 0.12); },
  boom() { noise(A.currentTime, 0.8, 240, 0.5, 0.6, 'lowpass'); noise(A.currentTime + 0.12, 0.6, 3800, 0.12, 0.7); }, fail() { [62, 58, 55, 50].forEach((n, i) => tone(N(n), A.currentTime + i * 0.13, 0.3, 'triangle', 0.3)); },
  over() { [74, 70, 69, 66, 62].forEach((n, i) => tone(N(n), A.currentTime + i * 0.16, 0.5, 'triangle', 0.32)); }, clameur() { const t = A.currentTime; for (let k = 0; k < 5; k++) noise(t + k * 0.12, 3.2 - k * 0.3, 700 + k * 320, 0.34, 0.9); for (let k = 0; k < 9; k++) tone(300 + Math.random() * 260, t + Math.random() * 0.5, 1.3 + Math.random(), 'sawtooth', 0.02, 520 + Math.random() * 200); },
  canon() { const t = A.currentTime; tone(95, t, 1.4, 'sine', 0.95, 28); noise(t, 1.6, 170, 1, 0.6, 'lowpass'); noise(t + 0.35, 1.8, 120, 0.5, 0.6, 'lowpass'); },
  rafale() { const t = A.currentTime; for (let k = 0; k < 4; k++) noise(t + k * 0.35, 1.5, 420 + k * 160, 0.30, 0.8); },
  go() { tone(N(74), A.currentTime, 0.12, 'square', 0.14); }, start() { tone(N(86), A.currentTime, 0.4, 'square', 0.16); },
};
for (const k in play) { const f = play[k]; play[k] = (...a) => { if (A && on && A.state === 'running') f(...a); }; }

export function engine(v, throttle, drift, active) { if (!A) return; const t = A.currentTime, f = 52 + v * 6.4 + throttle * 12; eng.frequency.setTargetAtTime(f, t, 0.05); eng.b.frequency.setTargetAtTime(f, t, 0.05); engF.frequency.setTargetAtTime(260 + v * 42 + throttle * 300, t, 0.06); engG.gain.setTargetAtTime(active ? 0.05 + throttle * 0.045 : 0, t, 0.06); skidG.gain.setTargetAtTime(active && drift ? 0.16 : 0, t, 0.04); }

// Musique : boucle originale en mode hijaz sur re, rythme de darbouka
const S = 60 / 118 / 4, D = [1, 0, 2, 2, 0, 0, 2, 0, 1, 0, 0, 0, 2, 0, 2, 2], B = [38, 0, 0, 38, 0, 0, 45, 0, 39, 0, 0, 39, 0, 0, 38, 0], B2 = [43, 0, 0, 43, 0, 0, 50, 0, 45, 0, 0, 45, 0, 46, 45, 0];
const P = [[74, 0, 75, 74, 0, 78, 0, 75, 74, 0, 0, 72, 74, 0, 0, 0], [78, 0, 79, 81, 0, 79, 78, 0, 75, 0, 78, 75, 74, 0, 0, 0], [81, 0, 0, 82, 81, 0, 79, 0, 78, 79, 0, 78, 75, 0, 74, 0], [86, 0, 84, 82, 81, 0, 82, 81, 79, 78, 0, 75, 74, 0, 74, 0]], ORD = [0, 1, 0, 2, 0, 1, 3, 2];
function pluck(n, t, g) { const o = A.createOscillator(), o2 = A.createOscillator(), f = A.createBiquadFilter(), v = A.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = N(n); o2.frequency.value = N(n) * 1.003; f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.25); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + 0.4); o.connect(f); o2.connect(f); f.connect(v); v.connect(music); o.start(t); o2.start(t); o.stop(t + 0.42); o2.stop(t + 0.42); }
function sched() {
  if (!A || !playing) return; if (next < A.currentTime) next = A.currentTime + 0.05;
  while (next < A.currentTime + 0.18) { const i = step % 16, bar = Math.floor(step / 16), t = next, d = D[i];
    if (d === 1) { tone(150, t, 0.22, 'sine', 0.8, 62, music); noise(t, 0.03, 900, 0.2, 1, 'bandpass', music); } if (d === 2) { noise(t, 0.06, 3300, 0.42, 1.6, 'bandpass', music); tone(420, t, 0.05, 'triangle', 0.2, 300, music); }
    if (heat > 0 || bar % 8 > 3) noise(t, 0.03, 8200, i % 4 === 2 ? 0.22 : 0.09, 1, 'highpass', music); if (heat > 1 && i % 8 === 4) noise(t, 0.12, 1700, 0.5, 0.8, 'bandpass', music);
    const b = (bar % 4 === 2 ? B2 : B)[i]; if (b) tone(N(b), t, 0.24, 'triangle', 0.62, null, music);
    if (bar > 0 || heat) { const n = P[ORD[bar % 8]][i]; if (n) { pluck(n, t, 0.2); if (heat > 1) pluck(n - 12, t, 0.1); } }
    step++; next += S * (heat > 2 ? 0.94 : 1) * (i % 2 ? 0.94 : 1.06); }
}
export function startMusic() { playing = true; step = 0; next = 0; if (!timer) timer = setInterval(sched, 60); }
export function stopMusic() { playing = false; }
export function setHeat(h) { heat = h; }

let ventG = null, ventF = null;
export function vent(v) { if (!A) return; if (!ventG) { if (!v) return; const s = A.createBufferSource(); s.buffer = noiseBuf; s.loop = true; ventF = A.createBiquadFilter(); ventF.type = 'bandpass'; ventF.Q.value = 0.9; ventG = A.createGain(); ventG.gain.value = 0; s.connect(ventF); ventF.connect(ventG); ventG.connect(sfx); s.start(); } ventG.gain.setTargetAtTime(v * 0.34, A.currentTime, 0.25); ventF.frequency.setTargetAtTime(260 + v * 520, A.currentTime, 0.3); }
