mod storage;

use std::{
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    time::{Duration, Instant},
};

use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutState};

/// Passed by the "Start with Windows" entry, so a login launch stays in the tray.
const HIDDEN_FLAG: &str = "--hidden";

/// Tell the browser engine whether anyone can see the page.
///
/// Hiding a window does not tell the page it is hidden: left alone, it keeps
/// drawing the 3D scene at full speed in the background. Marking it invisible
/// stops that (the page then takes its scene down), and the low memory target
/// lets the engine hand memory back while the app sits in the tray.
#[cfg(windows)]
fn set_asleep(window: &tauri::WebviewWindow, asleep: bool) {
    use webview2_com::Microsoft::Web::WebView2::Win32::{
        ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
    };
    use windows_core::Interface;

    let _ = window.with_webview(move |webview| unsafe {
        let controller = webview.controller();
        let _ = controller.SetIsVisible(!asleep);
        if let Ok(core) = controller.CoreWebView2() {
            if let Ok(core) = core.cast::<ICoreWebView2_19>() {
                let _ = core.SetMemoryUsageTargetLevel(if asleep {
                    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
                } else {
                    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
                });
            }
        }
    });
}

#[cfg(not(windows))]
fn set_asleep(_window: &tauri::WebviewWindow, _asleep: bool) {}

fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        set_asleep(&window, false);
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn hide(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
        set_asleep(&window, true);
    }
}

/// When the window last hid itself because it was minimised or lost focus.
struct AutoHidden(Mutex<Option<Instant>>);

/// When the window last gained focus, while it still has it.
struct FocusedSince(Mutex<Option<Instant>>);

/// The Smart hide setting. The page owns it and tells us whenever it changes.
struct SmartHide(AtomicBool);

#[tauri::command]
fn set_smart_hide(state: tauri::State<SmartHide>, enabled: bool) {
    state.0.store(enabled, Ordering::Relaxed);
}

/// The keys that show and hide the window from anywhere, while this app holds
/// them. Nothing while new keys are being chosen, or when another program has them.
struct Hotkey(Mutex<Option<Shortcut>>);

/// The page chose the keys, or, with an empty text, wants them let go while new
/// ones are chosen. Fails when the keys cannot be read or another program
/// already has them; nothing is held then.
#[tauri::command]
fn set_hotkey(
    app: AppHandle,
    held: tauri::State<Hotkey>,
    keys: String,
    label: String,
) -> Result<(), String> {
    let wanted = if keys.is_empty() {
        None
    } else {
        Some(keys.parse::<Shortcut>().map_err(|error| error.to_string())?)
    };
    let mut held = held.0.lock().map_err(|error| error.to_string())?;
    if *held != wanted {
        let shortcuts = app.global_shortcut();
        if let Some(old) = held.take() {
            let _ = shortcuts.unregister(old);
        }
        if let Some(new) = wanted {
            shortcuts.register(new).map_err(|error| error.to_string())?;
            *held = Some(new);
        }
    }
    // The tray icon says which keys bring the window up.
    if let Some(tray) = app.tray_by_id("main") {
        let tip = if label.is_empty() {
            "Vertex".to_string()
        } else {
            format!("Vertex  ({label})")
        };
        let _ = tray.set_tooltip(Some(tip));
    }
    Ok(())
}

/// The show/hide keys out of the saved file, which the page writes as one line
/// of JSON. Only this one value is needed here, before the page has loaded.
fn saved_hotkey(saved: &str) -> Option<String> {
    const KEY: &str = "\"hotkey\":\"";
    let start = saved.find(KEY)? + KEY.len();
    let end = saved[start..].find('"')?;
    Some(saved[start..start + end].to_string())
}

/// The window was minimised, or another window came in front of it: send it to
/// the tray, exactly as F8 would.
fn auto_hide(app: &AppHandle) {
    // With Smart hide off, the window behaves like any other: it stays where you put it.
    if !app.state::<SmartHide>().0.load(Ordering::Relaxed) {
        return;
    }
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    if !window.is_visible().unwrap_or(false) {
        return;
    }
    hide(app);
    if let Ok(mut at) = app.state::<AutoHidden>().0.lock() {
        *at = Some(Instant::now());
    }
}

/// The hotkey and a left click on the tray icon: hide the window if it is in
/// front, otherwise bring it up.
fn toggle(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let in_front = window.is_visible().unwrap_or(false)
        && window.is_focused().unwrap_or(false)
        && !window.is_minimized().unwrap_or(false);
    if in_front {
        hide(app);
        return;
    }
    // Clicking the tray icon takes focus away first, which already hid the
    // window. That same click must not bring it straight back.
    let just_hidden = app
        .state::<AutoHidden>()
        .0
        .lock()
        .ok()
        .and_then(|at| *at)
        .is_some_and(|at| at.elapsed() < Duration::from_millis(400));
    if !just_hidden {
        show(app);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Starting the app a second time just brings the running one forward. A test
    // run, pointed at its own data folder, is allowed to run beside the real app.
    let mut builder = tauri::Builder::default();
    if !storage::is_test_run() {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show(app)));
    }

    builder
        .manage(AutoHidden(Mutex::new(None)))
        .manage(FocusedSince(Mutex::new(None)))
        .manage(SmartHide(AtomicBool::new(true)))
        .manage(Hotkey(Mutex::new(None)))
        .manage(storage::SaveLock::default())
        .invoke_handler(tauri::generate_handler![
            set_smart_hide,
            set_hotkey,
            storage::load_state,
            storage::save_state
        ])
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![HIDDEN_FLAG]),
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                // Only one set of keys is ever held: the ones that show and hide the window.
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        toggle(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            // The keys the user chose show and hide the window from anywhere; F8
            // until they choose. If another program already owns them, keep
            // running without: the page shows that, and offers to pick others.
            let hotkey = storage::load_state(app.handle().clone())
                .and_then(|saved| saved_hotkey(&saved))
                .and_then(|keys| keys.parse::<Shortcut>().ok())
                .unwrap_or_else(|| Shortcut::new(None, Code::F8));
            match app.global_shortcut().register(hotkey) {
                Ok(()) => {
                    if let Ok(mut held) = app.state::<Hotkey>().0.lock() {
                        *held = Some(hotkey);
                    }
                }
                Err(error) => eprintln!("could not register the show/hide hotkey: {error}"),
            }

            // Vertex is a tray app: one that is not running is one that gets
            // forgotten. So the first time it runs on a computer it sets itself to
            // start at login. After that, only the tray's tick box changes it, and a
            // "no" is remembered.
            #[cfg(not(debug_assertions))]
            if !storage::is_test_run() {
                if let Ok(dir) = storage::data_dir(app.handle()) {
                    let asked = dir.join("start-at-login-set");
                    if !asked.exists() {
                        let _ = app.autolaunch().enable();
                        let _ = std::fs::write(&asked, "");
                    }
                }
            }

            let open = MenuItem::with_id(app, "open", "Show Vertex", true, None::<&str>)?;
            let autostart = CheckMenuItem::with_id(
                app,
                "autostart",
                if cfg!(target_os = "macos") { "Open at login" } else { "Start with Windows" },
                true,
                app.autolaunch().is_enabled().unwrap_or(false),
                None::<&str>,
            )?;
            let quit = MenuItem::with_id(app, "quit", "Quit Vertex", true, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[&open, &autostart, &PredefinedMenuItem::separator(app)?, &quit],
            )?;

            let autostart_item = autostart.clone();
            TrayIconBuilder::with_id("main")
                .icon(app.default_window_icon().expect("the app has an icon").clone())
                .tooltip("Vertex")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id.as_ref() {
                    "open" => show(app),
                    "autostart" => {
                        let launcher = app.autolaunch();
                        let wanted = autostart_item.is_checked().unwrap_or(false);
                        let result = if wanted { launcher.enable() } else { launcher.disable() };
                        if result.is_err() {
                            // Show what is really set, not what was clicked.
                            let _ = autostart_item.set_checked(launcher.is_enabled().unwrap_or(false));
                        }
                    }
                    // The only way the app actually exits.
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle(tray.app_handle());
                    }
                })
                .build(app)?;

            // The window is created hidden; show it unless Windows started us at login.
            if std::env::args().any(|arg| arg == HIDDEN_FLAG) {
                hide(app.handle());
            } else {
                show(app.handle());
            }
            Ok(())
        })
        .on_window_event(|window, event| match event {
            // Closing the window only hides it: the app keeps running in the tray.
            WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                hide(window.app_handle());
            }
            WindowEvent::Focused(true) => {
                if let Ok(mut since) = window.state::<FocusedSince>().0.lock() {
                    *since = Some(Instant::now());
                }
            }
            // Another window came in front: go back to the tray. Only when this
            // window had really been in use; a flicker of focus while it is
            // being opened must not hide it again.
            WindowEvent::Focused(false) => {
                let was_in_use = window
                    .state::<FocusedSince>()
                    .0
                    .lock()
                    .ok()
                    .and_then(|mut since| since.take())
                    .is_some_and(|since| since.elapsed() >= Duration::from_millis(300));
                if was_in_use || window.is_minimized().unwrap_or(false) {
                    auto_hide(window.app_handle());
                }
            }
            // Minimised: the tray is where it belongs, not the taskbar. Windows
            // reports a minimise as a move (and sometimes a resize).
            WindowEvent::Moved(_) | WindowEvent::Resized(_)
                if window.is_minimized().unwrap_or(false) =>
            {
                auto_hide(window.app_handle());
            }
            _ => {}
        })
        .build(tauri::generate_context!())
        .expect("error while starting Vertex")
        .run(|_app, _event| {
            // On a Mac, clicking the Dock icon should bring the window back.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                show(_app);
            }
        });
}
