// Temporary files that belong to one running tsmap: downloads from `--url` and files unzipped from an archive.
//
// Each process writes into a folder of its own in the system temp directory and holds a lock on a file beside it for
// as long as it runs. A starting instance removes the folders whose lock nobody holds — the leftovers of processes that
// have ended — and never those of a process still running, so a second window keeps its files and so does the first.
// The lock is released by the operating system however a process ends, so nothing depends on a clean exit.
//
// A file handed to another window (`respawn_new_instance`) is brought into the new window's own folder (`adopt`), so
// it stays when the window that made it closes.

use std::fs::{File, OpenOptions};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const PREFIX: &str = "tsmap-session-";
const LOCK_SUFFIX: &str = ".lock";

/// A session whose lock file is younger than this is left alone: its owner may be between creating the file and
/// locking it.
const SETTLING: Duration = Duration::from_secs(60);

/// Folders earlier versions wrote into, shared by every instance.
const FORMER_DIRS: &[&str] = &["tsmap_extract", "tsmap_url_fetch"];

/// A folder this process owns while the value lives.
pub struct Session {
    dir: PathBuf,
    _lock: File,
}

impl Session {
    pub fn create_in(root: &Path) -> std::io::Result<Session> {
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
        let name = format!("{PREFIX}{}-{nanos}", std::process::id());
        let lock = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(root.join(format!("{name}{LOCK_SUFFIX}")))?;
        lock.lock()?;
        let dir = root.join(name);
        // `create`, not `create_dir_all`: the temp directory is shared, and a name that already exists there is not
        // this process's to write into. Private to the user, since a download may be confidential.
        let mut builder = std::fs::DirBuilder::new();
        #[cfg(unix)]
        std::os::unix::fs::DirBuilderExt::mode(&mut builder, 0o700);
        builder.create(&dir)?;
        Ok(Session { dir, _lock: lock })
    }

    pub fn dir(&self) -> &Path {
        &self.dir
    }
}

static CURRENT: Mutex<Option<Session>> = Mutex::new(None);

/// The folder `name` inside this process's own temp folder, created on first use.
pub fn subdir(name: &str) -> Result<PathBuf, String> {
    let mut current = CURRENT.lock().map_err(|_| "The temporary folder is unavailable".to_string())?;
    if current.is_none() {
        let session = Session::create_in(&std::env::temp_dir())
            .map_err(|e| format!("Could not create a temporary folder: {e}"))?;
        *current = Some(session);
    }
    let dir = current.as_ref().expect("created above").dir().join(name);
    std::fs::create_dir_all(&dir).map_err(|e| format!("Could not create a temporary folder: {e}"))?;
    Ok(dir)
}

/// Removes the temp folders of processes that have ended. For a launch that has become the running instance.
pub fn sweep() {
    sweep_in(&std::env::temp_dir(), SETTLING);
}

fn sweep_in(root: &Path, settling: Duration) {
    for former in FORMER_DIRS {
        let _ = std::fs::remove_dir_all(root.join(former));
    }
    let Ok(entries) = std::fs::read_dir(root) else { return };
    for entry in entries.flatten() {
        let file_name = entry.file_name();
        let Some(name) = file_name.to_str() else { continue };
        let Some(session) = name.strip_suffix(LOCK_SUFFIX).filter(|n| n.starts_with(PREFIX)) else { continue };
        // Another user's session cannot be opened for writing, and is theirs to remove.
        let Ok(lock) = OpenOptions::new().write(true).open(entry.path()) else { continue };
        let age = lock.metadata().and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok());
        if age.is_none_or(|a| a < settling) || lock.try_lock().is_err() {
            continue;
        }
        let dir = root.join(session);
        // Keep the lock file until the folder has gone, so a folder that could not be removed is tried again.
        if std::fs::remove_dir_all(&dir).is_ok() || !dir.exists() {
            drop(lock);
            let _ = std::fs::remove_file(entry.path());
        }
    }
}

/// Whether `path` is a file inside some tsmap session folder directly under `root`.
fn in_a_session(path: &Path, root: &Path) -> bool {
    path.strip_prefix(root)
        .ok()
        .and_then(|rest| rest.components().next())
        .and_then(|c| c.as_os_str().to_str())
        .is_some_and(|first| first.starts_with(PREFIX))
}

/// For a window given another window's temporary files: puts each into this process's own folder and rewrites its
/// path. Paths outside tsmap's temp folders are the user's own files and are left as they are, as is one that cannot be
/// brought across (loading it then reports why).
pub fn adopt(paths: &mut [String]) {
    let root = std::env::temp_dir();
    for path in paths.iter_mut() {
        let source = PathBuf::from(path.as_str());
        if !in_a_session(&source, &root) {
            continue;
        }
        let Ok(dir) = subdir("adopted") else { return };
        if let Some(copy) = bring_into(&source, &dir) {
            *path = copy.to_string_lossy().into_owned();
        }
    }
}

/// A hard link where the file system allows one, otherwise a copy, under the same file name.
fn bring_into(source: &Path, dir: &Path) -> Option<PathBuf> {
    let name = source.file_name()?.to_str()?;
    let target = crate::commands::unique_path(dir, name);
    if std::fs::hard_link(source, &target).is_err() {
        std::fs::copy(source, &target).ok()?;
    }
    Some(target)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn session_with_a_file(root: &Path) -> (Session, PathBuf) {
        let session = Session::create_in(root).unwrap();
        let file = session.dir().join("lot.stdf");
        std::fs::write(&file, b"data").unwrap();
        (session, file)
    }

    #[test]
    fn a_running_session_survives_a_sweep() {
        let root = tempfile::tempdir().unwrap();
        let (_running, file) = session_with_a_file(root.path());
        sweep_in(root.path(), Duration::ZERO);
        assert!(file.exists());
    }

    #[test]
    fn an_ended_session_is_removed_with_its_lock_file() {
        let root = tempfile::tempdir().unwrap();
        let (ended, _) = session_with_a_file(root.path());
        drop(ended);
        sweep_in(root.path(), Duration::ZERO);
        assert_eq!(std::fs::read_dir(root.path()).unwrap().count(), 0);
    }

    #[test]
    fn a_session_still_being_set_up_is_left_alone() {
        let root = tempfile::tempdir().unwrap();
        let (new, file) = session_with_a_file(root.path());
        drop(new);
        sweep_in(root.path(), SETTLING);
        assert!(file.exists());
    }

    #[test]
    fn the_former_shared_folders_are_removed_and_other_files_are_not() {
        let root = tempfile::tempdir().unwrap();
        std::fs::create_dir(root.path().join("tsmap_url_fetch")).unwrap();
        std::fs::write(root.path().join("someone-elses.lock"), b"").unwrap();
        sweep_in(root.path(), Duration::ZERO);
        assert!(!root.path().join("tsmap_url_fetch").exists());
        assert!(root.path().join("someone-elses.lock").exists());
    }

    #[test]
    fn a_file_brought_into_another_folder_outlives_the_first() {
        let root = tempfile::tempdir().unwrap();
        let (first, file) = session_with_a_file(root.path());
        let (second, _) = session_with_a_file(root.path());
        let copy = bring_into(&file, second.dir()).unwrap();
        assert_ne!(copy, file);
        drop(first);
        sweep_in(root.path(), Duration::ZERO);
        assert!(!file.exists());
        assert_eq!(std::fs::read(copy).unwrap(), b"data");
    }

    #[test]
    fn only_files_in_session_folders_are_adopted() {
        let root = Path::new("/tmp");
        assert!(in_a_session(Path::new("/tmp/tsmap-session-1-2/url/a.json"), root));
        assert!(!in_a_session(Path::new("/tmp/mine/tsmap-session-1-2/a.json"), root));
        assert!(!in_a_session(Path::new("/home/me/lot.stdf"), root));
    }
}
