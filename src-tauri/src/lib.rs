use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutState};

/// Passed by the "Start with Windows" entry, so a login launch stays in the tray.
const HIDDEN_FLAG: &str = "--hidden";

fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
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
        let _ = window.hide();
    } else {
        show(app);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // F8 on its own shows and hides the window from anywhere.
    let hotkey = Shortcut::new(None, Code::F8);

    tauri::Builder::default()
        // Starting the app a second time just brings the running one forward.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show(app)))
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![HIDDEN_FLAG]),
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, shortcut, event| {
                    if shortcut == &hotkey && event.state() == ShortcutState::Pressed {
                        toggle(app);
                    }
                })
                .build(),
        )
        .setup(move |app| {
            // If another program already owns the hotkey, keep running without it.
            if let Err(error) = app.global_shortcut().register(hotkey) {
                eprintln!("could not register the show/hide hotkey: {error}");
            }

            let open = MenuItem::with_id(app, "open", "Show Vertex", true, None::<&str>)?;
            let autostart = CheckMenuItem::with_id(
                app,
                "autostart",
                "Start with Windows",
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
                .tooltip("Vertex  (F8)")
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
            if !std::env::args().any(|arg| arg == HIDDEN_FLAG) {
                show(app.handle());
            }
            Ok(())
        })
        // Closing the window only hides it: the app keeps running in the tray.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Vertex");
}
