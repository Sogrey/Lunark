//! 外部文件启动（双击 .md / 文件关联唤起）：
//! - 首次启动：OS 经 argv 传入路径，setup 时捕获入队
//! - 已在运行：单实例插件拦截第二次启动，回调中聚焦窗口并把路径转发给首个进程
//! 前端就绪后（或收到事件 / 窗口再聚焦时）统一取走全部待打开文件。

use std::collections::VecDeque;
use std::path::Path;
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager};

static LAUNCH_FILES: Mutex<VecDeque<String>> = Mutex::new(VecDeque::new());

fn is_markdown(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    ["md", "markdown", "mdown", "mkd"]
        .iter()
        .any(|ext| lower.ends_with(&format!(".{ext}")))
}

/// 从完整参数列表（含 argv[0]，跳过之）里找第一个存在的 Markdown 文件路径。
/// Windows 下文件关联双击时路径可能带引号，一并 strip。
pub fn find_markdown_arg<I, S>(args: I) -> Option<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    for arg in args.into_iter().skip(1) {
        let trimmed = arg.as_ref().trim_matches('"').trim();
        if !trimmed.is_empty() && Path::new(trimmed).is_file() && is_markdown(trimmed) {
            return Some(trimmed.to_string());
        }
    }
    None
}

/// 文件入队；同时在 Rust 侧立即放行路径（fs + asset scope），
/// 避免前端读取时因 $HOME 之外的盘符被拒。
fn push(app: &AppHandle, path: &str) {
    if let Err(e) = crate::scope_grant::grant(app, path) {
        eprintln!("[lunark] grant launch file failed: {e}");
    }
    if let Ok(mut queue) = LAUNCH_FILES.lock() {
        queue.push_back(path.to_string());
    }
}

/// setup 阶段调用：捕获启动 argv 中的文件（双击文件启动应用的场景）。
pub fn capture_launch_file(app: &AppHandle) {
    let args: Vec<String> = std::env::args_os()
        .filter_map(|a| a.into_string().ok())
        .collect();
    if let Some(path) = find_markdown_arg(&args) {
        push(app, &path);
    }
}

/// 单实例回调：第二次启动时不再起新进程——聚焦已有窗口；
/// 若本次带着 .md 文件，则入队并通知前端打开。
pub fn handle_second_instance(app: &AppHandle, argv: Vec<String>) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        // Windows 前台锁定策略下后台进程 set_focus 可能只闪任务栏；
        // 短暂置顶-聚焦-取消置顶是通用解法，确保窗口真正前置
        let _ = win.set_always_on_top(true);
        let _ = win.set_focus();
        let _ = win.set_always_on_top(false);
    }
    if let Some(path) = find_markdown_arg(&argv) {
        push(app, &path);
        // 主通道：前端监听该事件即取；若事件错过，窗口聚焦时再取一次兜底
        let _ = app.emit("lunark://launch-file", path);
    }
}

/// 前端取走全部待打开文件（读取即清空）。
#[tauri::command]
pub fn take_launch_files() -> Vec<String> {
    LAUNCH_FILES
        .lock()
        .map(|mut queue| queue.drain(..).collect())
        .unwrap_or_default()
}
