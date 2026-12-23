// =====================================================
// ui.js  -  MENUS, SCOREBOARD AND TEXT ON THE SCREEN
// =====================================================

import { TEAMS, GROUPS, teamsOf, teamById, baseTeam, squad, changed } from './teams.js';
import { SHOTS_EACH, goals, isSuddenDeath } from './shootout.js';
import { COMPETITIONS, GROUP_NAMES, competition, table, myMatch, opponent, roundName, koName, winnerOf, stillIn, howFar } from './competitions.js';
import { shirtPicture, PATTERNS } from './kits.js';
import { store, save } from './storage.js';
import { sounds } from './sound.js';

const $ = (id) => document.getElementById(id);
// Names can be typed by the player, so make them safe before they go on the page
const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const shirt = (team, size = 40) => `<img class="shirt" src="${shirtPicture(team)}" width="${size}" height="${size}" alt="">`;
const cap = '<em class="cap" aria-label="captain">C</em>';
const arrow = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M14 3 L6 11 L14 19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export class UI {
  constructor(actions) {
    this.actions = actions;               // functions from main.js
    this.level = 0;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      sounds.click();
      const [name, ...values] = b.dataset.do.split(':');
      if (this[name]) this[name](...values); else this.actions[name](...values);
    });
    $('screen').addEventListener('change', (e) => { if (e.target.dataset.edit) this.edited(e.target); });
    $('screen').addEventListener('input', (e) => { if (e.target.type === 'color') this.edited(e.target); });
  }

  // Show one screen. An empty text = only the 3D game.
  show(html, kind = 'panel') {
    const s = $('screen');
    s.className = html ? `on ${kind}` : '';
    s.innerHTML = html || '';
    s.scrollTop = 0;
    $('hud').hidden = !!html;
  }

  head(title, back) { return `<header><button class="back" data-do="${back}" aria-label="Back">${arrow}</button><h2>${title}</h2></header>`; }

  // ---------- MAIN MENU ----------
  menu() {
    this.actions.menuScene();
    const t = store.lastCup && store.cups[store.lastCup]; const going = t && !t.champion;
    this.show(`
      <h1>Druk <br>Penalty</h1>
      <div class="bottom">
        ${going ? `<button class="main" data-do="cup:${t.comp}">Continue<small>${competition(t.comp).name}, ${roundName(t).toLowerCase()}</small></button><button data-do="cups">All competitions</button>`
    : '<button class="main" data-do="cups">Competitions</button>'}
        <button data-do="quick">Quick match</button>
        <div class="row three"><button data-do="teams">Teams</button><button data-do="trophies">Trophies</button><button data-do="settings">Settings</button></div>
        <div class="links"><button class="link" data-do="help">How to play</button>${this.actions.canInstall() ? '<button class="link" data-do="install">Put on my phone</button>' : ''}<a class="link" href="about.html">About</a></div>
      </div>`, 'menu');
  }

  // ---------- LIST OF COMPETITIONS ----------
  cups() {
    const section = (name) => `<h3>${name}</h3><div class="cups">${COMPETITIONS.filter((c) => c.section === name).map((c) => {
      const t = store.cups[c.id]; const won = store.trophies[c.id];
      const now = t && !t.champion ? `<span class="tag">${shirt(teamById(t.myTeam), 22)}${roundName(t)}</span>` : '';
      return `<button data-do="${t ? 'cup' : 'pickTeam:cup'}:${c.id}"><b>${c.name}</b><small>${c.text}</small>${now}${won ? `<span class="won">Won ${won} ${won === 1 ? 'time' : 'times'}</span>` : ''}</button>`;
    }).join('')}</div>`;
    this.show(`${this.head('Competitions', 'menu')}${['Nations', 'Clubs', 'Leagues'].map(section).join('')}`);
  }

  // ---------- CHOOSE A TEAM ----------
  // mode: 'cup' (value = competition), 'mine' or 'other' for a quick match, 'edit' to change a team
  pickTeam(mode, value) {
    this.mode = mode; if (mode === 'cup') this.comp = value;
    const pool = mode === 'cup' ? competition(value).pool() : TEAMS;
    const groups = GROUPS.filter((g) => teamsOf(g).some((id) => pool.includes(id)));
    const current = mode === 'other' ? this.other : store.lastTeam;
    if (mode !== 'cup' && value) this.group = value; else if (!groups.includes(this.group)) this.group = groups.includes(baseTeam(current).group) ? baseTeam(current).group : groups[0];
    this.pool = pool; this.groups = groups; this.current = current;
    this.teamList();
  }

  showGroup(i) { this.group = this.groups[Number(i)]; this.teamList(); }

  teamList() {
    const title = { cup: 'Choose your team', mine: 'Choose your team', other: 'Choose the other team', edit: 'Teams and players' }[this.mode];
    const back = { cup: 'cups', mine: 'quick', other: 'quick', edit: 'menu' }[this.mode];
    this.show(`${this.head(title, back)}
      ${this.mode === 'edit' ? '<p>Choose a team to see its players and to change names, numbers, captain and jersey.</p>' : ''}
      ${this.groups.length > 1 ? `<div class="chips">${this.groups.map((g, i) => `<button data-do="showGroup:${i}" class="${g === this.group ? 'now' : ''}">${g}</button>`).join('')}</div>` : ''}
      <div class="teams">${teamsOf(this.group).filter((id) => this.pool.includes(id)).map((id) => { const t = teamById(id); return `<button data-do="teamChosen:${id}" class="${id === this.current ? 'now' : ''}">${shirt(t, 54)}<span>${safe(t.name)}</span></button>`; }).join('')}</div>`);
    const now = document.querySelector('.chips .now'); if (now) now.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  teamChosen(id) {
    if (this.mode === 'edit') { this.edit(id); return; }
    if (this.mode === 'other') { this.other = id; if (id === store.lastTeam) store.lastTeam = TEAMS.find((x) => x !== id); this.quick(); return; }
    store.lastTeam = id; save();
    if (this.mode === 'cup') this.actions.startCup(this.comp, id); else { if (this.other === id) this.other = null; this.quick(); }
  }

  // ---------- TEAMS: names, captain, jersey ----------
  teams() { this.pickTeam('edit'); }

  edit(id) {
    this.team = id; const t = teamById(id); const list = squad(id);
    const colour = (key, text) => `<label>${text}<input type="color" data-edit="kit:${key}" id="kit-${key}" value="${t[key]}"></label>`;
    this.show(`${this.head(safe(t.name), 'teams')}
      <div class="kit"><div id="kitPicture">${shirt(t, 118)}</div><div>
        <label class="wide">Team name<input data-edit="name" id="team-name" maxlength="24" value="${safe(t.name)}"></label>
        <label class="wide">Letters on the scoreboard<input data-edit="short" id="team-short" maxlength="3" value="${safe(t.short)}"></label></div></div>
      <button class="second" data-do="see3d">See the jersey on the captain</button>
      <h3>Players</h3>
      <p>Type any names you like. Number 1 is the goalkeeper. The others shoot in this order.</p>
      <ol class="squad">${list.map((p, i) => `<li><input class="num" inputmode="numeric" maxlength="2" data-edit="number:${i}" id="num-${i}" value="${safe(p.number)}" aria-label="Number"><input data-edit="player:${i}" id="player-${i}" maxlength="24" value="${safe(p.name)}" aria-label="Player name">
        <button data-do="captain:${i}" class="${p.captain ? 'now' : ''}" aria-label="Make captain">C</button><button data-do="up:${i}" ${i < 2 ? 'disabled' : ''} aria-label="Shoot earlier"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 11 L8 4 L14 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></li>`).join('')}</ol>
      <details><summary>Paste a list of 11 names</summary><p>One name on each line, goalkeeper first.</p><textarea id="paste" rows="6"></textarea><button class="second" data-do="pasteNames">Use these names</button></details>
      <h3>Jersey</h3>
      <div class="colours">${colour('shirt', 'Shirt')}${colour('trim', 'Second')}${colour('shorts', 'Shorts')}${colour('socks', 'Socks')}</div>
      <div class="patterns">${PATTERNS.map((p) => `<button data-do="setPattern:${p}" class="${p === t.pattern ? 'now' : ''}" aria-label="${p}">${shirt({ ...t, pattern: p }, 50)}</button>`).join('')}</div>
      ${store.edits[id] ? '<button class="link" data-do="resetTeam">Put the original team back</button>' : ''}`);
  }

  change(key, value) { store.edits[this.team] = { ...(store.edits[this.team] || {}), [key]: value }; changed(this.team); save(); }
  players() { return squad(this.team).map((p) => ({ name: p.name, number: p.number })); }

  edited(input) {
    const [key, n] = input.dataset.edit.split(':'); const value = input.value.trim();
    if (key === 'name') { if (value) { this.change('name', value); document.querySelector('header h2').textContent = value; } }
    if (key === 'short') { if (value) this.change('short', value.toUpperCase()); }
    if (key === 'kit') { this.change(n, value); $('kitPicture').innerHTML = shirt(teamById(this.team), 118); document.querySelectorAll('.patterns button').forEach((b, i) => { b.innerHTML = shirt({ ...teamById(this.team), pattern: PATTERNS[i] }, 50); }); }
    if (key === 'player' || key === 'number') {
      const list = this.players();
      if (key === 'player') { if (!value) { input.value = list[n].name; return; } list[n].name = value; } else { const x = parseInt(value, 10); if (!(x > 0 && x < 100)) { input.value = list[n].number; return; } list[n].number = x; }
      this.change('players', list);
    }
  }

  again() { const y = $('screen').scrollTop; this.edit(this.team); $('screen').scrollTop = y; }
  captain(i) { this.change('captain', Number(i)); this.again(); }
  setPattern(p) { this.change('pattern', p); this.again(); }
  resetTeam() { delete store.edits[this.team]; changed(this.team); save(); this.edit(this.team); }

  up(i) {
    const n = Number(i); const list = this.players(); const c = squad(this.team).findIndex((p) => p.captain);
    [list[n - 1], list[n]] = [list[n], list[n - 1]]; this.change('players', list);
    if (c === n) this.change('captain', n - 1); else if (c === n - 1) this.change('captain', n);
    this.again();
  }

  pasteNames() {
    const names = $('paste').value.split(/\n|,/).map((x) => x.replace(/^\s*\d+[.)\s-]*/, '').trim().slice(0, 24)).filter(Boolean); if (!names.length) return;
    this.change('players', this.players().map((p, i) => ({ ...p, name: names[i] || p.name }))); this.edit(this.team);
  }

  see3d() { this.actions.kitScene(this.team); this.show(`${this.head(safe(teamById(this.team).name), 'backToTeam')}<div class="bottom"><div class="row"><button data-do="turn:front">Front</button><button data-do="turn:back">Back</button></div></div>`, 'clear'); }
  backToTeam() { this.actions.menuScene(); this.edit(this.team); }

  // ---------- QUICK MATCH ----------
  quick() {
    const mine = teamById(store.lastTeam);
    if (!this.other) { const g = teamsOf(baseTeam(mine.id).group).filter((id) => id !== mine.id); this.other = g[Math.floor(Math.random() * g.length)]; }
    const other = teamById(this.other); const c = (id) => squad(id).find((p) => p.captain);
    const card = (t, mode, who) => `<button data-do="pickTeam:${mode}">${shirt(t, 104)}<b>${safe(t.name)}</b><small>${cap}${safe(c(t.id).name)}</small><small>${who}. Tap to change</small></button>`;
    this.show(`${this.head('Quick match', 'menu')}
      <div class="versus">${card(mine, 'mine', 'You')}<i>v</i>${card(other, 'other', 'Computer')}</div>
      <h3>Computer</h3>
      <div class="choice">${['Easy', 'Normal', 'Hard'].map((n, i) => `<button data-do="setLevel:${i}" class="${i === this.level ? 'now' : ''}">${n}</button>`).join('')}</div>
      <div class="bottom"><button class="main" data-do="playQuick">Play</button></div>`);
  }

  setLevel(i) { this.level = Number(i); this.quick(); }
  playQuick() { this.actions.startQuick(store.lastTeam, this.other, this.level); }

  // ---------- ONE COMPETITION ----------
  cup(id) {
    const t = store.cups[id]; const c = competition(id); store.lastCup = id; save();
    if (!t) { this.pickTeam('cup', id); return; }
    const me = teamById(t.myTeam); let top;
    if (t.champion) {
      const w = teamById(t.champion); const mine = w.id === me.id;
      top = `<div class="next ${mine ? 'won' : ''}">${shirt(w, 92)}<b>${mine ? 'You are the champion!' : `${safe(w.name)} won the ${c.name}`}</b>${mine ? '' : `<small>${howFar(t)}</small>`}<button class="main" data-do="newCup:${id}">Play again</button></div>`;
    } else {
      const other = teamById(opponent(t));
      top = `<div class="next"><small>${roundName(t)}</small><div class="pair">${shirt(me, 62)}<b>${safe(me.name)}<br>v ${safe(other.name)}</b>${shirt(other, 62)}</div><button class="main" data-do="playCup:${id}">${t.live ? 'Continue the match' : 'Play'}</button></div>`;
    }
    const mineG = t.groups.findIndex((g) => g.includes(t.myTeam));
    const rest = t.groups.map((_, g) => g).filter((g) => g !== mineG);
    const tables = !t.groups.length ? '' : t.groups.length === 1 ? this.table(t, 0, c.type === 'swiss' ? 'All clubs' : 'Table')
      : `${this.table(t, mineG, `Group ${GROUP_NAMES[mineG]}`)}<details><summary>All other groups</summary>${rest.map((g) => this.table(t, g, `Group ${GROUP_NAMES[g]}`)).join('')}</details>`;
    const best = Object.entries(t.scorers || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    this.show(`${this.head(c.name, 'cups')}${top}${this.knockout(t)}${tables}
      ${best.length ? `<h3>Your scorers</h3><ul class="scorers">${best.map(([n, g]) => `<li>${safe(n)}<b>${g}</b></li>`).join('')}</ul>` : ''}
      ${t.champion ? '' : `<button class="link" data-do="askNewCup:${id}">Stop and start again</button>`}`);
  }

  table(t, g, title) {
    const type = competition(t.comp).type; const rows = table(t, g);
    const go = (i) => (type === 'table' ? (i === 0 ? 'in' : '') : type === 'swiss' ? (i < 8 ? 'in' : i < 24 ? 'maybe' : '') : i < 2 ? 'in' : i === 2 && competition(t.comp).thirds ? 'maybe' : '');
    return `<h3>${title}</h3><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>Goals</th><th>Pts</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="${go(i)} ${r.id === t.myTeam ? 'me' : ''}"><td>${shirt(teamById(r.id), 24)}${rows.length > 8 ? `${i + 1}. ` : ''}${safe(teamById(r.id).name)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.gf}:${r.ga}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>
      ${type === 'swiss' ? '<p class="note"><i class="dot in"></i>round of 16 <i class="dot maybe"></i>play-off</p>' : type === 'groups' && competition(t.comp).thirds ? '<p class="note"><i class="dot in"></i>go on <i class="dot maybe"></i>best third places go on</p>' : ''}`;
  }

  knockout(t) {
    const rounds = [...new Set(t.matches.filter((m) => m.stage === 'ko').map((m) => m.round))].reverse();
    const block = (title, list) => { const line = (m, id, n) => `<span class="${m.score && winnerOf(m) !== id ? 'out' : ''} ${id === t.myTeam ? 'me' : ''}">${shirt(teamById(id), 24)}${safe(teamById(id).name)}<b>${m.score ? m.score[n] : ''}</b></span>`; return `<h3>${title}</h3><div class="ko">${list.map((m) => `<div>${line(m, m.a, 0)}${line(m, m.b, 1)}</div>`).join('')}</div>`; };
    const parts = rounds.map((r) => { const list = t.matches.filter((m) => m.stage === 'ko' && m.round === r); return block(koName(list.length), list); });
    const po = t.matches.filter((m) => m.stage === 'playoff'); if (po.length) parts.push(block('Play-off', po));
    if (!parts.length) return '';
    return parts[0] + (parts.length > 1 ? `<details><summary>Earlier rounds</summary>${parts.slice(1).join('')}</details>` : '');
  }

  askNewCup(id) {
    this.show(`${this.head('Start again?', `cup:${id}`)}<p>Your ${competition(id).name} with ${safe(teamById(store.cups[id].myTeam).name)} will be deleted.</p>
      <div class="bottom"><button class="main" data-do="newCup:${id}">Delete and start again</button><button data-do="cup:${id}">Keep playing</button></div>`);
  }

  newCup(id) { delete store.cups[id]; save(); this.pickTeam('cup', id); }

  // ---------- TROPHIES ----------
  trophies() {
    const s = store.stats; const won = COMPETITIONS.filter((c) => store.trophies[c.id]);
    const cupIcon = (gold) => `<svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><g fill="${gold ? '#ffd21f' : '#2c4fd6'}"><path d="M12 5H34V17C34 26 29 30 23 30S12 26 12 17Z"/><rect x="20.5" y="29" width="5" height="7"/><rect x="13" y="35" width="20" height="6" rx="1.5"/></g><path d="M12 9H5C5 18 8 21 13 22M34 9H41C41 18 38 21 33 22" fill="none" stroke="${gold ? '#ffd21f' : '#2c4fd6'}" stroke-width="3"/></svg>`;
    this.show(`${this.head('Trophies', 'menu')}
      <div class="numbers">${[['Matches', s.played], ['Won', s.won], ['Goals', s.goals], ['Saves', s.saves], ['Best winning run', s.best], ['Cups', Object.values(store.trophies).reduce((a, b) => a + b, 0)]].map(([n, v]) => `<div><b>${v}</b>${n}</div>`).join('')}</div>
      ${won.length ? '' : '<p>No cups yet. Win a competition to fill this room.</p>'}
      <ul class="room">${[...won, ...COMPETITIONS.filter((c) => !store.trophies[c.id])].map((c) => `<li class="${store.trophies[c.id] ? 'gold' : ''}">${cupIcon(store.trophies[c.id])}<span>${c.name}</span>${store.trophies[c.id] ? `<b>${store.trophies[c.id]}</b>` : ''}</li>`).join('')}</ul>`);
  }

  // ---------- SETTINGS, HELP, INSTALL ----------
  settings() {
    const s = store.settings;
    const pick = (key, list) => `<div class="choice">${list.map(([v, text]) => `<button data-do="set:${key}:${v}" class="${String(s[key]) === v ? 'now' : ''}">${text}</button>`).join('')}</div>`; const onOff = [['true', 'On'], ['false', 'Off']];
    this.show(`${this.head('Settings', 'menu')}
      <h3>Sound</h3>${pick('sound', onOff)}<h3>Menu music</h3>${pick('music', onOff)}<h3>Commentator</h3>${pick('voice', onOff)}
      <p>On iPhone, turn off silent mode to hear the sound.</p>
      <h3>Graphics</h3>${pick('graphics', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']])}<p>Choose Low if the game is slow on your phone.</p>`);
  }

  set(key, value) { this.actions.set(key, value === 'true' ? true : value === 'false' ? false : value); this.settings(); }

  help(next) {
    const row = (d, title, text) => `<li><svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">${d}</svg><div><b>${title}</b>${text}</div></li>`;
    const ball = '<circle cx="36" cy="60" r="7" fill="#fff"/>'; const y = 'fill="none" stroke="#ffd21f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
    const goal = '<path d="M10 24V8H62V24" fill="none" stroke="#fff" stroke-width="3"/>';
    this.show(`${this.head('How to play', 'menu')}<ul class="help">
      ${row(`${goal}${ball}<path d="M37 48 L52 17 M43 20 L52 16 L55 26" ${y}/>`, 'Shoot', 'Swipe from the ball to the place in the goal where you want it. Swipe too far and it goes over the bar.')}
      ${row(`${goal}${ball}<path d="M36 50V18 M28 26L36 17L44 26 M22 48V36 M50 48V36" ${y}/>`, 'Power', 'A fast swipe is a hard shot. Very hard shots are less exact.')}
      ${row(`${goal}${ball}<path d="M40 48 C62 40 58 24 42 17 M53 14 L41 17 L47 28" ${y}/>`, 'Curve', 'Draw a curved line to bend the ball around the keeper.')}
      ${row(`${goal}<circle cx="36" cy="16" r="5" fill="#fff"/><path d="M36 24V40" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M44 30H64 M56 22L64 30L56 38" ${y}/>`, 'Save', 'Swipe the way you want to dive when he kicks the ball. If you jump too early, he may shoot to the other side.')}
      </ul><div class="bottom"><button class="main" data-do="${next || 'menu'}">${next ? 'Start' : 'OK'}</button></div>`);
  }

  installHelp() {
    this.show(`${this.head('Put it on your phone', 'menu')}
      <h3>iPhone</h3><ol><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (a square with an arrow up).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>
      <h3>Android</h3><ol><li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>three dots</b> at the top right.</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li></ol>`);
  }

  // ---------- END OF A MATCH ----------
  result({ won, teams, score, cup, hero }) {
    const t = cup && store.cups[cup]; const champion = t && t.champion === t.myTeam;
    const text = !cup ? '' : champion ? `You won the ${competition(cup).name}!` : stillIn(t) ? `Next: ${roundName(t).toLowerCase()}` : howFar(t);
    this.show(`<div class="end ${won ? 'won' : ''}"><h1>${champion ? 'Champions!' : won ? 'You win!' : 'You lose'}</h1>
      <div class="final">${shirt(teams[0], 76)}<b>${score[0]}<i>:</i>${score[1]}</b>${shirt(teams[1], 76)}</div>
      <p>${safe(teams[0].name)} v ${safe(teams[1].name)}</p>${text ? `<p><b>${text}</b></p>` : ''}${hero ? `<p>Best player: ${safe(hero)}</p>` : ''}</div>
      <div class="bottom">${cup ? `<button class="main" data-do="cup:${cup}">Continue</button>` : '<button class="main" data-do="playQuick">Play again</button><button data-do="menu">Menu</button>'}</div>`, 'menu finish');
  }

  askQuit() { this.actions.pause(true); $('quit').hidden = false; }
  keepPlaying() { this.actions.pause(false); $('quit').hidden = true; }
  leave() { $('quit').hidden = true; this.actions.leaveMatch(); }

  // ---------- COIN TOSS ----------
  toss(match) {
    this.match = match; const box = $('toss'); const [a, b] = match.captains; const [x, y] = match.teams;
    box.innerHTML = `<div class="caps"><div>${shirt(x, 34)}<span>${cap}<b>${safe(a.name)}</b>${safe(x.name)}</span></div><div>${shirt(y, 34)}<span>${cap}<b>${safe(b.name)}</b>${safe(y.name)}</span></div></div>
      <div class="call"><p>Coin toss. What do you say?</p><div class="row"><button class="main" data-do="call:heads">Heads</button><button class="main" data-do="call:tails">Tails</button></div></div>`;
    box.hidden = false;
  }

  call(side) {
    const match = this.match; if (!match || match.phase !== 'toss' || this.flipping) return;
    this.flipping = true; const r = match.flipCoin(side); const box = document.querySelector('#toss .call');
    box.innerHTML = `<div class="coin ${r.coin}"><i>H</i><i>T</i></div>`;
    setTimeout(() => {
      this.flipping = false; if (match !== this.match || match.over) return;
      const name = r.coin === 'heads' ? 'Heads' : 'Tails';
      box.innerHTML = r.won ? `<p>${name}! You won the toss.</p><div class="row"><button class="main" data-do="order:0">Shoot first</button><button class="main" data-do="order:1">Shoot second</button></div>`
        : `<p>${name}. ${safe(match.teams[1].name)} won the toss and will shoot ${r.otherFirst ? 'first' : 'second'}.</p><button class="main" data-do="order:${r.otherFirst ? 1 : 0}">Start</button>`;
    }, 1500);
  }

  order(first) { const m = this.match; $('toss').hidden = true; if (m && m.phase === 'toss' && !m.over) m.begin(Number(first)); }

  // ---------- DURING A MATCH ----------
  score(match) {
    const s = match.shootout; const side = match.phase === 'toss' ? -1 : match.side;
    const sudden = isSuddenDeath(s) || s.kicks[0].length > SHOTS_EACH || s.kicks[1].length > SHOTS_EACH;
    const dots = (k) => {
      const from = sudden ? Math.max(0, Math.max(s.kicks[0].length, s.kicks[1].length) - 5) : 0; let out = '';
      for (let i = from; i < from + SHOTS_EACH; i++) out += `<i class="${k[i] === undefined ? '' : k[i] ? 'yes' : 'no'}"></i>`;
      return out;
    };
    $('score').innerHTML = [0, 1].map((n) => `<div class="${side === n && !match.result ? 'turn' : ''}">${shirt(match.teams[n], 30)}<b>${safe(match.teams[n].short)}</b><span>${dots(s.kicks[n])}</span><strong>${goals(s, n)}</strong></div>`).join('');
  }

  hint(text) { $('hint').textContent = text; $('hint').hidden = !text; }

  // Name of the penalty taker. small = a thin line during the kick
  banner(who, team, small) {
    const b = $('banner'); b.hidden = !who; if (!who) return;
    b.className = small ? 'small' : '';
    b.innerHTML = `<strong>${safe(who.number)}</strong><span><b>${safe(who.name)}${who.captain ? cap : ''}</b>${small ? '' : `${safe(team.name)}${who.captain ? ', captain' : ''}<u><s style="width:${Math.min(100, (who.skill - 55) * 2.4)}%"></s></u>Penalty skill ${who.skill}`}</span>`;
  }

  shout(text, good) {
    const s = $('shout'); s.textContent = text; s.className = good ? 'good' : 'bad'; s.hidden = false;
    clearTimeout(this.shoutTimer); this.shoutTimer = setTimeout(() => { s.hidden = true; }, 1700);
  }

  note(text) { this.shout(text, true); }
  clearMatch() { this.hint(''); this.banner(null); $('shout').hidden = true; $('toss').hidden = true; this.match = null; }
}
