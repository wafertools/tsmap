pub mod atdf_file_meta;
pub mod atdf_test_names;
pub mod bundled_resource;
pub mod check_update;
pub mod extract_archive;
pub mod fetch_url;
pub mod file_associations;
pub mod get_startup_files;
pub mod list_dir_files;
pub mod missing_paths;
pub mod last_dir;
pub mod parse_atdf;
pub mod parse_atdf_filtered;
pub mod read_file;
pub mod parse_csv;
pub mod parse_json;
pub mod parse_parquet;
pub mod parse_stdf;
pub mod parse_stdf_filtered;
pub mod read_text_file;
pub mod reports;
pub mod respawn_new_instance;
pub mod stdf_file_meta;
pub mod stdf_test_names;
pub use atdf_file_meta::atdf_file_meta;
pub use atdf_test_names::atdf_test_names;
pub use bundled_resource::bundled_resource;
pub use check_update::check_latest_release;
pub use extract_archive::extract_archive;
pub(crate) use extract_archive::unique_path;
pub use fetch_url::resolve_cli_url;
pub use file_associations::{get_file_association_status, set_file_association};
pub use get_startup_files::get_startup_files;
pub use list_dir_files::list_dir_files;
pub use missing_paths::missing_paths;
pub use last_dir::{get_last_dir, set_last_dir};
pub use parse_atdf::parse_atdf;
pub use parse_atdf_filtered::parse_atdf_filtered;
pub use parse_csv::{csv_headers, parse_csv};
pub use parse_json::{json_headers, parse_json};
pub use parse_parquet::{parquet_distinct_count, parquet_headers, parse_parquet};
pub use parse_stdf::parse_stdf;
pub use parse_stdf_filtered::parse_stdf_filtered;
pub use read_text_file::read_text_file;
pub use reports::{get_reports_dir, prepare_reports_dir, set_reports_dir, write_report};
pub use respawn_new_instance::respawn_new_instance;
pub use stdf_file_meta::stdf_file_meta;
pub use stdf_test_names::stdf_test_names;

/// A parse as the frontend receives it: the columnar buffer (`testdata_parser::columnar`)
/// as a raw IPC body, which arrives as an `ArrayBuffer` — no JSON on either side.
/// On a 266k-die STDF that is ~121 MB of bytes instead of ~480 MB of JSON that
/// serde had to write and the webview had to parse. Called inside each command's
/// `spawn_blocking`, so encoding stays off the async runtime.
pub(crate) fn columnar(parsed: testdata_parser::types::ParsedStdf) -> tauri::ipc::Response {
    tauri::ipc::Response::new(testdata_parser::columnar::encode_columnar(parsed))
}
