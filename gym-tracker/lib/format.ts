// Hàm định dạng thuần — dùng được cả ở Server và Client Component.

type Target = {
  targetSets: number | null;
  targetReps: string | null;
  targetDurationSec: number | null;
  targetDistanceM?: number | null;
  targetRestSec: number | null;
};

export function formatDuration(sec: number) {
  if (sec < 120) return `${sec}s`;
  return `${Math.round(sec / 60)} phút`;
}

/** "3 × 8-12 · nghỉ 90s", "3 × 30s", "40 phút · 5 km" */
export function formatTarget(t: Target) {
  const parts: string[] = [];
  if (t.targetSets && t.targetReps) parts.push(`${t.targetSets} × ${t.targetReps}`);
  else if (t.targetSets && t.targetDurationSec) parts.push(`${t.targetSets} × ${formatDuration(t.targetDurationSec)}`);
  else if (t.targetDurationSec) parts.push(formatDuration(t.targetDurationSec));
  else if (t.targetSets) parts.push(`${t.targetSets} set`);
  if (t.targetDistanceM) parts.push(`${+(t.targetDistanceM / 1000).toFixed(1)} km`);
  if (t.targetRestSec) parts.push(`nghỉ ${t.targetRestSec}s`);
  return parts.join(" · ");
}
