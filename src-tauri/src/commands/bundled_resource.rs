use std::path::{Path, PathBuf};
use tauri::Manager;

/// The path of a file bundled with the app (`bundle.resources` in tauri.conf.json), such as the sample lot.
///
/// Looked for beside the executable first, then in the resource directory Tauri resolves. A build without a bundle
/// (`npm run release`, `tauri build --no-bundle`) keeps its resources beside the binary, but on Linux Tauri takes a
/// binary outside a `target/<profile>` directory for an installed one and resolves `/usr/lib/<app>`, which may hold
/// another version's files or none. An installed package has nothing beside its binary, so it falls through to its
/// resource directory as before.
#[tauri::command]
pub fn bundled_resource(app: tauri::AppHandle, name: String) -> Result<String, String> {
    let beside_exe = std::env::current_exe().ok().and_then(|exe| exe.parent().map(Path::to_path_buf));
    let resource_dir = app.path().resource_dir().ok();
    find_resource(&name, [beside_exe, resource_dir].into_iter().flatten())
}

fn find_resource(name: &str, dirs: impl IntoIterator<Item = PathBuf>) -> Result<String, String> {
    // A bare file name only: the caller names a resource, never a path. One normal path component rules out a drive
    // prefix ("C:x", which Windows joins as a path of its own), a root, "." and "..".
    let mut parts = Path::new(name).components();
    let bare = matches!((parts.next(), parts.next()), (Some(std::path::Component::Normal(_)), None));
    if !bare || name.contains(['/', '\\']) || name.contains(':') {
        return Err(format!("not a resource name: {name}"));
    }
    let dirs: Vec<PathBuf> = dirs.into_iter().collect();
    dirs.iter()
        .map(|d| d.join(name))
        .find(|p| p.is_file())
        .map(|p| p.to_string_lossy().into_owned())
        .ok_or_else(|| {
            let looked: Vec<String> = dirs.iter().map(|d| d.display().to_string()).collect();
            format!("{name} is not bundled with this build (looked in {})", looked.join(", "))
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_first_directory_that_has_the_file_wins() {
        let a = tempfile::tempdir().unwrap();
        let b = tempfile::tempdir().unwrap();
        std::fs::write(b.path().join("sample-lot.zip"), b"x").unwrap();
        let found = find_resource("sample-lot.zip", [a.path().to_path_buf(), b.path().to_path_buf()]).unwrap();
        assert_eq!(PathBuf::from(found), b.path().join("sample-lot.zip"));
        std::fs::write(a.path().join("sample-lot.zip"), b"y").unwrap();
        let found = find_resource("sample-lot.zip", [a.path().to_path_buf(), b.path().to_path_buf()]).unwrap();
        assert_eq!(PathBuf::from(found), a.path().join("sample-lot.zip"), "beside the executable comes first");
    }

    #[test]
    fn a_missing_resource_names_where_it_looked() {
        let a = tempfile::tempdir().unwrap();
        let err = find_resource("sample-lot.zip", [a.path().to_path_buf()]).unwrap_err();
        assert!(err.contains("sample-lot.zip is not bundled") && err.contains(&a.path().display().to_string()), "{err}");
    }

    #[test]
    fn a_path_is_not_a_resource_name() {
        for bad in ["", "..", ".", "../etc/passwd", "a/b.zip", "a\\b.zip", "C:x", "C:"] {
            assert!(find_resource(bad, [std::env::temp_dir()]).is_err(), "{bad}");
        }
    }
}
