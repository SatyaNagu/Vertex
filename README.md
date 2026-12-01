<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Vertex logo: a faceted tick" />

# Vertex

**A to-do list that builds a 3D object as you finish your tasks.**

Every task you tick breaks into shards, flies into a low-poly model and fills it in.
Finish the list and the model comes alive.

[**Download for Windows**](https://github.com/SatyaNagu/Vertex/releases/download/v0.1.2/Vertex_0.1.2_x64-setup.exe) · [**Download for Mac**](https://github.com/SatyaNagu/Vertex/releases/download/v0.1.2/Vertex_0.1.2_universal.dmg) · [Watch the demo](docs/demo.mp4) · [User guide](#user-guide) · [Changelog](CHANGELOG.md)

<img src="docs/hero.png" alt="Vertex: a task list beside a wireframe heart that is half filled in" />

</div>

## Demo

<div align="center">
<img src="docs/demo.gif" alt="Adding a task, ticking every task, and the heart filling up and starting to beat" />
</div>

The same clip in better quality, as a video: [docs/demo.mp4](docs/demo.mp4)

## What it is

Vertex is a small desktop app for Windows and macOS. One half of the window is a plain list. The other half is a dark 3D viewport, laid out like the one in a 3D editor: a grid floor, the two axis lines, and one object drawn as a wireframe with a dot on every vertex.

The object is your progress. It starts empty, colours in from the ground up as you finish tasks, and does something of its own once it is full. A finished list then clears itself and is kept in History, so the page is ready for the next one.

It lives in the system tray. Closing the window only hides it, and one key brings it back from anywhere.

## Features

- **One screen.** A list, an input and the object. No projects, no tags, no due dates.
- **Seven objects**, each built from several coloured parts and each with its own action and sound when full.
- **Shards.** A ticked task breaks into low-poly fragments that scatter and get pulled into the object.
- **Sound, made on the spot.** Adding, ticking, shards landing and the full object all have their own sounds. There are no audio files: everything is synthesised.
- **Smart choice.** A different object every time you open the app or finish a list. Or pick one and keep it.
- **History.** Every finished list is saved with its date and time.
- **Keyboard first.** Add, move through, tick and remove tasks without touching the mouse.
- **Always there.** Runs in the tray, shows and hides with `F8`, and can start with Windows.
- **Smart hide.** Goes back to the tray by itself when you minimise it or switch to another window.
- **Light in the background.** While hidden, the 3D scene is shut down completely and the app uses no CPU.
- **Private.** Everything is stored on your computer. Nothing is sent anywhere.

## The objects

<table>
  <tr>
    <td width="33%"><img src="docs/object-heart.png" alt="Heart" /><br /><b>Heart</b><br />An arrow through it. Beats, sends a ring across the floor with each beat, and small hearts drift up.</td>
    <td width="33%"><img src="docs/object-flask.png" alt="Flask" /><br /><b>Flask</b><br />Brass bands and a label. The cork pops off and it bubbles over.</td>
    <td width="33%"><img src="docs/object-rocket.png" alt="Rocket" /><br /><b>Rocket</b><br />Ignites, launches out of view, then comes back down and lands in its own smoke.</td>
  </tr>
  <tr>
    <td><img src="docs/object-chest.png" alt="Chest" /><br /><b>Chest</b><br />The lid swings open on a heap of gold and gems, with light pouring out.</td>
    <td><img src="docs/object-crystal.png" alt="Crystal" /><br /><b>Crystal</b><br />The cluster lifts off its rock, spins, throws rays across the floor, and shards orbit it.</td>
    <td><img src="docs/object-sword.png" alt="Sword" /><br /><b>Sword</b><br />A gleam runs up the blade, then it slashes and leaves a trail.</td>
  </tr>
  <tr>
    <td><img src="docs/object-planet.png" alt="Planet" /><br /><b>Planet</b><br />Land, sea and ice caps. Grows two rings with rocks in them, and two moons start to orbit.</td>
    <td></td>
    <td></td>
  </tr>
</table>

## Download and install

Each release holds two separate files, one per platform.

| Platform | File | Works on |
| --- | --- | --- |
| **Windows** | [Vertex_0.1.2_x64-setup.exe](https://github.com/SatyaNagu/Vertex/releases/download/v0.1.2/Vertex_0.1.2_x64-setup.exe) | Windows 10 and 11, 64-bit |
| **macOS** | [Vertex_0.1.2_universal.dmg](https://github.com/SatyaNagu/Vertex/releases/download/v0.1.2/Vertex_0.1.2_universal.dmg) | macOS 12 or newer, Apple Silicon and Intel |

Older versions are on the [Releases](https://github.com/SatyaNagu/Vertex/releases) page.

### Windows

1. Download [Vertex_0.1.2_x64-setup.exe](https://github.com/SatyaNagu/Vertex/releases/download/v0.1.2/Vertex_0.1.2_x64-setup.exe) (about 2 MB).
2. Run it. The installer is not code-signed, so Windows may show a "Windows protected your PC" notice. Choose **More info**, then **Run anyway**.
3. Open Vertex from the Start menu.

Requires Windows 10 or 11, 64-bit. Vertex uses Microsoft's WebView2, which is built into Windows 11 and most up-to-date Windows 10 installs.

### macOS

1. Download [Vertex_0.1.2_universal.dmg](https://github.com/SatyaNagu/Vertex/releases/download/v0.1.2/Vertex_0.1.2_universal.dmg). It works on both Apple Silicon and Intel Macs.
2. Open it and drag **Vertex** into **Applications**.
3. Open Vertex. The app is not notarised by Apple, so the first time macOS will refuse to open it. Go to **System Settings → Privacy & Security**, scroll down, and choose **Open Anyway**.

Requires macOS 12 or newer.

On a Mac the tray icon lives in the menu bar, the tray's login option is called **Open at login**, and `F8` usually needs the `fn` key held unless you have set the function keys to act as standard keys. The Mac build is produced automatically and has not been tested on real hardware by the author, so please [report](https://github.com/SatyaNagu/Vertex/issues) anything that misbehaves.
## User guide

### The list

| To do this | Do this |
| --- | --- |
| Add a task | Type in **Add a task** and press `Enter` |
| Finish a task | Click the ring beside it |
| Undo finishing | Click the ring again |
| Rename a task | Click its text, edit, press `Enter` |
| Reorder tasks | Hover a task and drag the grip on its right |
| Delete a task | Hover it and click the ×, then **Undo** if you change your mind |

When every task is ticked, the object performs for ten seconds. Then the list clears itself and is saved to History. A message with **Undo** brings it back. If you start typing a new task straight away, the old list is saved and cleared at once.

Tasks you finished on an earlier day also move to History on their own. Unfinished tasks always stay.

### The object

- **Choose it.** The button in the top-right corner shows the current object. Click it to pick another.
- **Smart choice.** Tick this in the same menu and Vertex shows a different object each time you open it and each time you finish a list.
- **Turn it.** Drag the object to spin it. It drifts back into its slow turn when you let go.

<img src="docs/picker.png" alt="The object picker open, listing the seven objects and the Smart choice tick box" />

### History

The clock button beside the object picker opens History: every finished list, newest first, with the date and time. **Delete history** clears it for good.

<img src="docs/history.png" alt="The History panel listing finished lists by date" />

### A cleaner screen

`Ctrl` + `Shift` + `Space` hides the object picker, the History button and the row of key hints. Press it again to bring them back. Your choice is remembered.

<img src="docs/clean.png" alt="Vertex with its on-screen controls hidden" />

### The tray

Vertex keeps running when you close its window. Look for the tick icon in the system tray.

- **`F8`** shows the window from anywhere, and hides it again when it is in front.
- **Left-click** the tray icon to do the same.
- **Right-click** it for **Show Vertex**, **Start with Windows** and **Quit Vertex**. Quit is the only thing that actually closes the app.

While Vertex is running, `F8` belongs to it and will not reach other programs.

### Smart hide

With **Smart hide** ticked (in the object menu, under Smart choice), Vertex sends itself to the tray whenever you minimise it or another window comes in front of it. That keeps it out of the way and costs nothing: a hidden Vertex uses no CPU.

Untick it if you want Vertex to stay open beside your other windows. It then behaves like any normal window and only hides when you close it or press `F8`.

### Keyboard shortcuts

| Key | What it does |
| --- | --- |
| `N` or `/` | Jump to the new-task box |
| `Enter` | Add the task you typed |
| `↓` `↑` | Move through the list (works even with nothing selected) |
| `Space` | Tick or untick the selected task |
| `Del` | Delete the selected task |
| `M` | Sound on or off |
| `Ctrl` + `Shift` + `Space` | Hide or show the on-screen controls |
| `F8` | Show or hide the whole app, from anywhere |
| `Esc` | Close a menu or panel, or leave the new-task box |

## How it is built

| Part | Made with |
| --- | --- |
| Desktop shell, tray, global key, autostart | [Tauri 2](https://tauri.app) and Rust |
| Interface | React 19 and TypeScript, bundled by Vite |
| Styling | Tailwind CSS 4 |
| 3D viewport | three.js |
| List motion and drag-to-reorder | Motion |
| Sound | The Web Audio API |
| Icons | Lucide, plus a hand-drawn chest |
| Type | Gabarito and Figtree, bundled so the app works offline |

A few things worth knowing about how it works:

- **The models are code, not files.** Every object is generated when it is shown, from spheres, lathed outlines, boxes and cylinders that are bent, merged and split. The heart is a sphere pushed through a heart curve; the planet is one ball sorted face by face into sea, land and ice.
- **Filling is a draw range.** Each coloured part keeps its triangles sorted from lowest to highest. Parts of one object share a single ordering by height and surface area, so a fill line rises through all of them together.
- **Each object owns its action.** An object gets a clock that starts when it becomes full and decides for itself what to move. It announces key moments, such as a heartbeat or a sword slash, and the sound engine plays the matching sound.
- **Sound is synthesised.** Oscillators and filtered noise are shaped into pops, cracks, notes, a rocket rumble, bubbling and a heartbeat. Each task in a row lands one note higher on a pentatonic scale.
- **Shards are plain page elements.** A ticked task spawns a handful of clipped triangles that are animated from the list to the object's place on screen.
- **Storage is local.** The list, settings and History are saved in the app's own local storage on your machine.
- **The shell is small.** The Rust side creates the tray icon and menu, hides the window instead of closing it, keeps the app to a single running copy, and registers `F8`.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer, [Rust](https://rustup.rs) (stable), and on Windows the Visual Studio C++ build tools.

```bash
git clone https://github.com/SatyaNagu/Vertex.git
cd Vertex
npm install
```

```bash
# Run the interface in a browser
npm run dev

# Run the real desktop app with live reload
npm run tauri dev

# Build the app and its installer
npm run tauri build
```

The installer is written to `src-tauri/target/release/bundle/nsis/`.

### Publishing a release

Releases build themselves. Push a version tag and GitHub builds the Windows installer from source and attaches it to a new release:

```bash
git tag v0.2.0
git push origin v0.2.0
```

Bump the version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` first, so the installers carry the same number, and update the two download links near the top of this page.

Each release gets two files: a Windows installer and a Mac disk image. If one platform fails to build, for example because no build machine was free, open the **Actions** tab, choose **Release**, then **Run workflow**, and enter the tag. The missing file is added to the same release.

## Project layout

```text
src/
  App.tsx                 the single screen: list, input, keys, finish flow
  components/
    Viewport.tsx          the 3D scene: camera, floor, fill, burst, dust
    TaskRow.tsx           one task: tick, rename, drag, delete
    ObjectMenu.tsx        the object picker and Smart choice
    HistoryPanel.tsx      finished lists
    Toast.tsx             messages with Undo
  three/
    fillable.ts           wireframe meshes that colour in from the ground up
    objects.ts            the seven objects and what each does when full
  lib/
    store.ts              tasks, settings, History, saving
    sound.ts              every sound, synthesised
    shards.ts             the fragments that fly into the object
src-tauri/
  src/lib.rs              tray, hide-on-close, single instance, F8, autostart
  tauri.conf.json         window and bundle settings
  icons/                  the app icon in every size
docs/                     pictures and the demo used on this page
.github/workflows/
  release.yml             builds and publishes the installer when a version tag is pushed
```

## Credits

Designed and built by [**SatyaNagu**](https://github.com/SatyaNagu).

## Licence

Released under the [MIT Licence](LICENSE). You are free to use, change and share it, as long as the copyright notice stays with it.
