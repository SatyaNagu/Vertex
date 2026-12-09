import { useEffect, useRef, useState } from "react";

export type Way = "up" | "right" | "down" | "left";

/** One choice in the radial menu. */
export interface Slice {
  way: Way;
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  off?: boolean;
  run: () => void;
}

interface RadialProps {
  x: number;
  y: number;
  color: string;
  slices: Slice[];
  onClose: () => void;
}

/**
 * A menu you answer with a direction rather than by hunting for a button. Each
 * choice owns a quarter of the circle, so the target is as big as it can be and
 * no two choices sit beside each other: Delete is on the far side from Branch.
 * Move towards a choice and click, or press its arrow key.
 */
export function RadialMenu({ x, y, color, slices, onClose }: RadialProps) {
  const [hot, setHot] = useState<Way | null>(null);
  const [angle, setAngle] = useState(0);
  const centre = useRef<HTMLDivElement>(null);

  /** The choice a point on screen is aimed at, if it is far enough out to mean one. */
  const aim = (clientX: number, clientY: number) => {
    const box = centre.current?.getBoundingClientRect();
    if (!box) return { way: null, degrees: 0 };
    const dx = clientX - box.left;
    const dy = clientY - box.top;
    const degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (Math.hypot(dx, dy) < 22) return { way: null, degrees };
    const way: Way = degrees >= -45 && degrees < 45 ? "right" : degrees >= 45 && degrees < 135 ? "down" : degrees >= -135 && degrees < -45 ? "up" : "left";
    return { way: slices.some((s) => s.way === way && !s.off) ? way : null, degrees };
  };
  const choose = (way: Way | null) => {
    const slice = slices.find((s) => s.way === way && !s.off);
    onClose();
    slice?.run();
  };

  const latest = useRef({ choose, onClose });
  latest.current = { choose, onClose };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const way = ({ ArrowUp: "up", ArrowRight: "right", ArrowDown: "down", ArrowLeft: "left" } as Record<string, Way>)[e.key];
      if (!way && e.key !== "Escape") return;
      // The menu answers these keys; nothing behind it should hear them.
      e.preventDefault();
      e.stopPropagation();
      if (way) latest.current.choose(way);
      else latest.current.onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    // A veil over the whole board: while the menu is open, a click anywhere answers it.
    <div
      className="pie-veil"
      onPointerMove={(e) => {
        const at = aim(e.clientX, e.clientY);
        setHot(at.way);
        setAngle(at.degrees);
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        choose(aim(e.clientX, e.clientY).way);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        role="menu"
        aria-label="Actions"
        className="pie"
        style={{ left: x, top: y, "--c": color, "--a": `${angle}deg` } as React.CSSProperties}
      >
        <div ref={centre} className="pie-centre" />
        <div aria-hidden className="pie-ring" />
        <div aria-hidden className="pie-needle" data-on={hot !== null} />
        {slices.map((slice) => (
          <div
            key={slice.way}
            role="menuitem"
            aria-disabled={slice.off || undefined}
            className="pie-chip"
            data-way={slice.way}
            data-hot={hot === slice.way}
            data-danger={slice.danger || undefined}
          >
            {slice.icon}
            {slice.label}
          </div>
        ))}
      </div>
    </div>
  );
}
