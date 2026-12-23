// =====================================================
// player.js  -  THE 3D FOOTBALLER (kicker and goalkeeper)
// Loads models/player.glb, puts on the team kit, and moves
// the arms and legs for running, kicking, diving and so on.
//
// The player looks towards +z. His left side is +x. 1 unit = 1 metre.
// =====================================================

import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { paintShirt } from './kits.js';
import { chance } from './random.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const easeOut = (x) => 1 - (1 - clamp(x)) ** 2.2;

// ---------- LOOKS ----------
// Every player has a number "look". It chooses his face, skin, hair, beard, boots and height.
const HEADS = 5;
const SKIN = ['#e2ad89', '#dba47e', '#cd9067', '#b67a52', '#94603f', '#75472e', '#573322'];
const HAIR = ['#15100d', '#1b1410', '#2a1b12', '#40291a', '#6b4526', '#a67c48'];


function lookOf({ seed, tone: range, faces, mix }) {
  const r = (n) => chance(seed, n); const pick = (list, n) => list[Math.floor(r(n) * list.length)];
  const other = r(8) < mix;                             // teams with players from many places
  const tone = other ? Math.floor(r(1) * SKIN.length) : range[0] + Math.floor(r(1) * (range[1] - range[0] + 1));
  const head = other ? (tone >= 4 ? pick([1, 1, 4], 2) : tone <= 1 ? pick([2, 4], 2) : pick([0, 2, 4], 2)) : pick(faces, 2);
  return {
    skin: SKIN[tone], head,
    hair: tone >= 2 || head === 3 || head === 1 ? HAIR[Math.floor(r(3) * 3)] : HAIR[Math.floor(r(3) * HAIR.length)],
    style: tone >= 4 ? pick(['buzz', 'fade', 'curly', 'afro', 'buzz', 'bald', 'fade'], 4) : pick(['short', 'fade', 'short', 'curly', 'long', 'buzz', 'fade'], 4),
    beard: pick(['none', 'none', 'stubble', 'full', 'goatee', 'stubble'], 5),
    boots: Math.floor(r(6) * 6), size: Math.floor(r(7) * 5),
  };
}

// ---------- POSES ----------
// A pose is a list of positions (metres) and turns (radians):
//   hips     position of the hips          hipsRot  turn of the hips
//   chest    turn of the upper body        head     turn of the head
//   hL, hR   hands, measured from the shoulder
//   fL, fR   ankles, measured from the ground point under the player
//   pL, pR   foot tilt (+ = toes down)
const ANKLE = 0.13;
export const STAND = {
  hips: [0, 0.98, 0], hipsRot: [0, 0, 0], chest: [0.02, 0, 0], head: [0, 0, 0],
  hL: [0.13, -0.47, 0.06], hR: [-0.13, -0.47, 0.06],
  fL: [0.13, ANKLE, 0], fR: [-0.13, ANKLE, 0], pL: [0], pR: [0],
};
const pose = (changes) => ({ ...STAND, ...changes });

function mixPose(a, b, t) {
  const out = {};
  for (const k in a) out[k] = a[k].map((x, i) => mix(x, b[k][i], t));
  return out;
}

// Play a list of [time, pose] smoothly
function playKeys(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      return mixPose(keys[i - 1][1], keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    }
  }
  return keys[keys.length - 1][1];
}

export function idlePose(t) {
  const b = Math.sin(t * 2.1) * 0.006;
  const s = Math.sin(t * 0.9) * 0.02;
  return pose({
    hips: [s, 0.975 + b, 0], chest: [0.03 + b, s, -s], head: [0, -s * 3, 0],
    hL: [0.15, -0.46, 0.07 + b], hR: [-0.15, -0.46, 0.07 - b],
    fL: [0.16, ANKLE, 0.03], fR: [-0.15, ANKLE, -0.03],
  });
}

// Hands on hips: the kicker waits for the whistle
export function waitPose(t) {
  const b = Math.sin(t * 2.4) * 0.008;
  return pose({
    hips: [0.02, 0.97 + b, 0], chest: [0.04 + b, 0, 0], head: [0.06, Math.sin(t * 0.7) * 0.12, 0],
    hL: [0.05, -0.36, 0.05], hR: [-0.05, -0.36, 0.05],
    fL: [0.2, ANKLE, 0.02], fR: [-0.19, ANKLE, -0.02],
  });
}

export function runPose(phase, speed = 1) {
  const foot = (p) => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.4) { const u = p / 0.4; return [mix(0.34, -0.4, u) * speed, ANKLE + 0.05 * u * u, 0.5 * u * u]; }
    const u = (p - 0.4) / 0.6;
    return [mix(-0.4, 0.34, smooth(u)) * speed, ANKLE + Math.sin(u * Math.PI) * 0.34 * speed + 0.05 * (1 - u), mix(0.9, -0.25, u)];
  };
  const l = foot(phase); const r = foot(phase + 0.5);
  const swing = Math.cos(phase * Math.PI * 2);
  return pose({
    hips: [0, 0.94 + Math.abs(Math.sin(phase * Math.PI * 2)) * 0.05, 0],
    hipsRot: [0.08, -swing * 0.12, 0],
    chest: [0.16, swing * 0.22, 0], head: [-0.12, 0, 0],
    hL: [0.13, -0.26, 0.2 - swing * 0.26], hR: [-0.13, -0.26, 0.2 + swing * 0.26],
    fL: [0.09, l[1], l[0]], fR: [-0.09, r[1], r[0]], pL: [l[2]], pR: [r[2]],
  });
}

// The kick. t = 0 is the moment when the foot touches the ball.
const KICK = [
  [-0.24, pose({ hips: [0.05, 0.93, -0.12], hipsRot: [0.02, -0.4, 0.05], chest: [0.1, 0.5, 0], head: [0.25, -0.05, 0],
    hL: [0.42, -0.1, 0.22], hR: [-0.32, -0.25, -0.28], fL: [0.17, ANKLE + 0.05, 0.2], fR: [-0.18, 0.55, -0.62], pL: [-0.2], pR: [1.3] })],
  [-0.09, pose({ hips: [0.07, 0.9, 0.0], hipsRot: [-0.03, -0.1, 0.1], chest: [0.2, 0.25, 0], head: [0.3, 0, 0],
    hL: [0.46, -0.08, 0.05], hR: [-0.38, -0.2, -0.1], fL: [0.17, ANKLE, 0.12], fR: [-0.17, 0.4, -0.3], pL: [0], pR: [1.2] })],
  [0.0, pose({ hips: [0.07, 0.91, 0.02], hipsRot: [-0.1, 0.2, 0.12], chest: [0.26, -0.1, 0], head: [0.25, 0, 0],
    hL: [0.42, -0.12, -0.15], hR: [-0.4, -0.2, 0.1], fL: [0.17, ANKLE, 0.1], fR: [-0.09, 0.16, 0.36], pL: [0], pR: [0.6] })],
  [0.17, pose({ hips: [0.05, 0.96, 0.12], hipsRot: [-0.3, 0.42, 0.08], chest: [0.3, -0.45, 0], head: [0.05, 0, 0],
    hL: [0.36, -0.2, -0.32], hR: [-0.42, -0.1, 0.28], fL: [0.15, ANKLE + 0.04, 0.02], fR: [0.04, 0.85, 0.72], pL: [0.4], pR: [0.1] })],
  [0.45, pose({ hips: [0.02, 0.9, 0.3], hipsRot: [0.05, 0.1, 0], chest: [0.12, -0.1, 0], head: [-0.05, 0, 0],
    hL: [0.25, -0.38, 0.05], hR: [-0.28, -0.36, 0.12], fL: [0.12, ANKLE + 0.02, 0.0], fR: [-0.1, ANKLE, 0.55], pL: [0.5], pR: [-0.1] })],
  [0.8, pose({ hips: [0, 0.97, 0.42], chest: [0.04, 0, 0], hL: [0.16, -0.45, 0.08], hR: [-0.16, -0.45, 0.08],
    fL: [0.13, ANKLE, 0.4], fR: [-0.12, ANKLE, 0.45] })],
];
export const kickPose = (t) => playKeys(KICK, t);

// Goal! Two different celebrations
export function celebratePose(t, kind) {
  if (kind === 0) {                                  // jump with both fists up
    const j = Math.abs(Math.sin(t * 5));
    return pose({ hips: [0, 0.93 + j * 0.2, 0], chest: [-0.12, Math.sin(t * 5) * 0.15, 0], head: [-0.2, 0, 0],
      hL: [0.2, 0.4 + j * 0.05, 0.12], hR: [-0.2, 0.4 + j * 0.05, 0.12],
      fL: [0.15, ANKLE + j * 0.2, -j * 0.12], fR: [-0.15, ANKLE + j * 0.2, -j * 0.05], pL: [j * 0.7], pR: [j * 0.7] });
  }
  const p = mixPose(runPose(t * 1.8, 0.8), STAND, 0); // run with arms wide, like a plane
  const a = Math.sin(t * 3) * 0.12;
  return { ...p, chest: [0.1, 0, a], hL: [0.48, 0.06 + a, 0.02], hR: [-0.48, 0.06 - a, 0.02] };
}

// Missed: hands on the head
export function sadPose(t) {
  const k = smooth(t / 0.5);
  return mixPose(STAND, pose({ hips: [0, 0.95, 0], chest: [0.22, 0, 0], head: [0.4, Math.sin(t * 1.5) * 0.15, 0],
    hL: [0.02, 0.27, 0.1], hR: [-0.02, 0.27, 0.1], fL: [0.17, ANKLE, 0], fR: [-0.17, ANKLE, 0.04] }), k);
}

export function readyPose(t) {                       // goalkeeper waits, light on his feet
  const b = Math.abs(Math.sin(t * 4.2)) * 0.035;
  return pose({ hips: [Math.sin(t * 2.1) * 0.05, 0.8 + b, -0.05], hipsRot: [0.3, 0, 0], chest: [0.2, 0, 0], head: [-0.42, 0, 0],
    hL: [0.26, -0.22, 0.3], hR: [-0.26, -0.22, 0.3], fL: [0.27, ANKLE + b * 0.4, 0], fR: [-0.27, ANKLE + b * 0.4, 0], pL: [0.1], pR: [0.1] });
}

export function proudPose(t) {                       // goalkeeper after a save
  const j = Math.abs(Math.sin(t * 6)) * 0.05;
  return pose({ hips: [0, 0.92 + j, 0], hipsRot: [0.05, 0, 0], chest: [0.12, 0, 0], head: [-0.1, 0, 0],
    hL: [0.2, 0.4 + j, 0.1], hR: [-0.2, 0.4 + j, 0.1], fL: [0.24, ANKLE, 0.05], fR: [-0.24, ANKLE, -0.02] });
}

// The dive. (x, y) = where the hands must go, t = seconds since the start,
// time = how long he needs to get there.
// Here the hands and feet are real positions, not measured from the shoulder.
export const DIVE_FALL = 0.36;
export function divePose(x, y, t, time) {
  const side = Math.sign(x) || 1;
  const far = Math.abs(x);
  const start = readyPose(0);
  const u = easeOut(t / time);

  const lean = smooth((far - 0.25) / 1.5) * mix(1.42, 0.85, clamp((y - 0.5) / 1.7));  // how flat the body is
  const REACH = 1.2;                                                                     // hips to hands
  let hx = x - side * Math.sin(lean) * REACH * (far > 0.25 ? 1 : 0);
  if (far <= 1.0) hx = x * 0.75 * (1 - lean) + hx * lean;
  const hy = clamp(y - Math.cos(lean) * REACH, 0.42 - lean * 0.12, 1.55);

  // after the hands arrive he falls to the grass
  const f = clamp((t - time) / DIVE_FALL);
  const flat = lean > 0.45 ? 1 : 0;
  const fall = f * f * flat;
  const bigLean = mix(lean, 1.5, fall);
  const lx = hx + side * 0.25 * easeOut(f) * flat;
  const standAgain = flat ? 0 : smooth((t - time - 0.15) / 0.45);
  const ly = mix(mix(hy, 0.2, fall), 0.85, standAgain);

  const hips = [mix(start.hips[0], lx, u), mix(start.hips[1], ly, u) + Math.sin(Math.PI * clamp(t / time)) * 0.06 * flat, mix(-0.05, 0.05, u)];
  const roll = -side * bigLean * u;
  const p = pose({
    hips, hipsRot: [mix(0.3, 0.08, u), 0, roll * 0.92], chest: [mix(0.2, 0.05, u), 0, roll * 0.12],
    head: [mix(-0.42, -0.2, u), 0, -roll * 0.15],
  });

  // hands: go to the ball, both together, then down to the grass with the body
  const handX = mix(x, x + side * 0.22, easeOut(f) * flat);
  const handY = mix(mix(y, 0.16, fall), 1.0, standAgain);
  const go = easeOut(t / time * 1.08);
  const across = Math.cos(lean) * 0.1; const up = Math.sin(lean) * 0.1;
  p.handsAt = [
    [mix(0.42, handX + across, go), mix(1.05, Math.max(handY + side * up, 0.1), go), mix(0.4, 0.3, go)],
    [mix(-0.42, handX - across, go), mix(1.05, Math.max(handY - side * up, 0.1), go), mix(0.4, 0.3, go)],
  ];

  // legs: push off the ground, then follow behind the body
  const down = [Math.sin(roll), -Math.cos(roll)];
  const airborne = smooth((t / time - 0.25) / 0.6) * smooth(lean / 0.6);
  const leg = (s, length, back) => {
    const hipX = hips[0] + Math.cos(roll) * 0.1 * s; const hipY = hips[1] + Math.sin(roll) * 0.1 * s;
    const ax = hipX + down[0] * length + Math.cos(roll) * 0.08 * s; const ay = hipY + down[1] * length + Math.sin(roll) * 0.08 * s;
    return [mix(0.27 * s + hips[0] * 0.55, ax, airborne), Math.max(mix(ANKLE, ay, airborne), 0.09), mix(0, back, airborne)];
  };
  p.fL = leg(1, side > 0 ? 0.62 : 0.8, side > 0 ? -0.05 : -0.22);
  p.fR = leg(-1, side > 0 ? 0.8 : 0.62, side > 0 ? -0.22 : -0.05);
  p.pL = [airborne * 0.7]; p.pR = [airborne * 0.7];
  p.legRoll = roll * airborne;
  return p;
}

// ---------- THE PLAYER ----------
const q1 = new THREE.Quaternion(); const e1 = new THREE.Euler(); const m1 = new THREE.Matrix4();
const euler = (r) => new THREE.Quaternion().setFromEuler(e1.set(r[0], r[1], r[2], 'YXZ'));

// Turn that brings a bone from its rest direction to a new direction,
// while the knee or elbow keeps pointing to "pole"
function limbTurn(restDir, restPole, dir, pole) {
  const basis = (d, p) => {
    const a = d.clone().normalize();
    const n = V().crossVectors(a, p);
    if (n.lengthSq() < 1e-6) n.set(1, 0, 0);
    n.normalize();
    return new THREE.Quaternion().setFromRotationMatrix(m1.makeBasis(a, n, V().crossVectors(a, n)));
  };
  return basis(dir, pole).multiply(basis(restDir, restPole).invert());
}

// ---------- LOADING ----------
const picture = (name) => new Promise((ok, bad) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(`textures/${name} is missing`)); i.src = `textures/${name}`;
});
let art = null;                                     // skin, beard, hair and cloth pictures, shared by all players

export async function loadPlayerFile() {
  const file = fetch('models/player.glb').then((a) => { if (!a.ok) throw new Error('models/player.glb is missing'); return a.arrayBuffer(); });
  const [face, bump, mask, scalp, cloth, hair] = await Promise.all(['face.jpg', 'face_bump.jpg', 'hairmask.png', 'scalp.jpg', 'cloth.jpg', 'hair.png'].map(picture));
  const texture = (img, colour) => { const t = new THREE.Texture(img); t.flipY = false; t.needsUpdate = true; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pixels = (img, size) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, size, size); return x.getImageData(0, 0, size, size).data; };
  const strands = texture(hair); strands.wrapS = strands.wrapT = THREE.RepeatWrapping;
  art = { face: pixels(face, 512), faceBig: face, mask: pixels(mask, 512), scalp: pixels(scalp, 512), bump: texture(bump), cloth: texture(cloth), strands };
  return file;
}

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

// ---------- HAIR ----------
// Hair is made of thin layers above the head. The outer layers have fewer strands, so it looks soft.
const HAIR_SHAPES = {
  buzz:  { layers: 3, height: () => 0.007, tile: 9, wave: 0 },
  short: { layers: 7, height: (e, t, f) => e * (0.012 + 0.020 * t + 0.008 * f * t), tile: 6, wave: 0.004 },
  fade:  { layers: 8, height: (e, t, f) => e * (0.005 + 0.036 * t * t + 0.012 * f * t), tile: 5.5, wave: 0.006 },
  curly: { layers: 8, height: (e, t) => e * (0.022 + 0.026 * t), tile: 3.2, wave: 0.010 },
  afro:  { layers: 9, height: (e, t) => e * (0.044 + 0.022 * t), tile: 3.6, wave: 0.012 },
  long:  { layers: 7, height: (e, t, f) => e * (0.024 + 0.014 * t - 0.006 * f), tile: 3.4, wave: 0.008, low: true },
};

function growHair(scalp, shape, headBone, layersMax) {
  const p = scalp.attributes.position; const n = scalp.attributes.normal; const c = scalp.attributes.color; const ix = scalp.index;
  const L = Math.min(shape.layers, layersMax); const count = p.count;
  const pos = new Float32Array(count * L * 3); const nor = new Float32Array(count * L * 3); const uv = new Float32Array(count * L * 2);
  const col = new Float32Array(count * L * 4); const joints = new Uint8Array(count * L * 4); const weights = new Float32Array(count * L * 4);
  const index = new Uint32Array(ix.count * L);
  let cx = 0; let cy = 0; let cz = 0;
  for (let i = 0; i < count; i++) { cx += p.getX(i); cy += p.getY(i); cz += p.getZ(i); }
  cx /= count; cy = cy / count - 0.03; cz /= count;
  for (let l = 0; l < L; l++) {
    const k = (l + 0.35) / L;
    for (let i = 0; i < count; i++) {
      const j = l * count + i; const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
      const edge = c.getX(i); const top = c.getY(i); const front = c.getZ(i);
      const w = Math.sin(x * 95 + z * 40) * Math.sin(z * 80 - y * 60) * shape.wave;
      const h = Math.max(shape.height(edge, top, front) + w * edge, 0.002) * k;
      const drop = shape.low ? h * 0.35 : -h * 0.15 * top;
      pos[j * 3] = x + n.getX(i) * h; pos[j * 3 + 1] = y + n.getY(i) * h - drop; pos[j * 3 + 2] = z + n.getZ(i) * h - (shape.low ? 0 : h * 0.25 * top * front);
      nor[j * 3] = n.getX(i); nor[j * 3 + 1] = n.getY(i); nor[j * 3 + 2] = n.getZ(i);
      const dx = x - cx; const dy = y - cy; const dz = z - cz; const flat = Math.hypot(dx, dz) || 1e-6; const polar = Math.atan2(flat, dy) / Math.PI;
      uv[j * 2] = polar * dx / flat * shape.tile; uv[j * 2 + 1] = polar * dz / flat * shape.tile * 0.8;
      const light = 0.42 + 0.58 * k;
      col[j * 4] = col[j * 4 + 1] = col[j * 4 + 2] = light;
      col[j * 4 + 3] = (1.75 - 1.18 * k) * Math.min(1, edge * 1.6 + 0.1);
      joints[j * 4] = headBone; weights[j * 4] = 1;
    }
    for (let i = 0; i < ix.count; i++) index[l * ix.count + i] = ix.getX(i) + l * count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

export class Player {
  static async create(file) {
    const gltf = await new GLTFLoader().parseAsync(file.slice(0), '');
    return new Player(gltf.scene);
  }

  constructor(model) {
    this.root = new THREE.Group();            // move and turn this to place the player
    this.root.add(model);
    this.bones = {}; this.parts = {}; this.detail = 2;
    model.traverse((o) => {
      if (o.isBone) this.bones[o.name] = o;
      if (o.isMesh) {
        this.parts[o.name] = o;
        o.castShadow = !/^(eyes|arms|knees|trim|armband|scalp)/.test(o.name);
        o.frustumCulled = false;
        const cloth = /^(shirt|shorts|sleeves|socks|trim|armband)/.test(o.name);
        o.material = new THREE.MeshStandardMaterial({
          roughness: cloth ? 0.82 : 0.56, vertexColors: true, envMapIntensity: cloth ? 0.55 : 0.7,
          side: cloth || o.name === 'boots' ? THREE.DoubleSide : THREE.FrontSide,
        });
        if (o.name === 'shirt') { o.material.normalMap = art.cloth; o.material.normalScale.set(0.9, 0.9); }
        if (o.name === 'shorts') { o.material.normalMap = art.cloth; o.material.normalScale.set(0.6, 0.6); }
        if (o.name.startsWith('skinHead')) { o.material.normalMap = art.bump; o.material.normalScale.set(0.55, 0.55); o.material.roughness = 0.52; }
        if (o.name.startsWith('eyes')) { o.material.roughness = 0.08; o.material.envMapIntensity = 1.3; }
        if (o.name === 'boots') { o.material.roughness = 0.32; o.material.envMapIntensity = 1; }
        if (o.name === 'gloves') o.material.roughness = 0.7;
      }
    });
    // Where every bone is when the player stands straight (needed for the arms and legs)
    this.rest = {};
    model.updateMatrixWorld(true);
    for (const n in this.bones) this.rest[n] = this.bones[n].getWorldPosition(V());
    this.offset = {};
    for (const n in this.bones) this.offset[n] = this.bones[n].position.clone();

    const canvasPicture = (w, h) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return [c, t];
    };
    [this.canvas, this.texture] = canvasPicture(2048, 1024);
    [this.faceCanvas, this.faceTexture] = canvasPicture(1024, 1024);
    [this.bandCanvas, this.bandTexture] = canvasPicture(256, 96);
    this.parts.shirt.material.map = this.texture;
    this.parts.armband.material.map = this.bandTexture;
    for (let i = 0; i < HEADS; i++) this.parts[`skinHead${i}`].material.map = this.faceTexture;

    // the hair hangs on the head
    this.hair = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: art.strands, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.5 }));
    this.hair.frustumCulled = false; this.hair.castShadow = true; this.hair.visible = false;
    const like = this.parts.scalp0;
    like.parent.add(this.hair); this.hair.bind(like.skeleton, like.bindMatrix);
    this.headIndex = like.skeleton.bones.indexOf(this.bones.head);
    this.grown = {};
    this.setPose(STAND);
  }

  // Put on a kit.   who = { name, number, look, captain }   kit comes from kits.js
  dress(kit, who, isKeeper) {
    const look = lookOf(who.look);
    paintShirt(this.canvas, kit, who); this.texture.needsUpdate = true;
    const set = (name, colour) => this.parts[name].material.color.set(colour);
    const skin = rgb(look.skin); const hair = rgb(look.hair);
    this.paintFace(skin, hair, look);
    // arms, hands and knees: same colour as the face picture
    const body = `rgb(${skin.map((x) => Math.round(x)).join(',')})`;
    for (const p of ['arms', 'hands', 'knees']) set(p, body);
    set('shirt', '#ffffff'); set('shorts', kit.shorts); set('socks', kit.socks); set('sleeves', kit.shirt); set('trim', kit.trim);
    set('boots', ['#3a3a3e', '#f4f4f4', '#ff6a1f', '#37e0cc', '#e8ff3a', '#ff3d7f'][look.boots]);
    this.parts.boots.material.color.multiplyScalar(1.5);
    set('gloves', '#f4f4f0');
    for (let i = 0; i < HEADS; i++) {
      this.parts[`skinHead${i}`].visible = this.parts[`eyes${i}`].visible = i === look.head;
      this.parts[`scalp${i}`].visible = false;
    }
    // hair
    const layers = [3, 6, 9][this.detail];
    const id = `${look.head}-${look.style}-${layers}`;
    this.hair.visible = look.style !== 'bald';
    if (this.hair.visible) {
      this.grown[id] = this.grown[id] || growHair(this.parts[`scalp${look.head}`].geometry, HAIR_SHAPES[look.style], this.headIndex, layers);
      this.hair.geometry = this.grown[id];
      this.hair.material.color.set(look.hair).multiplyScalar(1.5);
    }
    this.parts.armband.visible = !!who.captain;
    if (who.captain) this.paintBand(kit);
    this.parts.sleeves.visible = this.parts.gloves.visible = isKeeper;
    this.parts.arms.visible = this.parts.hands.visible = !isKeeper;
    this.root.scale.setScalar((isKeeper ? 1.03 : 0.96) + look.size * 0.012);
  }

  // Skin colour + eyebrows + beard + hair roots in one picture
  paintFace(skin, hair, look) {
    const N = 512; const c = this.faceCanvas.getContext('2d');
    if (!this.small) { this.small = document.createElement('canvas'); this.small.width = this.small.height = N; }
    const sx = this.small.getContext('2d'); const img = sx.createImageData(N, N); const o = img.data;
    const f = art.face; const m = art.mask; const s = art.scalp;
    const beard = { none: [0, 0], stubble: [0.42, 0], full: [0.93, 0], goatee: [0.1, 0.92] }[look.beard];
    const roots = look.style === 'bald' ? 0.12 : 0.8; const brow = [hair[0] * 0.62, hair[1] * 0.6, hair[2] * 0.6];
    for (let i = 0; i < o.length; i += 4) {
      const b = Math.max((m[i] / 255) * beard[0], (m[i + 1] / 255) * beard[1]);
      const e = Math.min(1, (m[i + 2] / 255) * 0.9); const r = (s[i] / 255) * roots;
      const a = Math.max(b, e, r);
      for (let k = 0; k < 3; k++) {
        const base = skin[k] * f[i + k] / 204;
        o[i + k] = base + (brow[k] - base) * a;
      }
      o[i + 3] = 255;
    }
    sx.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(this.small, 0, 0, 1024, 1024);
    this.faceTexture.needsUpdate = true;
  }

  paintBand(kit) {
    const c = this.bandCanvas.getContext('2d'); const red = new THREE.Color(kit.shirt).getHSL({}); const isRed = red.s > 0.4 && (red.h < 0.06 || red.h > 0.93);
    c.fillStyle = isRed ? '#ffffff' : '#e3262f'; c.fillRect(0, 0, 256, 96);
    c.fillStyle = isRed ? '#e3262f' : '#ffffff'; c.fillRect(0, 0, 256, 9); c.fillRect(0, 87, 256, 9);
    c.font = '900 74px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('C', 128, 52);
    this.bandTexture.needsUpdate = true;
  }

  // Move all bones to the pose
  setPose(p) {
    const B = this.bones; const O = this.offset; const R = this.rest;
    const hipsPos = V(...p.hips); const hipsQ = euler(p.hipsRot);
    B.hips.position.copy(hipsPos); B.hips.quaternion.copy(hipsQ);

    const half = euler(p.chest.map((x) => x / 2));
    B.spine.quaternion.copy(half); B.chest.quaternion.copy(half);
    const spineQ = hipsQ.clone().multiply(half); const chestQ = spineQ.clone().multiply(half);
    const spinePos = O.spine.clone().applyQuaternion(hipsQ).add(hipsPos);
    const chestPos = O.chest.clone().applyQuaternion(spineQ).add(spinePos);
    const headHalf = euler(p.head.map((x) => x / 2));
    B.neck.quaternion.copy(headHalf); B.head.quaternion.copy(headHalf);

    for (const s of ['L', 'R']) {
      const sign = s === 'L' ? 1 : -1;
      // ----- arm -----
      const clavPos = O['clav' + s].clone().applyQuaternion(chestQ).add(chestPos);
      let shoulder = O['arm' + s].clone().applyQuaternion(chestQ).add(clavPos);
      const target = p.handsAt ? V(...p.handsAt[s === 'L' ? 0 : 1])
        : V(...p['h' + s]).applyQuaternion(chestQ).add(shoulder);
      const toHand = target.clone().sub(shoulder).applyQuaternion(chestQ.clone().invert());
      const raise = clamp((toHand.y / toHand.length() + 0.35) / 1.35) * 0.55;     // lift the shoulder with the arm
      const clavLocal = euler([0, 0, sign * raise]);
      const clavQ = chestQ.clone().multiply(clavLocal);
      B['clav' + s].quaternion.copy(clavLocal);
      shoulder = O['arm' + s].clone().applyQuaternion(clavQ).add(clavPos);
      // elbows point back, and also out when the hand is low or close
      const pole = V(sign * 0.55, -0.25, -1).applyQuaternion(chestQ);
      this.limb('arm' + s, 'fore' + s, 'hand' + s, shoulder, target, pole, V(0, 0, -1), clavQ, null);
      // ----- leg -----
      const hip = O['thigh' + s].clone().applyQuaternion(hipsQ).add(hipsPos);
      const footTarget = V(...p['f' + s]);
      const kneePole = V(sign * 0.12, 0, 1).applyQuaternion(hipsQ);
      const footQ = euler([p['p' + s][0], sign * 0.12 + p.hipsRot[1] * 0.5, p.legRoll || 0]);
      this.limb('thigh' + s, 'shin' + s, 'foot' + s, hip, footTarget, kneePole, V(0, 0, 1), hipsQ, footQ);
    }
  }

  // Two-bone limb: bends the elbow or knee so that the hand or foot reaches its target
  limb(up, low, end, from, target, pole, restPole, parentQ, endQ) {
    const R = this.rest; const B = this.bones;
    const restUp = R[low].clone().sub(R[up]); const restLow = R[end].clone().sub(R[low]);
    const a = restUp.length(); const b = restLow.length();
    const dir = target.clone().sub(from);
    const d = clamp(dir.length(), Math.abs(a - b) + 0.02, (a + b) * 0.998);
    dir.normalize();
    const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const cos = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const joint = from.clone().addScaledVector(dir, a * cos).addScaledVector(side, a * Math.sqrt(1 - cos * cos));
    const tip = from.clone().addScaledVector(dir, d);
    const upQ = limbTurn(restUp, restPole, joint.clone().sub(from), pole);
    const lowQ = limbTurn(restLow, restPole, tip.sub(joint), pole);
    B[up].quaternion.copy(parentQ).invert().multiply(upQ);
    B[low].quaternion.copy(upQ).invert().multiply(lowQ);
    if (endQ) B[end].quaternion.copy(lowQ).invert().multiply(endQ); else B[end].quaternion.identity();
  }

  where(bone, out = V()) { return this.bones[bone].getWorldPosition(out); }

  // The body as simple rounded sticks: [start, end, thickness]. Used to see if the keeper touches the ball.
  bodySticks() {
    this.root.updateMatrixWorld(true);
    const p = {}; for (const n in this.bones) p[n] = this.where(n);
    const palm = (s) => p['hand' + s].clone().add(p['hand' + s].clone().sub(p['fore' + s]).normalize().multiplyScalar(0.12));
    const top = p.head.clone().add(p.head.clone().sub(p.neck).normalize().multiplyScalar(0.12));
    const list = [[p.hips, p.chest, 0.17], [p.chest, top, 0.14]];
    for (const s of ['L', 'R']) {
      list.push([p['hand' + s], palm(s), 0.12, true], [p['arm' + s], p['fore' + s], 0.07], [p['fore' + s], p['hand' + s], 0.06],
        [p['thigh' + s], p['shin' + s], 0.09], [p['shin' + s], p['foot' + s], 0.07]);
    }
    return list;
  }
}
