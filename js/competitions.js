// =====================================================
// competitions.js  -  ALL CUPS AND LEAGUES
// Only rules here: no 3D and no screen.
//
// Types of competition:
//   groups: groups of 4, then knockout rounds. thirds = how many third places also go on
//   swiss:  one big table, 8 matches each. Top 8 go on, places 9-24 play a play-off
//   table:  a league, everyone plays everyone once. First place is champion
// =====================================================

import { TEAMS, LEAGUES, teamById, baseTeam, teamsOf } from './teams.js';
import { simulate } from './shootout.js';

const EUROPE = ['leng', 'lesp', 'lita', 'lger', 'lfra', 'lpor', 'lned'];
const nations = (...regions) => regions.flatMap(teamsOf);
const strong = (ids, n) => [...ids].sort((a, b) => baseTeam(b).rating - baseTeam(a).rating || a.localeCompare(b)).slice(0, n);
const euroClubs = () => TEAMS.filter((id) => EUROPE.includes(baseTeam(id).league));

export const COMPETITIONS = [
  { id: 'world', name: 'World Championship', text: '48 nations, 12 groups, 5 knockout rounds', section: 'Nations', type: 'groups', groups: 12, thirds: 8, pool: () => strong(nations('South Asia', 'Asia', 'Europe', 'Africa', 'Americas'), 80), pick: (all) => [...strong(nations('Europe'), 16), ...strong(nations('Africa'), 10), ...strong(nations('Americas'), 12), ...strong(nations('Asia'), 9), 'bhu'].filter((id) => all.includes(id)) },
  { id: 'southasia', name: 'South Asia Cup', text: '8 nations, 2 groups', section: 'Nations', type: 'groups', groups: 2, thirds: 0, pool: () => nations('South Asia') },
  { id: 'asia', name: 'Asia Nations Cup', text: '24 nations, 6 groups', section: 'Nations', type: 'groups', groups: 6, thirds: 4, pool: () => nations('South Asia', 'Asia') },
  { id: 'europe', name: 'Europe Nations Cup', text: '24 nations, 6 groups', section: 'Nations', type: 'groups', groups: 6, thirds: 4, pool: () => nations('Europe') },
  { id: 'africa', name: 'Africa Nations Cup', text: '16 nations, 4 groups', section: 'Nations', type: 'groups', groups: 4, thirds: 0, pool: () => nations('Africa') },
  { id: 'americas', name: 'Americas Cup', text: '16 nations, 4 groups', section: 'Nations', type: 'groups', groups: 4, thirds: 0, pool: () => nations('Americas') },
  { id: 'champions', name: 'Champions Club Cup', text: '36 clubs, one big table, then knockout', section: 'Clubs', type: 'swiss', size: 36, rounds: 8, pool: () => TEAMS.filter((id) => baseTeam(id).kind === 'club'), pick: () => strong(euroClubs(), 36) },
  { id: 'continental', name: 'Continental Shield', text: '24 clubs, 6 groups', section: 'Clubs', type: 'groups', groups: 6, thirds: 4, pool: () => TEAMS.filter((id) => baseTeam(id).kind === 'club'), pick: () => { const top = strong(euroClubs(), 36); return strong(euroClubs().filter((id) => !top.includes(id)), 24); } },
  { id: 'knockout', name: 'Knockout Cup', text: '32 clubs, lose once and you are out', section: 'Clubs', type: 'ko', size: 32, pool: () => TEAMS.filter((id) => baseTeam(id).kind === 'club'), pick: () => LEAGUES.flatMap((l) => teamsOf(l.name).slice(0, 4)).slice(0, 32) },
  ...LEAGUES.map((l) => ({ id: l.id, name: l.name, text: '10 clubs, 9 matches', section: 'Leagues', type: 'table', pool: () => teamsOf(l.name) })),
];
export const competition = (id) => COMPETITIONS.find((c) => c.id === id);
export const GROUP_NAMES = 'ABCDEFGHIJKL';

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Everyone plays everyone: returns rounds of pairs (the "circle" method)
function roundRobin(ids) {
  const a = [...ids]; const n = a.length; const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) pairs.push(r % 2 ? [a[i], a[n - 1 - i]] : [a[n - 1 - i], a[i]]);
    rounds.push(pairs); a.splice(1, 0, a.pop());
  }
  return rounds;
}

// ---------- START ----------
export function newCup(compId, myTeam, random = Math.random) {
  const c = competition(compId); const size = c.type === 'groups' ? c.groups * 4 : c.size || c.pool().length;
  let teams = (c.pick ? c.pick(c.pool()) : c.pool()).slice(0, size);
  if (!teams.includes(myTeam)) {                                  // your team always gets a place
    const weakest = [...teams].filter((id) => id !== 'bhu' || myTeam === 'bhu').sort((a, b) => baseTeam(a).rating - baseTeam(b).rating)[0];
    teams = teams.map((id) => (id === weakest ? myTeam : id));
  }
  const t = { version: 2, comp: compId, myTeam, teams, groups: [], matches: [], stage: 'group', round: 0, champion: null, live: null, scorers: {} };
  const add = (stage, round, a, b, group) => t.matches.push({ stage, round, group, a, b, score: null });
  if (c.type === 'groups') {
    // strong teams are spread out: every group gets one team from each strength level
    const order = shuffle(teams, random).sort((a, b) => baseTeam(b).rating - baseTeam(a).rating);
    t.groups = Array.from({ length: c.groups }, () => []);
    for (let level = 0; level < 4; level++) shuffle(order.slice(level * c.groups, (level + 1) * c.groups), random).forEach((id, g) => t.groups[g].push(id));
    t.groups.forEach((ids, g) => roundRobin(ids).forEach((pairs, r) => pairs.forEach(([a, b]) => add('group', r, a, b, g))));
    t.rounds = 3;
  } else if (c.type === 'ko') {
    t.stage = 'ko'; const order = shuffle(teams, random);
    for (let i = 0; i < order.length; i += 2) add('ko', 0, order[i], order[i + 1]);
  } else {
    t.groups = [teams];
    t.rounds = c.type === 'swiss' ? c.rounds : teams.length - 1;
    roundRobin(shuffle(teams, random)).slice(0, t.rounds).forEach((pairs, r) => pairs.forEach(([a, b]) => add('group', r, a, b, 0)));
  }
  return t;
}

// ---------- TABLES ----------
export function table(t, g) {
  const rows = {};
  for (const id of t.groups[g]) rows[id] = { id, group: g, played: 0, won: 0, lost: 0, gf: 0, ga: 0, points: 0 };
  const done = t.matches.filter((m) => m.stage === 'group' && m.group === g && m.score);
  for (const m of done) for (const [id, f, a] of [[m.a, m.score[0], m.score[1]], [m.b, m.score[1], m.score[0]]]) {
    const r = rows[id]; r.played++; r.gf += f; r.ga += a; if (f > a) { r.won++; r.points += 3; } else r.lost++;
  }
  const direct = (p, q) => { const m = done.find((x) => (x.a === p && x.b === q) || (x.a === q && x.b === p)); return m ? (winnerOf(m) === p ? -1 : 1) : 0; };
  return Object.values(rows).sort((p, q) => q.points - p.points || (q.gf - q.ga) - (p.gf - p.ga) || q.gf - p.gf || direct(p.id, q.id));
}
const better = (p, q) => q.points - p.points || (q.gf - q.ga) - (p.gf - p.ga) || q.gf - p.gf;

export const winnerOf = (m) => (m.score[0] > m.score[1] ? m.a : m.b);
export const roundMatches = (t) => t.matches.filter((m) => m.stage === t.stage && m.round === t.round);
export const myMatch = (t) => (t.champion ? null : roundMatches(t).find((m) => !m.score && (m.a === t.myTeam || m.b === t.myTeam)) || null);
export const opponent = (t) => { const m = myMatch(t); return m && (m.a === t.myTeam ? m.b : m.a); };

// ---------- NAMES OF THE ROUNDS ----------
export function koName(matches) { return { 1: 'Final', 2: 'Semi-final', 4: 'Quarter-final', 8: 'Round of 16', 16: 'Round of 32' }[matches] || 'Knockout'; }
export function roundName(t, stage = t.stage, round = t.round) {
  if (stage === 'group') return `${t.groups.length > 1 ? 'Group stage, match' : 'Match'} ${round + 1} of ${t.rounds}`;
  if (stage === 'playoff') return 'Play-off';
  return koName(t.matches.filter((m) => m.stage === 'ko' && m.round === round).length);
}

// How good the computer plays: 0 easy to 3 very hard
export function difficulty(t) {
  const r = baseTeam(opponent(t)).rating; const n = roundMatches(t).length;
  const stage = t.stage === 'ko' ? { 1: 3, 2: 2, 4: 1.5, 8: 1, 16: 0.5 }[n] : t.stage === 'playoff' ? 1 : 0.5;
  return Math.max(0, Math.min(3, Math.round(stage + (r - 3.5) * 0.45)));
}

// ---------- AFTER YOUR MATCH ----------
export function finishRound(t, mine, other, random = Math.random) {
  const m = myMatch(t);
  if (m) m.score = m.a === t.myTeam ? [mine, other] : [other, mine];
  t.live = null;
  do { playOthers(t, random); nextRound(t); } while (!t.champion && !myMatch(t));
}

function playOthers(t, random) {
  for (const m of roundMatches(t)) if (!m.score) m.score = simulate(baseTeam(m.a).rating, baseTeam(m.b).rating, random);
}

function nextRound(t) {
  const c = competition(t.comp);
  if (t.stage === 'group') {
    if (t.round < t.rounds - 1) { t.round++; return; }
    if (c.type === 'table') { t.champion = table(t, 0)[0].id; return; }
    if (c.type === 'swiss') {
      const rank = table(t, 0).map((r) => r.id); t.direct = rank.slice(0, 8); t.stage = 'playoff'; t.round = 0;
      for (let i = 0; i < 8; i++) t.matches.push({ stage: 'playoff', round: 0, a: rank[8 + i], b: rank[23 - i], score: null });
      return;
    }
    const tables = t.groups.map((_, g) => table(t, g)); const place = (n) => tables.map((x) => x[n]).sort(better);
    const list = [...place(0), ...place(1), ...place(2).slice(0, c.thirds)];
    drawKnockout(t, list); return;
  }
  if (t.stage === 'playoff') {
    // place 1 meets the winner of the last play-off, and so on
    const w = roundMatches(t).map(winnerOf); const s = t.direct; t.stage = 'ko'; t.round = 0;
    for (const i of [0, 7, 3, 4, 1, 6, 2, 5]) t.matches.push({ stage: 'ko', round: 0, a: s[i], b: w[7 - i], score: null });
    return;
  }
  const w = roundMatches(t).map(winnerOf);
  if (w.length === 1) { t.champion = w[0]; return; }
  t.round++;
  for (let i = 0; i < w.length; i += 2) t.matches.push({ stage: 'ko', round: t.round, a: w[i], b: w[i + 1], score: null });
}

// Best against worst, but two teams from the same group do not meet in the first knockout round
function drawKnockout(t, list) {
  const n = list.length; let order = [0];
  while (order.length < n) { const k = order.length * 2; order = order.flatMap((x) => [x, k - 1 - x]); }
  const top = list.slice(0, n / 2); const low = list.slice(n / 2); const rival = Array(n / 2).fill(null);
  const place = (i, left) => {                                    // try until everyone has a rival from another group
    if (i < 0) return true;
    for (let j = 0; j < left.length; j++) {
      if (left[j].group === top[i].group) continue;
      rival[i] = left[j];
      if (place(i - 1, left.filter((_, k) => k !== j))) return true;
    }
    return false;
  };
  if (!place(n / 2 - 1, low)) low.forEach((r, i) => { rival[n / 2 - 1 - i] = r; });
  t.stage = 'ko'; t.round = 0;
  for (let i = 0; i < n; i += 2) { const s = Math.min(order[i], order[i + 1]); t.matches.push({ stage: 'ko', round: 0, a: top[s].id, b: rival[s].id, score: null }); }
}

export const stillIn = (t) => (t.champion ? t.champion === t.myTeam : !!myMatch(t));
export function howFar(t) {
  if (competition(t.comp).type === 'table') return `You finished in place ${table(t, 0).findIndex((r) => r.id === t.myTeam) + 1}`;
  const last = [...t.matches].reverse().find((m) => m.a === t.myTeam || m.b === t.myTeam);
  return last.stage === 'group' ? 'You went out in the group stage' : `You went out in the ${roundName(t, last.stage, last.round).toLowerCase()}`;
}
