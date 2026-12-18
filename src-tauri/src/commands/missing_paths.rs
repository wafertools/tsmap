use std::path::Path;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

/// How many paths are looked at at once. A drive on a slow network share answers each lookup in its own time, so
/// they are asked side by side; the cap keeps a list of thousands from taking every thread the app has.
const WORKERS: usize = 16;

/// The paths in `paths` that no longer name a file: moved, renamed, deleted, or on a drive that is not mounted.
/// A load checks its files with this before reading any of them, and the recent-files list greys out an entry
/// whose files are gone, so a stale path never reaches a parser.
///
/// The lookups run off the thread that draws the window, side by side. `timeout_ms` is for a caller that only
/// advises (the recent-files list): a path that has not answered by then is left out of the result, so it is
/// treated as present, and the lookups still waiting are dropped. Without it every path is waited for, as a load
/// needs.
#[tauri::command]
pub async fn missing_paths(paths: Vec<String>, timeout_ms: Option<u64>) -> Vec<String> {
    find_missing(paths, timeout_ms.map(Duration::from_millis), |p| Path::new(p).is_file()).await
}

/// `missing_paths` with the lookup as a parameter, so the waiting and the time limit can be tested without a slow
/// drive. The result is in the order of `paths`.
async fn find_missing<F>(paths: Vec<String>, wait: Option<Duration>, is_file: F) -> Vec<String>
where
    F: Fn(&str) -> bool + Send + Sync + 'static,
{
    if paths.is_empty() {
        return Vec::new();
    }
    let paths = Arc::new(paths);
    let is_file = Arc::new(is_file);
    let next = Arc::new(AtomicUsize::new(0));
    let stop = Arc::new(AtomicBool::new(false));
    // `Some(true)`: a file. `Some(false)`: not one. `None`: not answered (yet).
    let answers = Arc::new(Mutex::new(vec![None::<bool>; paths.len()]));

    let mut workers = tokio::task::JoinSet::new();
    for _ in 0..WORKERS.min(paths.len()) {
        let (paths, is_file, next, stop, answers) =
            (paths.clone(), is_file.clone(), next.clone(), stop.clone(), answers.clone());
        workers.spawn_blocking(move || {
            while !stop.load(Ordering::Relaxed) {
                let i = next.fetch_add(1, Ordering::Relaxed);
                let Some(path) = paths.get(i) else { break };
                let found = is_file(path);
                answers.lock().unwrap_or_else(|e| e.into_inner())[i] = Some(found);
            }
        });
    }

    let all_done = async { while workers.join_next().await.is_some() {} };
    match wait {
        Some(limit) => {
            if tokio::time::timeout(limit, all_done).await.is_err() {
                // Workers stop after the lookup they are in; a lookup already waiting on the drive cannot be called off.
                stop.store(true, Ordering::Relaxed);
            }
        }
        None => all_done.await,
    }

    let answers = answers.lock().unwrap_or_else(|e| e.into_inner());
    paths.iter().zip(answers.iter()).filter(|(_, a)| **a == Some(false)).map(|(p, _)| p.clone()).collect()
}

#[cfg(test)]
mod tests {
    use super::{find_missing, missing_paths};
    use std::time::{Duration, Instant};

    #[tokio::test]
    async fn names_only_the_paths_that_are_not_files() {
        let dir = std::env::temp_dir().join(format!("tsmap-missing-paths-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let present = dir.join("present.stdf");
        std::fs::write(&present, b"x").unwrap();
        let gone = dir.join("gone.stdf");
        let present_s = present.to_string_lossy().into_owned();
        let gone_s = gone.to_string_lossy().into_owned();
        let dir_s = dir.to_string_lossy().into_owned();
        // A directory is not a file a load can read.
        assert_eq!(
            missing_paths(vec![present_s, gone_s.clone(), dir_s.clone()], None).await,
            vec![gone_s, dir_s]
        );
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[tokio::test]
    async fn an_empty_list_has_nothing_missing() {
        assert!(missing_paths(Vec::new(), Some(10)).await.is_empty());
    }

    fn slow(names: &[&str]) -> Vec<String> {
        names.iter().map(|s| s.to_string()).collect()
    }

    #[tokio::test]
    async fn slow_lookups_run_side_by_side_and_keep_the_order_of_the_list() {
        // Eight lookups of 200 ms each: one after another is 1.6 s, side by side about 0.2 s.
        let paths = slow(&["a", "gone1", "b", "gone2", "c", "d", "gone3", "e"]);
        let started = Instant::now();
        let missing = find_missing(paths, None, |p| {
            std::thread::sleep(Duration::from_millis(200));
            !p.starts_with("gone")
        })
        .await;
        assert_eq!(missing, slow(&["gone1", "gone2", "gone3"]));
        assert!(started.elapsed() < Duration::from_millis(1000), "took {:?}", started.elapsed());
    }

    #[tokio::test]
    async fn a_path_that_has_not_answered_within_the_limit_is_left_out() {
        let started = Instant::now();
        let missing = find_missing(slow(&["quick-gone", "hangs"]), Some(Duration::from_millis(150)), |p| {
            if p == "hangs" {
                std::thread::sleep(Duration::from_millis(1500));
                return false;
            }
            false
        })
        .await;
        // The quick one answered; the one still waiting on the drive is treated as present.
        assert_eq!(missing, slow(&["quick-gone"]));
        assert!(started.elapsed() < Duration::from_millis(1000), "waited {:?}", started.elapsed());
    }

    #[tokio::test]
    async fn without_a_limit_every_path_is_waited_for() {
        let missing = find_missing(slow(&["late-gone"]), None, |_| {
            std::thread::sleep(Duration::from_millis(300));
            false
        })
        .await;
        assert_eq!(missing, slow(&["late-gone"]));
    }
}
