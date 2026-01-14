"use client";

import type { ReactNode } from "react";
import { useId, useMemo, useRef, useState } from "react";

type BeforeAfterSliderProps = {
  before: ReactNode;
  after: ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  initialPercent?: number;
  className?: string;
};

export function BeforeAfterSlider({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  initialPercent = 58,
  className,
}: BeforeAfterSliderProps) {
  const [percent, setPercent] = useState(() => {
    const safe = Number.isFinite(initialPercent) ? initialPercent : 58;
    return Math.min(100, Math.max(0, safe));
  });
  const [isDragging, setIsDragging] = useState(false);
  const controlId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const clip = useMemo(() => {
    const p = Math.min(100, Math.max(0, percent));
    return `inset(0 ${100 - p}% 0 0)`;
  }, [percent]);

  function setFromClientX(clientX: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const ratio = rect.width > 0 ? x / rect.width : 0.5;
    const next = Math.round(ratio * 100);
    setPercent(Math.min(100, Math.max(0, next)));
  }

  return (
    <div className={className}>
      <div className="relative overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]">
        <div className="relative">
          <div
            ref={containerRef}
            className="relative cursor-ew-resize select-none touch-none"
            onPointerDown={(e) => {
              setIsDragging(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              setFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!isDragging) return;
              setFromClientX(e.clientX);
            }}
            onPointerUp={() => setIsDragging(false)}
            onPointerCancel={() => setIsDragging(false)}
          >
            <div aria-label={beforeLabel}>{before}</div>
            <div
              className="absolute inset-0"
              style={{ clipPath: clip }}
              aria-label={afterLabel}
            >
              {after}
            </div>

            <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/10 bg-[color:var(--brand)]/70 px-3 py-1 text-xs tracking-wide text-[color:var(--on-brand)]">
              {beforeLabel}
            </div>
            <div className="pointer-events-none absolute right-4 top-4 rounded-full border border-white/10 bg-[color:var(--brand)]/70 px-3 py-1 text-xs tracking-wide text-[color:var(--on-brand)]">
              {afterLabel}
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-y-0"
            style={{ left: `${percent}%` }}
          >
            <div className="h-full w-px -translate-x-1/2 bg-[color:var(--accent)]/70" />
          </div>

          <div className="absolute bottom-3 left-3 right-3">
            <label htmlFor={controlId} className="sr-only">
              {beforeLabel} to {afterLabel} slider
            </label>
            <input
              id={controlId}
              type="range"
              min={0}
              max={100}
              value={percent}
              onChange={(e) => setPercent(Number(e.target.value))}
              className="w-full accent-[color:var(--accent)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[color:var(--border)] px-5 py-4 text-sm text-[color:var(--muted)]">
          <span>{beforeLabel}</span>
          <span>{afterLabel}</span>
        </div>
      </div>
    </div>
  );
}
