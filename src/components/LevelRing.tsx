import { LEVELS, type Level } from "../lib/store";

/** Three arcs around a centre, starting at the top and running clockwise. */
const ARCS = [0, 1, 2].map((i) => {
  const r = 15;
  const from = ((-90 + i * 120 + 12) * Math.PI) / 180;
  const to = ((-90 + (i + 1) * 120 - 12) * Math.PI) / 180;
  const at = (a: number) => `${(18 + r * Math.cos(a)).toFixed(2)} ${(18 + r * Math.sin(a)).toFixed(2)}`;
  return `M ${at(from)} A ${r} ${r} 0 0 1 ${at(to)}`;
});

/**
 * How much a task matters, drawn as charge around its ring: one arc for
 * important, two for urgent, all three (and a pulse) for critical. It reads at
 * a glance and takes no room of its own.
 *
 * The pulse's glow is a second copy of the ring, already blurred, that only
 * fades in and out. Fading costs the computer nothing; blurring a shape afresh
 * for every frame does.
 */
export function LevelRing({ level, className = "" }: { level: Level; className?: string }) {
  if (level === 0) return null;
  const ring = (glow: boolean) => (
    <svg
      aria-hidden
      viewBox="0 0 36 36"
      className={`level-ring ${glow ? "level-glow " : ""}${className}`}
      data-level={level}
      style={{ color: LEVELS[level].color }}
    >
      {ARCS.slice(0, level).map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      ))}
    </svg>
  );
  return (
    <>
      {level === 3 && ring(true)}
      {ring(false)}
    </>
  );
}
