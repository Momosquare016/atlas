# Atlas HUD - AI Collaboration Guidelines

Multi-AI development protocol for the Atlas project. Every AI agent working on this project MUST read this file first and follow these rules.

---

## 1. Golden Rules

1. **Read before you write.** Always read `AI_CHANGELOG.md`, this file, and any files you plan to modify BEFORE making changes.
2. **Log every session.** Every AI session must append an entry to `docs/AI_CHANGELOG.md` (see format below).
3. **Append, don't overwrite shared files.** When editing shared files (`types.ts`, `ipcChannels.ts`, `storeService.ts`, `preload/index.ts`, `App.tsx`), use append-only edits unless you are fixing a bug in existing code.
4. **No silent breakage.** If you modify an interface, IPC channel, or store schema, grep for all usages and update them.
5. **Coordinate via changelog.** If you see another AI's session logged on the same day, read their changes carefully to avoid conflicts.

---

## 2. Project Architecture Overview

```
atlas/
├── src/
│   ├── main/               # Electron main process (Node.js)
│   │   ├── index.ts         # Entry point, window creation, shortcuts
│   │   ├── ipc/             # IPC handlers (one file per domain)
│   │   │   ├── handlers.ts  # Registers all handler groups
│   │   │   ├── aiHandlers.ts
│   │   │   ├── taskHandlers.ts
│   │   │   ├── timerHandlers.ts
│   │   │   └── projectHandlers.ts
│   │   ├── services/        # Business logic
│   │   │   ├── aiService.ts         # Gemini AI integration
│   │   │   ├── storeService.ts      # electron-store persistence
│   │   │   └── desktopControlService.ts
│   │   └── utils/
│   │       └── constants.ts  # Default settings, layout positions
│   │
│   ├── preload/
│   │   └── index.ts          # IPC bridge (contextBridge) — ALL renderer APIs defined here
│   │
│   ├── renderer/             # React frontend
│   │   ├── App.tsx           # Overlay window only (mode indicator, break, meditate, level-up)
│   │   ├── PanelApp.tsx      # Panel window renderer — reads ?panel= query param
│   │   ├── panelMain.tsx     # Entry point for panel.html
│   │   ├── components/
│   │   │   ├── ai/           # ChatPanel, AtlasOrb, JarvisOrb, VoiceInput
│   │   │   ├── hud/          # HudOverlay, HudFrame, DraggablePanel, ModeIndicator
│   │   │   ├── projects/     # ProjectPanel, ProjectForm
│   │   │   ├── tasks/        # TaskPanel, TaskForm
│   │   │   ├── timer/        # TimerPanel
│   │   │   └── xp/           # XpCircles, LevelUpAnimation
│   │   ├── stores/           # Zustand stores (one per domain)
│   │   └── styles/
│   │
│   └── shared/               # Shared between main + renderer
│       ├── types.ts          # All TypeScript interfaces
│       └── ipcChannels.ts    # IPC channel name constants
│
├── docs/
│   ├── AI_CHANGELOG.md       # AI session log (MUST update)
│   ├── AI_GUIDELINES.md      # This file
│   ├── AI_MODEL_FEATURES.md  # AI model capabilities & limits
│   ├── FEATURES.md           # Feature documentation
│   └── TOOLS_AND_LIBRARIES.md
│
└── package.json
```

---

## 3. Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop framework | Electron 40 |
| Frontend | React 19 + TypeScript |
| Build tool | Vite 7 + vite-plugin-electron |
| State management | Zustand 5 |
| Animations | Framer Motion 12 |
| Persistence | electron-store (JSON file) |
| AI model | Google Gemini 2.5 Flash (free tier) |
| TTS | Gemini TTS (background) + Web Speech API (fallback) |
| Windows API | koffi (FFI for GetLastInputInfo) |

---

## 4. Key Conventions

### Adding a New Feature

Follow this checklist when adding any new feature:

1. **Types**: Add interfaces to `src/shared/types.ts`
2. **IPC Channels**: Add channel names to `src/shared/ipcChannels.ts`
3. **Store**: Add persistence functions to `src/main/services/storeService.ts`
4. **IPC Handlers**: Create or extend handler file in `src/main/ipc/`
5. **Register handlers**: Import and call in `src/main/ipc/handlers.ts`
6. **Preload bridge**: Expose API in `src/preload/index.ts`
7. **Zustand store**: Create `src/renderer/stores/<feature>Store.ts`
8. **Component**: Create component in appropriate `src/renderer/components/<domain>/` folder
9. **Panel rendering**: Add the panel's content to `PanelApp.tsx` inside a `{panelType === 'yourKey' && (...)}` block
10. **Panel window**: Add the panel type to `PANEL_TITLES` in `panelWindows.ts` and to the `panels` array in `createAllPanelWindows()`
11. **Layout config**: Add default position/size in `constants.ts` `hudLayout` and add visibility key in `hudVisibility`
12. **HUD Elements settings**: Add toggle entry in `HudElementsSettings.tsx` `HUD_ELEMENTS` array
13. **IPC broadcasts**: Ensure all relevant IPC broadcasts include `broadcastToPanels(...)` alongside `hudWindow.webContents.send(...)`
14. **Changelog**: Log everything in `docs/AI_CHANGELOG.md`

### HUD Panel System (Multi-Window Architecture)

**Each HUD panel is its own separate Electron BrowserWindow.** This allows users to drag panels to different monitors.

- Panel windows are created by `src/main/windows/panelWindows.ts` via `createPanelWindow(panelType)`
- All visible panels are created at startup by `createAllPanelWindows()`
- Each panel window loads `panel.html?panel=<type>` which renders `PanelApp.tsx`
- `PanelApp.tsx` reads the `?panel=` query param and renders only that panel's content
- Panel types match `HudLayoutConfig` keys: `tasks`, `dailyHours`, `timer`, `projects`, `xpCircles`, `jarvis`, `chat`
- Panel windows are frameless, transparent, always-on-top, with a custom CSS drag handle (`-webkit-app-region: drag`)
- Panel position/size is auto-saved on move/resize via native `win.on('moved'/'resized')` events
- Saved to `settings.hudLayout[panelType]` (same as before)
- Visual frames use `<HudFrame title="..." variant="..." accentColor="...">`
- Available HudFrame variants: `notch`, `angular`, `screen`, `step`, `open`, `pill`
- Accent color: `#00e0ff` (Water/cyan) or `#00e676` (Ice/green)

**The overlay window** (`index.html` / `App.tsx`) is a separate fullscreen transparent window that only handles:
- Mode indicator badge (Water/Ice)
- Break overlay (Pomodoro breaks)
- Meditate overlay
- Level-up animation

**IPC broadcasts must go to BOTH the overlay window AND all panel windows.** Use `broadcastToPanels(channel, ...args)` from `panelWindows.ts` alongside any `hudWindow.webContents.send()` call.

### AI Action System

The AI chatbot can execute actions via `[ACTION:...]` tags in its responses. When adding new AI-controllable features:

1. Add the action type to `AIAction['type']` union in `aiService.ts`
2. Add regex parser in `parseActions()` function in `aiService.ts`
3. Add execution logic in `executeAction()` in `aiHandlers.ts`
4. Update the `SYSTEM_PROMPT` in `aiService.ts` to tell Gemini about the new action
5. Add context in `buildContext()` so the AI knows current state

### State Management

- Main process: `electron-store` (source of truth for persistence)
- Renderer: Zustand stores (mirrors of main process state)
- Sync pattern: Renderer calls IPC → main process updates store → main broadcasts change event → renderer updates Zustand

### Water/Ice Mode

- **Water mode**: Click-through transparent overlay. All panel windows have `setIgnoreMouseEvents(true, { forward: true })` — the user can see the HUD but clicks pass through to the desktop. Opacity is lower (default 0.7). The overlay window is also click-through.
- **Ice mode**: Fully interactive. All panel windows have `setIgnoreMouseEvents(false)` — the user can click, drag, resize panels. Opacity is higher (default 0.95). Panels can be dragged to any monitor.

**CRITICAL**: When toggling mode, you MUST apply `setIgnoreMouseEvents` + `setOpacity` to:
1. The overlay window (`hudWindow`)
2. ALL panel windows (via `getAllPanelWindows()`)

This is done in `src/main/ipc/modeHandlers.ts` → `applyMode()` function. If you add a new window type, you must also apply mode to it here.

---

## 5. AI Changelog Format

Every AI session MUST append to `docs/AI_CHANGELOG.md` using this format:

```markdown
## YYYY-MM-DD - Brief Title (AI Model Name - Session N)

### Created
- **`file/path.tsx`**: Description of new file and what it does

### Updated
- **`file/path.tsx`**: What was changed and why

### Fixed
- **`file/path.tsx`**: What bug was fixed

### Architecture Notes
- Important decisions or patterns other AIs should know about
- Warnings about gotchas or edge cases
```

Rules:
- Use the ACTUAL date, not a placeholder
- List EVERY file you created or modified
- Include architecture notes for non-obvious decisions
- If you change a shared interface, note all files that were updated as a result

---

## 6. File Ownership & Conflict Avoidance

These files are shared across features and modified frequently. Take extra care:

| File | Risk | Rule |
|------|------|------|
| `shared/types.ts` | High | Append new types at the bottom. Never reorder existing types. |
| `shared/ipcChannels.ts` | High | Append new channels. Never rename existing ones. |
| `preload/index.ts` | High | Append new API sections. Never change existing method signatures. |
| `App.tsx` | High | Add new panels at the end, before the closing `</>`. |
| `storeService.ts` | Medium | Append new CRUD sections. Don't modify existing functions unless fixing a bug. |
| `constants.ts` | Medium | Append new layout keys. Don't change existing default values. |

---

## 7. Code Style

- TypeScript strict mode
- Functional React components (no classes)
- Inline styles for HUD components (no CSS modules) — the HUD overlay needs transparent backgrounds
- Use `motion.*` from framer-motion for animations
- Monospace font for HUD text (`'Rajdhani', 'Orbitron', monospace`)
- Color scheme: cyan `#00e0ff` primary, dark backgrounds `rgba(2,8,18,0.92)`

---

## 8. Common Pitfalls

1. **Don't forget the preload bridge.** If you add an IPC handler but don't expose it in `preload/index.ts`, the renderer can't call it.
2. **Broadcast changes.** After mutating data in main process, always send a `changed` event so the renderer stays in sync.
3. **DraggablePanel needs a layoutKey.** If you add a new panel without a matching key in `HudLayoutConfig`, position won't persist.
4. **Test in both modes.** Water mode is click-through — make sure your panel works in both Water and Ice modes.
5. **AI rate limits.** Gemini free tier is 15 RPM / 1500/day. Don't add features that spam the AI API.
6. **electron-store schema changes.** If you add a new top-level key to `AtlasStoreSchema`, add a default value in the store constructor.

---

## 9. Current AI Capabilities (for reference)

The Atlas AI chatbot can:
- Control Pomodoro timer (start/pause/resume/stop)
- Create, update, delete tasks
- Log hours to tasks
- Create, update, delete projects
- Log hours to projects
- Run terminal commands (with safety checks)
- Open applications
- Query productivity stats via context

---

## 10. Contact / Coordination

If multiple AIs are working simultaneously:
- Each AI should work on SEPARATE files when possible
- Use the changelog to communicate what you're working on
- If you need to modify a shared file, check the changelog first to see if another AI recently changed it
- Prefer creating new files over modifying existing ones when adding new features
- If you encounter code from another AI session that seems broken, fix it and note it in your changelog entry
