# Lunark（月刻）

轻量跨平台本地 Markdown 编辑器。壳用 **Tauri 2**；一期 **方案 B：CodeMirror 6 双栏 + markdown-it**；二期默认 **Milkdown Crepe 混合编辑**（选中时露出局部源码），Night 暗色优先，内置多主题可切换。

> **一体化 WYSIWYG（二期）** → [docs/PHASE2-WYSIWYG.md](docs/PHASE2-WYSIWYG.md)  
> **安全基线与主题生态（四期）** → [docs/PHASE4.md](docs/PHASE4.md)

## 当前进度（2026-12-05）

| 层级 | 状态 |
|---|---|
| 一期 MVP（双栏 + 导出 Typst + 打磨） | ✅ |
| 二期混合编辑（Crepe · M1–M4） | ✅ |
| 局部语法糖（选中露源码 / 光标露分隔符） | ✅ |
| 布局精简（无工具栏 · 菜单 + 状态栏） | ✅ |
| 主题（内置五套 + 自定义 CSS 导入） | ✅ |
| 右键菜单 / 表格浮动工具条 / 帮助（F1） | ✅ |
| 标签会话 / 最近打开 / 工作区搜索 | ✅ |
| 导出 HTML · PDF · Word · PNG | ✅ |
| Windows NSIS 安装包 | ✅ |
| 工程整理（`hybrid/` 拆分 · 导出编排 · 依赖瘦身） | ✅ |
| i18n（简中 / 繁中 / 英 / 韩 / 日 · 编辑器+Toast） | ✅ |
| 轻量单测（vitest） | ✅ |
| Crepe 切 Tab 缓存 / 图床管理 UI | ✅ |
| 四期桌面（安全 / 主题 / 口碑 / 差异化 + 余量） | ✅ |
| 改进计划 I1–I18（预览 / 命令面板 / 主题包 / 净化） | ✅（I17 暂缓） |
| 启动窗口尺寸恢复（无小窗跳变） | ✅ |
| Tab 右键「打开所在目录」 | ✅ |
| 单实例 + 双击 .md 直接打开（含安装包文件关联） | ✅ |
| 划词/右键时语法糖稳定（正文不抖动） | ✅ |
| 移动端壳 / Vim / 签名·公证 | ⏸ 预留 |

详见 [PROGRESS](docs/PROGRESS.md) · [ROADMAP](docs/ROADMAP.md) · [PHASE2-WYSIWYG](docs/PHASE2-WYSIWYG.md) · [PHASE4](docs/PHASE4.md) · [IMPROVEMENTS](docs/IMPROVEMENTS.md)

### 建议下一步

1. **内测分发**：CI / NSIS Release（tag `v*` 触发三平台打包）
2. **预留不动**：移动端壳（跨平台）；Vim；签名/公证（见 [PROGRESS](docs/PROGRESS.md)）

## 开发

```bash
pnpm setup
pnpm tauri:dev
pnpm tauri:build
```

- 包管理仅 **pnpm**
- Windows 打包目标为 **NSIS**（`targets: ["nsis"]`）；产物示例：`src-tauri/target/release/bundle/nsis/Lunark_*_x64-setup.exe`
- 更换应用图标：编辑根目录 `app-icon.svg` 后执行 `pnpm exec tauri icon app-icon.svg`，并**完整重启** `tauri:dev`（任务栏读 exe 内嵌图标）

扩展语法：````mermaid` / `$...$`·`$$...$$` / 围栏代码高亮。

### 快捷键

| 操作 | 快捷键 |
|---|---|
| 打开文件 | `Ctrl+O` |
| 打开文件夹 | `Ctrl+Shift+O` |
| 新建 | `Ctrl+N` |
| 保存 | `Ctrl+S` |
| 另存为 | `Ctrl+Shift+S` |
| 关闭标签 | `Ctrl+W` |
| 退出 | `Ctrl+Q` |
| 下一个 / 上一个标签 | `Ctrl+Tab` / `Ctrl+Shift+Tab` |
| 混合 / 源码 / 双栏 | `Ctrl+/`（循环：混合 → 源码 → 双栏） |
| 侧栏 | `Ctrl+\` |
| 专注模式 | `F8`（`Esc` 退出；可与全屏叠加） |
| 打字机模式 | `F9` |
| 全屏 | `F11`（`Esc`：先退专注再退全屏） |
| 查找 | `Ctrl+F`（混合模式下会自动切到源码） |
| 查找并替换 | `Ctrl+H` |
| 工作区搜索 | `Ctrl+Shift+F` |
| 快捷键说明 | `F1` |

菜单：**文件 / 编辑 / 视图 / 主题 / 语言 / 帮助**（视图、主题、语言项带勾选；可「导入主题 CSS…」）。

双击 `.md` 文件可直接唤起 Lunark 打开（安装包已注册文件关联）；应用已在运行时不会重复开新窗口，文件在原窗口中打开并置前。Tab 右键支持「打开所在目录」（资源管理器定位该文件）。

语言：简体中文 / 繁體中文 / English / 한국어 / 日本語；写入 prefs，重启后保持。默认跟随系统语言（无法匹配时用简体中文）。

自定义主题示例：[`themes/examples/`](themes/examples/)（`slate.css` / `paper.css` / `content-hooks.css`）。变量主题用 `[data-theme="custom"]`；内容钩子可写 `#write` / `.md-fences` 等。可选文件头：

```css
/* lunark-theme: 显示名 */
/* lunark-dark: true */
```

## 文档

- [PROGRESS](docs/PROGRESS.md) · [ROADMAP](docs/ROADMAP.md) · [PRD](docs/PRD.md) · [PHASE2-WYSIWYG](docs/PHASE2-WYSIWYG.md) · [PHASE4](docs/PHASE4.md) · [IMPROVEMENTS](docs/IMPROVEMENTS.md) · [QA-SMOKE](docs/QA-SMOKE.md)

> AI生成
