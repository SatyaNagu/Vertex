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

**Version 1.3 is out.** An empty list now shows Vertex at work instead of an empty screen, and the app asks less of a slower computer.

[**Download for Windows**](https://github.com/SatyaNagu/Vertex/releases/download/v1.3.0/Vertex_1.3.0_x64_en-US.msi) · [**Download for Mac**](https://github.com/SatyaNagu/Vertex/releases/download/v1.3.0/Vertex_1.3.0_universal.dmg) · [Watch the demo](docs/demo.mp4) · [User guide](#user-guide) · [Changelog](CHANGELOG.md)

<img src="docs/hero.png" alt="Vertex: a task list, with bars beside each task showing how much it matters, next to a wireframe heart that is half filled in" />

</div>

## What's new

**Version 1.3.0** gives the empty screen something to show, and runs lighter on slower computers.

- **An empty list is no longer an empty screen.** With nothing on the list, a stand-in list arrives, gets finished one task at a time, and fills the object. Every run builds a different object. Type one letter and it is gone: the screen is yours.
- **Lighter on slower computers.** Vertex watches how long its own frames take and asks for less by itself when the computer cannot keep up. On a computer with no working graphics card the object rests until something happens to it.
- **Typing stays quick on a long list.** The list is no longer drawn again for every letter.
- **An update says so once.** After an update, a small note by the version says what is new. Click it and it does not come back.
- **"Move finished to History" is gone.** Finished tasks still go to History when the whole list is done, and at the start of a new day.

| Version | Windows | Mac | What it brought |
| --- | :---: | :---: | --- |
| [1.3.0](https://github.com/SatyaNagu/Vertex/releases/tag/v1.3.0) | ✓ | ✓ | An empty screen that shows the app at work, a lighter app on slower computers, and a one-time note after an update |
| [1.2.0](https://github.com/SatyaNagu/Vertex/releases/tag/v1.2.0) | ✓ | ✓ | Importance for tasks, a task list and a final feature for every idea, Finished ideas, and lists kept in a file with daily backups |
| [1.0.0](https://github.com/SatyaNagu/Vertex/releases/tag/v1.0.0) | ✓ | ✓ | A new Windows installer (`.msi`), without the helper file that antivirus programs were flagging |
| [0.2.0](https://github.com/SatyaNagu/Vertex/releases/tag/v0.2.0) | ✓ | ✓ | The Mac version and Ideas |
| [0.1.2](https://github.com/SatyaNagu/Vertex/releases/tag/v0.1.2) | ✓ | | Mac support in the code, and a build check for both platforms on every change |
| [0.1.1](https://github.com/SatyaNagu/Vertex/releases/tag/v0.1.1) | ✓ | | Smart hide, no CPU use while hidden, a bigger window |
| [0.1.0](https://github.com/SatyaNagu/Vertex/releases/tag/v0.1.0) | ✓ | | First release |

Versions 1.1.0 and 1.1.1 were not published as downloads. Everything they changed is part of 1.2.0. The full list of changes is in the [changelog](CHANGELOG.md).

## Demo

<div align="center">
<img src="docs/demo.gif" alt="Adding a task, ticking every task, and the heart filling up and starting to beat" />
</div>

The same clip in better quality, as a video: [docs/demo.mp4](docs/demo.mp4). The clip was recorded on an earlier version, so the task rows in it do not show the importance bars yet.

## What it is

Vertex is a small desktop app for Windows and macOS. One half of the window is a plain list. The other half is a dark 3D viewport, laid out like the one in a 3D editor: a grid floor, the two axis lines, and one object drawn as a wireframe with a dot on every vertex.

The object is your progress. It starts empty, colours in from the ground up as you finish tasks, and does something of its own once it is full. A finished list then clears itself and is kept in History, so the page is ready for the next one.

A second workspace, **Ideas**, is for the things you want to build. Each idea is drawn as a graph: the idea on the left, its features wired out of it, features of those features branching further, and one final feature on the right where every branch meets. Each idea also has a task list of its own.

It lives in the system tray, or the menu bar on a Mac. Closing the window only hides it, and one key brings it back from anywhere.

<img src="docs/ideas.png" alt="The Ideas workspace: an idea called Pocket roguelike with eight feature nodes wired out of it, three of them built, and every branch wired into a final feature on the right" />

## Features

- **Two workspaces, nothing else.** Tasks for today, Ideas for what you want to build. No projects, no tags, no due dates.
- **Importance in one click.** Three bars on every task: Important, Urgent, Critical. Heavier tasks go to the top and count for more of the object.
- **Ideas as a graph.** One idea at a time, its features as nodes on wires. Mark a feature as built and the wires leading to it start to flow.
- **A task list for every idea.** The things an idea needs that are not features, kept with the idea and out of your daily list.
- **A final feature.** Every branch of an idea runs into it. It lights up when the idea is ready to be finished, and until then it tells you what is still missing.
- **Seven objects**, each built from several coloured parts and each with its own action and sound when full.
- **Shards.** A ticked task breaks into low-poly fragments that scatter and get pulled into the object.
- **Sound, made on the spot.** Adding, ticking, shards landing and the full object all have their own sounds. There are no audio files: everything is synthesised.
- **Smart choice.** A different object every time you open the app or finish a list. Or pick one and keep it.
- **History.** Every finished list is saved with its date and time, and finished ideas are kept and can be reopened.
- **Keyboard first.** Add, move through, tick and remove tasks without touching the mouse.
- **Windows and Mac.** The same app on both, and the Mac build is universal: one file for Apple Silicon and Intel.
- **Always there.** Runs in the tray, shows and hides with `F8`, and starts when you log in unless you untick that on the tray icon.
- **Smart hide.** Goes back to the tray by itself when you minimise it or switch to another window.
- **Light in the background.** While hidden, the 3D scene is shut down completely and the app uses no CPU.
- **Private, and backed up.** Everything is stored in one file on your computer, with a backup for each of the last fourteen days. Nothing is sent anywhere.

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

Each release holds two separate files, one per platform. Version 0.2.0 was the first with a Mac file; earlier versions are Windows only.

| Platform | File | Works on |
| --- | --- | --- |
| **Windows** | [Vertex_1.3.0_x64_en-US.msi](https://github.com/SatyaNagu/Vertex/releases/download/v1.3.0/Vertex_1.3.0_x64_en-US.msi) | Windows 10 and 11, 64-bit |
| **macOS** | [Vertex_1.3.0_universal.dmg](https://github.com/SatyaNagu/Vertex/releases/download/v1.3.0/Vertex_1.3.0_universal.dmg) | macOS 12 or newer, Apple Silicon and Intel |

Older versions are on the [Releases](https://github.com/SatyaNagu/Vertex/releases) page.

### Windows

1. Download [Vertex_1.3.0_x64_en-US.msi](https://github.com/SatyaNagu/Vertex/releases/download/v1.3.0/Vertex_1.3.0_x64_en-US.msi) (about 5 MB).
2. Run it. The installer is not code-signed, so Windows may show a "Windows protected your PC" notice. Choose **More info**, then **Run anyway**.
3. Windows asks for permission to install, because Vertex is installed for everyone who uses the computer. Choose **Yes**.
4. Open Vertex from the Start menu or the desktop shortcut.

**Coming from 1.0.0 or later?** Run the new installer over it. It closes Vertex first if it is running, and your tasks, ideas and History carry over.

**Coming from 0.2.0 or earlier?** Those versions used a different installer, so remove the old one first: **Settings → Apps → Installed apps → Vertex → Uninstall**. Leave **Delete the application data** unticked and your tasks, ideas and History carry over. Then check that **Start with Windows** is still ticked on the tray icon, if you use it.

**Why the installer changed.** Up to 0.2.0 the Windows download was an `.exe` installer. The tool that builds it packs in a small helper file of its own, and in late 2026 several antivirus programs began flagging that file in every app built this way. It was never part of Vertex's own code, but a download that sets off a virus warning is not acceptable, so from 1.0.0 the Windows download is an `.msi`, which does not contain that file.

Requires Windows 10 or 11, 64-bit. Vertex uses Microsoft's WebView2, which is built into Windows 11 and most up-to-date Windows 10 installs.

### macOS

1. Download [Vertex_1.3.0_universal.dmg](https://github.com/SatyaNagu/Vertex/releases/download/v1.3.0/Vertex_1.3.0_universal.dmg). It works on both Apple Silicon and Intel Macs.
2. Open it and drag **Vertex** into **Applications**.
3. Open Vertex. The app is not notarised by Apple, so the first time macOS will refuse to open it. Go to **System Settings → Privacy & Security**, scroll down, and choose **Open Anyway**.

Requires macOS 12 or newer.

On a Mac the tray icon lives in the menu bar, the tray's login option is called **Open at login**, and `F8` usually needs the `fn` key held unless you have set the function keys to act as standard keys. The Mac build is produced automatically and has not been tested on real hardware by the author, so please [report](https://github.com/SatyaNagu/Vertex/issues) anything that misbehaves.

## User guide

### The list

| To do this | Do this |
| --- | --- |
| Add a task | Type in **Add a task** and press `Enter` |
| Say how much a task matters | Click one of the three bars on its right: the first for Important, the second for Urgent, the third for Critical. Click the lit bar to go back to normal |
| Set it while adding | Click the bars in the **Add a task** box, or type `!`, `!!` or `!!!` at the start or end of the task |
| Finish a task | Click the ring beside it |
| Undo finishing | Click the ring again |
| Rename a task | Click its text, edit, press `Enter` |
| Reorder tasks | Hover a task and drag the grip on its right |
| Delete a task | Hover it and click the ×, then **Undo** if you change your mind |

When every task is ticked, the object performs for ten seconds. Then the list clears itself and is saved to History. A message with **Undo** brings it back. If you start typing a new task straight away, the old list is saved and cleared at once.

Tasks you finished on an earlier day also move to History on their own. Unfinished tasks always stay.

**Importance.** A task that matters more sits higher in the list, and an arc around its ring shows its level. It also counts for more: finishing a Critical task fills four times as much of the object as a normal one, an Urgent task three times, an Important task twice.

### The object

- **Choose it.** The button in the top-right corner shows the current object. Click it to pick another.
- **Smart choice.** Tick this in the same menu and Vertex shows a different object each time you open it and each time you finish a list.
- **Turn it.** Drag the object to spin it. It drifts back into its slow turn when you let go.

<img src="docs/picker.png" alt="The object picker open, listing the seven objects with the Smart choice tick box under them" />

### History

The clock button beside the object picker opens History: every finished list, newest first, with the date and time. **Delete history** clears it for good.

<img src="docs/history.png" alt="The History panel listing finished lists by date" />

### Ideas

The **Tasks / Ideas** switch at the top of the window opens the second workspace. So does `Alt` + `2`, and `Alt` + `1` takes you back.

Ideas is for things you want to make. Each idea has two sides, and the switch in the top-right corner (or `T`) goes between them:

- **Map.** The idea drawn as a graph. The idea is the node on the left, and every feature is a node wired out of it. A feature can have features of its own, so a branch goes as deep as you need.
- **Idea tasks.** A task list that belongs to this idea alone.

Only one idea is on screen at a time.

#### The map

| To do this | Do this |
| --- | --- |
| Name the idea | Click its title and type |
| Add a feature | Pull a wire out of the dot on the idea's right edge and let go. A plain click on the dot works too |
| Branch off a feature | Pull a wire out of the dot on that feature's right edge, or click it |
| Add a feature in between | Point at a wire and click the **+** on it. Nothing is removed: the new feature goes between the two |
| Mark a feature as built | Click the ring on its left. Click again to undo |
| Delete a feature | Point at it and click the bin on its top edge, or point at its wire and click the scissors. Anything branching from it goes too. **Undo** brings it back |
| More choices | Right-click a feature or the idea. Four choices open around the pointer, one in each direction |
| Move around | Drag the background or scroll. The target button in the top-right corner centres the idea again |
| Delete the whole idea | Hold the bin button in the top-right corner until it fills, then **Undo** if you change your mind |

Where you let go of a wire decides the new feature's place among the others, and a marker shows where it will land while you drag.

Marking a feature as built also marks the features on the way to it, so the flow always runs unbroken from the idea to what is done. Un-marking one un-marks what branches from it. The ring on the idea counts how many features are built.

A wide idea is drawn smaller so the whole of it stays in view, and the map moves by itself to keep the feature you are working on visible.

#### The final feature

Once an idea has a feature, a flag appears to the right of the map with a thread running to it from the end of every branch. Click it and it becomes the **final feature**: the one thing all the branches add up to. Give it a name. The bin on its top edge removes it again.

The wires into the final feature take new features too: point at one and click the **+**.

#### Idea tasks

<img src="docs/idea-tasks.png" alt="The Idea tasks page for Pocket roguelike: a box to add a task, three tasks to do with importance bars, two done, and a ring counting two of five" />

**Idea tasks** is for everything an idea needs that is not a feature: record the trailer, ask friends to test, write the store page. It works like the main list. Type in the box at the top and press `Enter`, click a ring to finish a task, click the bars to say how much it matters, click a task's text to rename it. The panel on the right counts what is done.

These tasks stay with the idea. They never show up on the main Tasks screen.

#### Finishing an idea

An idea is complete when every feature is built **and** every task on its list is done. The final feature then lights up and offers **Finish the idea**. The same button appears on the Idea tasks page.

If the map is fully built but tasks are still open, the final feature says so instead: it shows the tasks as a row of pips, how many are left, and one click takes you to them.

<img src="docs/ideas-finish.png" alt="An idea with all eight features built: the final feature shows a strip reading 3 tasks left, with an arrow to the tasks" />

An idea without a final feature shows the same on the idea's own node. An idea with no tasks is complete as soon as its features are built.

A finished idea leaves the map and is kept in **Finished ideas**, behind the clock button in the top-right corner. **Reopen** puts it back as it was.

#### More than one idea

The pill in the top-left corner shows the current idea. Click it, or press `N`, to see all of them. Type a name in the box at the top of that list and press `Enter` to start a new idea. The arrows beside the pill, or `[` and `]`, step through your ideas.

<img src="docs/ideas-list.png" width="620" alt="The list of ideas open, with a new idea being named at the top" />

Ideas are saved on your computer with everything else. The 3D object is switched off while you are in Ideas, so it costs nothing there.

### A cleaner screen

`Ctrl` + `Shift` + `Space` hides the workspace switch, the object picker, the History button and the row of key hints. Press it again to bring them back. Your choice is remembered.

Two things stay. The version, in the bottom-right corner. And in Ideas, one round button in the top-right corner that goes between the map and the idea's tasks: the ring around it shows how far along the tasks are, and it carries the number still to do.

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
| `!` | Step the selected task up one level of importance. After Critical it goes back to normal |
| `M` | Sound on or off |
| `Ctrl` + `Shift` + `Space` | Hide or show the on-screen controls |
| `F8` | Show or hide the whole app, from anywhere (`fn` + `F8` on most Macs) |
| `Esc` | Close a menu or panel, or leave the new-task box |
| `Alt` + `1`, `Alt` + `2` | Switch to Tasks or Ideas |

In Ideas, with nothing being typed:

| Key | What it does |
| --- | --- |
| `T` | Switch between the map and the idea's tasks |
| `↑` `↓` `←` `→` | Move between features |
| `Enter` | Type in the selected feature |
| `Shift` + `Enter` | Add a feature below the selected one |
| `Tab` | Branch off the selected feature |
| `Space` | Mark the selected feature as built, or not built |
| `Del` | Delete the selected feature |
| `N` | Open the list of ideas and name a new one |
| `[` `]` | Previous or next idea |

While typing a feature:

| Key | What it does |
| --- | --- |
| `Enter` | Finish typing |
| `Shift` + `Enter` | Add the next feature below |
| `Tab` | Branch off the feature you are typing |
| `Backspace` on an empty feature | Remove it |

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
- **The idea graph is laid out, not placed.** Features are stored as a flat list where each one names its parent. A tidy-tree pass measures every node and gives it a position, and the wires are SVG curves drawn between them, so the graph rearranges itself as you type. A branch that ends early runs along its own row until it is past every other feature before it turns in to the final feature, so a wire never passes behind a node.
- **Storage is one local file.** The list, your ideas, settings and History are written to a single plain file in the app's data folder. Each save writes a new file and swaps it in whole, so it is never half-written. Beside it sits one backup per day for two weeks, and a damaged file falls back to the newest backup.
- **The shell is small.** The Rust side creates the tray icon and menu, hides the window instead of closing it, keeps the app to a single running copy, registers `F8`, and reads and writes the file your lists are kept in.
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

On Windows the installer is written to `src-tauri/target/release/bundle/msi/`.

On a Mac, build the universal app the way the release does:

```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run tauri build -- --target universal-apple-darwin --bundles app,dmg
```

The disk image is written to `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`.

### Publishing a release

Releases build themselves. Push a version tag and GitHub builds the Windows installer and the Mac disk image from source and attaches them to a new release:

```bash
git tag v1.3.0
git push origin v1.3.0
```

Bump the version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` first, so the installers carry the same number, and update the download links on this page.

Each release gets two files: a Windows installer and a Mac disk image. If one platform fails to build, open the **Actions** tab, choose **Release**, then **Run workflow**, and enter the tag. The missing file is added to the same release.

Two things keep a release from breaking:

- **Build check.** Every push that touches the app is test-built for Windows and Mac, without publishing anything. Tag a version only once that check is green.
- **Intel Mac machines.** The Mac build runs on GitHub's Intel Mac machines. Its Apple Silicon ones are often all taken, and a job that never gets one is cancelled. The app that comes out is universal either way.

## Project layout

```text
src/
  App.tsx                 the window: the task list, the workspace switch, keys, finish flow
  components/
    Board.tsx             the Ideas workspace: the node graph, wires, final feature, idea picker
    IdeaTasks.tsx         an idea's own task list
    IdeaHistory.tsx       finished ideas
    RadialMenu.tsx        the right-click menu in Ideas
    Viewport.tsx          the 3D scene: camera, floor, fill, burst, dust
    TaskRow.tsx           one task: tick, rename, importance, drag, delete
    LevelMeter.tsx        the three bars that set how much a task matters
    LevelRing.tsx         the arc around a task's ring that shows it
    ObjectMenu.tsx        the object picker, Smart choice, Smart hide
    HistoryPanel.tsx      finished lists
    GhostList.tsx         the stand-in list an empty screen plays
    VersionMark.tsx       the version in the corner
    UpdateNote.tsx        the one-time note after an update
    Toast.tsx             messages with Undo
  three/
    fillable.ts           wireframe meshes that colour in from the ground up
    objects.ts            the seven objects and what each does when full
  lib/
    store.ts              tasks, ideas, settings, History, saving
    env.ts                whether this is the desktop app, and whether it is a Mac
    sound.ts              every sound, synthesised
    shards.ts             the fragments that fly into the object
    demo.ts               what an empty screen plays, step by step
    pace.ts               asks less of a computer that cannot keep up
    version.ts            the version, and what each one brought
src-tauri/
  src/lib.rs              tray, hide-on-close, single instance, F8, autostart
  src/storage.rs          the file your lists are kept in, and its backups
  wix/close-app.wxs       makes the Windows installer close a running Vertex first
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
