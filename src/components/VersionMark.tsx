import { useEffect, useRef } from "react";
import { VERSION } from "../lib/version";

/** How close the pointer has to come before the mark starts to wake, in pixels. */
const REACH = 260;


/**
 * The version, in the bottom-right corner.
 *
 * Vertex is named after a point in space, and a version is three numbers, so
 * the version is written as that point's coordinates: x, y and z, in the axis
 * colours of a 3D viewport. The point brightens as the pointer comes near and
 * rolls over to say "Vertex 1.1.0" when you reach it. An update is announced
 * by its own note, once; the mark itself never changes what it says.
 */
export function VersionMark() {
  const ref = useRef<HTMLDivElement>(null);
  const [x = "0", y = "0", z = "0"] = VERSION.split(".");

  // Wake as the pointer approaches: nearness goes from 0 (far) to 1 (on it).
  useEffect(() => {
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = ref.current;
        if (!el) return;
        const box = el.getBoundingClientRect();
        const dx = Math.max(box.left - e.clientX, 0, e.clientX - box.right);
        const dy = Math.max(box.top - e.clientY, 0, e.clientY - box.bottom);
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        el.style.setProperty("--near", near.toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="vmark" role="note" aria-label={`Vertex version ${VERSION}`}>
      <span className="vmark-roll" aria-hidden>
        <span className="vmark-face vmark-coords">
          <span>
            <i data-ax="x">x</i>
            {x}
          </span>
          <span>
            <i data-ax="y">y</i>
            {y}
          </span>
          <span>
            <i data-ax="z">z</i>
            {z}
          </span>
        </span>
        <span className="vmark-face vmark-name">Vertex {VERSION}</span>
      </span>
      <span className="vmark-dot" aria-hidden />
    </div>
  );
}
