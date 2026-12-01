import { IN_DESKTOP_APP, IS_MAC } from "./env";

/**
 * The tour is not a screen. It is a first list: each task asks you to try one
 * thing, and ticks itself the moment you have done it. The object fills as you
 * go, and finishing the tour finishes the list, which shows the rest.
 */
export type Quest = "tick" | "add" | "hide" | "object" | "sound" | "controls" | "ideas" | "finish";

interface Step {
  quest: Quest;
  title: string;
  /** Shown under the task while it is the next one to do. `Backticks` mark keys. */
  note: string;
  /** Ticks itself when the thing is done, rather than being ticked by hand. */
  auto: boolean;
}

const TRAY = IS_MAC ? "menu bar" : "tray";

const STEPS: Step[] = [
  {
    quest: "tick",
    title: "Click this ring",
    note: "That is a task finished. Watch where the pieces go.",
    auto: false,
  },
  {
    quest: "add",
    title: "Add a task of your own",
    note: "Press `N`, type anything, press `Enter`. A dashed ring like this one ticks itself once you have done what it says.",
    auto: true,
  },
  {
    quest: "hide",
    title: "Press F8 to hide Vertex, then F8 to bring it back",
    note: `\`F8\` works from anywhere, even in the middle of a game${
      IS_MAC ? " (hold `fn` if your function keys control brightness and sound)" : ""
    }. Closing the window only hides it too: Quit is on the ${TRAY} icon.`,
    auto: true,
  },
  {
    quest: "object",
    title: "Pick a different object",
    note: IN_DESKTOP_APP
      ? `Top right. The same menu holds Smart choice, a new object every time, and Smart hide, which sends Vertex to the ${TRAY} when you switch windows. You can also grab the object and spin it.`
      : "Top right. The same menu holds Smart choice, a new object every time. You can also grab the object and spin it.",
    auto: true,
  },
  {
    quest: "sound",
    title: "Press M, then M again",
    note: "`M` is silence. `M` again is sound.",
    auto: true,
  },
  {
    quest: "controls",
    title: "Press Ctrl Shift Space, twice",
    note: "`Ctrl` `Shift` `Space` clears everything but your list off the screen. The same keys bring it back.",
    auto: true,
  },
  {
    quest: "ideas",
    title: "Open Ideas with Alt 2, come back with Alt 1",
    note: "`Alt` `2` is a second space, for the things you want to build. It explains itself once you are there.",
    auto: true,
  },
  {
    quest: "finish",
    title: "Tick this one last",
    note: "A full object comes alive. Ten seconds later the list clears itself into History, the clock at the top right.",
    auto: false,
  },
];

/** The steps that exist where the app is running: F8 belongs to the desktop app. */
const steps = () => STEPS.filter((s) => IN_DESKTOP_APP || s.quest !== "hide");

export const tourSteps = (): { quest: Quest; title: string }[] => steps().map(({ quest, title }) => ({ quest, title }));

export const questNote = (quest: Quest): string => STEPS.find((s) => s.quest === quest)?.note ?? "";

export const questIsAuto = (quest: Quest): boolean => STEPS.find((s) => s.quest === quest)?.auto ?? false;

/** The idea that teaches Ideas, as a graph of its own instructions. */
export const TOUR_IDEA_ID = "tour";
export const TOUR_IDEA = {
  title: "Start here",
  // A line, or a line with lines branching from it.
  branches: [
    "Every box is a feature of the idea. Click its text to change it",
    "Click a ring like this one when the feature is built",
    ["Press Tab while typing to branch off a feature", ["Like this", "Shift Enter adds the next one beside it"]],
    "Point at this wire and click the scissors to cut the feature off",
    "Hold the bin at the top right to delete the whole idea",
    "Press N to name an idea of your own",
  ] as (string | [string, string[]])[],
};
