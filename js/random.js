// random.js  -  a simple repeatable "random" number from 0 to 1. The same seed always gives the same number.
export function chance(seed, n) { const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }
