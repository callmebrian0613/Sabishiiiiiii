import { paceSecPerKm } from "@/lib/format";

// Thống kê 1 buổi tập — hàm thuần, dùng chung cho trang tổng kết và Lịch sử.

export type StatSet = {
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  distanceM: number | null;
  restSec: number | null;
  cardio: boolean;
};

export type SessionStats = {
  minutes: number | null; // null = chưa kết thúc
  strengthSets: number;
  volumeKg: number; // Σ kg × reps (bài sức mạnh)
  avgRestSec: number | null;
  cardioSec: number;
  cardioM: number;
  cardioPace: number | null; // giây/km, tính trên tổng (không lấy trung bình các pace)
};

export function sessionStats(s: { startedAt: Date | null; createdAt: Date; endedAt: Date | null; sets: StatSet[] }): SessionStats {
  const start = s.startedAt ?? s.createdAt;
  const minutes = s.endedAt ? Math.max(1, Math.round((s.endedAt.getTime() - start.getTime()) / 60000)) : null;
  const strength = s.sets.filter((x) => !x.cardio);
  const cardio = s.sets.filter((x) => x.cardio);
  const rests = strength.map((x) => x.restSec).filter((r): r is number => r != null);
  const withDist = cardio.filter((x) => x.distanceM);
  const cardioM = withDist.reduce((t, x) => t + (x.distanceM ?? 0), 0);

  return {
    minutes,
    strengthSets: strength.length,
    volumeKg: strength.reduce((v, x) => v + (x.weightKg ?? 0) * (x.reps ?? 0), 0),
    avgRestSec: rests.length ? Math.round(rests.reduce((a, b) => a + b, 0) / rests.length) : null,
    cardioSec: cardio.reduce((t, x) => t + (x.durationSec ?? 0), 0),
    cardioM,
    cardioPace: paceSecPerKm(
      withDist.reduce((t, x) => t + (x.durationSec ?? 0), 0),
      cardioM,
    ),
  };
}

/** Cộng dồn nhiều buổi (cho thẻ "Tuần này"). Chỉ tính buổi đã kết thúc. */
export function totals(list: SessionStats[]) {
  const done = list.filter((s) => s.minutes != null);
  return {
    sessions: done.length,
    minutes: done.reduce((t, s) => t + (s.minutes ?? 0), 0),
    volumeKg: done.reduce((t, s) => t + s.volumeKg, 0),
    cardioM: done.reduce((t, s) => t + s.cardioM, 0),
  };
}

export function formatVolume(kg: number) {
  if (!kg) return "—";
  return kg >= 10000 ? `${(kg / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tấn` : `${Math.round(kg).toLocaleString("vi-VN")} kg`;
}

export function formatMinutes(min: number) {
  if (!min) return "—";
  const h = Math.floor(min / 60);
  return h ? `${h}h${String(min % 60).padStart(2, "0")}` : `${min} phút`;
}
