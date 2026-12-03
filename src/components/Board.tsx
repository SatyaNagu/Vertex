import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  LocateFixed,
  PenLine,
  Plus,
  Scissors,
  Trash2,
} from "lucide-react";
import { IDEA_COLORS, uid, type Action, type Feature, type Idea } from "../lib/store";
import { playAdd, playLand } from "../lib/sound";
import type { ToastData } from "./Toast";

const ROOT = "root";
/** While a wire is being pulled, the place the new feature will land. It is laid out like a feature, but it is not one. */
const SEED = "seed";
/** How far the pointer has to travel before a press on a socket counts as pulling a wire. */
const PULL_SLOP = 6;

/** A wire being pulled out of a node, in graph coordinates. */
interface Pull {
  from: string;
  x: number;
  y: number;
  /** Where the press began, on screen. */
  sx: number;
  sy: number;
  moved: boolean;
}

type Way = "up" | "right" | "down" | "left";

/** One choice in the radial menu. */
interface Slice {
  way: Way;
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  off?: boolean;
  run: () => void;
}
const ROOT_W = 292;
const NODE_W = 252;
/** Room between a node and what branches from it: the wires need space to curve. */
const H_GAP = 110;
const V_GAP = 14;
/** How long the delete button has to be held. */
const HOLD_MS = 650;

interface Placed {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Tree {
  placed: Map<string, Placed>;
  /** How many steps from the idea each node is. */
  depth: Map<string, number>;
  /** Which first-level branch each node belongs to. */
  branch: Map<string, number>;
  parent: Map<string, string>;
}

/**
 * Lay an idea out as a tree growing to the right: the idea itself, its features
 * in a column beside it, and whatever branches from each feature beside that.
 * Every parent sits level with the middle of its own branches.
 */
function layout(features: Feature[], heights: Record<string, number>): Tree {
  const ids = new Set(features.map((f) => f.id));
  const kids = new Map<string, Feature[]>();
  const parent = new Map<string, string>();
  for (const f of features) {
    const key = f.parent && ids.has(f.parent) ? f.parent : ROOT;
    parent.set(f.id, key);
    const list = kids.get(key);
    if (list) list.push(f);
    else kids.set(key, [f]);
  }
  const h = (id: string) => heights[id] ?? (id === ROOT ? 96 : 44);
  const w = (id: string) => (id === ROOT ? ROOT_W : NODE_W);
  const block = new Map<string, number>();
  const stack = (id: string) => {
    const children = kids.get(id) ?? [];
    return children.reduce((sum, c) => sum + block.get(c.id)!, 0) + V_GAP * Math.max(0, children.length - 1);
  };
  const measure = (id: string): number => {
    for (const c of kids.get(id) ?? []) measure(c.id);
    const size = Math.max(h(id), stack(id));
    block.set(id, size);
    return size;
  };
  measure(ROOT);

  const placed = new Map<string, Placed>();
  const depth = new Map<string, number>([[ROOT, 0]]);
  const branch = new Map<string, number>();
  const place = (id: string, x: number, top: number, level: number, lane: number) => {
    const size = block.get(id)!;
    placed.set(id, { x, y: top + (size - h(id)) / 2, w: w(id), h: h(id) });
    depth.set(id, level);
    if (lane >= 0) branch.set(id, lane);
    let y = top + (size - stack(id)) / 2;
    (kids.get(id) ?? []).forEach((c, i) => {
      place(c.id, x + w(id) + H_GAP, y, level + 1, lane >= 0 ? lane : i);
      y += block.get(c.id)! + V_GAP;
    });
  };
  place(ROOT, 0, 0, 0, -1);

  // Put the middle of the idea node on the origin.
  const root = placed.get(ROOT)!;
  const lift = root.y + root.h / 2;
  for (const p of placed.values()) p.y -= lift;
  return { placed, depth, branch, parent };
}

interface Props {
  ideas: Idea[];
  ideaId: string | null;
  controls: boolean;
  dispatch: Dispatch<Action>;
  onToast: (toast: ToastData) => void;
}

/**
 * The Ideas workspace: one idea at a time, drawn as a node graph. The idea is
 * the node on the left; each feature is wired out of it, and features can branch.
 */
export function Board({ ideas, ideaId, controls, dispatch, onToast }: Props) {
  const idea = ideas.find((i) => i.id === ideaId) ?? ideas[0] ?? null;
  const boardRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [boardSize, setBoardSize] = useState({ w: 1200, h: 760 });
  const [focusId, setFocusId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pull, setPull] = useState<Pull | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const grab = useRef<{ x: number; y: number } | null>(null);

  // A different idea starts centred, with nothing selected, and draws itself in.
  const currentId = idea?.id ?? null;
  useEffect(() => {
    setPan({ x: 0, y: 0 });
    setReady(false);
    setSelected(null);
    setPull(null);
    setMenu(null);
  }, [currentId]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const measure = () => setBoardSize({ w: board.clientWidth, h: board.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(board);
    return () => ro.disconnect();
  }, []);

  // Nodes grow with their text, so read their real heights after every render
  // and lay the tree out again whenever one changed.
  useLayoutEffect(() => {
    const next: Record<string, number> = {};
    let changed = els.current.size !== Object.keys(heights).length;
    for (const [id, el] of els.current) {
      next[id] = el.offsetHeight;
      if (heights[id] !== next[id]) changed = true;
    }
    if (changed) setHeights(next);
  });
  // Let the first layout land before nodes start gliding between layouts.
  useEffect(() => {
    if (ready) return;
    const id = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(id);
  }, [ready, currentId]);

  // A wire being pulled out of a node grows a new feature there. Once the wire
  // has really been pulled, a seed marks where the feature will land: among the
  // node's branches, at the height the wire is held. The tree makes room for it.
  const pullParent = pull ? (pull.from === ROOT ? null : pull.from) : null;
  const seeding = pull?.moved === true && idea !== null;
  let seedBefore: string | null = null;
  if (seeding && pull && idea) {
    // Measured on the tree as it stands without the seed, so the seed cannot chase itself.
    const still = layout(idea.features, heights);
    seedBefore =
      idea.features
        .filter((f) => f.parent === pullParent)
        .find((f) => {
          const at = still.placed.get(f.id);
          return at !== undefined && at.y + at.h / 2 > pull.y;
        })?.id ?? null;
  }
  const tree = useMemo(() => {
    if (!idea) return null;
    if (!seeding) return layout(idea.features, heights);
    const list = idea.features.slice();
    const at = seedBefore ? list.findIndex((f) => f.id === seedBefore) : -1;
    const seed: Feature = { id: SEED, text: "", done: false, parent: pullParent };
    if (at >= 0) list.splice(at, 0, seed);
    else list.push(seed);
    return layout(list, heights);
  }, [idea, heights, seeding, pullParent, seedBefore]);

  /** Create an idea from a name. Its first feature is added when you ask for one. */
  const createIdea = (title: string) => {
    const id = uid();
    dispatch({ type: "addIdea", id, title });
    setFocusId(null);
    setPickerOpen(false);
    playAdd();
  };

  const step = (by: number) => {
    if (!idea || ideas.length < 2) return;
    const at = ideas.findIndex((i) => i.id === idea.id);
    setFocusId(null);
    dispatch({ type: "selectIdea", id: ideas[(at + by + ideas.length) % ideas.length].id });
  };

  const addNode = (parent: string | null, after?: string | null, before?: string | null) => {
    if (!idea) return;
    const id = uid();
    dispatch({ type: "addFeature", ideaId: idea.id, id, parent, after, before });
    setFocusId(id);
    playAdd();
  };

  /*
   * What the action bar and the keys act on: the selected feature, or the idea
   * itself when nothing else is selected. Every action exists three ways: a
   * button in the bar, a key, and (for adding and ticking) a control on the node.
   */
  const current = (selected && idea?.features.find((f) => f.id === selected)) || null;
  const usable = current !== null && current.text.trim() !== "";
  const act = {
    /** A new feature: after the selected one, or at the end of the idea's own. */
    add: () => (current ? usable && addNode(current.parent, current.id) : addNode(null)),
    /** A new feature branching off the selected one. */
    branch: () => usable && current && addNode(current.id),
    built: () => {
      if (!idea || !usable || !current) return;
      dispatch({ type: "updateFeature", ideaId: idea.id, featureId: current.id, patch: { done: !current.done } });
      if (!current.done) playLand(4);
    },
    remove: () => current && removeNode(current, false, false),
    /** Start typing in whatever is selected. */
    edit: () => setFocusId(current ? current.id : ROOT),
    /** Arrow keys walk the graph: up and down through siblings, left to the parent, right into the branch. */
    move: (key: string) => {
      if (!idea) return;
      const features = idea.features;
      if (!current) {
        const first = features.find((f) => f.parent === null);
        if (key === "ArrowRight" && first) setSelected(first.id);
        else setSelected(ROOT);
        return;
      }
      const siblings = features.filter((f) => f.parent === current.parent);
      const at = siblings.findIndex((f) => f.id === current.id);
      if (key === "ArrowUp" && siblings[at - 1]) setSelected(siblings[at - 1].id);
      else if (key === "ArrowDown" && siblings[at + 1]) setSelected(siblings[at + 1].id);
      else if (key === "ArrowLeft") setSelected(current.parent ?? ROOT);
      else if (key === "ArrowRight") {
        const child = features.find((f) => f.parent === current.id);
        if (child) setSelected(child.id);
      }
    },
  };

  // Keys that work when nothing is being typed. N names a new idea; [ and ] step
  // through the others; the rest act on what is selected.
  const keys = useRef({ step, act, hasIdea: idea !== null, onFeature: current !== null });
  keys.current = { step, act, hasIdea: idea !== null, onFeature: current !== null };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      // Inside a menu or a dialog, keys belong to it.
      if (el?.closest('[role="dialog"], [role="menu"]')) return;
      const { step, act, hasIdea, onFeature } = keys.current;
      // Each of these is swallowed here, so the key can never land in a text
      // box that takes the focus a moment later.
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setPickerOpen(true);
      } else if (e.key === "[" || e.key === "]") {
        e.preventDefault();
        step(e.key === "[" ? -1 : 1);
      } else if (!hasIdea) {
        return;
      } else if (e.key === "Enter") {
        // On a button, Enter presses that button.
        if (el?.tagName === "BUTTON") return;
        e.preventDefault();
        if (e.shiftKey) act.add();
        else act.edit();
      } else if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        // From a feature, Tab branches off it. From the idea, it adds a feature.
        if (onFeature) act.branch();
        else act.add();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        act.remove();
      } else if (e.key === " ") {
        if (el?.tagName === "BUTTON") return;
        e.preventDefault();
        act.built();
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        act.move(e.key);
      } else if (e.key === "Escape") {
        setSelected(null);
        setPull(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Remove a node and what branches from it. `quiet` is for empty nodes: nothing to undo. */
  const removeNode = (feature: Feature, quiet: boolean, refocus: boolean) => {
    if (!idea) return;
    const before = idea.features;
    if (!before.some((f) => f.id === feature.id)) return;
    dispatch({ type: "removeFeature", ideaId: idea.id, featureId: feature.id });
    const siblings = before.filter((f) => f.parent === feature.parent);
    const at = siblings.findIndex((f) => f.id === feature.id);
    const neighbour = (siblings[at - 1] ?? siblings[at + 1])?.id ?? feature.parent ?? ROOT;
    // Whatever was selected inside what just went is gone too: move to its neighbour.
    if (selected === feature.id || !quiet) setSelected(neighbour);
    if (refocus) setFocusId(neighbour);
    if (!quiet) {
      const ideaKey = idea.id;
      onToast({
        id: Date.now(),
        message: "Feature deleted",
        actionLabel: "Undo",
        onAction: () => dispatch({ type: "setFeatures", ideaId: ideaKey, features: before }),
      });
    }
  };

  const removeIdea = () => {
    if (!idea) return;
    const index = ideas.findIndex((i) => i.id === idea.id);
    const gone = idea;
    setFocusId(null);
    dispatch({ type: "removeIdea", id: gone.id });
    onToast({
      id: Date.now(),
      message: gone.title ? `Deleted "${gone.title}"` : "Idea deleted",
      actionLabel: "Undo",
      onAction: () => dispatch({ type: "restoreIdea", idea: gone, index }),
    });
  };

  const register = (id: string) => (el: HTMLElement | null) => {
    if (el) els.current.set(id, el);
    else els.current.delete(id);
  };

  const onBackdrop = (target: EventTarget) => (target as HTMLElement).dataset?.backdrop !== undefined;
  const originX = pan.x + (boardSize.w >= 768 ? 56 : 20);
  const originY = pan.y + boardSize.h / 2 + 18;
  const built = idea ? idea.features.filter((f) => f.done).length : 0;
  const hasKids = (id: string) => idea?.features.some((f) => f.parent === id) ?? false;

  // Every first-level branch gets its own colour, and what grows from it inherits that.
  const hues = useMemo(() => IDEA_COLORS.filter((c) => c !== idea?.color), [idea?.color]);
  const hueOf = (id: string) => hues[(tree?.branch.get(id) ?? 0) % hues.length];

  // The wires leading from the idea to whatever is selected.
  const path = new Set<string>();
  if (tree && selected && selected !== ROOT) {
    for (let at: string | undefined = selected; at && at !== ROOT; at = tree.parent.get(at)) path.add(at);
  }

  const deleteTarget = `the idea "${idea?.title || "untitled"}"`;

  // Every wire between the idea and a built feature carries the flow, so the
  // pulse runs the whole way from the idea out to what is built.
  const flowing = new Set<string>();
  if (tree && idea) {
    for (const f of idea.features) {
      if (!f.done) continue;
      for (let at: string | undefined = f.id; at && at !== ROOT && !flowing.has(at); at = tree.parent.get(at)) flowing.add(at);
    }
  }

  /* Pulling a wire out of a node's socket grows a new feature from that node. */
  const toGraph = (clientX: number, clientY: number) => {
    const box = boardRef.current!.getBoundingClientRect();
    return { x: clientX - box.left - originX, y: clientY - box.top - originY };
  };
  const startPull = (from: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    (document.activeElement as HTMLElement | null)?.blur();
    boardRef.current?.setPointerCapture(e.pointerId);
    setSelected(from);
    setMenu(null);
    setPull({ from, ...toGraph(e.clientX, e.clientY), sx: e.clientX, sy: e.clientY, moved: false });
  };
  const endPull = () => {
    if (!pull) return;
    setPull(null);
    // Let go back on the node the wire came from: nothing grows.
    const home = tree?.placed.get(pull.from);
    const onHome = home && pull.x >= home.x && pull.x <= home.x + home.w && pull.y >= home.y && pull.y <= home.y + home.h;
    if (pull.moved && onHome) return;
    // A plain click on the socket adds at the end; a pulled wire adds where it was dropped.
    addNode(pullParent, undefined, pull.moved ? seedBefore : null);
  };

  /* Right-click a node for its radial menu: one choice in each direction. */
  const openMenu = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const box = boardRef.current!.getBoundingClientRect();
    const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), Math.max(low, high));
    setSelected(id);
    setMenu({ id, x: clamp(e.clientX - box.left, 170, box.width - 170), y: clamp(e.clientY - box.top, 124, box.height - 124) });
  };
  const menuOn = menu && idea ? (idea.features.find((f) => f.id === menu.id) ?? null) : null;
  const menuUsable = menuOn !== null && menuOn.text.trim() !== "";
  const slices: Slice[] = !menu || !idea
    ? []
    : menuOn
      ? [
          {
            way: "up",
            label: menuOn.done ? "Not built" : "Built",
            icon: <Check aria-hidden className="size-4" strokeWidth={2.8} />,
            off: !menuUsable,
            run: () => {
              dispatch({ type: "updateFeature", ideaId: idea.id, featureId: menuOn.id, patch: { done: !menuOn.done } });
              if (!menuOn.done) playLand(4);
            },
          },
          {
            way: "right",
            label: "Branch",
            icon: <CornerDownRight aria-hidden className="size-4" strokeWidth={2.4} />,
            off: !menuUsable,
            run: () => addNode(menuOn.id),
          },
          {
            way: "down",
            label: "Add below",
            icon: <Plus aria-hidden className="size-4" strokeWidth={2.4} />,
            off: !menuUsable,
            run: () => addNode(menuOn.parent, menuOn.id),
          },
          {
            way: "left",
            label: "Delete",
            icon: <Trash2 aria-hidden className="size-4" strokeWidth={2.2} />,
            danger: true,
            run: () => removeNode(menuOn, false, false),
          },
        ]
      : [
          { way: "up", label: "Rename", icon: <PenLine aria-hidden className="size-4" strokeWidth={2.2} />, run: () => setFocusId(ROOT) },
          { way: "right", label: "Add feature", icon: <Plus aria-hidden className="size-4" strokeWidth={2.4} />, run: () => addNode(null) },
          { way: "left", label: "Delete idea", icon: <Trash2 aria-hidden className="size-4" strokeWidth={2.2} />, danger: true, run: removeIdea },
        ];

  return (
    <div
      ref={boardRef}
      data-backdrop
      className="board absolute inset-0 touch-none overflow-hidden"
      data-pulling={pull !== null || undefined}
      style={{ backgroundPosition: `${originX}px ${originY}px`, cursor: panning || pull ? "grabbing" : "default" }}
      // The engine's own right-click menu has Reload in it, which would be a surprise here.
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (!onBackdrop(e.target) || e.button !== 0) return;
        (document.activeElement as HTMLElement | null)?.blur();
        setSelected(null);
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      }}
      onPointerMove={(e) => {
        if (pull) {
          const at = toGraph(e.clientX, e.clientY);
          const far = Math.hypot(e.clientX - pull.sx, e.clientY - pull.sy) > PULL_SLOP;
          setPull((now) => now && { ...now, ...at, moved: now.moved || far });
          return;
        }
        if (!grab.current) return;
        setPanning(true);
        setPan({ x: e.clientX - grab.current.x, y: e.clientY - grab.current.y });
      }}
      onPointerUp={() => {
        if (pull) return endPull();
        grab.current = null;
        setPanning(false);
      }}
      onPointerCancel={() => {
        setPull(null);
        grab.current = null;
        setPanning(false);
      }}
      onWheel={(e) => setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }))}
    >
      {idea && tree && (
        <div
          key={idea.id}
          data-backdrop
          data-ready={ready}
          className="graph absolute left-0 top-0 h-0 w-0"
          style={{ transform: `translate(${originX}px, ${originY}px)`, "--idea": idea.color } as React.CSSProperties}
          // A request to focus a node is spent once its text box has been left,
          // so a node that comes back later (Undo) does not open itself for typing.
          onBlur={(e) => {
            if ((e.target as HTMLElement).tagName === "TEXTAREA") setFocusId(null);
          }}
        >
          {/* The idea's colour, glowing softly behind it */}
          <div aria-hidden className="graph-glow" />

          {/* Wires first, so nodes sit on top of them */}
          <svg aria-hidden className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1">
            {idea.features.map((f) => {
              const from = tree.placed.get(tree.parent.get(f.id) ?? ROOT);
              const to = tree.placed.get(f.id);
              if (!from || !to) return null;
              const x1 = from.x + from.w;
              const y1 = from.y + from.h / 2;
              const x2 = to.x;
              const y2 = to.y + to.h / 2;
              const bend = (x2 - x1) * 0.55;
              const d = `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
              const delay = `${(tree.depth.get(f.id) ?? 1) * 70}ms`;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              return (
                // Cutting a wire removes the feature at the end of it. Hovering the wire
                // shows the scissors in the middle of the gap, clear of every other control.
                <g
                  key={f.id}
                  className="wire-group"
                  style={{ "--hue": hueOf(f.id) } as React.CSSProperties}
                  onClick={() => removeNode(f, false, false)}
                >
                  <title>
                    {hasKids(f.id) ? "Cut this wire to delete the feature and its branches" : "Cut this wire to delete the feature"}
                  </title>
                  <path
                    className="wire"
                    pathLength={1}
                    data-done={flowing.has(f.id)}
                    data-path={path.has(f.id)}
                    style={ready ? undefined : { transitionDelay: delay }}
                    d={d}
                  />
                  {/* The pulse runs along every wire from the idea to a built feature */}
                  {flowing.has(f.id) && <path className="wire-flow" d={d} />}
                  <path className="wire-hit" d={d} />
                  <g className="wire-cut">
                    <circle cx={midX} cy={midY} r={14} />
                    <Scissors x={midX - 8} y={midY - 8} width={16} height={16} strokeWidth={2.4} />
                  </g>
                </g>
              );
            })}
            {(() => {
              // The wire in your hand, from the socket it was pulled out of.
              const from = pull?.moved ? tree.placed.get(pull.from) : undefined;
              if (!pull || !from) return null;
              const x1 = from.x + from.w;
              const y1 = from.y + from.h / 2;
              const bend = Math.max(46, Math.abs(pull.x - x1) * 0.55);
              const hue = pull.from === ROOT ? hueOf(SEED) : hueOf(pull.from);
              return (
                <g style={{ "--hue": hue } as React.CSSProperties}>
                  <path className="wire-live" d={`M ${x1} ${y1} C ${x1 + bend} ${y1}, ${pull.x - bend} ${pull.y}, ${pull.x} ${pull.y}`} />
                  <circle className="wire-tip" cx={pull.x} cy={pull.y} r={6} />
                </g>
              );
            })()}
          </svg>

          <RootNode
            idea={idea}
            built={built}
            at={tree.placed.get(ROOT)}
            selected={selected === ROOT}
            autoFocus={focusId === ROOT}
            register={register(ROOT)}
            onSelect={() => setSelected(ROOT)}
            onTitle={(title) => dispatch({ type: "updateIdea", id: idea.id, patch: { title } })}
            onAdd={() => addNode(null)}
            onPull={startPull(ROOT)}
            onMenu={openMenu(ROOT)}
          />

          {/* Where the wire being pulled will put its new feature */}
          {seeding && tree.placed.get(SEED) && (
            <div
              aria-hidden
              className="gnode gseed"
              style={
                {
                  width: NODE_W,
                  translate: `${tree.placed.get(SEED)!.x}px ${tree.placed.get(SEED)!.y}px`,
                  "--hue": hueOf(SEED),
                } as React.CSSProperties
              }
            >
              New feature
            </div>
          )}

          {idea.features.map((f) => (
            <FeatureNode
              key={f.id}
              feature={f}
              at={tree.placed.get(f.id)}
              hue={hueOf(f.id)}
              delay={ready ? 0 : (tree.depth.get(f.id) ?? 1) * 70}
              branches={hasKids(f.id)}
              selected={selected === f.id}
              autoFocus={focusId === f.id}
              register={register(f.id)}
              onSelect={() => setSelected(f.id)}
              onText={(text) =>
                dispatch({ type: "updateFeature", ideaId: idea.id, featureId: f.id, patch: { text } })
              }
              onToggle={() => {
                dispatch({ type: "updateFeature", ideaId: idea.id, featureId: f.id, patch: { done: !f.done } });
                if (!f.done) playLand(4);
              }}
              onSibling={() => addNode(f.parent, f.id)}
              onChild={() => addNode(f.id)}
              onRemove={(quiet, refocus) => removeNode(f, quiet, refocus)}
              onPull={startPull(f.id)}
              onMenu={openMenu(f.id)}
            />
          ))}
        </div>
      )}

      {!idea && (
        <div className="absolute inset-0 grid place-items-center px-6">
          <form
            className="w-[min(420px,100%)] text-center"
            onSubmit={(e) => {
              e.preventDefault();
              const title = new FormData(e.currentTarget).get("title")?.toString().trim();
              if (title) createIdea(title);
            }}
          >
            <p className="font-display text-[26px] font-semibold">What's the idea?</p>
            <input
              name="title"
              autoFocus
              autoComplete="off"
              aria-label="Name your first idea"
              placeholder="Give it a name and press Enter"
              className="mt-4 h-12 w-full rounded-full border border-line bg-night/70 px-5 text-center text-[16px] outline-none placeholder:text-muted focus:border-lilac"
            />
          </form>
        </div>
      )}

      {controls && idea && (
        <>
          <IdeaPicker
            ideas={ideas}
            idea={idea}
            open={pickerOpen}
            onOpen={setPickerOpen}
            onPick={(id) => {
              setFocusId(null);
              dispatch({ type: "selectIdea", id });
            }}
            onStep={step}
            onCreate={createIdea}
          />

          <div className="absolute right-5 top-5 z-20 flex items-center gap-2 sm:right-7 sm:top-6">
            <button
              type="button"
              aria-label="Centre the idea"
              title="Centre"
              onClick={() => setPan({ x: 0, y: 0 })}
              className="press grid size-10 place-items-center rounded-full border border-line bg-night/70 text-muted backdrop-blur-sm hover:border-muted hover:text-text"
            >
              <LocateFixed aria-hidden className="size-[18px]" />
            </button>
            <HoldToDelete
              what={deleteTarget}
              onDone={removeIdea}
              onTooShort={() => onToast({ id: Date.now(), message: `Keep holding to delete ${deleteTarget}` })}
            />
          </div>

          <footer className="pointer-events-none absolute bottom-6 left-5 right-44 hidden flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-muted md:left-14 md:flex">
            {[
              ["Pull a dot", "new feature"],
              ["Right-click", "actions"],
              ["Enter", "type"],
              ["↑ ↓ ← →", "move"],
              ["N", "new idea"],
              ["[  ]", "other ideas"],
              ["Alt 1", "tasks"],
              ["Ctrl Shift Space", "hide these"],
            ].map(([key, label]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <kbd>{key}</kbd>
                {label}
              </span>
            ))}
          </footer>
        </>
      )}

      {menu && idea && (
        <RadialMenu
          x={menu.x}
          y={menu.y}
          color={menuOn ? hueOf(menuOn.id) : idea.color}
          slices={slices}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}

/* ---------- the radial menu ---------- */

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
function RadialMenu({ x, y, color, slices, onClose }: RadialProps) {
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

/* ---------- text that grows with what you type ---------- */

interface AutoTextProps {
  value: string;
  placeholder: string;
  label: string;
  className: string;
  autoFocus: boolean;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onFocus: () => void;
  onBlur?: () => void;
}

function AutoText({ value, placeholder, label, className, autoFocus, onChange, onKeyDown, onFocus, onBlur }: AutoTextProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  useLayoutEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      spellCheck={false}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
      className={`gtext ${className}`}
    />
  );
}

/* ---------- the idea itself ---------- */

interface RootProps {
  idea: Idea;
  built: number;
  at: Placed | undefined;
  selected: boolean;
  autoFocus: boolean;
  register: (el: HTMLElement | null) => void;
  onSelect: () => void;
  onTitle: (title: string) => void;
  onAdd: () => void;
  onPull: (e: React.PointerEvent) => void;
  onMenu: (e: React.MouseEvent) => void;
}

function RootNode({ idea, built, at, selected, autoFocus, register, onSelect, onTitle, onAdd, onPull, onMenu }: RootProps) {
  const count = idea.features.length;
  const RING = 2 * Math.PI * 17;
  return (
    <div
      ref={register}
      className="gnode groot"
      data-selected={selected}
      data-branch={count > 0}
      onPointerDown={onSelect}
      onContextMenu={onMenu}
      style={{ width: ROOT_W, translate: `${at?.x ?? 0}px ${at?.y ?? -48}px` }}
    >
      <div className="flex items-center gap-3.5">
        {/* How much of the idea is built: the ring fills as features get ticked */}
        <svg aria-hidden viewBox="0 0 44 44" className="size-11 flex-none">
          <circle cx="22" cy="22" r="17" fill="none" strokeWidth="4" className="ring-track" />
          <circle
            cx="22"
            cy="22"
            r="17"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            className="ring-fill"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - (count === 0 ? 0 : built / count))}
            transform="rotate(-90 22 22)"
          />
          <text x="22" y="26.5" textAnchor="middle" className="ring-count">
            {count}
          </text>
        </svg>
        <div className="min-w-0 flex-1">
          <AutoText
            value={idea.title}
            placeholder="Name the idea"
            label="Idea title"
            autoFocus={autoFocus}
            className="font-display text-[21px] font-bold leading-[1.18] placeholder:font-semibold"
            onChange={onTitle}
            onFocus={onSelect}
            onKeyDown={(e) => {
              if ((e.key === "Tab" && !e.shiftKey) || (e.key === "Enter" && e.shiftKey)) {
                // From the idea's name, both keys that add something add a feature.
                e.preventDefault();
                onAdd();
              } else if (e.key === "Enter" || e.key === "Escape") {
                // Enter only finishes the name. Nothing new opens by itself.
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
          />
          <p className="mt-1 text-[12.5px] text-muted">
            {count === 0
              ? "Pull the dot out to add a feature"
              : built === 0
                ? `${count} ${count === 1 ? "feature" : "features"}`
                : `${built} of ${count} built`}
          </p>
        </div>
      </div>
      {/* The socket features are pulled out of. With none yet, it beckons. */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Add a feature"
        title="Drag a wire out, or click, to add a feature"
        className="pin"
        data-invite={count === 0 || undefined}
        onPointerDown={onPull}
      />
    </div>
  );
}

/* ---------- one feature ---------- */

interface FeatureProps {
  feature: Feature;
  at: Placed | undefined;
  hue: string;
  delay: number;
  branches: boolean;
  selected: boolean;
  autoFocus: boolean;
  register: (el: HTMLElement | null) => void;
  onSelect: () => void;
  onText: (text: string) => void;
  onToggle: () => void;
  onSibling: () => void;
  onChild: () => void;
  onRemove: (quiet: boolean, refocus: boolean) => void;
  onPull: (e: React.PointerEvent) => void;
  onMenu: (e: React.MouseEvent) => void;
}

function FeatureNode({
  feature,
  at,
  hue,
  delay,
  branches,
  selected,
  autoFocus,
  register,
  onSelect,
  onText,
  onToggle,
  onSibling,
  onChild,
  onRemove,
  onPull,
  onMenu,
}: FeatureProps) {
  const empty = feature.text.trim() === "";
  return (
    <div
      ref={register}
      className="gnode"
      data-done={feature.done}
      data-selected={selected}
      data-branch={branches}
      onPointerDown={onSelect}
      onContextMenu={onMenu}
      style={
        {
          width: NODE_W,
          translate: `${at?.x ?? ROOT_W + H_GAP}px ${at?.y ?? 0}px`,
          "--hue": hue,
          transitionDelay: delay ? `${delay}ms` : undefined,
        } as React.CSSProperties
      }
    >
      {/* The ring where the wire arrives is also the "built" tick. Its click area is
          much larger than the ring itself. */}
      <button
        type="button"
        role="checkbox"
        aria-checked={feature.done}
        aria-label={`Mark "${feature.text || "this feature"}" as built`}
        title={feature.done ? "Built. Click to undo" : "Mark as built"}
        onClick={onToggle}
        className="socket press"
      >
        <span>{feature.done && <Check aria-hidden className="size-3" strokeWidth={3.5} />}</span>
      </button>
      <AutoText
        value={feature.text}
        placeholder="A feature"
        label="Feature"
        autoFocus={autoFocus}
        className="text-[14.5px] leading-[1.42]"
        onChange={onText}
        onFocus={onSelect}
        onBlur={() => {
          // An empty node left behind is just clutter.
          if (empty && !branches) onRemove(true, false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (empty) {
              if (!branches) onRemove(true, true);
            } else if (e.shiftKey) {
              // Asked for explicitly: start the next feature below this one.
              onSibling();
            } else {
              // Enter just finishes this feature. Nothing new opens by itself.
              e.currentTarget.blur();
            }
          } else if (e.key === "Tab" && !e.shiftKey) {
            e.preventDefault();
            if (!empty) onChild();
          } else if (e.key === "Backspace" && empty && !branches) {
            e.preventDefault();
            onRemove(true, true);
          } else if (e.key === "Escape") e.currentTarget.blur();
        }}
      />
      {/* The socket a branch is pulled out of */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Branch off this feature"
        title="Drag a wire out, or click, to branch off"
        className="pin"
        data-off={empty || undefined}
        onPointerDown={onPull}
      />
    </div>
  );
}

/* ---------- delete, by holding ---------- */

function HoldToDelete({ what, onDone, onTooShort }: { what: string; onDone: () => void; onTooShort: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const began = useRef(0);

  const begin = () => {
    if (timer.current !== null) return;
    began.current = Date.now();
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onDone();
    }, HOLD_MS);
  };
  const cancel = () => {
    if (timer.current === null) return;
    window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    // A plain click does nothing on its own, so say what the button wants.
    if (Date.now() - began.current < 300) onTooShort();
  };
  useEffect(() => () => void (timer.current !== null && window.clearTimeout(timer.current)), []);

  return (
    <button
      type="button"
      aria-label={`Hold to delete ${what}`}
      title={`Hold to delete ${what}`}
      data-holding={holding}
      onPointerDown={(e) => e.button === 0 && begin()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && begin()}
      onKeyUp={cancel}
      onBlur={cancel}
      className="hold press relative grid size-10 place-items-center overflow-hidden rounded-full border border-line bg-night/70 text-muted backdrop-blur-sm hover:border-muted hover:text-text"
    >
      <span aria-hidden className="hold-fill" />
      <Trash2 aria-hidden className="relative size-[18px]" />
    </button>
  );
}

/* ---------- choosing which idea is on screen, and naming a new one ---------- */

interface PickerProps {
  ideas: Idea[];
  idea: Idea;
  open: boolean;
  onOpen: (open: boolean) => void;
  onPick: (id: string) => void;
  onStep: (by: number) => void;
  onCreate: (title: string) => void;
}

function IdeaPicker({ ideas, idea, open, onOpen, onPick, onStep, onCreate }: PickerProps) {
  const [name, setName] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const at = ideas.findIndex((i) => i.id === idea.id);

  useEffect(() => {
    if (!open) return;
    setName("");
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) onOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, onOpen]);

  const arrow =
    "press grid size-10 place-items-center rounded-full border border-line bg-night/70 text-muted backdrop-blur-sm hover:border-muted hover:text-text disabled:opacity-40";

  return (
    <div className="absolute left-5 top-[68px] z-20 flex items-center gap-2 md:left-14 lg:top-6">
      <div ref={wrapRef} className="relative">
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`Idea ${at + 1} of ${ideas.length}: ${idea.title || "untitled"}. Choose another or add one`}
          onClick={() => onOpen(!open)}
          className="press flex h-10 max-w-[min(220px,56vw)] items-center gap-2.5 rounded-full border border-line bg-night/70 pl-3.5 pr-2.5 text-[14px] font-medium backdrop-blur-sm hover:border-muted xl:max-w-[300px]"
        >
          <span className="dot" style={{ background: idea.color }} />
          <span className="truncate">{idea.title || "Untitled idea"}</span>
          <span className="flex-none tabular-nums text-muted">
            {at + 1}/{ideas.length}
          </span>
          <ChevronDown aria-hidden className="size-4 flex-none text-muted" />
        </button>
        {open && (
          <div
            role="dialog"
            aria-label="Your ideas"
            className="menu absolute left-0 top-12 w-[312px]"
            style={{ transformOrigin: "top left" }}
          >
            {/* A new idea starts as a name typed right here: no separate button, no extra step */}
            <form
              className="idea-new"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) onCreate(name);
              }}
            >
              <Plus aria-hidden className="size-[18px] flex-none text-(--accent)" />
              <input
                autoFocus
                autoComplete="off"
                aria-label="Name a new idea"
                placeholder="Name a new idea"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 min-w-0 flex-1 bg-transparent text-[14.5px] font-medium outline-none placeholder:font-normal placeholder:text-muted"
              />
              <kbd className="transition-opacity duration-150" style={{ opacity: name.trim() ? 1 : 0 }}>
                Enter
              </kbd>
            </form>
            <div className="max-h-[46vh] overflow-y-auto">
              {ideas.map((i) => {
                const done = i.features.filter((f) => f.done).length;
                return (
                  <button
                    key={i.id}
                    type="button"
                    aria-current={i.id === idea.id}
                    onClick={() => {
                      onPick(i.id);
                      onOpen(false);
                    }}
                    className="menu-item"
                  >
                    <span className="dot" style={{ background: i.color }} />
                    <span className="min-w-0 flex-1 truncate">{i.title || "Untitled idea"}</span>
                    <span className="flex-none text-[12.5px] font-normal tabular-nums text-muted">
                      {done > 0 ? `${done}/${i.features.length}` : i.features.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <button type="button" aria-label="Previous idea" onClick={() => onStep(-1)} disabled={ideas.length < 2} className={arrow}>
        <ChevronLeft aria-hidden className="size-[18px]" />
      </button>
      <button type="button" aria-label="Next idea" onClick={() => onStep(1)} disabled={ideas.length < 2} className={arrow}>
        <ChevronRight aria-hidden className="size-[18px]" />
      </button>
    </div>
  );
}
