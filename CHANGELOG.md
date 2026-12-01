# Changelog

## 1.0.0

- **A new Windows installer.** The Windows download is now an `.msi`. The earlier `.exe` installer carried a helper file from the build tool that several antivirus programs had started to flag. The file was never part of Vertex's own code, and the `.msi` does not contain it.
- The `.msi` installs Vertex for everyone on the computer, so Windows asks for permission once. If you have 0.2.0 or earlier, uninstall it first and leave "Delete the application data" unticked: your tasks, ideas and History carry over.
- The installer now carries Microsoft's own WebView2 setup, so it no longer has to download anything on a PC that lacks it.
- **The tour is gone.** 0.2.0 opened a first install on a list of tasks that walked you through the app. It has been removed, along with **Replay the tour** in the object menu. A first install now opens on an empty list and an empty Ideas, and any tour tasks left in your list are cleared when you update.

## 0.2.0

- **Now on Mac.** This is the first release with a Mac download: one disk image that runs on Apple Silicon and Intel, macOS 12 or newer.
- **Ideas.** A second workspace beside the task list, for planning what you want to build. Each idea is a node graph: the idea on the left, its features wired out of it, and features that branch into more features. Switch with the Tasks / Ideas control at the top, or `Alt` + `1` and `Alt` + `2`.
- One idea is on screen at a time. The pill in the top-left corner lists them all and is where a new idea is named; `[` and `]` step through them.
- Mark a feature as built and its wire keeps flowing. The ring on the idea counts what is built.
- Cut a wire to delete the feature at the end of it. Hold the bin to delete a whole idea. Both can be undone.
- The 3D object is switched off while Ideas is open.
- **A tour.** A first install opens on a list that is the tour: each task asks you to try one thing (tick, add, `F8`, the object menu, sound, hiding the controls, Ideas) and ticks itself when you have. Finishing it finishes your first list. **Replay the tour** in the object menu brings it back.
- A first install now starts with the tour instead of sample tasks, and opens on the heart.
- Mac builds now use GitHub's Intel build machines, which are not in short supply the way the Apple Silicon ones are. The app is still universal.

## 0.1.2

- **macOS.** Vertex is now built for Mac as well, as one disk image that runs on Apple Silicon and Intel. On a Mac, clicking the Dock icon brings the window back, the tray option is called Open at login, and Backspace removes the selected task.
- Every change is now test-built for both Windows and macOS before a release is made.
- The Mac file for this version was never published, because no build machine was free. 0.2.0 is the first release with one.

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
