// All sound is synthesised here; nothing plays until the visitor turns it on.
let ctx, master;

function noise(seconds, shape) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown noise: a quiet room
    d[i] = shape(last, i / d.length);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}

function tone(freq, at, length, volume, type = 'sine', pan = 0) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const p = ctx.createStereoPanner();
  o.type = type;
  o.frequency.value = freq;
  p.pan.value = pan;
  g.gain.setValueAtTime(volume, ctx.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + length);
  o.connect(g).connect(p).connect(master);
  o.start(ctx.currentTime + at);
  o.stop(ctx.currentTime + at + length);
}

export function setSound(on) {
  if (on && !ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    const room = noise(4, (v) => v * 0.5);
    room.loop = true;
    room.connect(master);
    room.start();
    const hum = ctx.createGain();
    hum.gain.value = 0.012;
    hum.connect(master);
    for (const f of [50, 100.4]) {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.connect(hum);
      o.start();
    }
  }
  if (ctx) on ? ctx.resume() : ctx.suspend();
}

export function play(name, pan = 0) {
  if (!ctx || ctx.state !== 'running') return;
  if (name === 'tick') tone(1900, 0, 0.035, 0.12, 'square', pan);
  if (name === 'plug') { tone(150, 0, 0.12, 0.4, 'triangle', pan); tone(2400, 0.01, 0.04, 0.08, 'square', pan); }
  if (name === 'bell') for (let i = 0; i < 6; i++) { tone(1320, i * 0.055, 0.3, 0.07, 'sine', pan); tone(1760, i * 0.055, 0.2, 0.04, 'sine', pan); }
  if (name === 'dial') for (let i = 0; i < 10; i++) tone(900, i * 0.07, 0.03, 0.1, 'square', pan);
}
