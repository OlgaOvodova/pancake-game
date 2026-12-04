export const KEY = 'pancake-panic-v1';
export const flip = (stack, k) => {
  if (!Number.isInteger(k) || k < 2 || k > stack.length) throw new RangeError('Недопустимый переворот');
  return [...stack.slice(0, k).reverse(), ...stack.slice(k)];
};
export const sorted = stack => stack.every((v, i) => v === i + 1);
export const replay = (initial, history) => history.reduce(flip, [...initial]);
export const fresh = tasks => ({ version: 1, last: 0, levels: tasks.map(t => ({ solved: false, optimal: false, revealed: false, best: null, stack: [...t.initial], history: [] })) });
export function restore(raw, tasks) {
  const clean = fresh(tasks);
  try {
    const data = JSON.parse(raw);
    if (data.version !== 1 || !Array.isArray(data.levels)) return clean;
    data.levels.forEach((v, i) => {
      if (!tasks[i] || !v || typeof v !== 'object') return;
      const t = tasks[i], l = clean.levels[i];
      // Only a valid record can grant a badge or reveal a minimum.
      if (Number.isInteger(v.best) && v.best >= t.minimum && v.best <= 100000) {
        l.best = v.best; l.solved = true; l.revealed = true; l.optimal = v.best === t.minimum;
      }
      if (Array.isArray(v.history) && v.history.length <= 100000) {
        try {
          const result = replay(t.initial, v.history);
          // A finished attempt must have been recorded as a solution.
          if (JSON.stringify(result) === JSON.stringify(v.stack) && (!sorted(result) || (l.solved && l.best <= v.history.length))) {
            l.stack = result; l.history = [...v.history];
          }
        } catch { /* Reset the malformed attempt; retain a valid record. */ }
      }
    });
    if (Number.isInteger(data.last) && data.last >= 0 && data.last < tasks.length) clean.last = data.last;
  } catch { /* Missing, old, or damaged storage starts clean. */ }
  return clean;
}
export const unlocked = (state, i, teacher = false) => teacher || i === 0 || state.levels[i - 1].solved;
export function record(level, task) {
  if (!sorted(level.stack)) return false;
  level.solved = true; level.revealed = true;
  level.best = Math.min(level.best ?? Infinity, level.history.length);
  level.optimal = level.best === task.minimum;
  return true;
}
export function restart(level, task) { level.stack = [...task.initial]; level.history = []; }
export function undo(level) {
  if (!level.history.length || sorted(level.stack)) return false;
  level.stack = flip(level.stack, level.history.pop()); return true;
}
