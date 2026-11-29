export const axisNames = ['意外性', '圧縮密度', '手応え', '釣り減点'];
export const initial = { weights: [0.36, 0.34, 0.30], penalty: 0.40 };
const clip = (n, min, max) => Math.min(max, Math.max(min, n));

export function score(axes, { weights, penalty }) {
  const base = weights.reduce((total, weight, i) => total + weight * axes[i], 0);
  return Math.round(10 * clip(base - penalty * axes[3], 0, 100)) / 10;
}

export function learn(profile, axes, vote) {
  const average = (axes[0] + axes[1] + axes[2]) / 3;
  const raw = profile.weights.map((w, i) => w * Math.exp(vote * 4 * (axes[i] - average) / 100));
  const total = raw.reduce((a, b) => a + b);
  return {
    weights: raw.map(w => 0.04 + 0.88 * w / total),
    penalty: clip(profile.penalty + vote * 0.10 * (0.5 - axes[3] / 100), 0.10, 0.90),
  };
}

export function rank(items, profile) {
  return items.map(item => ({ ...item, score: score(item.axes, profile) }))
    .sort((a, b) => b.score - a.score || a.id - b.id);
}
