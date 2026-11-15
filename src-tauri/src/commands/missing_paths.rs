/// The paths in `paths` that no longer name a file: moved, renamed, deleted, or on a drive that is not mounted.
/// A load checks its files with this before reading any of them, and the recent-files list greys out an entry
/// whose files are gone, so a stale path never reaches a parser.
#[tauri::command]
pub fn missing_paths(paths: Vec<String>) -> Vec<String> {
    paths.into_iter().filter(|p| !std::path::Path::new(p).is_file()).collect()
}

#[cfg(test)]
mod tests {
    use super::missing_paths;

    #[test]
    fn names_only_the_paths_that_are_not_files() {
        let dir = std::env::temp_dir().join(format!("tsmap-missing-paths-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let present = dir.join("present.stdf");
        std::fs::write(&present, b"x").unwrap();
        let gone = dir.join("gone.stdf");
        let present_s = present.to_string_lossy().into_owned();
        let gone_s = gone.to_string_lossy().into_owned();
        let dir_s = dir.to_string_lossy().into_owned();
        // A directory is not a file a load can read.
        assert_eq!(missing_paths(vec![present_s, gone_s.clone(), dir_s.clone()]), vec![gone_s, dir_s]);
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
