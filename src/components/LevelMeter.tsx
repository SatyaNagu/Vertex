import { useState } from "react";
import { LEVELS, type Level } from "../lib/store";

interface Props {
  level: Level;
  onPick: (level: Level) => void;
  className?: string;
}

/**
 * How much a task matters, as three bars that are always on the task: click the
 * first for important, the second for urgent, the third for critical. Click the
 * one that is lit to go back to normal. Pointing at a bar shows what it will do
 * before you click.
 */
export function LevelMeter({ level, onPick, className = "" }: Props) {
  const [over, setOver] = useState<Level | null>(null);
  // Clicking the bar that is already the level clears it.
  const aim = over === null ? null : over === level ? 0 : over;
  const shown = aim ?? level;
  return (
    <span
      role="group"
      aria-label="How much it matters"
      className={`meter ${className}`}
      data-level={level}
      data-aim={aim ?? undefined}
      style={{ "--m": LEVELS[shown].color } as React.CSSProperties}
      onPointerLeave={() => setOver(null)}
    >
      <span aria-hidden className="meter-name">
        {aim === null ? "" : aim === 0 ? "Back to normal" : LEVELS[aim].name}
      </span>
      {([1, 2, 3] as const).map((n) => (
        <button
          key={n}
          type="button"
          aria-label={LEVELS[n].name}
          aria-pressed={level === n}
          data-on={n <= shown}
          onPointerEnter={() => setOver(n)}
          onFocus={() => setOver(n)}
          onBlur={() => setOver(null)}
          // Never start a drag, a selection or a rename from here.
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            onPick(level === n ? 0 : n);
            setOver(null);
          }}
        >
          <i />
        </button>
      ))}
    </span>
  );
}
