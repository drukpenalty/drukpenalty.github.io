// =====================================================
// kits.js  -  THE JERSEYS
// Paints the shirt of a team: pattern, collar, team badge, number and name.
//
// A kit = { shirt, trim, shorts, socks, pattern, extra }
//   pattern: plain, stripes, pinstripes, hoops, half, sash, band, checks,
//            shoulders, fade, chevron, center, diamonds, sleeves
// All badges and patterns are our own drawings, not real club badges.
// =====================================================

const W = 2048; const H = 1024; const HALF = W / 2;
const BODY = 0.47;                       // the body is this part of one half of the picture; the rest is sleeves

const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
export const PATTERNS = ['plain', 'stripes', 'pinstripes', 'hoops', 'half', 'sash', 'band', 'checks', 'shoulders', 'fade', 'chevron', 'center', 'diamonds', 'sleeves'];
const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

function pattern(c, x0, kit, back) {
  const mid = x0 + HALF / 2; const t = kit.trim; const e = kit.extra || kit.trim; const body = HALF * BODY; const left = mid - body / 2; const right = mid + body / 2;
  c.fillStyle = t;
  const p = kit.pattern;
  if (p === 'stripes') for (let i = -7; i <= 7; i++) if (i % 2 === 0) c.fillRect(mid + i * 46 - 23, 0, 46, H);
  if (p === 'pinstripes') for (let i = -14; i <= 14; i++) c.fillRect(mid + i * 32 - 2.5, 0, 5, H);
  if (p === 'hoops') for (let i = 0; i < 6; i++) c.fillRect(x0, 210 + i * 146, HALF, 73);
  if (p === 'half') c.fillRect(back ? mid : x0, 0, HALF / 2, H);
  if (p === 'sash') { const s = back ? -1 : 1; c.beginPath(); c.moveTo(mid - s * 250, 60); c.lineTo(mid - s * 120, 60); c.lineTo(mid + s * 260, 900); c.lineTo(mid + s * 130, 900); c.fill(); }
  if (p === 'band') { c.fillRect(x0, 350, HALF, 150); c.fillStyle = e; c.fillRect(x0, 338, HALF, 10); c.fillRect(x0, 502, HALF, 10); }
  if (p === 'checks') { const q = 92; for (let y = 0; y < 12; y++) for (let x = -6; x < 6; x++) if ((x + y) & 1) c.fillRect(mid + x * q, y * q, q, q); }
  if (p === 'shoulders') { c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + HALF, 0); c.lineTo(x0 + HALF, 330); c.lineTo(right - 40, 210); c.lineTo(mid, 150); c.lineTo(left + 40, 210); c.lineTo(x0, 330); c.fill(); }
  if (p === 'fade') { const g = c.createLinearGradient(0, 200, 0, H); g.addColorStop(0, alpha(t, 0)); g.addColorStop(1, alpha(t, 0.95)); c.fillStyle = g; c.fillRect(x0, 0, HALF, H); }
  if (p === 'chevron') for (let i = 0; i < 2; i++) { const y = 330 + i * 86; c.beginPath(); c.moveTo(x0, y - 130); c.lineTo(mid, y + 90); c.lineTo(x0 + HALF, y - 130); c.lineTo(x0 + HALF, y - 82); c.lineTo(mid, y + 138); c.lineTo(x0, y - 82); c.fill(); }
  if (p === 'center') { c.fillRect(mid - 62, 0, 124, H); c.fillStyle = e; c.fillRect(mid - 74, 0, 10, H); c.fillRect(mid + 64, 0, 10, H); }
  if (p === 'diamonds') { c.fillStyle = alpha(t, 0.5); for (let y = 0; y < 12; y++) for (let x = -7; x < 8; x++) { const cx = mid + x * 86 + (y & 1 ? 43 : 0); const cy = 90 + y * 86; c.beginPath(); c.moveTo(cx, cy - 34); c.lineTo(cx + 22, cy); c.lineTo(cx, cy + 34); c.lineTo(cx - 22, cy); c.fill(); } }
  if (p === 'sleeves') { c.fillRect(x0, 0, (HALF - body) / 2 - 6, H); c.fillRect(right + 6, 0, HALF, H); }
}

// A shield with the team letters
export function drawBadge(c, x, y, size, kit, short) {
  const s = size / 100;
  c.save(); c.translate(x, y); c.scale(s, s);
  const shield = () => { c.beginPath(); c.moveTo(-44, -50); c.quadraticCurveTo(0, -62, 44, -50); c.lineTo(44, 8); c.quadraticCurveTo(40, 44, 0, 62); c.quadraticCurveTo(-40, 44, -44, 8); c.closePath(); };
  const dark = lum(kit.shirt) < 0.5; const main = kit.trim === kit.shirt ? (dark ? '#ffffff' : '#141a2e') : kit.trim;
  c.fillStyle = main; shield(); c.fill();
  c.save(); shield(); c.clip(); c.fillStyle = alpha(lum(main) > 0.5 ? '#141a2e' : '#ffffff', 0.18); c.fillRect(0, -70, 60, 140); c.restore();
  c.lineWidth = 7; c.strokeStyle = lum(kit.shirt) > 0.6 ? '#141a2e' : '#f4d36a'; shield(); c.stroke();
  c.fillStyle = lum(main) > 0.5 ? '#141a2e' : '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 32px "Arial Narrow", Arial, sans-serif'; c.fillText(short, 0, -8);
  c.beginPath(); c.arc(0, 28, 10, 0, 7); c.fill();
  c.restore();
}

// Colour of the number: must be easy to read on the shirt
function ink(kit) {
  const busy = ['stripes', 'half', 'checks', 'hoops'].includes(kit.pattern);
  const base = busy ? (lum(kit.shirt) + lum(kit.trim)) / 2 : lum(kit.shirt);
  const light = kit.ink ? lum(kit.ink) > 0.5 : base < 0.55;
  return { fill: kit.ink || (light ? '#ffffff' : '#11162a'), edge: light ? '#11162a' : '#ffffff', busy };
}

export function paintShirt(canvas, kit, who) {
  const c = canvas.getContext('2d');
  c.fillStyle = kit.shirt; c.fillRect(0, 0, W, H);
  for (const x0 of [0, HALF]) {
    c.save(); c.beginPath(); c.rect(x0, 0, HALF, H); c.clip();
    pattern(c, x0, kit, x0 > 0);
    c.restore();
  }
  // very light tone-on-tone lines, like a real match shirt
  c.fillStyle = lum(kit.shirt) > 0.5 ? 'rgba(0,0,0,.022)' : 'rgba(255,255,255,.03)';
  for (let i = 0; i < W; i += 26) c.fillRect(i, 0, 11, H);

  const col = ink(kit);
  const write = (text, x, y, size, width) => {
    c.font = `900 ${size}px Impact, "Haettenschweiler", "Arial Narrow Bold", "Roboto Condensed", "Arial Black", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.save(); c.translate(x, y); const w = c.measureText(text).width; c.scale(Math.min(1, width / w), 1);
    c.lineWidth = size * (col.busy ? 0.15 : 0.12); c.strokeStyle = col.busy ? col.edge : (kit.ink ? col.edge : kit.shirt); c.strokeText(text, 0, 0);
    c.fillStyle = col.fill; c.fillText(text, 0, 0); c.restore();
  };
  const backMid = HALF + HALF / 2; const frontMid = HALF / 2;
  const name = (who.name || '').split(' ').slice(-1)[0].toUpperCase();
  write(name, backMid, 218, 74, 360);                    // name on the back
  write(String(who.number), backMid, 462, 390, 350);     // big number on the back
  write(String(who.number), frontMid, 436, 132, 190);    // small number on the front
  drawBadge(c, frontMid + 118, 268, 74, kit, who.short || '');
}

// ---------- GOALKEEPER KIT: always a different bright colour ----------
export function keeperKit(kit, against) {
  const hue = (hex) => { const n = parseInt(hex.slice(1), 16); const r = n >> 16; const g = (n >> 8) & 255; const b = n & 255; const M = Math.max(r, g, b); const m = Math.min(r, g, b); if (M === m) return -1; const h = M === r ? (g - b) / (M - m) : M === g ? 2 + (b - r) / (M - m) : 4 + (r - g) / (M - m); return ((h / 6) + 1) % 1; };
  const choices = [['#c9ea1d', 0.2], ['#ff7a1a', 0.07], ['#8a4fff', 0.72], ['#18c5d9', 0.52], ['#ff4f9a', 0.92]];
  const gap = (a, b) => (b < 0 ? 0.3 : Math.min(Math.abs(a - b), 1 - Math.abs(a - b)));
  const used = [hue(kit.shirt), against ? hue(against.shirt) : -1];
  const best = [...choices].sort((a, b) => Math.min(...used.map((u) => gap(b[1], u))) - Math.min(...used.map((u) => gap(a[1], u))))[0][0];
  return { shirt: best, trim: '#14171f', shorts: '#14171f', socks: best, pattern: 'fade', extra: '#14171f', ink: '#ffffff' };
}

// ---------- SMALL SHIRT PICTURE FOR THE MENUS ----------
const icons = {};
export function shirtPicture(kit) {
  const id = [kit.shirt, kit.trim, kit.extra, kit.pattern].join();
  if (icons[id]) return icons[id];
  const s = document.createElement('canvas'); s.width = 144; s.height = 144; const c = s.getContext('2d'); c.scale(3, 3); c.lineJoin = 'round';
  const body = () => { c.beginPath(); c.moveTo(16, 5); c.lineTo(4, 11); c.lineTo(8, 22); c.lineTo(13, 19.5); c.lineTo(13, 44); c.lineTo(35, 44); c.lineTo(35, 19.5); c.lineTo(40, 22); c.lineTo(44, 11); c.lineTo(32, 5); c.quadraticCurveTo(24, 11, 16, 5); c.closePath(); };
  c.save(); body(); c.clip(); c.fillStyle = kit.shirt; c.fillRect(0, 0, 48, 48);
  c.save(); c.translate(24, 3); const k = 23 / (HALF * BODY); c.scale(k, 42 / H); c.translate(-HALF / 2, 0); pattern(c, 0, kit, false); c.restore();
  c.strokeStyle = kit.trim; c.lineWidth = 3.4; c.beginPath(); c.moveTo(16, 5); c.quadraticCurveTo(24, 11, 32, 5); c.stroke();
  c.beginPath(); c.moveTo(4, 11); c.lineTo(8, 22); c.moveTo(44, 11); c.lineTo(40, 22); c.stroke();
  const g = c.createLinearGradient(8, 0, 40, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(0.35, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = g; c.fillRect(0, 0, 48, 48);
  c.restore(); body(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(8,14,50,.5)'; c.stroke();
  icons[id] = s.toDataURL(); return icons[id];
}
