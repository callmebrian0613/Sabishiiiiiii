import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { Chip } from "@/components/chip";
import { getExerciseBySlug } from "@/lib/exercises";
import {
  EQUIPMENT_LABEL,
  KIND_LABEL,
  LEVEL_LABEL,
  MECHANIC_LABEL,
  MUSCLE_LABEL,
  displayName,
} from "@/lib/labels";

type Params = Promise<{ slug: string }>;

// AC-2: /exercise/[slug] — carousel ảnh + instructions + badges + video
export default function ExercisePage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-2">
      <BackButton fallback="/library" label="Thư viện" />
      <Suspense fallback={<DetailSkeleton />}>
        <ExerciseDetail params={params} />
      </Suspense>
    </main>
  );
}

export async function generateMetadata({ params }: { params: Params }) {
  const ex = await getExerciseBySlug((await params).slug);
  return { title: ex ? `${displayName(ex)} · Gym Tracker` : "Không tìm thấy bài tập" };
}

async function ExerciseDetail({ params }: { params: Params }) {
  const { slug } = await params;
  const ex = await getExerciseBySlug(slug);
  if (!ex) notFound();

  const name = displayName(ex);
  const hasVi = ex.instructionsVi.length > 0;
  const steps = hasVi ? ex.instructionsVi : ex.instructions;
  const youtubeId = ex.videoUrl?.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];

  return (
    <article className="space-y-4">
      {/* Ảnh — vuốt ngang (scroll-snap), free-exercise-db có 2 ảnh: tư thế bắt đầu / kết thúc */}
      {ex.images.length > 0 && (
        <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {ex.images.map((src, i) => (
            <figure
              key={src}
              className="relative aspect-[4/3] w-[85%] shrink-0 snap-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50 only:w-full"
            >
              <Image
                src={src}
                alt={`${name} — ảnh ${i + 1}`}
                fill
                sizes="(max-width: 480px) 85vw, 400px"
                className="object-cover"
                priority={i === 0}
              />
              {ex.images.length > 1 && (
                <figcaption className="absolute bottom-2 right-2 rounded-full bg-gray-900/70 px-2 py-0.5 text-[11px] font-medium text-white">
                  {i + 1}/{ex.images.length}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}

      <header className="space-y-2">
        <h1 className="text-lg font-semibold leading-snug text-gray-900">{name}</h1>
        {ex.nameVi && <p className="text-[13px] text-gray-600">{ex.name}</p>}
        <div className="flex flex-wrap gap-1.5">
          <Chip tone="primary">{KIND_LABEL[ex.kind]}</Chip>
          <Chip>{LEVEL_LABEL[ex.level]}</Chip>
          <Chip>{EQUIPMENT_LABEL[ex.equipment]}</Chip>
          {ex.mechanic && <Chip>{MECHANIC_LABEL[ex.mechanic]}</Chip>}
        </div>
      </header>

      <section className="rounded-lg border border-gray-100 bg-white p-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Info label="Nhóm cơ chính" value={MUSCLE_LABEL[ex.primaryMuscle]} />
          <Info
            label="Nhóm cơ phụ"
            value={ex.secondaryMuscles.length ? ex.secondaryMuscles.map((m) => MUSCLE_LABEL[m]).join(", ") : "—"}
          />
          {ex.defaultRestSec != null && <Info label="Nghỉ giữa set" value={`${ex.defaultRestSec}s`} />}
          {ex.defaultDurationSec != null && (
            <Info label="Thời lượng gợi ý" value={`${Math.round(ex.defaultDurationSec / 60)} phút`} />
          )}
        </dl>
      </section>

      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-900">Hướng dẫn</h2>
          {!hasVi && <Chip tone="pending">Tiếng Anh</Chip>}
        </div>
        {steps.length ? (
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-800 marker:font-semibold marker:text-gray-500">
            {steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-gray-500">Chưa có hướng dẫn.</p>
        )}
      </section>

      {youtubeId && (
        <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-900">Video</h2>
          <div className="relative aspect-video overflow-hidden rounded-md bg-gray-900">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
              title={`Video hướng dẫn ${name}`}
              loading="lazy"
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 size-full"
            />
          </div>
        </section>
      )}
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] font-medium text-gray-700">{label}</dt>
      <dd className="text-sm text-gray-900">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="aspect-[4/3] animate-pulse rounded-lg bg-gray-100" />
      <div className="h-6 w-2/3 animate-pulse rounded bg-gray-100" />
      <div className="h-32 animate-pulse rounded-lg bg-gray-100" />
    </div>
  );
}
