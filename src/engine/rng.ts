/**
 * Deterministic Mulberry32 PRNG so every random roll/shuffle can be threaded
 * cleanly through GameState.rngSeed without impure side effects in applyEvent.
 */
export function nextRand(seed: number): { value: number; nextSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed: (seed + 1) | 0 };
}

export function rollDie(seed: number, sides = 6): { roll: number; nextSeed: number } {
  const { value, nextSeed } = nextRand(seed);
  return { roll: Math.floor(value * sides) + 1, nextSeed };
}

export function shuffleArray<T>(items: readonly T[], seed: number): { result: T[]; nextSeed: number } {
  const arr = [...items];
  let currentSeed = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    const r = nextRand(currentSeed);
    currentSeed = r.nextSeed;
    const j = Math.floor(r.value * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return { result: arr, nextSeed: currentSeed };
}
