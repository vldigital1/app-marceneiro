import { DIFFICULTIES, label } from "@/lib/taxonomy";


export function LevelBadge({ level }: { level: string }) {
  const bars = level === "iniciante" ? 1 : level === "intermediario" ? 2 : 3;
  return (
    <span className="chip border-bark-900/10 bg-wood-50 text-bark-700">
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={`w-1 rounded-sm ${i <= bars ? "bg-wood-600" : "bg-bark-900/15"}`} style={{ height: 4 + i * 2 }} />
        ))}
      </span>
      {label(DIFFICULTIES, level)}
    </span>
  );
}
