"use client";

import { useRouter } from "next/navigation";
import { TriangleAlert, RotateCw } from "lucide-react";

export function ErrorState({
  message = "정보를 가져오지 못했어요. 잠시 후 다시 시도해주세요.",
}: {
  message?: string;
}) {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-hairline bg-surface px-6 py-12 text-center shadow-sm">
      <TriangleAlert className="h-8 w-8 text-gold" strokeWidth={1.5} />
      <p className="text-sm text-ink-soft">{message}</p>
      <button
        type="button"
        onClick={() => router.refresh()}
        className="mt-1 flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-soft"
      >
        <RotateCw className="h-4 w-4" strokeWidth={1.75} />
        다시 시도
      </button>
    </div>
  );
}
