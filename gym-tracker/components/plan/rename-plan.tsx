"use client";

import { useActionState, useState } from "react";
import { renamePlan, type FormState } from "@/app/actions/plan";

export function RenamePlan({ planId, name }: { planId: string; name: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const r = await renamePlan(prev, fd);
    if (r?.ok) setEditing(false);
    return r;
  }, null);

  if (!editing) {
    return (
      <div className="flex items-start justify-between gap-2">
        <h1 className="text-lg font-semibold leading-snug text-gray-900">{name}</h1>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="-mr-2 min-h-11 shrink-0 px-2 text-sm font-medium text-primary"
        >
          Đổi tên
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="planId" value={planId} />
      <label htmlFor="plan-name" className="block text-[13px] font-medium text-gray-700">
        Tên plan
      </label>
      <input
        id="plan-name"
        name="name"
        defaultValue={name}
        maxLength={60}
        autoFocus
        className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
      />
      {state?.error && <p className="text-[13px] text-danger">{state.error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="min-h-11 flex-1 rounded-md border border-primary text-sm font-medium text-primary"
        >
          Hủy
        </button>
        <button
          disabled={pending}
          className="min-h-11 flex-1 rounded-md bg-primary text-sm font-medium text-white disabled:bg-primary-200"
        >
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
      </div>
    </form>
  );
}
