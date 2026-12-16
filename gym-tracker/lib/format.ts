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

/** Pace (giây/km). Không có quãng đường → null (thay vì 0 → tránh hiện "0:00/km"). */
export function paceSecPerKm(durationSec: number | null | undefined, distanceM: number | null | undefined) {
  if (!durationSec || !distanceM || distanceM <= 0) return null;
  return Math.round(durationSec / (distanceM / 1000));
}

/** 330 → "5:30/km" */
export function formatPace(secPerKm: number | null | undefined) {
  if (secPerKm == null || !Number.isFinite(secPerKm)) return "—";
  return `${Math.floor(secPerKm / 60)}:${String(Math.round(secPerKm % 60)).padStart(2, "0")}/km`;
}

/** Tốc độ km/h từ pace — tiện cho máy chạy bộ (đặt tốc độ theo km/h). */
export function speedKmh(secPerKm: number | null | undefined) {
  if (!secPerKm) return null;
  return Math.round((3600 / secPerKm) * 10) / 10;
}

type CardioEntry = {
  durationSec: number | null;
  distanceM?: number | null;
  avgHeartRate?: number | null;
  caloriesBurned?: number | null;
};

/** "30 phút · 5 km · 6:00/km · ♥ 145" */
export function formatCardio(c: CardioEntry) {
  const parts: string[] = [];
  if (c.durationSec) parts.push(formatDuration(c.durationSec));
  if (c.distanceM) {
    parts.push(`${+(c.distanceM / 1000).toFixed(2)} km`);
    parts.push(formatPace(paceSecPerKm(c.durationSec, c.distanceM)));
  }
  if (c.avgHeartRate) parts.push(`♥ ${c.avgHeartRate}`);
  if (c.caloriesBurned) parts.push(`${c.caloriesBurned} kcal`);
  return parts.join(" · ");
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
