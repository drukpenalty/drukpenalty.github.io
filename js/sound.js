// =====================================================
// sound.js  -  CROWD, CHANTS, MUSIC, WHISTLE AND BALL SOUNDS
// The sound files are in the audio folder. They were made for this game.
// =====================================================

const FILES = ['crowd', 'goal', 'ooh', 'chant1', 'chant2', 'whistle', 'whistle3', 'kick', 'save', 'post', 'net', 'music'];
const VOLUME = { crowd: 0.5, goal: 1, ooh: 0.85, chant1: 0.55, chant2: 0.55, whistle: 0.5, whistle3: 0.5, kick: 1, save: 0.9, post: 0.9, net: 0.8, music: 0.42 };

let ctx = null; let master = null; const buffers = {}; let enabled = true; let musicOn = true;
let place = 'menu'; let crowd = null; let music = null; let chant = null; let chantTimer = null;

export function setSound(on) { enabled = on; if (master) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05); }
export function setMusic(on) { musicOn = on; scene(place); }

// Phones only allow sound after the first touch, so this is called on every touch
export function wakeSound() {
  if (!ctx) {
    const Machine = window.AudioContext || window.webkitAudioContext; if (!Machine) return;
    ctx = new Machine(); master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 6;
    master.connect(limit).connect(ctx.destination);
    for (const f of FILES) {
      fetch(`audio/${f}.mp3`).then((r) => r.arrayBuffer()).then((data) => new Promise((ok, bad) => { ctx.decodeAudioData(data, ok, bad); }))
        .then((b) => { buffers[f] = b; if (f === 'crowd' || f === 'music') scene(place); }).catch(() => { /* play on without this sound */ });
    }
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

// Stop the sound when the player leaves the game, start it when they come back
document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });

function play(name, { loop = false, gain = 1, fade = 0, rate = 1 } = {}) {
  if (!ctx || !buffers[name]) return null;
  const s = ctx.createBufferSource(); s.buffer = buffers[name]; s.playbackRate.value = rate;
  if (loop) { s.loop = true; s.loopStart = 0.03; s.loopEnd = s.buffer.duration - 0.03; }
  const g = ctx.createGain(); const v = VOLUME[name] * gain; const t = ctx.currentTime;
  g.gain.setValueAtTime(fade ? 0.0001 : v, t); if (fade) g.gain.linearRampToValueAtTime(v, t + fade);
  s.connect(g).connect(master); s.start();
  return { s, g, v };
}
function stop(x, fade = 0.6) { if (!x) return; const t = ctx.currentTime; x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0.0001, t, fade / 3); x.s.stop(t + fade * 1.4); }

// 'menu' = music and a far crowd,  'match' = full crowd with chants
export function scene(name) {
  place = name; if (!ctx) return;
  if (!crowd) crowd = play('crowd', { loop: true, fade: 1 });
  if (crowd) crowd.g.gain.setTargetAtTime(name === 'match' ? crowd.v : crowd.v * 0.35, ctx.currentTime, 0.5);
  if (name === 'menu' && musicOn) { if (!music) music = play('music', { loop: true, fade: 0.8 }); } else { stop(music); music = null; }
  clearTimeout(chantTimer);
  if (name === 'match') chantTimer = setTimeout(singing, 2500); else { stop(chant); chant = null; }
}

// The fans sing for some time, then rest, then sing another song
function singing() {
  stop(chant, 1.5); chant = null;
  if (place !== 'match') return;
  const song = Math.random() < 0.5 ? 'chant1' : 'chant2'; chant = play(song, { loop: true, fade: 1.6, gain: 0.8 });
  const long = (buffers[song] ? buffers[song].duration : 8) * 2;
  chantTimer = setTimeout(() => { stop(chant, 2); chant = null; chantTimer = setTimeout(singing, 5000 + Math.random() * 6000); }, long * 1000);
}
// quieter singing while something big happens
function duck(time) { if (!chant) return; const t = ctx.currentTime; chant.g.gain.cancelScheduledValues(t); chant.g.gain.setTargetAtTime(chant.v * 0.15, t, 0.08); chant.g.gain.setTargetAtTime(chant.v, t + time, 0.8); }

export const sounds = {
  click() {
    if (!ctx || !enabled) return; const t = ctx.currentTime; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.08); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); o.connect(g).connect(master); o.start(t); o.stop(t + 0.09);
  },
  kick(power) { play('kick', { gain: 0.6 + power * 0.4, rate: 0.95 + power * 0.12 }); },
  net() { play('net'); },
  post() { play('post'); },
  save() { play('save'); },
  cheer() { duck(4); play('goal', { rate: 0.97 + Math.random() * 0.06 }); },
  groan() { duck(2); play('ooh', { rate: 0.96 + Math.random() * 0.08 }); },
  whistle(times = 1) { play(times > 1 ? 'whistle3' : 'whistle'); },
};
