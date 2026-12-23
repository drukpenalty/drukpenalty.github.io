// =====================================================
// storage.js  -  SAVES THE GAME ON THE PHONE
// The browser keeps this data even when the game is closed.
// =====================================================

const KEY = 'druk-penalty';
const data = {
  settings: { sound: true, music: true, voice: true, graphics: 'auto' },
  cups: {},            // competitions that you are playing
  lastCup: null, lastTeam: 'bhu', seenHelp: false,
  edits: {},           // your own names and jerseys
  trophies: {},        // cups that you have won
  stats: { played: 0, won: 0, goals: 0, saves: 0, streak: 0, best: 0 },
};

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) for (const k in data) if (saved[k] !== undefined) data[k] = data[k] && typeof data[k] === 'object' ? { ...data[k], ...saved[k] } : saved[k];
} catch (e) { /* nothing saved yet, or saving is blocked: start fresh */ }

export const store = data;

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: play without saving */ }
}
