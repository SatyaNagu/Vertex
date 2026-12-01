/** True inside the desktop app, false when the interface runs in a browser. */
export const IN_DESKTOP_APP = "__TAURI_INTERNALS__" in window;

/** Mac keyboards have no forward-delete key, and the tray there is the menu bar. */
export const IS_MAC = navigator.userAgent.includes("Mac");
