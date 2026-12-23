// =====================================================
// main.js  -  STARTS THE GAME and connects all other files
//
//   teams.js        all teams and players   competitions.js cups and leagues
//   shootout.js     penalty rules           storage.js      saving
//   stadium.js      field, goal, crowd      player.js       3D footballers
//   kits.js         jerseys                 input.js        finger swipe
//   controllers.js  person or computer      match.js        one shootout
//   camera.js       camera                  ui.js           menus and text
//   sound.js        crowd and music         commentary.js   the commentator
// =====================================================

import * as THREE from '../lib/three.module.min.js';
import { buildStadium, BALL_R, SPOT_Z } from './stadium.js';
import { loadPlayerFile, Player, idlePose, readyPose, celebratePose } from './player.js';
import { CameraMan } from './camera.js';
import { SwipeInput } from './input.js';
import { HumanController, CpuController } from './controllers.js';
import { Match } from './match.js';
import { UI } from './ui.js';
import { teamById, squad } from './teams.js';
import { newShootout, goals, winner } from './shootout.js';
import { newCup, opponent, difficulty, finishRound, competition, roundMatches } from './competitions.js';
import { store, save } from './storage.js';
import { setSound, setMusic, wakeSound, scene as soundScene } from './sound.js';
import { setVoice, wakeVoice, hush, say } from './commentary.js';

const $ = (id) => document.getElementById(id);
const area = $('game');

function stopWithMessage(text) { $('loading').innerHTML = `<p>${text}</p>`; $('loading').hidden = false; }

// The light of the sky, the grass and the sun around the players. It gives soft light and small reflections.
function surroundings(renderer) {
  const world = new THREE.Scene();
  world.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 p; void main() { float y = p.y; vec3 c = y > 0.0 ? mix(vec3(.85, .92, 1.0), vec3(.35, .58, .95), y) : mix(vec3(.36, .45, .3), vec3(.14, .28, .1), min(-y * 2.0, 1.0)); c += vec3(7.0, 6.2, 5.0) * pow(max(dot(p, normalize(vec3(-.45, .7, .6))), 0.0), 50.0); c += vec3(2.0) * pow(max(dot(p, normalize(vec3(.4, .5, -.8))), 0.0), 30.0); gl_FragColor = vec4(c, 1.0); }',
  })));
  const maker = new THREE.PMREMGenerator(renderer); const light = maker.fromScene(world).texture; maker.dispose();
  return light;
}

async function start() {
  // ---------- 3D PICTURE ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    stopWithMessage('This phone or browser cannot show 3D. Please update the browser (Chrome or Safari) and try again.');
    return;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;          // natural colours, soft bright spots
  renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene();
  scene.environment = surroundings(renderer);
  const stadium = buildStadium(scene);
  const camera = new CameraMan(area);

  // ---------- PLAYERS ----------
  const file = await loadPlayerFile();
  const [kicker, keeper] = await Promise.all([Player.create(file), Player.create(file)]);
  scene.add(kicker.root, keeper.root);

  const input = new SwipeInput($('touch'), $('trail'));
  let match = null; let paused = false; let clock = 0; let installEvent = null;
  let party = false;                                // true = your player celebrates on the result screen

  // ---------- PICTURE QUALITY ----------
  // Auto: starts high, and goes down by itself when the phone is slow
  let quality = 2;                                  // 2 = high, 1 = middle, 0 = low
  function setQuality(q) {
    quality = q;
    const sharp = [1, 1.35, 2][q];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, sharp));
    stadium.setShadows(q > 0); kicker.detail = keeper.detail = q;      // detail = how full the hair is
    resize();
  }
  function graphics() { setQuality({ auto: 2, high: 2, low: 0 }[store.settings.graphics]); }

  function resize() {
    const w = area.clientWidth; const h = area.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.fit();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(area); else window.addEventListener('resize', resize);

  // ---------- THE MENU PICTURE: your captain stands in the stadium ----------
  const dressCaptain = (id) => { const t = teamById(id); const c = squad(id).find((p) => p.captain); kicker.dress(t, { ...c, short: t.short }, false); return c; };
  function menuScene(team = store.lastTeam) {
    match = null; ui.clearMatch(); paused = false; party = false; stadium.confetti(false); stadium.setTime('day'); soundScene('menu'); hush();
    dressCaptain(team);
    kicker.root.position.set(0, 0, SPOT_Z); kicker.root.rotation.y = Math.PI;
    keeper.root.position.set(0, 0, -30);
    stadium.ball.position.set(-0.36, BALL_R, SPOT_Z - 0.35); stadium.ring.visible = false;
    camera.cut('menu', kicker.root.position);
  }

  // ---------- MATCHES ----------
  let hero = {};
  function playMatch({ mine, other, level, shootout, toss, time, onGoal, onKick, onEnd }) {
    ui.show(''); ui.clearMatch(); soundScene('match'); stadium.confetti(false); stadium.setTime(time); hero = {}; party = false;
    const before = [goals(shootout, 0), goals(shootout, 1), shootout.kicks[1].length];
    match = new Match({ stadium, kicker, keeper, camera, ui }, {
      teams: [teamById(mine), teamById(other)], squads: [squad(mine), squad(other)],
      controllers: [new HumanController(input, camera), new CpuController(level)], level, shootout, toss,
      onGoal(side, who) { if (side === 0) { hero[who.name] = (hero[who.name] || 0) + 1; if (onGoal) onGoal(who.name); } },
      onKick(s) {                                          // count goals and saves
        const st = store.stats; if (goals(s, 0) > before[0]) st.goals++; if (match && match.side === 1 && match.result === 'saved') st.saves++;
        before[0] = goals(s, 0); onKick(s); save();
      },
      onEnd(w, s) {
        const st = store.stats; st.played++; if (w === 0) { st.won++; st.streak++; st.best = Math.max(st.best, st.streak); } else st.streak = 0;
        const score = [goals(s, 0), goals(s, 1)];
        const saves = s.kicks[1].filter((x) => !x).length;
        onEnd(w, score, w === 0 ? (saves >= 3 ? squad(mine)[0].name : Object.keys(hero)[0]) : ''); save();
      },
    });
  }
  // after a match: your captain celebrates behind the result
  function endScene(won, champion, mine) {
    menuScene(mine); camera.cut('end', kicker.root.position); party = won; if (champion) { stadium.setTime('night'); stadium.confetti(true, kicker.root.position); }
  }

  const quickLevels = [0, 1, 3]; const times = ['day', 'evening', 'night'];
  function reallyQuick(mine, other, level) {
    playMatch({
      mine, other, level: quickLevels[level], shootout: newShootout(0), toss: true, time: times[Math.floor(Math.random() * 3)], onKick() {},
      onEnd(w, score, best) { endScene(w === 0, false, mine); say(w === 0 ? 'win' : 'lose', { team: teamById(mine).name, other: teamById(other).name, score: [Math.max(...score), Math.min(...score)].join(' to ') }); ui.result({ won: w === 0, teams: [teamById(mine), teamById(other)], score, hero: best }); },
    });
  }

  function reallyCup(id) {
    const t = store.cups[id]; const other = opponent(t); if (!other) { ui.cup(id); return; }
    const fresh = !t.live || winner(t.live) !== -1 || (!t.live.kicks[0].length && !t.live.kicks[1].length);
    if (fresh) t.live = newShootout(0);
    const last = t.stage === 'ko' ? roundMatches(t).length : 9;            // 1 = the final
    playMatch({
      mine: t.myTeam, other, level: difficulty(t), shootout: t.live, toss: fresh, time: last <= 2 ? 'night' : last === 4 ? 'evening' : times[t.round % 3],
      onGoal(name) { t.scorers = t.scorers || {}; t.scorers[name] = (t.scorers[name] || 0) + 1; },
      onKick() {},                                                       // saved after every kick, so you can close the game
      onEnd(w, score, best) {
        const mine = t.myTeam; finishRound(t, score[0], score[1]); const champion = t.champion === mine;
        if (champion) store.trophies[id] = (store.trophies[id] || 0) + 1;
        endScene(w === 0, champion, mine);
        const words = { team: teamById(mine).name, other: teamById(other).name, score: [Math.max(...score), Math.min(...score)].join(' to '), cup: competition(id).name, player: squad(mine).find((p) => p.captain).name };
        say(champion ? 'champion' : w === 0 ? 'win' : 'lose', words);
        ui.result({ won: w === 0, teams: [teamById(mine), teamById(other)], score, cup: id, hero: best });
      },
    });
  }

  // First match ever: show "How to play" first
  let waiting = null;
  function withHelp(play) {
    if (store.seenHelp) { play(); return; }
    waiting = play; store.seenHelp = true; save(); ui.help('afterHelp');
  }

  const ui = new UI({
    menuScene,
    afterHelp() { const go = waiting; waiting = null; if (go) go(); else ui.menu(); },
    startQuick(mine, other, level) { withHelp(() => reallyQuick(mine, other, level)); },
    startCup(comp, id) { store.cups[comp] = newCup(comp, id); store.lastCup = comp; save(); menuScene(); ui.cup(comp); },
    playCup(id) { withHelp(() => reallyCup(id)); },
    // show the jersey of a team on its captain
    kitScene(id) { menuScene(id); camera.cut('kit', kicker.root.position); stadium.ball.position.y = -5; },
    turn(side) { kicker.root.rotation.y = side === 'back' ? 0 : Math.PI; },
    pause(on) { paused = on; },
    leaveMatch() { paused = false; hush(); if (match) match.quit(); match = null; ui.menu(); },
    set(key, value) {
      store.settings[key] = value; save(); wakeSound();
      if (key === 'sound') setSound(value); if (key === 'music') setMusic(value);
      if (key === 'voice') setVoice(value); if (key === 'graphics') { graphics(); dressCaptain(store.lastTeam); }
    },
    canInstall() {
      const installed = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
      return !installed && window.top === window.self;
    },
    install() {
      if (installEvent) { installEvent.prompt(); installEvent = null; } else ui.installHelp();
    },
  });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
  for (const e of ['pointerdown', 'touchend', 'click']) document.addEventListener(e, () => { wakeSound(); wakeVoice(); });
  // a short touch makes the intro and the celebration shorter
  $('touch').addEventListener('click', () => { if (match && !paused) match.skip(); });

  setSound(store.settings.sound); setMusic(store.settings.music); setVoice(store.settings.voice);
  graphics();
  ui.menu();
  $('loading').hidden = true;

  // ---------- DRAW AGAIN AND AGAIN ----------
  let slow = 0; let frames = 0; let last = 0;
  function step(dt) {
    clock += dt;
    if (match) match.update(dt); else { kicker.setPose(party ? celebratePose(clock, 0) : idlePose(clock)); keeper.setPose(readyPose(clock)); }
    stadium.update(dt); camera.update(dt); input.draw(dt);
  }
  renderer.setAnimationLoop((now) => {
    const real = (now - last) / 1000; last = now;
    if (!paused) step(Math.min(Math.max(real, 0.001), 0.05));
    renderer.render(scene, camera.eye);

    // Auto quality: count the slow frames
    if (store.settings.graphics === 'auto' && quality > 0 && real < 0.5) {
      frames++; if (real > 0.026) slow++;
      if (frames >= 90) { if (slow > 45) setQuality(quality - 1); frames = 0; slow = 0; }
    }
  });

  // For testing in the browser console
  window.drukPenalty = { step, renderer, scene, camera, stadium, kicker, keeper, input, ui, store, get match() { return match; } };
}

start().catch((e) => {
  console.error(e);
  stopWithMessage('The game could not start. Check the internet connection and open the page again.');
});

// ---------- PLAY WITHOUT INTERNET (only on the real website) ----------
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
