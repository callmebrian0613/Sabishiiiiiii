"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Vỏ bottom sheet cho trang ăn uống.
 *
 * Đóng/mở là state phía client, KHÔNG phải tham số URL. Trước đây nó nằm ở
 * query "?add=SLOT", nên mỗi lần mở hay đóng là một lượt đi về server kèm 5 câu
 * truy vấn sang Supabase — bấm X xong phải chờ cả giây. Nội dung bên trong không
 * còn cần server render nữa, vì việc tìm món đã chuyển sang lọc tại chỗ.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // iOS KHÔNG thu nhỏ vùng của `position: fixed` hay `dvh` khi bàn phím mở ra —
  // nên đáy bottom sheet (chỗ hiện kết quả tìm món) nằm lọt dưới bàn phím.
  // `visualViewport` là thứ duy nhất báo đúng vùng còn nhìn thấy; bám theo nó
  // thì sheet luôn nằm gọn phía trên bàn phím.
  //
  // Đặt kích thước thẳng vào DOM thay vì qua state: bàn phím bật/tắt bắn ra rất
  // nhiều sự kiện resize, re-render mỗi lần là giật.
  useEffect(() => {
    const vv = window.visualViewport;
    const frame = frameRef.current;
    if (!vv || !frame) return; // trình duyệt cũ → giữ nguyên bố cục CSS

    const fit = () => {
      frame.style.height = `${vv.height}px`;
      frame.style.top = `${vv.offsetTop}px`;
      frame.style.bottom = "auto";
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);

  return (
    <div ref={frameRef} className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        /* Chiều cao CỐ ĐỊNH theo khung, không chạy theo nội dung. Trước đây lọc bớt
           món là sheet co lại — gõ mỗi ký tự nó nhảy một cái, rất khó chịu.
           Dùng % của khung (khung = vùng nhìn thấy thật) chứ không dùng dvh,
           vì dvh không biết bàn phím tồn tại. */
        className="flex h-[92%] w-full max-w-[480px] flex-col rounded-t-xl bg-white shadow-xl"
      >
        <header className="relative flex items-center justify-between border-b border-gray-100 px-4 pb-2 pt-3">
          <span className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-gray-200" aria-hidden />
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="-mr-2 flex size-11 items-center justify-center text-gray-600">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        {/* min-h-0 bắt buộc: thiếu nó thì ô cuộn phình theo nội dung thay vì cuộn bên trong */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}
