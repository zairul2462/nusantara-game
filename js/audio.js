// Simple sounds made with WebAudio (no files).
let ctx = null, master = null, on = true; const last = {};
export function audioUnlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); } catch (e) { ctx = null; }
}
// quiet sounds of people at work, only when you look from close by. pan: -1 left .. 1 right
export function ambient(name, vol, pan = 0) {
  if (!ctx || !on || !(vol > 0.03)) return; const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = Math.min(1, vol) * 0.5; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(master); } else out.connect(master);
  const hit = (type, f, at, dur, v, f2) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur); env(g, at, 0.003, v, dur); o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.05); };
  const rub = (type, f, f2, at, dur, v, q = 1, a = 0.004) => { const s = noise(dur + 0.05), b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(f2, at + dur); env(g, at, a, v, dur); s.connect(b); b.connect(g); g.connect(out); s.start(at); }, r = 0.92 + Math.random() * 0.16;
  if (name === 'chop') { rub('bandpass', 1100 * r, 500, t, 0.09, 0.8, 1.4); hit('triangle', 210 * r, t, 0.1, 0.5, 110); }
  else if (name === 'pick') { hit('sine', 2350 * r, t, 0.22, 0.13); hit('sine', 3720 * r, t, 0.14, 0.07); rub('highpass', 3000, 2000, t, 0.05, 0.25); }
  else if (name === 'hoe') { rub('bandpass', 650 * r, 280, t, 0.16, 0.55, 0.9, 0.02); if (Math.random() < 0.3) rub('highpass', 4200, 5200, t + 0.12, 0.3, 0.1, 0.5, 0.12); }
  else if (name === 'net') { rub('bandpass', 1500 * r, 420, t, 0.34, 0.42, 0.8, 0.03); hit('sine', 420 * r, t + 0.12, 0.09, 0.14, 820); }
  else if (name === 'coins') { for (let i = 0; i < 2; i++) hit('sine', (2900 + i * 760) * r, t + i * 0.07, 0.16, 0.08); }
  else if (name === 'hammer') { hit('square', 330 * r, t, 0.05, 0.14, 200); rub('bandpass', 1900 * r, 900, t, 0.05, 0.5, 2); }
}
export function setSound(v) { on = v; }
export function soundOn() { return on; }
function noise(dur) { const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur | 0), ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function tone(type, f, t, dur, vol, f2) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = ctx.createGain(); env(g, t, 0.005, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05); }
export function play(name, vol = 1) {
  if (!ctx || !on) return; const t = ctx.currentTime;
  const gap = { clash: 0.12, arrow: 0.15, boom: 0.2, blast: 0.25, slam: 0.3, fire: 0.5, splash: 0.3, build: 0.2, die: 0.25 }[name] || 0.05;
  if (last[name] && t - last[name] < gap) return; last[name] = t;
  if (name === 'clash') { const s = noise(0.12); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2800 + Math.random() * 1500; f.Q.value = 4; const g = ctx.createGain(); env(g, t, 0.002, 0.35 * vol, 0.11); s.connect(f); f.connect(g); g.connect(master); s.start(t); tone('square', 1900 + Math.random() * 600, t, 0.06, 0.05 * vol); }
  else if (name === 'arrow') { const s = noise(0.25); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.22); const g = ctx.createGain(); env(g, t, 0.01, 0.15 * vol, 0.2); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'build') { for (let i = 0; i < 2; i++) tone('triangle', 180 + i * 40, t + i * 0.12, 0.08, 0.25 * vol, 90); }
  else if (name === 'done') { tone('triangle', 520, t, 0.12, 0.15, 0); tone('triangle', 780, t + 0.1, 0.18, 0.15); }
  else if (name === 'gong') { tone('sine', 110, t, 2.6, 0.5); tone('sine', 220.5, t, 2.0, 0.22); tone('sine', 331, t, 1.4, 0.12); tone('sine', 523, t, 0.6, 0.06); }
  else if (name === 'alert') { tone('square', 660, t, 0.14, 0.12); tone('square', 495, t + 0.18, 0.2, 0.12); }
  else if (name === 'die') { const s = noise(0.4); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = ctx.createGain(); env(g, t, 0.01, 0.3 * vol, 0.38); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'boom') { tone('sine', 130, t, 0.4, 0.4 * vol, 38); const s = noise(0.3), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = ctx.createGain(); env(g, t, 0.004, 0.3 * vol, 0.28); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'blast') { tone('sine', 110, t, 0.35, 0.3 * vol, 34); const s = noise(0.4), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.35); const g = ctx.createGain(); env(g, t, 0.004, 0.32 * vol, 0.36); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'slam') { tone('sine', 78, t, 0.5, 0.55 * vol, 28); const s = noise(0.45), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480; const g = ctx.createGain(); env(g, t, 0.004, 0.4 * vol, 0.42); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'fire') { tone('sawtooth', 88, t, 0.9, 0.1 * vol, 52); const s = noise(1.1), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.3); f.frequency.exponentialRampToValueAtTime(350, t + 1); const g = ctx.createGain(); env(g, t, 0.12, 0.5 * vol, 0.85); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'splash') { const s = noise(0.5), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.45); const g = ctx.createGain(); env(g, t, 0.02, 0.28 * vol, 0.42); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'ghost') { tone('sine', 330, t, 1.1, 0.16 * vol, 180); tone('sine', 336, t + 0.05, 1.2, 0.14 * vol, 170); tone('triangle', 660, t + 0.15, 0.8, 0.05 * vol, 390); }
  else if (name === 'spell') { [392, 466, 622, 932].forEach((f, i) => tone('sine', f, t + i * 0.07, 0.45, 0.12 * vol)); tone('triangle', 110, t, 0.7, 0.2 * vol, 70); }
  else if (name === 'roar') { tone('sawtooth', 95, t, 1.3, 0.3 * vol, 42); tone('square', 62, t + 0.05, 1.4, 0.16 * vol, 33); const s = noise(1.2), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.2; const g = ctx.createGain(); env(g, t, 0.12, 0.35 * vol, 1); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'doom') { tone('sine', 90, t, 1.8, 0.6 * vol, 24); const s = noise(1.9), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(120, t + 1.7); const g = ctx.createGain(); env(g, t, 0.01, 0.6 * vol, 1.8); s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  else if (name === 'click') tone('sine', 880, t, 0.05, 0.08);
  else if (name === 'order') tone('triangle', 440, t, 0.07, 0.1, 660);
  else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, t + i * 0.16, 0.4, 0.18)); }
  else if (name === 'lose') { [392, 330, 262].forEach((f, i) => tone('triangle', f, t + i * 0.25, 0.5, 0.18)); }
}
