import { useEffect, useRef, useState, type SVGProps } from "react";
import { Check, ChevronDown, FlaskRound, Gem, Heart, Orbit, Rocket, Route, Sword } from "lucide-react";
import { OBJECTS } from "../three/objects";

type Icon = (props: SVGProps<SVGSVGElement>) => React.ReactNode;

/** A treasure chest, drawn to sit beside the icon set's other symbols. */
const ChestIcon: Icon = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M3 11V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2" />
    <rect x="3" y="11" width="18" height="9" rx="1.5" />
    <path d="M12 11v4" />
    <path d="M8 4v7M16 4v7" />
  </svg>
);

const ICONS: Record<string, Icon> = {
  heart: Heart,
  flask: FlaskRound,
  rocket: Rocket,
  chest: ChestIcon,
  crystal: Gem,
  sword: Sword,
  planet: Orbit,
};

const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

interface Props {
  objectId: string;
  smart: boolean;
  onPick: (id: string) => void;
  onSmart: (smart: boolean) => void;
  /** Smart hide only exists in the desktop app; leave these out elsewhere. */
  smartHide?: boolean;
  onSmartHide?: (smartHide: boolean) => void;
  /** Put the tour back on the list. */
  onTour: () => void;
  /** Draw the eye to the button (the tour is asking for it). */
  beacon?: boolean;
}

export function ObjectMenu({ objectId, smart, onPick, onSmart, smartHide, onSmartHide, onTour, beacon }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const current = OBJECTS.find((o) => o.id === objectId) ?? OBJECTS[0];
  const CurrentIcon = ICONS[current.id];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  // Arrow keys move through the menu.
  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    e.stopPropagation();
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button, input"));
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Object: ${current.name}. Choose another`}
        data-beacon={(beacon && !open) || undefined}
        onClick={() => setOpen((v) => !v)}
        className="press flex h-10 items-center gap-2 rounded-full border border-line bg-night/70 pl-3 pr-2.5 text-[14px] font-medium backdrop-blur-sm hover:border-muted"
      >
        <CurrentIcon aria-hidden className="size-[18px]" style={{ color: hex(current.color) }} />
        {current.name}
        <ChevronDown aria-hidden className="size-4 text-muted" />
      </button>

      {open && (
        <div role="menu" aria-label="Object" onKeyDown={onMenuKey} className="menu absolute right-0 top-12 w-[248px]">
          {OBJECTS.map((o) => {
            const ItemIcon = ICONS[o.id];
            const chosen = o.id === current.id;
            return (
              <button
                key={o.id}
                type="button"
                role="menuitemradio"
                aria-checked={chosen}
                autoFocus={chosen}
                onClick={() => {
                  onPick(o.id);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className="menu-item"
              >
                <ItemIcon aria-hidden className="size-[18px] flex-none" style={{ color: hex(o.color) }} />
                {o.name}
                {chosen && <Check aria-hidden className="ml-auto size-4 text-muted" />}
              </button>
            );
          })}
          <div className="mx-2 my-1.5 h-px bg-line" />
          <label className="menu-item !h-auto cursor-pointer !items-start py-2.5">
            <input
              type="checkbox"
              checked={smart}
              onChange={(e) => onSmart(e.target.checked)}
              className="tickbox mt-[2px] flex-none"
            />
            <span>
              <span className="block">Smart choice</span>
              <span className="mt-0.5 block text-[12.5px] font-normal leading-snug text-muted">
                A different object each time you open the app or finish your list.
              </span>
            </span>
          </label>
          {onSmartHide && (
            <label className="menu-item !h-auto cursor-pointer !items-start py-2.5">
              <input
                type="checkbox"
                checked={smartHide ?? false}
                onChange={(e) => onSmartHide(e.target.checked)}
                className="tickbox mt-[2px] flex-none"
              />
              <span>
                <span className="block">Smart hide</span>
                <span className="mt-0.5 block text-[12.5px] font-normal leading-snug text-muted">
                  Go to the tray when you minimise the window or switch to another one.
                </span>
              </span>
            </label>
          )}
          <div className="mx-2 my-1.5 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onTour();
              setOpen(false);
            }}
            className="menu-item"
          >
            <Route aria-hidden className="size-[18px] flex-none text-muted" />
            Replay the tour
          </button>
        </div>
      )}
    </div>
  );
}
