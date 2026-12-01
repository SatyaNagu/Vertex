# Changelog

## 0.1.2

- **macOS.** Vertex is now built for Mac as well, as one disk image that runs on Apple Silicon and Intel. On a Mac, clicking the Dock icon brings the window back, the tray option is called Open at login, and Backspace removes the selected task.
- Every change is now test-built for both Windows and macOS before a release is made.

## 0.1.1

- **Smart hide.** A new tick box in the object menu. When it is on, Vertex goes to the tray by itself when you minimise it or switch to another window. Turn it off to keep Vertex open beside your other windows.
- **No cost while hidden.** The 3D scene is now shut down completely whenever the window is hidden, and rebuilt when it comes back. Measured on the development machine, a hidden Vertex went from about 440 MB of memory and most of a CPU core to about 120 MB and no CPU.
- **Lighter while open.** Drawing is capped at about 60 frames a second, and half that while another window has the focus. On a high-refresh screen this roughly halves CPU use.
- **Bigger window.** Vertex now opens at 1334 × 770.

## 0.1.0

First release.

- One screen: a task list beside a live 3D viewport.
- Seven low-poly objects that fill in as you finish tasks, each with its own action and sound when full.
- Shards that fly from a finished task into the object.
- Finished lists clear themselves and are kept in History.
- Smart choice: a different object every launch and every finished list.
- Runs in the system tray; `F8` shows and hides it from anywhere.
- Everything is stored on your computer.
