import { AnimatePresence, motion } from "motion/react";
import type { Ghost } from "../lib/demo";
import { LEVELS } from "../lib/store";
import { LevelRing } from "./LevelRing";

interface Props {
  ghosts: Ghost[];
  /** What the list is building, in lower case: "heart", "rocket". */
  objectName: string;
  /** Step back at once: the user has started typing. */
  quiet: boolean;
  /** A press anywhere on the stand-in list goes to the box where a real task is typed. */
  onPress: () => void;
}

/**
 * The empty list is not empty: it shows a stand-in list being finished. The
 * rows are the real rows a step back, and none of them can be touched.
 */
export function GhostList({ ghosts, objectName, quiet, onPress }: Props) {
  return (
    <div
      className="ghosts"
      data-quiet={quiet}
      onPointerDown={(e) => {
        e.preventDefault(); // keep the caret where it is
        onPress();
      }}
    >
      <p className="px-2.5 py-2 text-[17px] text-muted">
        Finish tasks, build the <b>{objectName}</b>.
      </p>
      <ul aria-hidden inert className="relative -mx-2.5">
        <AnimatePresence initial={false}>
          {ghosts.map((ghost) => {
            const level = ghost.done ? 0 : ghost.level;
            return (
              <motion.li
                key={ghost.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
                transition={{
                  layout: { type: "spring", duration: 0.42, bounce: 0.1 },
                  opacity: { duration: 0.22 },
                  scale: { type: "spring", duration: 0.3, bounce: 0 },
                }}
                data-ghost={ghost.id}
                data-done={ghost.done}
                data-level={level}
                className="row relative flex items-start gap-3.5 rounded-xl px-2.5 py-[9px]"
              >
                <LevelRing level={level} className="absolute left-[4.5px] top-[5px] size-[35px]" />
                <span className="check mt-[2px] grid flex-none place-items-center">
                  <svg className="tick size-3.5" viewBox="0 0 16 16" fill="none">
                    <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span
                  className={`min-w-0 flex-1 text-[17px] leading-[1.4] transition-colors duration-200 ${
                    ghost.done ? "text-muted/70 line-through decoration-muted/50" : "text-text"
                  }`}
                >
                  {ghost.title}
                </span>
                {!ghost.done && (
                  <span
                    className="meter mt-[1px]"
                    data-level={level}
                    style={{ "--m": LEVELS[level].color } as React.CSSProperties}
                  >
                    {[1, 2, 3].map((n) => (
                      <button key={n} type="button" tabIndex={-1} data-on={n <= level}>
                        <i />
                      </button>
                    ))}
                  </span>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
