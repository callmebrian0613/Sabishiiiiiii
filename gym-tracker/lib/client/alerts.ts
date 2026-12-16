// Báo hết giờ nghỉ: âm thanh (Web Audio), rung, thông báo hệ thống.
// Chỉ dùng trong Client Component. Mỗi API đều kiểm tra hỗ trợ — iOS Safari không có vibrate,
// Notification trên iOS chỉ có khi app được "Thêm vào màn hình chính".

let ctx: AudioContext | null = null;

/**
 * iOS chỉ cho phát âm thanh khi AudioContext được tạo/resume trong 1 thao tác của người dùng.
 * Gọi hàm này trong onClick (vd nút "Xong set") để lúc hết giờ nghỉ còn kêu được.
 */
export function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* không có âm thanh cũng không sao */
  }
}

/** 3 tiếng bíp ngắn 880Hz — không cần file mp3. */
export function beep() {
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime + 0.05;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      const t = t0 + i * 0.3;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  } catch {
    /* bỏ qua */
  }
}

export function vibrate() {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* bỏ qua */
  }
}

export function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!notificationsSupported()) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Chỉ hiện thông báo khi đã được cho phép và app đang ở nền (đang ở app thì có modal rồi). */
export function notify(title: string, body: string) {
  if (!notificationsSupported() || Notification.permission !== "granted" || !document.hidden) return;
  try {
    new Notification(title, { body, tag: "rest-timer" });
  } catch {
    /* một số trình duyệt mobile chỉ cho thông báo qua service worker */
  }
}
