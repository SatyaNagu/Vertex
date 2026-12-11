import { useEffect, useRef, useState } from "react";
import { heldKeys, keysLabel, pressedKeys } from "../lib/hotkey";

interface Props {
  /** The keys in use now. */
  keys: string;
  /** The keys could not be taken: another program has them. */
  dead: boolean;
  /** Let go of the keys while new ones are chosen (true), or take them back (false). */
  onListen: (listening: boolean) => void;
  /** Take these keys. Fails when another program has them. */
  onPick: (keys: string) => Promise<void>;
}

/**
 * The keys that show and hide the app, written as the keycap they are, among
 * the other key hints. The keycap is also how they are changed: click it, and
 * the next keys pressed become the new ones.
 */
export function HotKey({ keys, dead, onListen, onPick }: Props) {
  const [listening, setListening] = useState(false);
  const [held, setHeld] = useState<string[]>([]);
  const [say, setSay] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const listen = useRef(onListen);
  listen.current = onListen;
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    if (!listening) return;
    // While new keys are being chosen the old ones must not act: pressing them
    // again is a way to keep them, not a way to hide the window.
    listen.current(true);
    let taken = false;
    let busy = false;
    const stop = () => setListening(false);

    const onKey = (e: KeyboardEvent) => {
      // Every key belongs to the choice now, and to nothing else in the app.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (busy) return;
      if (e.code === "Escape") return stop();
      const pressed = pressedKeys(e);
      if ("held" in pressed) {
        setHeld(pressed.held);
        setSay("");
        return;
      }
      if ("refused" in pressed) {
        setSay(pressed.refused);
        return;
      }
      busy = true;
      pick.current(pressed.keys).then(
        () => {
          taken = true;
          stop();
        },
        () => {
          busy = false;
          setSay("another program has those keys");
        },
      );
    };
    const onUp = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      setHeld(heldKeys(e));
    };
    const onPress = (e: PointerEvent) => {
      if (!button.current?.contains(e.target as Node)) stop();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onUp, true);
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onUp, true);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("blur", stop);
      setHeld([]);
      setSay("");
      // Nothing new was chosen: the keys from before are taken back.
      if (!taken) listen.current(false);
    };
  }, [listening]);

  const now = keysLabel(keys);
  return (
    <button
      ref={button}
      type="button"
      className="hotkey"
      data-listening={listening || undefined}
      data-dead={(dead && !listening) || undefined}
      aria-label={listening ? "Press the new keys to show and hide Vertex" : `${now} shows and hides Vertex. Change the keys`}
      title={listening ? undefined : "Change these keys"}
      onClick={() => setListening((on) => !on)}
    >
      <kbd>{listening ? (held.length > 0 ? `${keysLabel(held)} …` : "press keys") : now}</kbd>
      <span aria-live="polite">
        {listening ? say || `Esc keeps ${now}` : dead ? "another program has these keys" : "show / hide app"}
      </span>
    </button>
  );
}
