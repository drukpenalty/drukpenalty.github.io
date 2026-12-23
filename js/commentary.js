// =====================================================
// commentary.js  -  THE COMMENTATOR
// The phone's own voice reads these sentences. Free, and no sound files.
// You can change the sentences. Words in {} are filled in by the game.
// =====================================================

const LINES = {
  toss: ['The captains are here. {player} for {team}, {rival} for {other}.', 'Good evening from the stadium. {team} against {other}. {player} leads his team.', '{team} against {other}. It will be decided from the penalty spot.'],
  walk: ['{player}, number {number}, walks to the spot.', 'Here comes {player} for {team}.', '{player} puts the ball down.', 'Now {player}. All eyes on him.'],
  walkCaptain: ['The captain, {player}, takes the responsibility.', 'Captain {player} steps forward for {team}.'],
  goal: ['Goal! {player} scores for {team}!', 'What a penalty! {player}!', 'In the net! {player} makes no mistake!', 'Goal! {keeper} had no chance!', 'Brilliant from {player}! Goal for {team}!'],
  saved: ['Saved! What a save by {keeper}!', '{keeper} stops it! Incredible!', 'No! {keeper} guessed right!', 'A great save! {player} cannot believe it!'],
  wide: ['Wide! {player} misses the goal!', 'Oh no! {player} puts it wide!'],
  over: ['Over the bar! {player} hit it too high!', 'Into the crowd! {player} will not sleep tonight!'],
  post: ['Off the post! So close for {player}!', 'The woodwork saves {other}!'],
  sudden: ['It is sudden death now! One mistake can end it.'],
  win: ['It is all over! {team} win it {score}!', '{team} are the winners! What a night!'],
  lose: ['It is over. {other} win it {score}.', 'Heartbreak for {team}. {other} go through.'],
  champion: ['{team} are the champions! {team} win the {cup}! The captain, {player}, lifts the trophy!'],
};

let on = true; let voice = null; const last = {};
const speaker = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

function chooseVoice() {
  const all = speaker ? speaker.getVoices().filter((v) => /^en/i.test(v.lang)) : [];
  voice = all.find((v) => /en[-_]GB/i.test(v.lang) && /male|daniel|george|ryan|arthur/i.test(v.name) && !/female/i.test(v.name)) || all.find((v) => /en[-_]GB/i.test(v.lang)) || all[0] || null;
}
if (speaker) { chooseVoice(); if (speaker.addEventListener) speaker.addEventListener('voiceschanged', chooseVoice); }

export function setVoice(value) { on = value; if (!on && speaker) speaker.cancel(); }

// Phones allow the voice only after a touch
let awake = false;
export function wakeVoice() {
  if (awake || !speaker || !on) return;
  awake = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speaker.speak(u);
}

export function hush() { if (speaker) speaker.cancel(); }

export function say(kind, words) {
  if (!on || !speaker || document.hidden) return;
  const list = LINES[kind === 'walk' && words.captain ? 'walkCaptain' : kind]; if (!list) return;
  let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === last[kind]) i = (i + 1) % list.length; last[kind] = i;
  const text = list[i].replace(/\{(\w+)\}/g, (_, k) => (words[k] === undefined ? '' : words[k]));
  const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = voice ? voice.lang : 'en-GB';
  const big = ['goal', 'saved', 'win', 'champion', 'over', 'post'].includes(kind);
  u.rate = big ? 1.18 : 1.05; u.pitch = big ? 1.15 : 1; u.volume = 1;
  speaker.cancel(); setTimeout(() => speaker.speak(u), big ? 260 : 60);
}
