# Atlas

> A gamified, always-on-top desktop HUD that turns focus, tasks, and habits into a game you actually want to play.

Atlas is a Windows productivity overlay built with Electron, React, and TypeScript. It floats above your work as a lightweight heads-up display: a Pomodoro timer, task and project tracking, an XP and leveling system, a built-in AI assistant with voice, and gentle nudges when you go idle.

## Features

- **Always-on-top HUD:** a compact, click-through overlay that stays out of the way until you need it.
- **Focus timer:** Pomodoro-style sessions wired into the XP system so finishing focus blocks earns progress.
- **Tasks and projects:** track work items and group them by project, all from the overlay.
- **XP and gamification:** earn experience and level up for completing focus sessions and tasks.
- **AI assistant:** an in-app assistant (Gemini, with optional OpenAI) that can answer questions and trigger desktop actions through a typed IPC layer.
- **Voice:** text-to-speech and voice interaction via ElevenLabs and Edge TTS.
- **Email glance:** surface important mail without leaving your flow.
- **Inactivity awareness:** detects when you step away and adapts.
- **Meditation and alerts:** built-in break and mindfulness prompts.
- **System tray:** quick controls and background running.

## Tech Stack

- **Runtime:** Electron (main, preload, and renderer processes with a secure IPC bridge)
- **UI:** React 19, TypeScript, Vite
- **State:** lightweight per-domain stores (timer, tasks, projects, XP, AI, settings)
- **AI:** Google Gemini (primary), OpenAI (optional), ElevenLabs and Edge TTS for voice
- **Platform services:** desktop control, email, tray, and inactivity services in the main process

## Architecture

The codebase separates concerns across the three Electron layers:

- `src/main` runs privileged work: window management, the tray, and services (AI, voice, email, desktop control, inactivity, storage). IPC handlers in `src/main/ipc` expose a typed, minimal API.
- `src/preload` bridges the main and renderer processes safely.
- `src/renderer` is the React UI, split into feature components (hud, timer, tasks, projects, xp, ai, meditate, settings) with a matching store per domain.

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# then fill in your own keys in .env

# 3. Run in development
npm run dev
```

Required environment variables (see `.env.example`): `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, and a local `USER_PASSWORD`. Real secrets are never committed.

## Notes

Atlas is a desktop application, so there is no hosted web demo. Clone and run it locally to try it.

---

Built by Muhammad Ali. Find more of my work on [my portfolio](https://mo.seeleco.co) and connect on [LinkedIn](https://www.linkedin.com/in/muhammad-ali-r-35a9762b4).
