use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::Manager;

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Snapshot {
    data: serde_json::Value,
}

fn store_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("profile-helper.json"))
}

#[tauri::command]
fn load_state(app: tauri::AppHandle) -> Result<Option<serde_json::Value>, String> {
    let path = store_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(path).map_err(|e| e.to_string())?;
    let snapshot: Snapshot = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
    Ok(Some(snapshot.data))
}

#[tauri::command]
fn save_state(app: tauri::AppHandle, data: serde_json::Value) -> Result<(), String> {
    let path = store_path(&app)?;
    let temp = path.with_extension("json.tmp");
    let serialized = serde_json::to_string(&Snapshot { data }).map_err(|e| e.to_string())?;
    fs::write(&temp, serialized).map_err(|e| e.to_string())?;
    if let Err(first_error) = fs::rename(&temp, &path) {
        if path.exists() {
            fs::remove_file(&path).map_err(|e| format!("{first_error}; unable to replace saved state: {e}"))?;
            fs::rename(&temp, &path).map_err(|e| e.to_string())?;
        } else {
            return Err(first_error.to_string());
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![load_state, save_state])
        .run(tauri::generate_context!())
        .expect("error while running Good Company");
}
