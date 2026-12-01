<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Vertex logo: a faceted tick" />

# Vertex

**A to-do list that builds a 3D object as you finish your tasks.**

Every task you tick breaks into shards, flies into a low-poly model and fills it in.
Finish the list and the model comes alive. Beside it, a node graph for planning your ideas.

[![Latest release](https://img.shields.io/github/v/release/SatyaNagu/Vertex?label=release&color=b4a5ff)](https://github.com/SatyaNagu/Vertex/releases/latest)
[![Windows and macOS](https://img.shields.io/badge/runs%20on-Windows%20%7C%20macOS-6cc4ff)](#download-and-install)
[![Build check](https://github.com/SatyaNagu/Vertex/actions/workflows/build.yml/badge.svg)](https://github.com/SatyaNagu/Vertex/actions/workflows/build.yml)
[![MIT licence](https://img.shields.io/github/license/SatyaNagu/Vertex?color=5fe3c0)](LICENSE)

**New in 0.2.0: Vertex is now on Mac**, with [Ideas](#ideas), a planner drawn as a node graph, and [a tour](#the-tour) you do rather than read.

[**Download for Windows**](https://github.com/SatyaNagu/Vertex/releases/download/v0.2.0/Vertex_0.2.0_x64-setup.exe) · [**Download for Mac**](https://github.com/SatyaNagu/Vertex/releases/download/v0.2.0/Vertex_0.2.0_universal.dmg) · [Watch the demo](docs/demo.mp4) · [User guide](#user-guide) · [Changelog](CHANGELOG.md)

<img src="docs/hero.png" alt="Vertex: a task list beside a wireframe heart that is half filled in" />

</div>

## What's new

**Version 0.2.0** is the biggest release so far.

- **Vertex is on Mac.** This is the first release with a Mac download: one disk image that runs on both Apple Silicon and Intel Macs, macOS 12 or newer. Every release from here on ships for Windows and Mac together.
- **Ideas.** A second workspace for the things you want to build. One idea at a time, drawn as a node graph with its features wired out of it.
- **The tour.** A first install opens on a list that teaches the app by having you use it. Each task ticks itself when you have tried the thing it names.

| Version | Windows | Mac | What it brought |
| --- | :---: | :---: | --- |
| [0.2.0](https://github.com/SatyaNagu/Vertex/releases/tag/v0.2.0) | ✓ | ✓ | The Mac version, Ideas, the tour |
| [0.1.2](https://github.com/SatyaNagu/Vertex/releases/tag/v0.1.2) | ✓ | | Mac support in the code, and a build check for both platforms on every change |
| [0.1.1](https://github.com/SatyaNagu/Vertex/releases/tag/v0.1.1) | ✓ | | Smart hide, no CPU use while hidden, a bigger window |
| [0.1.0](https://github.com/SatyaNagu/Vertex/releases/tag/v0.1.0) | ✓ | | First release |

The full list of changes is in the [changelog](CHANGELOG.md).

## Demo

<div align="center">
<img src="docs/demo.gif" alt="Adding a task, ticking every task, and the heart filling up and starting to beat" />
</div>

The same clip in better quality, as a video: [docs/demo.mp4](docs/demo.mp4)

## What it is

Vertex is a small desktop app for Windows and macOS. One half of the window is a plain list. The other half is a dark 3D viewport, laid out like the one in a 3D editor: a grid floor, the two axis lines, and one object drawn as a wireframe with a dot on every vertex.

The object is your progress. It starts empty, colours in from the ground up as you finish tasks, and does something of its own once it is full. A finished list then clears itself and is kept in History, so the page is ready for the next one.

A second workspace, **Ideas**, is for the things you have not started yet. Each idea is drawn as a graph: the idea on the left, its features wired out of it, and features of those features branching further.

It lives in the system tray, or the menu bar on a Mac. Closing the window only hides it, and one key brings it back from anywhere.

<img src="docs/ideas.png" alt="The Ideas workspace: an idea called Pocket roguelike with eight feature nodes wired out of it, three of them built" />

## Features

- **Two workspaces, nothing else.** Tasks for today, Ideas for what you want to build. No projects, no tags, no due dates.
- **Ideas as a graph.** One idea at a time, its features as nodes on wires. Mark a feature as built and its wire starts to flow.
- **Seven objects**, each built from several coloured parts and each with its own action and sound when full.
- **A tour you do, not read.** The first list you see is the tour: each task asks you to try one thing and ticks itself when you have.
- **Shards.** A ticked task breaks into low-poly fragments that scatter and get pulled into the object.
- **Sound, made on the spot.** Adding, ticking, shards landing and the full object all have their own sounds. There are no audio files: everything is synthesised.
- **Smart choice.** A different object every time you open the app or finish a list. Or pick one and keep it.
- **History.** Every finished list is saved with its date and time.
- **Keyboard first.** Add, move through, tick and remove tasks without touching the mouse.
- **Windows and Mac.** The same app on both, and the Mac build is universal: one file for Apple Silicon and Intel.
- **Always there.** Runs in the tray, shows and hides with `F8`, and can start when you log in.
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

Each release holds two separate files, one per platform. Version 0.2.0 is the first with a Mac file; earlier versions are Windows only.

| Platform | File | Works on |
| --- | --- | --- |
| **Windows** | [Vertex_0.2.0_x64-setup.exe](https://github.com/SatyaNagu/Vertex/releases/download/v0.2.0/Vertex_0.2.0_x64-setup.exe) | Windows 10 and 11, 64-bit |
| **macOS** | [Vertex_0.2.0_universal.dmg](https://github.com/SatyaNagu/Vertex/releases/download/v0.2.0/Vertex_0.2.0_universal.dmg) | macOS 12 or newer, Apple Silicon and Intel |

Older versions are on the [Releases](https://github.com/SatyaNagu/Vertex/releases) page. That page also lists `Vertex_universal.app.tar.gz`, a packed copy of the Mac app that the build tool attaches by itself. You do not need it: the `.dmg` is the Mac download.

### Windows

1. Download [Vertex_0.2.0_x64-setup.exe](https://github.com/SatyaNagu/Vertex/releases/download/v0.2.0/Vertex_0.2.0_x64-setup.exe) (about 2 MB).
2. Run it. The installer is not code-signed, so Windows may show a "Windows protected your PC" notice. Choose **More info**, then **Run anyway**.
3. Open Vertex from the Start menu.

Requires Windows 10 or 11, 64-bit. Vertex uses Microsoft's WebView2, which is built into Windows 11 and most up-to-date Windows 10 installs.

### macOS

1. Download [Vertex_0.2.0_universal.dmg](https://github.com/SatyaNagu/Vertex/releases/download/v0.2.0/Vertex_0.2.0_universal.dmg). It works on both Apple Silicon and Intel Macs.
2. Open it and drag **Vertex** into **Applications**.
3. Open Vertex. The app is not notarised by Apple, so the first time macOS will refuse to open it. Go to **System Settings → Privacy & Security**, scroll down, and choose **Open Anyway**.

Requires macOS 12 or newer.

On a Mac the tray icon lives in the menu bar, the tray's login option is called **Open at login**, and `F8` usually needs the `fn` key held unless you have set the function keys to act as standard keys. The Mac build is produced automatically and has not been tested on real hardware by the author, so please [report](https://github.com/SatyaNagu/Vertex/issues) anything that misbehaves.

## User guide

### The tour

The first time Vertex opens, your list is already written. It is the tour. There are no screens to click through: every task on it asks you to try one thing in the app.

- A task with a **dashed ring** ticks itself the moment you have done what it says. Press `F8` twice and the F8 task breaks into shards on its own.
- The next task to try shows a short note underneath, and the control it is about pulses a few times.
- The object fills in as you go, so finishing the tour finishes your first list: the object comes alive and the list clears itself into History.

<img src="docs/tour.png" alt="The tour: a list of tasks with dashed rings, the next one explaining the F8 key, beside a heart that has started to fill" />

You can do the tasks in any order, tick one by hand to skip it, or delete them all. Ideas has a tour of its own: an idea called **Start here** whose features are its own instructions.

To see it again, open the object menu in the top-right corner and choose **Replay the tour**. It goes to the top of your list and leaves your own tasks alone.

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

### Ideas

The **Tasks / Ideas** switch at the top of the window opens the second workspace. So does `Alt` + `2`, and `Alt` + `1` takes you back.

Ideas is for things you want to make and the features you want them to have. An idea is drawn as a graph. The idea is the node on the left, and every feature is a node wired out of it. A feature can have features of its own, so a branch goes as deep as you need. Only one idea is on screen at a time.

| To do this | Do this |
| --- | --- |
| Name the idea | Click its title and type |
| Add a feature | Point at the idea and click the **+** on its right edge, or press `Tab` in its title |
| Add the next feature | Press `Shift` + `Enter` while typing a feature |
| Branch off a feature | Point at it and click the **+** on its right edge, or press `Tab` while typing it |
| Finish typing | Press `Enter` |
| Mark a feature as built | Click the ring on its left. Click again to undo |
| Delete a feature | Point at its wire and click the scissors. Anything branching from it goes too. **Undo** brings it back |
| Delete the whole idea | Hold the bin button in the top-right corner until it fills, then **Undo** if you change your mind |
| Move around | Drag the background or scroll. The target button beside the bin centres the idea again |

The ring on the idea counts how many features are built. A built feature's wire keeps flowing, so you can see at a glance which branches are done.

**More than one idea.** The pill in the top-left corner shows the current idea. Click it, or press `N`, to see all of them. Type a name in the box at the top of that list and press `Enter` to start a new idea. The arrows beside the pill, or `[` and `]`, step through your ideas.

<img src="docs/ideas-list.png" width="620" alt="The list of ideas open, with a new idea being named at the top" />

Ideas are saved on your computer with everything else. The 3D object is switched off while you are in Ideas, so it costs nothing there.

### A cleaner screen

`Ctrl` + `Shift` + `Space` hides the workspace switch, the object picker, the History button and the row of key hints. Press it again to bring them back. Your choice is remembered.

<img src="docs/clean.png" alt="Vertex with its on-screen controls hidden" />

### The tray

Vertex keeps running when you close its window. Look for the tick icon in the system tray on Windows, or in the menu bar on a Mac.

- **`F8`** shows the window from anywhere, and hides it again when it is in front.
- **Left-click** the tray icon to do the same.
- **Right-click** it for **Show Vertex**, **Start with Windows** (**Open at login** on a Mac) and **Quit Vertex**. Quit is the only thing that actually closes the app.
- On a Mac, clicking the Dock icon also brings the window back.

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
| `Del` | Delete the selected task (`Backspace` on a Mac) |
| `M` | Sound on or off |
| `Ctrl` + `Shift` + `Space` | Hide or show the on-screen controls |
| `F8` | Show or hide the whole app, from anywhere (`fn` + `F8` on most Macs) |
| `Esc` | Close a menu or panel, or leave the new-task box |
| `Alt` + `1`, `Alt` + `2` | Switch to Tasks or Ideas |

In Ideas:

| Key | What it does |
| --- | --- |
| `Enter` | Finish typing |
| `Shift` + `Enter` | Add the next feature |
| `Tab` | Branch off the feature you are typing |
| `Backspace` on an empty feature | Remove it |
| `N` | Open the list of ideas and name a new one |
| `[` `]` | Previous or next idea |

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
- **The idea graph is laid out, not placed.** Features are stored as a flat list where each one names its parent. A tidy-tree pass measures every node and gives it a position, and the wires are SVG curves drawn between them, so the graph rearranges itself as you type.
- **Storage is local.** The list, your ideas, settings and History are saved in the app's own local storage on your machine.
- **The shell is small.** The Rust side creates the tray icon and menu, hides the window instead of closing it, keeps the app to a single running copy, and registers `F8`.
- **One codebase, two platforms.** Windows and Mac share everything. The few differences, such as the Dock icon bringing the window back and the names in the tray menu, are a handful of lines each.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer and [Rust](https://rustup.rs) (stable), plus one thing per platform:

- **Windows:** the Visual Studio C++ build tools.
- **Mac:** the Xcode Command Line Tools, installed with `xcode-select --install`. The full Xcode app is not needed.

You only need a Mac if you want to build the Mac app on your own machine. The published Mac download is built by GitHub, so releasing for Mac needs no Mac and no Xcode of your own.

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

On Windows the installer is written to `src-tauri/target/release/bundle/nsis/`.

On a Mac, build the universal app the way the release does:

```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run tauri build -- --target universal-apple-darwin --bundles app,dmg
```

The disk image is written to `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`.

### Publishing a release

Releases build themselves. Push a version tag and GitHub builds the Windows installer and the Mac disk image from source and attaches them to a new release:

```bash
git tag v0.3.0
git push origin v0.3.0
```

Bump the version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` first, so the installers carry the same number, and update the two download links near the top of this page.

Each release gets two files: a Windows installer and a Mac disk image. If one platform fails to build, open the **Actions** tab, choose **Release**, then **Run workflow**, and enter the tag. The missing file is added to the same release.

Two things keep a release from breaking:

- **Build check.** Every push that touches the app is test-built for Windows and Mac, without publishing anything. Tag a version only once that check is green.
- **Intel Mac machines.** The Mac build runs on GitHub's Intel Mac machines. Its Apple Silicon ones are often all taken, and a job that never gets one is cancelled. The app that comes out is universal either way.

## Project layout

```text
src/
  App.tsx                 the window: the task list, the workspace switch, keys, finish flow
  components/
    Board.tsx             the Ideas workspace: the node graph, wires, idea picker
    Viewport.tsx          the 3D scene: camera, floor, fill, burst, dust
    TaskRow.tsx           one task: tick, rename, drag, delete
    ObjectMenu.tsx        the object picker, Smart choice, Smart hide, Replay the tour
    HistoryPanel.tsx      finished lists
    Toast.tsx             messages with Undo
  three/
    fillable.ts           wireframe meshes that colour in from the ground up
    objects.ts            the seven objects and what each does when full
  lib/
    store.ts              tasks, ideas, settings, History, saving
    tour.ts               the tour: its tasks, their notes, and the Start here idea
    env.ts                whether this is the desktop app, and whether it is a Mac
    sound.ts              every sound, synthesised
    shards.ts             the fragments that fly into the object
src-tauri/
  src/lib.rs              tray, hide-on-close, single instance, F8, autostart
  tauri.conf.json         window and bundle settings
  icons/                  the app icon in every size
docs/                     pictures and the demo used on this page
.github/workflows/
  build.yml               test-builds Windows and Mac on every push to main
  release.yml             builds both downloads and publishes them when a version tag is pushed
```

## Credits

Designed and built by [**SatyaNagu**](https://github.com/SatyaNagu).

## Licence

Released under the [MIT Licence](LICENSE). You are free to use, change and share it, as long as the copyright notice stays with it.
