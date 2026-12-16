import Image from "next/image";
import Link from "next/link";
import { Chip } from "@/components/chip";
import type { LibraryItem } from "@/lib/exercises";
import { EQUIPMENT_LABEL, LEVEL_LABEL, MUSCLE_LABEL, displayName } from "@/lib/labels";

/**
 * Thẻ bài tập trong lưới 2 cột. Mọi thẻ cùng kích thước:
 * - h-full w-full: lấp đầy ô lưới (trước đây thẻ co theo nội dung → tên ngắn thì thẻ hẹp)
 * - tên giữ chỗ cố định 2 dòng, chip 1 dòng (dài thì cắt "…") → chiều cao không đổi theo nội dung
 */
export function ExerciseCard({ ex, eager = false }: { ex: LibraryItem; eager?: boolean }) {
  const name = displayName(ex);
  const img = ex.images[0];
  const equipment = EQUIPMENT_LABEL[ex.equipment];

  return (
    <Link
      href={`/exercise/${ex.slug}`}
      className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-gray-100 bg-white active:bg-gray-50"
    >
      <div className="relative aspect-[4/3] w-full shrink-0 bg-gray-50">
        {img ? (
          <Image
            src={img}
            alt={name}
            fill
            sizes="(max-width: 480px) 50vw, 240px"
            loading={eager ? "eager" : "lazy"} // hàng đầu nằm trong màn hình → tải ngay (LCP)
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-2xl font-semibold text-gray-300" aria-hidden>
            {name.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5">
        <h3 className="line-clamp-2 min-h-[2lh] text-[13px] font-semibold leading-snug text-gray-900" title={name}>
          {name}
        </h3>
        <div className="mt-auto flex min-w-0 gap-1">
          <Chip tone="primary" className="shrink-0">
            {MUSCLE_LABEL[ex.primaryMuscle]}
          </Chip>
          <Chip className="min-w-0">
            <span className="min-w-0 truncate" title={equipment}>
              {equipment}
            </span>
          </Chip>
        </div>
        <p className="text-[11px] text-gray-500">{LEVEL_LABEL[ex.level]}</p>
      </div>
    </Link>
  );
}
