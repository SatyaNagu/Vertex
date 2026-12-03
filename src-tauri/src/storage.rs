//! Where your lists and ideas are kept: one plain file, written safely, with
//! backups beside it.
//!
//! The page also keeps a copy in the browser engine's own storage, but that
//! storage belongs to the engine: it can be reset, and nothing can be recovered
//! from it by hand. This file is the copy that counts.

use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use tauri::{AppHandle, Manager};

const FILE: &str = "vertex.json";
const BACKUPS: &str = "backups";
/// One backup per day is kept for this many days.
const KEEP_DAILY: usize = 14;
/// Today's backup is brought up to date at most this often while you work.
const REFRESH_AFTER: Duration = Duration::from_secs(120);
/// Copies kept from just before a save that threw most of the data away.
const KEEP_BEFORE_LOSS: usize = 10;

/// Saves arrive from several threads; they must not write the file at once.
#[derive(Default)]
pub struct SaveLock(Mutex<()>);

/// The folder the file lives in. `VERTEX_DATA_DIR` points it somewhere else,
/// which is how the app is tested without touching anyone's real data.
pub fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = match std::env::var_os("VERTEX_DATA_DIR") {
        Some(dir) => PathBuf::from(dir),
        None => app.path().app_data_dir().map_err(|e| e.to_string())?,
    };
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// Whether the folder was pointed somewhere else for a test.
pub fn is_test_run() -> bool {
    std::env::var_os("VERTEX_DATA_DIR").is_some()
}

/// A cheap check that some text is a saved state and not a torn or empty file.
fn looks_saved(text: &str) -> bool {
    let text = text.trim();
    text.starts_with('{') && text.ends_with('}') && text.contains("\"tasks\"")
}

/// Today's date as year, month, day (UTC), worked out without a date library.
fn today() -> (i64, i64, i64) {
    let days = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| (d.as_secs() / 86_400) as i64)
        .unwrap_or(0);
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + era * 400 + i64::from(month <= 2);
    (year, month, day)
}

/// The backups whose names start with `prefix`, newest first.
fn backups(dir: &Path, prefix: &str) -> Vec<PathBuf> {
    let mut found: Vec<PathBuf> = fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with(prefix) && name.ends_with(".json"))
        })
        .collect();
    // The names end in a date or a time, so sorting by name sorts by age.
    found.sort();
    found.reverse();
    found
}

fn keep_newest(dir: &Path, prefix: &str, keep: usize) {
    for old in backups(dir, prefix).into_iter().skip(keep) {
        let _ = fs::remove_file(old);
    }
}

/// Read the saved state: the file, or the best copy there is if the file is unusable.
#[tauri::command]
pub fn load_state(app: AppHandle) -> Option<String> {
    let dir = data_dir(&app).ok()?;
    let read = |path: PathBuf| fs::read_to_string(path).ok().filter(|text| looks_saved(text));
    read(dir.join(FILE))
        // A save that was written out in full but never swapped in is the newest state there is.
        .or_else(|| read(dir.join(format!("{FILE}.new"))))
        .or_else(|| {
            backups(&dir.join(BACKUPS), "vertex-")
                .into_iter()
                .find_map(read)
        })
}

/// Write the saved state.
///
/// The new text goes to a second file first and is then swapped in, so the
/// real file is always either the old state or the new one, never half of
/// each, even if the app is ended in the middle.
#[tauri::command]
pub fn save_state(app: AppHandle, lock: tauri::State<SaveLock>, json: String) -> Result<(), String> {
    if !looks_saved(&json) {
        return Err("that is not a saved state".into());
    }
    let _one_at_a_time = lock.0.lock().map_err(|e| e.to_string())?;
    let dir = data_dir(&app)?;
    let file = dir.join(FILE);

    let old = fs::read(&file).unwrap_or_default();
    if old == json.as_bytes() {
        return Ok(()); // nothing changed
    }

    let folder = dir.join(BACKUPS);
    let _ = fs::create_dir_all(&folder);

    // A save that is much smaller than what it replaces is what a wipe looks
    // like. It may be meant, so it goes ahead, but the old state is kept first.
    let big_loss = |before: usize| before > 600 && json.len() * 2 < before;
    if big_loss(old.len()) {
        let secs = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        if fs::write(folder.join(format!("before-loss-{secs:011}.json")), &old).is_ok() {
            keep_newest(&folder, "before-loss-", KEEP_BEFORE_LOSS);
        }
    }

    // One backup per day, holding the day's latest state. While you work it is
    // brought up to date every couple of minutes, and at once when a lot has
    // been added. It is never replaced by a state that has lost most of its
    // content, so a wipe cannot reach it.
    let (y, m, d) = today();
    let daily = folder.join(format!("vertex-{y:04}-{m:02}-{d:02}.json"));
    let refresh = match fs::metadata(&daily) {
        Err(_) => true,
        Ok(meta) => {
            let size = meta.len() as usize;
            let stale = meta
                .modified()
                .ok()
                .and_then(|at| at.elapsed().ok())
                .is_none_or(|age| age >= REFRESH_AFTER);
            !big_loss(size) && (stale || json.len() * 4 > size * 5)
        }
    };
    if refresh && fs::write(&daily, json.as_bytes()).is_ok() {
        keep_newest(&folder, "vertex-", KEEP_DAILY);
    }

    let fresh = dir.join(format!("{FILE}.new"));
    let written = (|| -> std::io::Result<()> {
        let mut out = fs::File::create(&fresh)?;
        out.write_all(json.as_bytes())?;
        out.sync_all()?;
        fs::rename(&fresh, &file)
    })();
    written.map_err(|e| e.to_string())
}
