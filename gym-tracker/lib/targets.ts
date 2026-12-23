import type { TargetKind } from "@prisma/client";

// Mục tiêu đo được (AC-13) — tiến độ tính từ dữ liệu đã có, người dùng không phải tự cập nhật.

export type TargetProgress = {
  /** 0–1, đã kẹp trong khoảng */
  ratio: number;
  achieved: boolean;
  /** Mô tả phần còn lại, vd "còn 2,5 kg" */
  remainingText: string;
  /** Có hạn và đang chậm hơn mức đáng lẽ phải đạt tới thời điểm này */
  behind: boolean;
  daysLeft: number | null;
};

export const TARGET_LABEL: Record<TargetKind, string> = {
  WEIGHT: "Cân nặng",
  LIFT: "Mức tạ",
  SESSIONS_PER_WEEK: "Số buổi mỗi tuần",
};

export const TARGET_UNIT: Record<TargetKind, string> = {
  WEIGHT: "kg",
  LIFT: "kg",
  SESSIONS_PER_WEEK: "buổi",
};

const n1 = (v: number) => Math.abs(v).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const DAY = 86400000;

type Input = {
  kind: TargetKind;
  value: number;
  startValue: number | null;
  deadline: Date | null;
  achievedAt: Date | null;
  createdAt: Date;
  /** Giá trị hiện tại lấy từ dữ liệu thật; null = chưa có số liệu nào */
  current: number | null;
};

/**
 * Tiến độ của 1 mục tiêu.
 *
 * WEIGHT và LIFT đo theo quãng đường từ mốc đầu tới đích. Hướng suy ra từ `startValue`:
 * đích nhỏ hơn mốc đầu nghĩa là đang muốn GIẢM (giảm cân), ngược lại là TĂNG.
 * Nhờ vậy cùng một kiểu WEIGHT phục vụ được cả người tăng cân lẫn người giảm cân.
 *
 * SESSIONS_PER_WEEK là mục tiêu lặp theo tuần, không có quãng đường và không xét hạn —
 * cứ mỗi tuần đếm lại từ đầu.
 */
export function targetProgress(t: Input, now = new Date()): TargetProgress {
  const unit = TARGET_UNIT[t.kind];
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysLeft = t.deadline ? Math.ceil((t.deadline.getTime() - today) / DAY) : null;

  if (t.current == null) {
    return { ratio: 0, achieved: false, remainingText: "chưa có số liệu", behind: false, daysLeft };
  }

  // Mục tiêu lặp theo tuần — không có mốc đầu, không xét hạn
  if (t.kind === "SESSIONS_PER_WEEK") {
    const achieved = t.current >= t.value;
    return {
      ratio: t.value <= 0 ? 1 : Math.max(0, Math.min(1, t.current / t.value)),
      achieved,
      remainingText: achieved ? "đã đạt tuần này" : `còn ${n1(t.value - t.current)} buổi tuần này`,
      behind: false,
      daysLeft: null,
    };
  }

  const start = t.startValue ?? 0;
  const goingDown = t.value < start;
  const achieved = t.achievedAt != null || (goingDown ? t.current <= t.value : t.current >= t.value);

  const span = Math.abs(t.value - start);
  const moved = goingDown ? start - t.current : t.current - start;
  // span = 0 nghĩa là đích đúng bằng mốc đầu → coi như xong ngay
  const ratio = span === 0 ? 1 : Math.max(0, Math.min(1, moved / span));

  // Chậm tiến độ: phần đã đi được ít hơn phần đáng lẽ phải đi theo thời gian đã trôi.
  // Cho dung sai 10% để không báo động vì vài ngày lệch.
  let behind = false;
  if (!achieved && t.deadline) {
    const totalMs = t.deadline.getTime() - t.createdAt.getTime();
    if (totalMs <= 0) behind = true;
    else {
      const expected = Math.max(0, Math.min(1, (now.getTime() - t.createdAt.getTime()) / totalMs));
      behind = ratio < expected - 0.1;
    }
  }

  return {
    ratio,
    achieved,
    remainingText: achieved ? "đã đạt" : `còn ${n1(t.value - t.current)} ${unit}`,
    behind,
    daysLeft,
  };
}
