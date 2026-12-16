import Image from "next/image";
import Link from "next/link";
import { Chip } from "@/components/chip";
import type { LibraryItem } from "@/lib/exercises";
import { EQUIPMENT_LABEL, LEVEL_LABEL, MUSCLE_LABEL, displayName } from "@/lib/labels";

export function ExerciseCard({ ex }: { ex: LibraryItem }) {
  const name = displayName(ex);
  const img = ex.images[0];

  return (
    <Link
      href={`/exercise/${ex.slug}`}
      className="flex flex-col overflow-hidden rounded-lg border border-gray-100 bg-white active:bg-gray-50"
    >
      <div className="relative aspect-[4/3] bg-gray-50">
        {img ? (
          <Image
            src={img}
            alt={name}
            fill
            sizes="(max-width: 480px) 50vw, 240px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-2xl font-semibold text-gray-300" aria-hidden>
            {name.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-gray-900">{name}</h3>
        <div className="mt-auto flex flex-wrap gap-1">
          <Chip tone="primary">{MUSCLE_LABEL[ex.primaryMuscle]}</Chip>
          <Chip>{EQUIPMENT_LABEL[ex.equipment]}</Chip>
        </div>
        <p className="text-[11px] text-gray-500">{LEVEL_LABEL[ex.level]}</p>
      </div>
    </Link>
  );
}
