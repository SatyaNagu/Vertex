# Changelog

## 1.3.0

- **An empty list is no longer an empty screen.** When there is nothing on the list, Vertex shows what it does: a stand-in list arrives, gets finished one task at a time, and each finished task breaks into shards that fill the object. Every run builds another shape, picked at random. It makes no sound and none of it is saved. Type the first letter of a real task and it is gone; leave the screen and come back, and it carries on from where it was.
- **Lighter on slower computers.** Vertex watches how long its own frames take. On a computer that cannot keep up it asks for less by itself: no blur behind the round buttons, no extra pixels for a dense screen and, if that is not enough, a calmer 3D picture. On a computer with no working graphics card the object rests until something happens to it, and the empty screen shows one still list, instead of moving all day. A computer that keeps up sees no change. Nothing has to be set.
- **Typing stays quick on a long list.** The list is no longer drawn again for every letter typed into the box above it.
- **An update says so once.** After an update, a small note by the version says what is new. Click it and it does not come back. The version itself no longer changes what it says.
- **"Move finished to History" is gone.** Finished tasks still go to History when the whole list is done, and at the start of a new day.

## 1.2.0

- **How much a task matters.** Every task carries three small bars. Click the first, second or third for Important, Urgent or Critical; click the lit one to go back to normal. The same bars sit beside the box for a new task. Heavier tasks rise to the top of the list, show their charge around the ring, and fill more of the object when finished. Typing `!`, `!!` or `!!!` at the start or end of a task sets it too.
- **Ideas: each idea has its own task list.** A switch at the top of Ideas goes between the **Map** and **Idea tasks** (`T`). The tasks page is one list for the idea: add at the top, what is left to do under it, what is done below, and a ring that counts them. The main Tasks screen stays your general list.
- **Ideas: a final feature.** A point to the right of the map marks where every branch can meet. Click it and the final feature appears there, wired to the end of every branch. A branch that ends early runs along its own row and turns in at the end, so no wire passes behind a feature.
- **Ideas: finishing an idea.** When every feature is built and every task on the idea's list is done, the final feature lights up and offers **Finish the idea**. While tasks are still open it says how many are left and takes you to them. A finished idea moves to **Finished ideas** (the clock button), where it can be reopened.
- **Ideas: add in between, and cut.** Point at a wire and it shows a plus and a pair of scissors. The plus puts a new feature in between without removing anything; the scissors cut the feature at its end off. The wires into the final feature take a new feature too.
- **Ideas: delete on the feature.** Point at a feature, or pick it, and a bin appears on its top edge. `Del` still works, and everything can be undone.
- **Ideas: built follows the wires.** Marking a feature built also marks the features on the way to it, so what is ticked always matches where the flow runs. Un-marking one un-marks what branches from it.
- **Ideas: the map fits the window.** A wide idea is drawn smaller so it stays in view, and the map moves by itself to keep the feature you are working on visible.
- **With the controls hidden, two things stay.** `Ctrl` + `Shift` + `Space` still clears the screen, but the version stays in its corner, and in Ideas one round button stays in the top-right corner to go between the map and the idea's tasks. The ring around it shows how far along the tasks are, and it carries the number still to do.
- **Sound.** Ideas has its own set of sounds. The delay before the sound of adding a task is gone: the audio is kept ready instead of being woken for each sound.

## 1.1.1

- **Your lists are kept in a file of their own.** Until now everything lived in the browser engine's storage, which the engine can reset and which cannot be read by hand. Vertex now writes one plain file, swapped in whole so it is never half-written, and reads it back on start. Lists from an earlier version are picked up the first time this one runs.
- **Backups.** Beside the file, Vertex keeps one backup per day for two weeks, brought up to date every couple of minutes while you work. A save that would throw most of your data away keeps the old state first, and a damaged file falls back to the newest backup instead of opening empty.
- **Starts with Windows.** The first time it runs, Vertex sets itself to start when you log in, hidden in the tray. The tray's tick box turns it off, and that choice is remembered.
- **Ideas: pull a wire to add a feature.** Every node has a socket on its right edge. Drag a wire out of it and let go: a new feature grows there, ready to type. Where you drop it decides its place among the others, and a marker shows where it will land while you drag. A plain click on the socket adds one too. This replaces the **+** that only appeared on hover.
- **Ideas: a radial menu.** Right-click a feature and four choices open around the pointer, one in each direction: Built above, Branch to the right, Add below underneath, Delete to the left. Lean towards one and click, or press its arrow key. The idea has its own: Rename, Add feature, Delete idea.
- **Ideas: the flow runs the whole way.** Marking a feature built now lights every wire between the idea and that feature, so the pulse travels from the idea out to what is done, through whatever it branches from.
- **Ideas: keys that work without typing.** With a feature selected: `Enter` types in it, `Shift` + `Enter` adds one below, `Tab` branches off, `Space` marks it built, `Del` deletes it, and the arrow keys move between features. `Shift` + `Enter` in the idea's name adds a feature too. After you finish typing a feature it stays selected, so the next key carries on from it.
- **The version, in the corner.** Bottom right, the version is written as the coordinates of a vertex: x, y and z in the axis colours. It brightens as the pointer comes near, rolls over to its name when you reach it, and says so for a few seconds after an update.
- **The installer closes a running Vertex.** Updating or uninstalling while Vertex sat in the tray left the old copy running. The installer now closes it first.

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
