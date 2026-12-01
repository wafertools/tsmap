// The reports folder: where a report opened from tsmap is written before the browser shows it, and where saving one
// starts. `Documents/tsmap` unless the user chooses another (**Preferences → Reports folder…**).
//
// Two rules. A report never replaces an earlier one: the name is the report's own title with the date and time, and a
// number is added if that is taken. And nothing is written anywhere but the folder in force: when it cannot be
// written — a drive that is not there, no permission, Windows Controlled folder access — the error names it, so the
// user can choose another. Only the default folder is created on demand; a chosen folder that has gone is not
// recreated, because an empty folder made where a drive used to be mounted would hide the report from its owner.
//
// The choice is kept in the app data directory rather than localStorage, as `last_dir.rs` keeps its folders: the
// desktop pickers and writers are native.

use std::fs::OpenOptions;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};

use serde::Serialize;
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;

const STATE_FILE: &str = "reports_dir";
const DEFAULT_SUBFOLDER: &str = "tsmap";
const FALLBACK_TITLE: &str = "tsmap report";
/// Characters of the title kept in a file name, well inside every file system's limit once the date is added.
const MAX_TITLE: usize = 80;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ReportsDir {
    pub path: String,
    pub is_default: bool,
}

/// The default: `tsmap` inside the Documents folder, or inside the home folder on a system with no Documents folder.
fn default_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .document_dir()
        .or_else(|_| app.path().home_dir())
        .map(|d| d.join(DEFAULT_SUBFOLDER))
        .map_err(|e| format!("No Documents or home folder was found: {e}"))
}

fn state_file(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|d| d.join(STATE_FILE))
        .map_err(|e| format!("tsmap has no settings folder: {e}"))
}

fn read_choice(file: &Path) -> Option<PathBuf> {
    let text = std::fs::read_to_string(file).ok()?;
    let text = text.trim_end_matches(['\r', '\n']);
    (!text.is_empty()).then(|| PathBuf::from(text))
}

/// Records `choice`, or forgets the recorded one.
fn write_choice(file: &Path, choice: Option<&Path>) -> Result<(), String> {
    let result = match choice {
        Some(dir) => file
            .parent()
            .map_or(Ok(()), std::fs::create_dir_all)
            .and_then(|()| std::fs::write(file, dir.to_string_lossy().as_bytes())),
        None => match std::fs::remove_file(file) {
            Err(e) if e.kind() != ErrorKind::NotFound => Err(e),
            _ => Ok(()),
        },
    };
    result.map_err(|e| format!("The reports folder could not be remembered: {e}"))
}

/// The folder in force, and whether it is the default.
fn current_dir(app: &AppHandle) -> Result<(PathBuf, bool), String> {
    match read_choice(&state_file(app)?) {
        Some(chosen) => Ok((chosen, false)),
        None => Ok((default_dir(app)?, true)),
    }
}

/// Makes the folder in force ready to write into: creates the default one, and checks a chosen one is there.
fn ready(dir: &Path, is_default: bool) -> Result<(), String> {
    if is_default {
        return std::fs::create_dir_all(dir).map_err(|e| format!("{} could not be created: {e}", dir.display()));
    }
    if dir.is_dir() {
        Ok(())
    } else {
        Err(format!("{} is not there", dir.display()))
    }
}

/// `title` as part of a file name on any of the three systems.
fn clean_title(title: &str) -> String {
    let replaced: String = title
        .chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '-',
            c if c.is_control() => ' ',
            c => c,
        })
        .collect();
    let spaced = replaced.split_whitespace().collect::<Vec<_>>().join(" ");
    let short: String = spaced.chars().take(MAX_TITLE).collect();
    // A leading dot hides the file; Windows refuses a trailing dot or space.
    let trimmed = short.trim_matches(['.', ' ', '-']);
    if trimmed.is_empty() { FALLBACK_TITLE.to_string() } else { trimmed.to_string() }
}

/// The text of the document's `<title>`, with the entities an HTML escaper writes turned back.
fn title_of(html: &str) -> Option<String> {
    let start = html.find("<title>")? + "<title>".len();
    let end = start + html[start..].find("</title>")?;
    Some(
        html[start..end]
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replace("&amp;", "&"),
    )
}

/// Writes `html` into `dir` under a name no file there has: `<title> <stamp>.html`, then `… (2).html` and so on.
fn write_new(dir: &Path, html: &str, stamp: &str) -> std::io::Result<PathBuf> {
    let title = clean_title(&title_of(html).unwrap_or_default());
    // The stamp comes from the frontend (the standard library has no local time); keep only what a date uses.
    let stamp: String = stamp.chars().filter(|c| c.is_ascii_digit() || matches!(c, '-' | ' ')).take(32).collect();
    let base = format!("{title} {stamp}");
    let base = base.trim_end();
    for n in 1..1000u32 {
        let name = if n == 1 { format!("{base}.html") } else { format!("{base} ({n}).html") };
        let path = dir.join(name);
        match OpenOptions::new().write(true).create_new(true).open(&path) {
            Ok(mut file) => {
                if let Err(e) = file.write_all(html.as_bytes()) {
                    drop(file);
                    let _ = std::fs::remove_file(&path);
                    return Err(e);
                }
                return Ok(path);
            }
            Err(e) if e.kind() == ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e),
        }
    }
    Err(std::io::Error::new(ErrorKind::AlreadyExists, "too many reports have this name"))
}

/// The folder in force. Nothing is created.
#[tauri::command]
pub fn get_reports_dir(app: AppHandle) -> Result<ReportsDir, String> {
    let (dir, is_default) = current_dir(&app)?;
    Ok(ReportsDir { path: dir.to_string_lossy().into_owned(), is_default })
}

/// The folder in force, ready for a save dialog to start in.
#[tauri::command]
pub fn prepare_reports_dir(app: AppHandle) -> Result<String, String> {
    let (dir, is_default) = current_dir(&app)?;
    ready(&dir, is_default)?;
    Ok(dir.to_string_lossy().into_owned())
}

/// Chooses a folder, or goes back to the default with no `path`.
#[tauri::command]
pub fn set_reports_dir(app: AppHandle, path: Option<String>) -> Result<(), String> {
    let chosen = path.map(PathBuf::from);
    if let Some(dir) = &chosen
        && !dir.is_dir()
    {
        return Err(format!("{} is not a folder", dir.display()));
    }
    // Choosing the default folder itself is the default, so it goes on being created if removed.
    let chosen = chosen.filter(|dir| default_dir(&app).ok().as_ref() != Some(dir));
    write_choice(&state_file(&app)?, chosen.as_deref())
}

/// Writes a report into the reports folder and opens it in the system's browser. Returns the file written.
#[tauri::command]
pub fn write_report(app: AppHandle, html: String, stamp: String) -> Result<String, String> {
    let (dir, is_default) = current_dir(&app)?;
    ready(&dir, is_default)?;
    let path = write_new(&dir, &html, &stamp)
        .map_err(|e| format!("A report could not be written in {}: {e}", dir.display()))?;
    let written = path.to_string_lossy().into_owned();
    // Opened from Rust, which the webview's file scope does not limit: the folder is the user's to choose.
    app.opener()
        .open_path(&written, None::<&str>)
        .map_err(|e| format!("The report was saved as {written} but could not be opened: {e}"))?;
    Ok(written)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_title_becomes_a_safe_file_name() {
        assert_eq!(clean_title("LOT-01: Yield / bins?"), "LOT-01- Yield - bins");
        assert_eq!(clean_title("  ..\\..\\evil  "), "evil");
        assert_eq!(clean_title("a\n\tb"), "a b");
        assert_eq!(clean_title("···"), "···");
        assert_eq!(clean_title("<>:\"|?*"), FALLBACK_TITLE);
        assert_eq!(clean_title(""), FALLBACK_TITLE);
        assert_eq!(clean_title(&"é".repeat(200)).chars().count(), MAX_TITLE);
    }

    #[test]
    fn the_title_is_read_from_the_document_and_unescaped() {
        let html = "<!DOCTYPE html><head><title>Lot A &amp; B &lt;final&gt;</title></head>";
        assert_eq!(title_of(html).as_deref(), Some("Lot A & B <final>"));
        assert_eq!(title_of("<p>no title</p>"), None);
        assert_eq!(title_of("<title>unfinished"), None);
    }

    #[test]
    fn a_report_never_replaces_an_earlier_one() {
        let dir = tempfile::tempdir().unwrap();
        let first = write_new(dir.path(), "<title>Lot</title>one", "2026-12-01 14-32-07").unwrap();
        let second = write_new(dir.path(), "<title>Lot</title>two", "2026-12-01 14-32-07").unwrap();
        assert_eq!(first.file_name().unwrap(), "Lot 2026-12-01 14-32-07.html");
        assert_eq!(second.file_name().unwrap(), "Lot 2026-12-01 14-32-07 (2).html");
        assert_eq!(std::fs::read_to_string(first).unwrap(), "<title>Lot</title>one");
        assert_eq!(std::fs::read_to_string(second).unwrap(), "<title>Lot</title>two");
    }

    #[test]
    fn a_stamp_cannot_leave_the_folder() {
        let dir = tempfile::tempdir().unwrap();
        let path = write_new(dir.path(), "x", "../../2026").unwrap();
        assert_eq!(path.parent(), Some(dir.path()));
        assert_eq!(path.file_name().unwrap(), "tsmap report 2026.html");
    }

    #[test]
    fn only_the_default_folder_is_created() {
        let root = tempfile::tempdir().unwrap();
        let default = root.path().join("Documents").join("tsmap");
        ready(&default, true).unwrap();
        assert!(default.is_dir());
        let gone = root.path().join("drive").join("reports");
        let error = ready(&gone, false).unwrap_err();
        assert!(error.contains("reports"), "{error}");
        assert!(!gone.exists());
    }

    #[test]
    fn a_choice_is_remembered_and_forgotten() {
        let root = tempfile::tempdir().unwrap();
        let state = root.path().join("data").join(STATE_FILE);
        assert_eq!(read_choice(&state), None);
        write_choice(&state, Some(Path::new("/lots/reports "))).unwrap();
        assert_eq!(read_choice(&state), Some(PathBuf::from("/lots/reports ")));
        write_choice(&state, None).unwrap();
        assert_eq!(read_choice(&state), None);
        write_choice(&state, None).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_folder_that_cannot_be_written_is_an_error() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().unwrap();
        std::fs::set_permissions(dir.path(), std::fs::Permissions::from_mode(0o500)).unwrap();
        // Root ignores permissions, so there is nothing to assert when the write goes through.
        if let Err(e) = write_new(dir.path(), "x", "2026") {
            assert_eq!(e.kind(), ErrorKind::PermissionDenied);
        }
        std::fs::set_permissions(dir.path(), std::fs::Permissions::from_mode(0o700)).unwrap();
    }
}
