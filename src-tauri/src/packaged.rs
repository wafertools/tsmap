// Whether this tsmap runs from an MSIX package: the Microsoft Store version. One executable serves every route, so it
// asks Windows at run time rather than being built differently.
//
// A packaged app differs in three ways that tsmap acts on. The Store updates it, so it does not check for newer
// releases. Its package declares the file types and the `tsmap://` scheme (`windows-store/Package.appxmanifest`), so
// it registers neither itself. And registry writes it makes are private to the package, so **File associations…**
// could not do anything.

#[cfg(windows)]
pub fn is_packaged() -> bool {
    // Fails for a process with no package identity.
    windows::ApplicationModel::Package::Current().is_ok()
}

#[cfg(not(windows))]
pub fn is_packaged() -> bool {
    false
}

#[tauri::command]
pub fn is_store_package() -> bool {
    is_packaged()
}

/// The package manifest lists what the app handles; these keep it in step with the code and configuration that
/// say the same thing for the other routes.
#[cfg(test)]
mod tests {
    use crate::commands::file_associations::ASSOCIABLE_EXTENSIONS;

    const MANIFEST: &str = include_str!("../windows-store/Package.appxmanifest");
    const CONFIG: &str = include_str!("../tauri.conf.json");

    /// The values of every `<tag>value</tag>`.
    fn elements<'a>(xml: &'a str, tag: &str) -> Vec<&'a str> {
        let (open, close) = (format!("<{tag}>"), format!("</{tag}>"));
        xml.split(&open).skip(1).filter_map(|rest| rest.split(&close).next()).collect()
    }

    fn config() -> serde_json::Value {
        serde_json::from_str(CONFIG).unwrap()
    }

    #[test]
    fn the_package_declares_the_file_types_the_app_associates() {
        let declared = elements(MANIFEST, "uap:FileType");
        let expected: Vec<String> = ASSOCIABLE_EXTENSIONS.iter().map(|e| format!(".{e}")).collect();
        assert_eq!(declared, expected);
    }

    #[test]
    fn the_package_declares_the_configured_url_schemes() {
        for scheme in config()["plugins"]["deep-link"]["desktop"]["schemes"].as_array().unwrap() {
            let scheme = scheme.as_str().unwrap();
            let declaration = format!("<uap3:Protocol Name=\"{scheme}\" Parameters=\"&quot;%1&quot;\" />");
            assert!(MANIFEST.contains(&declaration), "{scheme} is not declared");
        }
    }

    #[test]
    fn the_package_describes_the_app_as_the_other_bundles_do() {
        let config = config();
        let name = config["productName"].as_str().unwrap();
        let description = config["bundle"]["shortDescription"].as_str().unwrap();
        assert!(MANIFEST.contains(&format!("<DisplayName>{name}</DisplayName>")));
        assert!(MANIFEST.contains(&format!("Description=\"{description}\"")));
        assert!(MANIFEST.contains(&format!("Executable=\"{name}.exe\"")));
    }
}
