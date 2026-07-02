# Atlas AI Changelog

All AI-generated features, debugging sessions, and modifications are logged here.

---

## 2026-03-15 - Delete Chat + White Neon Theme + Bigger HUD Titles (Claude Opus 4.6)

### New Feature: Delete Chat Messages
- **`src/renderer/stores/aiStore.ts`**: Added `deleteMessage(id)` action to remove individual messages by ID
- **`src/renderer/components/ai/ChatPanel.tsx`**:
  - Added "Clear" button in chat header to delete all messages (with confirmation dialog)
  - Added per-message delete button (red X) that appears on hover over any message bubble
  - Both user and Atlas messages can be deleted individually

### Theme Change: Neon Cyan/Green → White Neon
- **`src/renderer/styles/global.css`**: All CSS variables updated — primary changed from `#00f0ff` (cyan) to `#e0e8ff` (white neon), success from `#00ff88` (green) to `#e0e8ff`, text colors softened to cool gray-blue tones
- **`src/renderer/styles/hud.css`**: All `rgba(0, 240, 255, ...)` and `rgba(0, 255, 136, ...)` replaced with `rgba(224, 232, 255, ...)`
- **`src/renderer/styles/animations.css`**: Glow/ring animations updated to white neon
- **`src/renderer/styles/timer.css`**: Timer accent colors updated
- **`src/renderer/styles/settings.css`**: Settings UI accent colors updated
- **All component files**: Inline style colors (`#00f0ff`, `#00e0ff`, `#00e676`, `#c0f0f0`, etc.) replaced with white neon equivalents across ChatPanel, HudOverlay, HudFrame, ProjectPanel, ProjectForm, DraggablePanel, ModeIndicator, TaskHudBadge, TaskForm, XpCircle, DailyHoursPanel, JarvisOrb, AtlasOrb, MeditateOverlay, DisplaySettings, StatisticsSettings, HudElementsSettings, LevelUpAnimation, ProjectList, PanelApp

### Visual: Bigger HUD Titles
- **`src/renderer/components/hud/HudFrame.tsx`**: Title font size increased from 9px → 13px. Enhanced text-shadow with triple-layer glow for better visibility. Background darkened slightly, padding increased. Divider line made more visible (opacity 25% → 40%)

### Architecture Notes
- White neon palette: primary `#e0e8ff`, ice accent `#d0d8f0`, text `#d0d8e8`, muted `#7a8298`, dim `#404860`
- HudFrame default accent now `#e0e8ff`. HudOverlay passes `#e0e8ff` (water) / `#d0d8f0` (ice)
- Delete chat is purely frontend (Zustand store) — no backend/IPC changes needed since messages aren't persisted

---

## 2026-03-13 - Multi-Window Panel Architecture + Features (Claude Opus 4.6)

### Created
- **`panel.html`**: New HTML entry point for panel windows
- **`src/renderer/panelMain.tsx`**: Entry point for panel renderer
- **`src/renderer/PanelApp.tsx`**: Panel renderer — reads `?panel=` query param, renders matching panel
- **`src/main/windows/panelWindows.ts`**: Panel window manager — creates individual BrowserWindows per panel, auto-saves bounds
- **`src/renderer/components/hud/DailyHoursPanel.tsx`**: Daily Hours HUD panel with circular progress ring

### Updated
- **`src/main/index.ts`**: Creates panel windows at startup, broadcasts shortcuts to all panels
- **`src/main/ipc/modeHandlers.ts`**: Mode toggle applies to both overlay + all panel windows (Water=click-through, Ice=interactive)
- **`src/main/ipc/taskHandlers.ts`**, **`projectHandlers.ts`**, **`timerHandlers.ts`**, **`aiHandlers.ts`**, **`handlers.ts`**: Added `broadcastToPanels` for all IPC events
- **`src/renderer/App.tsx`**: Now overlay-only (mode indicator, break, meditate, level-up)
- **`src/shared/types.ts`**: Added `showInHud` to Task, `dailyHours` to layout/visibility, `dayStartHour` to settings
- **`vite.config.ts`**: Added `panel` entry
- **`docs/AI_GUIDELINES.md`**: Full documentation of multi-window architecture and mode rules

### Fixed
- Duplicate project/task bug (removed optimistic add from Zustand stores)
- Position persistence (replaced -1 sentinels, deep merge for nested settings)

### Architecture Notes
- **Each HUD panel = its own BrowserWindow**. IPC broadcasts MUST go to both `hudWindow` AND `broadcastToPanels()`
- Water mode: `setIgnoreMouseEvents(true, {forward:true})` on all panels
- Ice mode: `setIgnoreMouseEvents(false)` on all panels — draggable to any monitor

---

## 2026-03-13 - Bug Fixes + Display Selection + Repetitive Task Statistics (Claude Opus 4.6)

### Fixed
- **`src/renderer/components/hud/DraggablePanel.tsx`**: Fixed HUD panels not remembering position/size across sessions. Root cause: stale closure bug in mouseup handler — React batches state updates, so `pos` and `size` captured in the closure were outdated when persisting. Fix: added `posRef`/`sizeRef` to always reference the latest values. Also fixed `persist` using stale `settings` from closure by reading directly from the Zustand store via `getState()`. Also prevented settings sync from overwriting position while user is actively dragging/resizing.
- **`src/main/windows/hudWindow.ts`**: Fixed app not showing in Windows 11 taskbar. Added `show: false` with `ready-to-show` pattern, window icon, title, and `setAlwaysOnTop('floating')` for proper taskbar registration with transparent frameless windows.
- **`src/main/services/aiService.ts`**: Improved chatbot error handling — added console logging for debugging, removed history-poisoning on error (pops failed user message from history instead of clearing all), better error messages shown to user.
- **`src/renderer/components/ai/ChatPanel.tsx`**: Added retry logic (3 attempts with 1s delay) for AI status check on mount, preventing race condition where renderer checks status before main process handlers are registered.

### Created
- **`src/renderer/components/settings/DisplaySettings.tsx`**: Display/monitor selector in Settings. Lists all connected displays with resolution info, allows switching which monitor the HUD appears on. HUD window moves immediately on selection.
- **`src/renderer/components/settings/StatisticsSettings.tsx`**: Statistics tab for repetitive tasks. Shows per-task completion stats: total completions, average/min/max duration, last 7/30 day summaries, recent completion history. Includes "+ Log Completion" modal to record task completion times with optional notes.

### Updated
- **`src/shared/types.ts`**: Added `isRepetitive?: boolean` to `Task` interface. Added `TaskCompletionLog` interface (taskId, date, startedAt, completedAt, durationMinutes, notes). Added `taskCompletionLogs` to `AtlasStoreSchema`. Added `displayId?: number` to `AtlasSettings`.
- **`src/shared/ipcChannels.ts`**: Added `TASK_COMPLETION_LOG`, `TASK_COMPLETION_LOGS_GET`, `TASK_COMPLETION_STATS`, `DISPLAY_LIST`, `DISPLAY_SET` IPC channels.
- **`src/main/services/storeService.ts`**: Added `taskCompletionLogs` default to store. Added functions: `getTaskCompletionLogs`, `getTaskCompletionLogsForTask`, `addTaskCompletionLog`, `getTaskCompletionStats` (computes avg/min/max/7d/30d).
- **`src/main/ipc/taskHandlers.ts`**: Added IPC handlers for task completion log CRUD and stats queries.
- **`src/main/ipc/handlers.ts`**: Added `DISPLAY_LIST` and `DISPLAY_SET` IPC handlers. Display list returns all monitors with resolution and primary flag. Display set moves HUD window to selected display immediately.
- **`src/main/utils/constants.ts`**: Increased default panel sizes (tasks: 380x280, xpCircles: 380x240, timer: 280x300, chat: 400x400, projects: 440x380).
- **`src/preload/index.ts`**: Added `display.list()`, `display.set()` APIs. Added `tasks.logCompletion()`, `tasks.getCompletionLogs()`, `tasks.getCompletionStats()` APIs.
- **`src/renderer/SettingsApp.tsx`**: Added "Statistics" and "Display" tabs to settings sidebar.
- **`src/renderer/components/tasks/TaskForm.tsx`**: Added "Repetitive Task" toggle with description. Passes `isRepetitive` through onSave handler.

### Architecture Notes
- Display selection uses `screen.getAllDisplays()` to enumerate monitors. The selected display index is persisted in settings. On selection, the HUD window bounds are set to the target display's bounds immediately.
- Task completion logs are separate from XP/hour logs. They record each individual completion instance for repetitive tasks, enabling duration analysis. Stats are computed server-side (main process) to keep the renderer lightweight.
- DraggablePanel now uses refs (`posRef`, `sizeRef`) to avoid stale closures in event handlers. The `persist` function reads settings from `useSettingsStore.getState()` instead of capturing from the closure.

---

## 2026-03-12 - Meditate Mode + Timer Chime Sound (Claude Opus 4.6)

### Created
- **`src/renderer/components/meditate/MeditateOverlay.tsx`**: Full-screen black meditation overlay with:
  - **Setup phase**: Duration presets (1, 3, 5, 10, 15, 20, 30 min) + slider for 1–60 min custom
  - **Active phase**: Breathing animation (8s cycle), progress ring, countdown timer
  - **Done phase**: Completion screen with chime sound
  - Independent from Water/Ice mode — toggled via its own shortcut (Alt+M)
  - ESC key to exit at any time

### Updated
- **`src/renderer/utils/audioPlayer.ts`**: Added `playTimerChime()` — synthesized two-tone bell (C5→E5→G5) using Web Audio API oscillators. Used for both meditation completion and pomodoro phase transitions.
- **`src/shared/types.ts`**: Added `meditate` to `ShortcutConfig`
- **`src/main/utils/constants.ts`**: Default meditate shortcut: `Alt+M`
- **`src/main/index.ts`**: Registered meditate shortcut to send `shortcut:meditate` IPC event
- **`src/preload/index.ts`**: Added `meditate` event listener in `on` API
- **`src/renderer/App.tsx`**: Added `MeditateOverlay` component + meditate shortcut listener + pomodoro phase change chime via `playTimerChime()`
- **`src/renderer/components/settings/ShortcutSettings.tsx`**: Added "Toggle Meditate Mode" to shortcuts settings UI

### Architecture Notes
- Meditate mode is entirely renderer-side (no main process state). The shortcut sends an IPC event, the renderer toggles the overlay.
- The `playTimerChime()` function synthesizes audio procedurally — no sound files needed. It generates a C5→E5→G5 bell progression.
- Meditate overlay uses z-index 99999 to sit above everything including the HUD.

---

## 2026-03-12 - AI Chatbot Overhaul: Speed, Upward Chat, Task/Project Actions, Guidelines (Claude Opus 4.6)

### Created
- **`docs/AI_GUIDELINES.md`**: Multi-AI collaboration protocol document. Covers project architecture, conventions, changelog format, file ownership rules, conflict avoidance, and coordination guidelines for when multiple AIs work on the project simultaneously.

### Updated
- **`src/renderer/components/ai/ChatPanel.tsx`**:
  - Restructured chat to open UPWARD instead of downward. Messages area now uses `position: absolute; bottom: 100%` to float above the input bar, so it works correctly when the HUD is placed at the bottom-right corner.
  - Added `aiTtsReady` listener for background TTS audio delivery.

- **`src/main/services/aiService.ts`**:
  - **Speed improvement**: TTS generation is now non-blocking. Text response returns immediately while TTS generates in background and is delivered via IPC callback when ready. This cuts perceived response time roughly in half.
  - Reduced rate limit delay from 6500ms to 4000ms (~15 RPM).
  - Added `setTtsReadyCallback()` export for background TTS delivery.
  - **Full task/project action support**: Extended `AIAction` type with `task_update`, `task_delete`, `project_create`, `project_update`, `project_delete`, `project_log_hours`.
  - Rewrote `parseActions()` with comprehensive regex patterns for all new action types including multi-parameter parsing (e.g. `[ACTION:TASK_CREATE:name|priority|weeklyGoal]`).
  - Updated `SYSTEM_PROMPT` with complete action tag documentation so Gemini knows how to create/edit/delete tasks and projects.
  - Updated `buildContext()` to include active projects in the context sent to Gemini.

- **`src/main/ipc/aiHandlers.ts`**:
  - Added `AI_TTS_READY` IPC channel for background TTS delivery.
  - Set up `setTtsReadyCallback` on handler registration.
  - **Fixed `task_create`**: Was parsed but never executed — now creates task with proper ID, color, XP data init, and broadcasts `tasks:changed`.
  - Added full execution for: `task_update`, `task_delete`, `project_create`, `project_update`, `project_delete`, `project_log_hours`.
  - All actions broadcast appropriate change events to keep renderer in sync.

- **`src/preload/index.ts`**: Added `aiTtsReady` event listener for background TTS audio.

- **`src/renderer/App.tsx`**: Moved JARVIS orb default position from bottom-left (`x: 24`) to bottom-right (`x: innerWidth - 510`) adjacent to the chat input bar, so the Jarvis animation is near the chatbot by default.

### Architecture Notes
- TTS is now fully asynchronous: text returns immediately, TTS audio arrives via `ai:ttsReady` IPC event. If TTS fails or is slow, browser speech synthesis is used as immediate fallback in ChatPanel.
- AI can now manage both tasks and projects via action tags. The system prompt includes full action syntax documentation.
- The ChatPanel messages area uses absolute positioning (`bottom: 100%`) to expand upward from the input bar anchor point. This means the DraggablePanel height stays constant (just the input bar) while messages float above it.
- Other agents: When adding new AI-controllable actions, follow the pattern in `aiService.ts` (add type → add parser → add executor → update prompt).

---

## 2026-03-11 - SVG-Drawn Asymmetric HUD Frames (Claude Opus 4.6 - Session 1 cont.)

### Redesigned
- **`HudFrame.tsx`**: Complete rewrite using SVG-drawn frame borders with unique asymmetric shapes:
  - `notch` — Top-left notch/step with vertical line extending upward + horizontal connector; bottom-right angular cut with tick mark. Used for **Tasks**.
  - `angular` — Center angular peak on top edge with extending line + dot; horizontal connectors from left/right edges; bottom tick marks. Used for **Projects**.
  - `screen` — Thick rounded SVG rectangle (12px radius) with inner glow ring and status dots — monitor/display feel. Used for **Chat messages**.
  - `step` — Left edge has an indented step/bump midway with horizontal connector + dot; top-left diagonal cut line; right-edge tick marks. Used for **Timer**.
  - `open` — Only partial/broken borders with gaps: top edge split in center with diagonal decorative lines, left/right edges only at top/bottom segments, corner dots. Used for **XP/Experience**.
  - `pill` — Simple CSS pill shape (unchanged). Used for **Chat input bar**.
  - All frames use SVG `<path>` for the main border + extending `<line>`, `<circle>`, `<rect>` decorations
  - SVG glow filter applied to frame paths
  - Decorative elements extend 18-24px BEYOND frame boundaries (lines, dots, connectors)
  - Frame shapes are fully responsive via ResizeObserver

- **Default panel sizes updated** in `constants.ts`:
  - tasks: 340x200, xpCircles: 340x180, timer: 240x260, chat: 360x380, jarvis: 110x110, projects: 400x320
  - DraggablePanel: water mode uses `height: auto` (content-fit), ice mode uses explicit height

### Architecture Notes
- `HudVariant` type: `'notch' | 'angular' | 'screen' | 'step' | 'open' | 'pill'`
- SVG viewBox extends 24px in each direction for decorative overflow
- Other agents: use variant that contrasts with adjacent panels. `screen` is for enclosed display content, `open` for minimal feel

---

## 2026-03-11 - Varied HUD Shapes + JARVIS Fix (Claude Opus 4.6 - Session 1 cont.)

### Updated
- **`HudFrame.tsx`**: Added `variant` prop with 6 distinct shape styles:
  - `bracket` — sharp corners, L-brackets on top-left & bottom-right only, tick marks along top edge
  - `rounded` — 16px border-radius, dot accents, subtle ring decoration at top-left
  - `slant` — thick left accent border, rounded right side, diagonal decorative elements
  - `pill` — 50px border-radius (fully rounded capsule), no scan lines
  - `arc` — 20px left radius / 4px right (asymmetric), curved SVG accent on left edge
  - `minimal` — 8px radius, top accent border, diamond indicator
  - Each variant has unique title indicators and decorative elements

- **Panel variant assignments**:
  - Tasks → `bracket` (angular, tactical)
  - XP/Experience → `rounded` (smooth, organic)
  - Timer → `slant` (left accent bar, futuristic)
  - Projects → `arc` (asymmetric curved)
  - Chat messages → `minimal` (clean, subtle)
  - Chat input bar → `pill` (capsule shape)

- **`JarvisOrb.tsx`**: Fixed oval/stretch bug — now uses fixed 100x100 SVG viewBox that scales cleanly to any size. Square constraint wrapper prevents distortion. Added crosshair detail lines.

- **`ChatPanel.tsx`**: Input and button switched from angular clip-path to rounded (borderRadius: 20) to match pill frame. Accent colors updated to cyan scheme.

### Architecture Notes
- `HudFrame` `variant` prop: `'bracket' | 'rounded' | 'slant' | 'pill' | 'arc' | 'minimal'`
- Other agents: when adding new panels, pick a variant that feels different from adjacent panels
- The pill variant has extra horizontal padding (22px) and no scan lines

---

## 2026-03-11 - Sci-Fi HUD Frame v2 + Full Resize (Claude Opus 4.6 - Session 1 cont.)

### Updated
- **`HudFrame.tsx`**: Complete redesign to match sci-fi HUD reference image:
  - Prominent L-shaped corner brackets (cyan glowing bars at all 4 corners)
  - Tick marks along all 4 edges with gradient connecting lines
  - Title bar with bar indicators, diamond separator, segmented decorative line, status dots
  - Monospace uppercase title text with text-shadow glow
  - Subtle scan-line overlay (cyan-tinted)
  - Dark background (rgba(2,8,18,0.92)) for true black HUD look
  - Default accent color changed to `#00e0ff` (cyan) matching reference image

- **`DraggablePanel.tsx`**: Full app-style resize from ALL edges and ALL corners:
  - 4 edge handles: top, bottom, left, right
  - 4 corner handles: top-left, top-right, bottom-left, bottom-right
  - Left/top edges properly shift position while resizing
  - Fixed `height` now tracked and applied (panels have explicit height)
  - Drag handle restyled to match HUD aesthetic (cyan accents, diamond separator)
  - Content area uses `overflow: hidden` inside explicit height container

- **`JarvisOrb.tsx`**: Now supports `size="auto"` — uses ResizeObserver to fill parent container, making it resizable via DraggablePanel

- **`App.tsx`**: JARVIS orb changed to `resizable={true}` with `size="auto"`

- **`ModeIndicator.tsx`**: Accent color updated to `#00e0ff` (Water) / `#00e676` (Ice)

- **`HudOverlay.tsx`**: Accent color updated to cyan scheme

### Architecture Notes
- `HudFrame` default accent is now `#00e0ff` (cyan). Other agents should pass this or let it default.
- `DraggablePanel` now sets explicit `height` on the container — children should fill available space
- JARVIS orb auto-sizes: pass `size="auto"` and it will measure its parent via ResizeObserver

---

## 2026-03-11 - Iron Man HUD Visual Overhaul (Claude Opus 4.6 - Session 1 cont.)

### Created
- **HudFrame** (`src/renderer/components/hud/HudFrame.tsx`) - NEW FILE
  - Reusable Iron Man / gaming-style panel frame replacing plain rectangles
  - Angled clip-path corners (octagonal shape instead of rounded rectangles)
  - SVG corner bracket decorations at all 4 corners
  - Top/bottom accent glow lines with gradient fade
  - Scan-line overlay (subtle horizontal lines for CRT/HUD feel)
  - Optional title bar with diamond indicator + decorative extending line
  - Outer glow shadow effect
  - `accentColor` prop: blue (#0070F3) in Water mode, green (#00E676) in Ice mode

### Updated (surgical edits only)
- **`src/renderer/components/hud/HudOverlay.tsx`**: All 3 panels (Tasks, XP, Timer) now wrapped in `<HudFrame>` with titled headers instead of plain div+panelStyle
- **`src/renderer/App.tsx`**: Projects panel wrapper replaced with `<HudFrame title="Projects">`; imported HudFrame
- **`src/renderer/components/ai/ChatPanel.tsx`**: Message area + input bar both wrapped in `<HudFrame>`; input field and send button use angled clip-path to match aesthetic
- **`src/renderer/components/hud/ModeIndicator.tsx`**: Redesigned from rounded pill to angled parallelogram shape with diamond indicator dot and glow
- **`src/renderer/components/hud/DraggablePanel.tsx`**: Drag handle bars made more opaque (0.3 → 0.5) with subtle background

### Architecture Notes
- `HudFrame` is the standard wrapper for all HUD panels — other agents should use `<HudFrame title="..." accentColor="...">` instead of plain divs with inline panelStyle
- The frame uses CSS `clip-path: polygon(...)` for angled corners — content inside must account for ~10px corner clips
- Accent color convention: `#0070F3` (Water/default), `#00E676` (Ice mode)

---

## 2026-03-11 - Projects System with Hour Tracking (Claude Opus 4.6 - Session 2)

### Created
- **Project Types** (`src/shared/types.ts` - appended)
  - `Project` interface: name, color, priority, tracking scopes, hour goals
  - `ProjectTimeLog` interface: per-day hour logs that compound into weekly/monthly
  - `TrackingScope` type: 'daily' | 'weekly' | 'monthly' (user picks any combo)

- **Project IPC Handlers** (`src/main/ipc/projectHandlers.ts`) - NEW FILE
  - CRUD: list, create, update, delete projects
  - Hour logging: logs hours for today, compounds existing entries
  - Log retrieval: fetch all time logs for a project
  - Broadcasts `projects:changed` event on mutations

- **Project Store Service** (`src/main/services/storeService.ts` - appended)
  - `getProjects`, `createProject`, `updateProject`, `deleteProject`
  - `logProjectHours` - adds hours to existing date entry or creates new one
  - `getProjectTimeLogsForProject` - filtered log retrieval
  - Cleanup: deleting a project also deletes its time logs

- **Project Zustand Store** (`src/renderer/stores/projectStore.ts`) - NEW FILE
  - Full CRUD + hour logging from renderer
  - Time logs cached per project ID
  - `loadAllLogs()` for initial data fetch

- **Project Panel** (`src/renderer/components/projects/ProjectPanel.tsx`) - NEW FILE
  - Separate HUD panel (not part of task HUD)
  - Per-project progress bars for daily/weekly/monthly hours
  - Daily hours auto-compound into weekly and monthly totals
  - Color-coded progress: blue gradient normal, green when goal exceeded
  - Inline "+ Log" button per project → modal for hour entry
  - Edit/delete controls per project card

- **Project Form** (`src/renderer/components/projects/ProjectForm.tsx`) - NEW FILE
  - Create/edit modal with name, color picker, priority selector
  - Tracking scope toggles: pick daily, weekly, monthly, or any combo
  - Conditional hour goal inputs (only shows for selected scopes)

### Updated (surgical appends only - no overwrites)
- `src/shared/types.ts`: Added `Project`, `ProjectTimeLog`, `TrackingScope` types; added `projects` to `HudLayoutConfig` and `AtlasStoreSchema`
- `src/shared/ipcChannels.ts`: Added 6 project IPC channels
- `src/main/services/storeService.ts`: Added project + time log persistence functions
- `src/main/ipc/handlers.ts`: Registered `registerProjectHandlers`
- `src/main/utils/constants.ts`: Added `projects` default layout position
- `src/preload/index.ts`: Added `projects` API bridge + `projectsChanged` event listener
- `src/renderer/App.tsx`: Added ProjectPanel in its own DraggablePanel, project store init + IPC sync

### Architecture Notes
- Projects are entirely separate from Tasks (different store, different IPC, different HUD panel)
- Time logs use date-keyed entries (YYYY-MM-DD) so daily hours naturally sum to weekly/monthly
- All changes were append-only to shared files to avoid conflicts with concurrent Claude session

---

## 2026-03-11 - HUD Layout Overhaul & JARVIS Orb (Claude Opus 4.6)

### Created
- **JARVIS Orb** (`src/renderer/components/ai/JarvisOrb.tsx`)
  - Iron Man / JARVIS-inspired HUD circle with 4 concentric SVG arc rings
  - Rings rotate at different speeds & directions using stroke-dasharray gaps
  - Outer tick marks ring (36 ticks), glowing cyan core with radial gradient
  - SVG glow filter (feGaussianBlur + feMerge) on all arcs
  - State-reactive: idle (slow spin), thinking (gold, medium), speaking (fast spin + waveform)
  - Standalone floating element, independent from chat panel

- **DraggablePanel** (`src/renderer/components/hud/DraggablePanel.tsx`)
  - Reusable wrapper: any HUD element becomes draggable + resizable in Ice mode
  - Drag handle bar (visible Ice mode only), resize handles (right, bottom, corner)
  - Persists position/size per-element to `settings.hudLayout` via electron-store
  - Click-through support for Ice mode hover detection

### Updated
- **`src/shared/types.ts`**: Added `ElementPosition`, `HudLayoutConfig` types; added `hudLayout` to `AtlasSettings`
- **`src/main/utils/constants.ts`**: Default positions for tasks, xpCircles, timer, chat, jarvis in `hudLayout`
- **`src/renderer/components/ai/AtlasOrb.tsx`**: Removed idle blinking animation; orb is now static when idle, only animates during `listening` state (push-to-talk)
- **`src/renderer/components/hud/HudOverlay.tsx`**: Refactored from single monolithic panel to individual `DraggablePanel` wrappers per element (tasks, XP circles, timer). Removed old drag/resize logic. Chat moved to App.tsx.
- **`src/renderer/App.tsx`**: Chat panel & JARVIS orb now wrapped in `DraggablePanel` for independent positioning. All 5 HUD elements independently draggable/resizable in Ice mode.
- **`src/renderer/components/ai/ChatPanel.tsx`**: Removed JarvisOrb embed (now standalone)

### Fixed
- **Water/Ice mode positioning**: Both modes now use the same saved position. Previously Water mode forced `left:50%, top:12` while Ice used saved coords, causing layout jump on toggle.

### Architecture Notes
- Every HUD element (tasks, XP, timer, chat, JARVIS orb) is now independently draggable in Ice mode
- Positions persist across sessions via `settings.hudLayout` in electron-store
- JARVIS orb is NOT resizable (fixed 80px), all other panels are resizable
- Other agents: `DraggablePanel` expects `layoutKey` matching a key in `HudLayoutConfig` type — add new keys there when adding new panels

---

## 2026-03-11 - Phase 2: AI Integration Complete

### Created
- **Gemini AI Service** (`src/main/services/aiService.ts`)
  - Google Gemini 2.0 Flash integration with free tier
  - System prompt with Atlas personality rules
  - Rate limiting (15 RPM) and daily limit tracking (1,400/day buffer)
  - Context-aware: sends current tasks, XP, timer state with each message
  - Action tag parsing: AI can control timer, tasks, run commands via [ACTION:...] tags
  - Chat session management with reset capability

- **Desktop Control Service** (`src/main/services/desktopControlService.ts`)
  - Command execution via PowerShell with 30s timeout
  - Command safety checking: blocks rm -rf, format, del /f and destructive patterns
  - Password verification for destructive actions
  - Application launcher with 25+ common app mappings
  - Window move/resize via Win32 API (PowerShell interop)

- **AI IPC Handlers** (`src/main/ipc/aiHandlers.ts`)
  - Full IPC bridge: send messages, get stats, reset chat, run commands, open apps
  - Automatic action execution from AI responses
  - AI state change notifications to renderer (idle/listening/thinking/speaking)

- **Atlas Orb Animation** (`src/renderer/components/ai/AtlasOrb.tsx`)
  - Procedural animated orb with 4 states:
    - Idle: slow breathing pulse (blue)
    - Listening: waveform bars + rapid pulse (green)
    - Thinking: spinning rotation (gold)
    - Speaking: rhythmic pulse (light blue)
  - Ripple ring effect, state label, click to toggle chat

- **Chat Panel** (`src/renderer/components/ai/ChatPanel.tsx`)
  - Full chat interface with message history
  - User and Atlas message bubbles with timestamps
  - Auto-scroll, auto-focus, keyboard Enter to send
  - AI status indicator (connected/request count)
  - TTS: speaks AI responses via Web Speech API

- **Voice Input** (`src/renderer/components/ai/VoiceInput.tsx`)
  - Push-to-talk via Web Speech API (browser-native STT)
  - Triggered by customizable shortcut key (default: Alt+T)
  - Feeds transcript to AI, response spoken back via TTS

- **AI Store** (`src/renderer/stores/aiStore.ts`)
  - Zustand store for AI state, messages, initialization status

### Updated
- `src/main/index.ts`: dotenv loading, AI initialization, push-to-talk shortcut
- `src/preload/index.ts`: AI API bridge (send, stats, reset, runCommand, openApp, verifyPassword)
- `src/shared/ipcChannels.ts`: AI channel definitions
- `src/renderer/App.tsx`: ChatPanel + VoiceInput integration, push-to-talk event handling
- `src/renderer/components/hud/HudOverlay.tsx`: ChatPanel added to HUD
- `vite.config.ts`: @google/generative-ai and dotenv externalized

### Dependencies Added
- `@google/generative-ai` - Gemini SDK
- `dotenv` - Environment variable loading

---

## 2026-03-10 - Phase 1: Core HUD Complete

### Created
- Project scaffolding with Electron + React + TypeScript + Vite
- Full directory structure
- Shared types and IPC channel definitions
- Documentation files (TOOLS_AND_LIBRARIES, FEATURES, AI_MODEL_FEATURES)
- Configuration files (tsconfig, vite.config, .env.example, .gitignore)
- Electron main process with multi-window management
- Water/Ice mode switching via setIgnoreMouseEvents
- Task CRUD with priorities (hot/medium/low)
- XP circular progress system with level-up animations
- Pomodoro timer with auto-hour logging
- Inactivity detection via Win32 GetLastInputInfo
- Big alert system with fullscreen overlay
- Email notifications via nodemailer
- Settings app (theme, transparency, shortcuts, email, pomodoro config)

### Architecture Decisions
- Electron multi-window: HUD (transparent overlay) + Settings (normal window) + Alert (fullscreen)
- Water/Ice mode via Electron's setIgnoreMouseEvents API
- electron-store for JSON persistence (no database needed)
- Zustand for React state management
- koffi for Windows API FFI (inactivity detection)
- Framer Motion for animations
