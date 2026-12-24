export function AtlasLoadingSkeleton({
  immersive = false,
  totalMembers,
}: {
  immersive?: boolean;
  totalMembers?: number;
}) {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-[62px] rounded-[8px] border border-border bg-surface/80" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div
            data-atlas-theme="archival"
            className="star-atlas-viewport flex aspect-[1000/720] w-full flex-col items-center justify-center rounded-[10px] text-center font-mono text-xs text-text-2"
          >
            <span className="tracking-[0.16em] text-accent">
              PLANISPHERE ATLAS
            </span>
            <span className="mt-2 text-[11px] opacity-75">
              正在装载{totalMembers ? ` ${totalMembers} 位委员` : ""}思想星盘坐标……
            </span>
          </div>
        </div>
        <div
          className={`rounded-[10px] border border-border bg-surface p-4 shadow-[0_8px_24px_-18px_rgba(58,47,39,0.2)] lg:col-span-5 ${
            immersive ? "lg:h-[796px]" : "lg:h-[756px]"
          }`}
        >
          <div className="h-4 w-32 rounded-[4px] bg-surface-2" />
          <div className="mt-2 h-5 w-48 rounded-[4px] bg-surface-2" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-[100px] rounded-[6px] border border-border/60 bg-bg/60"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
