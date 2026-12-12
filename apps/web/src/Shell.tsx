import type { ReactNode } from "react";

export function Divider({ side, width, onChange }: {
  side: "left" | "right"; width: number; onChange: (width: number) => void;
}) {
  const [min, max] = side === "left" ? [180, 285] : [245, 410];
  function adjust(value: number) { onChange(Math.max(min, Math.min(max, value))); }
  return <div className="divider" role="separator" tabIndex={0} aria-label={"Resize " + side + " panel"}
    aria-orientation="vertical" aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.round(width)}
    onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
    onPointerMove={(event) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const box = event.currentTarget.parentElement!.getBoundingClientRect();
      adjust(side === "left" ? event.clientX - box.left : box.right - event.clientX);
    }}
    onKeyDown={(event) => {
      const step = side === "left" ? 12 : -12;
      const values: Record<string, number> = { ArrowLeft: width - step, ArrowRight: width + step, Home: min, End: max };
      if (event.key in values) { event.preventDefault(); adjust(values[event.key]); }
    }} />;
}

export function EmptyState({ icon, title, detail, children }: {
  icon: ReactNode; title: string; detail: string; children?: ReactNode;
}) {
  return <div className="empty-state">
    <div className="empty-icon" aria-hidden="true">{icon}</div>
    <h2>{title}</h2><p>{detail}</p>
    {children && <div className="empty-actions">{children}</div>}
  </div>;
}

