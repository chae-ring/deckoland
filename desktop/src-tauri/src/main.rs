// Deckoland desktop shell. The game page is the small home window; "산책가기" opens a transparent,
// click-through overlay over the whole desktop where the Decko wanders between your icons and windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    env, fs,
    io::{BufRead, BufReader},
    os::windows::process::CommandExt,
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    thread,
    time::Duration,
};

use serde::{Deserialize, Serialize};
use tauri::{
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, RunEvent, State, WebviewUrl,
    WebviewWindowBuilder, WindowEvent,
};

#[link(name = "user32")]
extern "system" {
    fn GetAsyncKeyState(key: i32) -> i16;
}
const VK_F1: i32 = 0x70;

const CREATE_NO_WINDOW: u32 = 0x0800_0000;
/// Reads icon / window / taskbar rectangles; shipped inside the binary and written to temp on use.
const SCAN_SCRIPT: &str = include_str!("../../native/scan.ps1");

#[derive(Clone, Serialize, Deserialize)]
struct Pet {
    image: String,
    name: String,
}

#[derive(Clone, Copy, Serialize, Deserialize, Default)]
struct Rect {
    x: f64,
    y: f64,
    w: f64,
    h: f64,
}

#[derive(Default)]
struct Shared {
    pet: Mutex<Option<Pet>>,
    /// Screen-space rectangles (physical px) the overlay wants to receive the mouse in.
    hit: Mutex<Vec<Rect>>,
    walking: AtomicBool,
    scanner: Mutex<Option<Child>>,
    last_scan: Mutex<String>,
}

#[derive(Serialize)]
struct WalkInfo {
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    scale: f64,
    primary: Rect,
    pet: Option<Pet>,
    scan: String,
}

fn start_scanner(app: &AppHandle) {
    let state = app.state::<Shared>();
    let mut guard = state.scanner.lock().unwrap();
    if guard.is_some() {
        return;
    }
    let path = env::temp_dir().join("deckoland-scan.ps1");
    let mut bytes = vec![0xEF, 0xBB, 0xBF]; // PowerShell reads BOM-less files as ANSI
    bytes.extend_from_slice(SCAN_SCRIPT.as_bytes());
    if fs::write(&path, bytes).is_err() {
        return;
    }
    let spawned = Command::new("powershell")
        .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&path)
        .args(["-Loop", "-SkipPid", &std::process::id().to_string()])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();
    let Ok(mut child) = spawned else { return };
    let Some(out) = child.stdout.take() else { return };
    *guard = Some(child);
    let app = app.clone();
    thread::spawn(move || {
        for line in BufReader::new(out).lines().map_while(Result::ok) {
            if line.starts_with('{') {
                *app.state::<Shared>().last_scan.lock().unwrap() = line.clone();
                let _ = app.emit_to("walk", "scan", line);
            }
        }
    });
}

fn stop_scanner(app: &AppHandle) {
    if let Some(mut child) = app.state::<Shared>().scanner.lock().unwrap().take() {
        let _ = child.kill();
    }
}

fn come_home(app: &AppHandle) {
    let state = app.state::<Shared>();
    state.walking.store(false, Ordering::SeqCst);
    state.hit.lock().unwrap().clear();
    stop_scanner(app);
    if let Some(walk) = app.get_webview_window("walk") {
        let _ = walk.close();
    }
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.unminimize();
        let _ = main.set_focus();
    }
}

#[tauri::command]
async fn start_walk(app: AppHandle, state: State<'_, Shared>, pet: Pet) -> Result<(), String> {
    *state.pet.lock().unwrap() = Some(pet);
    state.hit.lock().unwrap().clear();
    if let Some(old) = app.get_webview_window("walk") {
        let _ = old.close();
    }
    // One overlay spanning every monitor, so the Decko can cross between screens.
    let monitors = app.available_monitors().map_err(|e| e.to_string())?;
    let (mut x0, mut y0, mut x1, mut y1) = (i32::MAX, i32::MAX, i32::MIN, i32::MIN);
    for m in &monitors {
        let (p, s) = (m.position(), m.size());
        x0 = x0.min(p.x);
        y0 = y0.min(p.y);
        x1 = x1.max(p.x + s.width as i32);
        y1 = y1.max(p.y + s.height as i32);
    }
    if x1 <= x0 || y1 <= y0 {
        return Err("no monitor".into());
    }
    let walk = WebviewWindowBuilder::new(&app, "walk", WebviewUrl::App("walk.html".into()))
        .title("Deckoland walk")
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .visible(false)
        .build()
        .map_err(|e| e.to_string())?;
    let _ = walk.set_position(PhysicalPosition::new(x0, y0));
    let _ = walk.set_size(PhysicalSize::new((x1 - x0) as u32, (y1 - y0) as u32));
    let _ = walk.set_ignore_cursor_events(true);
    let _ = walk.show();
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.hide();
    }
    state.walking.store(true, Ordering::SeqCst);
    start_scanner(&app);
    Ok(())
}

#[tauri::command]
fn get_walk_info(app: AppHandle, state: State<Shared>) -> Result<WalkInfo, String> {
    let walk = app.get_webview_window("walk").ok_or("no overlay")?;
    let pos = walk.outer_position().map_err(|e| e.to_string())?;
    let size = walk.outer_size().map_err(|e| e.to_string())?;
    let primary = app
        .primary_monitor()
        .ok()
        .flatten()
        .map(|m| Rect {
            x: m.position().x as f64,
            y: m.position().y as f64,
            w: m.size().width as f64,
            h: m.size().height as f64,
        })
        .unwrap_or_default();
    let info = WalkInfo {
        x: pos.x,
        y: pos.y,
        w: size.width,
        h: size.height,
        scale: walk.scale_factor().unwrap_or(1.0),
        primary,
        pet: state.pet.lock().unwrap().clone(),
        scan: state.last_scan.lock().unwrap().clone(),
    };
    Ok(info)
}

#[tauri::command]
fn set_hit_rects(state: State<Shared>, rects: Vec<Rect>) {
    *state.hit.lock().unwrap() = rects;
}

#[tauri::command]
fn go_home(app: AppHandle) {
    come_home(&app);
}

#[tauri::command]
fn quit(app: AppHandle) {
    stop_scanner(&app);
    app.exit(0);
}

/// Maps an icon's label back to the real file on the desktop, so only things you can already see are opened.
fn resolve_item(name: &str) -> Option<String> {
    match name {
        "휴지통" | "Recycle Bin" => return Some("shell:RecycleBinFolder".into()),
        "내 PC" | "This PC" | "컴퓨터" => return Some("shell:MyComputerFolder".into()),
        _ => {}
    }
    let mut dirs: Vec<PathBuf> = Vec::new();
    if let Ok(user) = env::var("USERPROFILE") {
        dirs.push(PathBuf::from(user).join("Desktop"));
    }
    if let Ok(public) = env::var("PUBLIC") {
        dirs.push(PathBuf::from(public).join("Desktop"));
    }
    if let Ok(one) = env::var("OneDrive") {
        for folder in ["Desktop", "바탕 화면"] {
            dirs.push(PathBuf::from(&one).join(folder));
        }
    }
    for dir in dirs {
        let Ok(entries) = fs::read_dir(dir) else { continue };
        for entry in entries.flatten() {
            let file = entry.file_name().to_string_lossy().to_string();
            let stem = entry
                .path()
                .file_stem()
                .map(|s| s.to_string_lossy().to_string())
                .unwrap_or_default();
            if file == name || stem == name {
                return Some(entry.path().to_string_lossy().to_string());
            }
        }
    }
    None
}

#[tauri::command]
fn open_item(name: String) -> bool {
    let Some(target) = resolve_item(&name) else { return false };
    Command::new("explorer.exe")
        .arg(target)
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .is_ok()
}

fn main() {
    let app = tauri::Builder::default()
        .manage(Shared::default())
        .invoke_handler(tauri::generate_handler![
            start_walk,
            get_walk_info,
            set_hit_rects,
            go_home,
            quit,
            open_item
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { .. } = event {
                if window.label() == "main" {
                    stop_scanner(window.app_handle());
                    window.app_handle().exit(0);
                }
            }
        })
        .setup(|app| {
            let home = MenuItem::with_id(app, "home", "집으로 돌아가기", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "종료", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&home, &quit])?;
            TrayIconBuilder::new()
                .icon(Image::from_bytes(include_bytes!("../icons/tray.png"))?)
                .tooltip("덱코랜드")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "home" => come_home(app),
                    "quit" => {
                        stop_scanner(app);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        come_home(tray.app_handle());
                    }
                })
                .build(app)?;

            // The overlay ignores the mouse so the desktop stays usable; it only listens while the
            // cursor is over the Decko or its speech bubble.
            let handle = app.handle().clone();
            thread::spawn(move || {
                let mut listening = false;
                let mut f1_down = false;
                loop {
                    thread::sleep(Duration::from_millis(25));
                    let state = handle.state::<Shared>();
                    // F1 works from anywhere, even though the overlay never takes keyboard focus.
                    let pressed = unsafe { GetAsyncKeyState(VK_F1) } < 0;
                    let fresh = pressed && !f1_down;
                    f1_down = pressed;
                    if !state.walking.load(Ordering::SeqCst) {
                        listening = false;
                        continue;
                    }
                    if fresh {
                        come_home(&handle);
                        continue;
                    }
                    let Some(walk) = handle.get_webview_window("walk") else { continue };
                    let Ok(cursor) = walk.cursor_position() else { continue };
                    let inside = state.hit.lock().unwrap().iter().any(|r| {
                        cursor.x >= r.x && cursor.x <= r.x + r.w && cursor.y >= r.y && cursor.y <= r.y + r.h
                    });
                    if inside != listening {
                        listening = inside;
                        let _ = walk.set_ignore_cursor_events(!inside);
                    }
                }
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building the desktop app");

    app.run(|handle, event| {
        if let RunEvent::Exit = event {
            stop_scanner(handle);
        }
    });
}
