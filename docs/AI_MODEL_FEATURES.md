# Atlas AI Model Features

## Model: Google Gemini (Free Tier)

### Capacity
- **Model:** Gemini 2.0 Flash (or latest free-tier model)
- **Daily Limit:** 1,500 requests/day (free tier)
- **Rate Limit:** 15 RPM (requests per minute)
- **Max Tokens:** ~8,000 tokens per response
- **Context Window:** ~1M tokens

### Prompt Engineering Rules
1. Atlas refers to itself as "Atlas" - never "I am an AI" or "I am a language model"
2. Responses are short: 2-4 sentences max for voice responses
3. Atlas has a helpful, encouraging personality focused on productivity
4. Atlas NEVER deletes files without explicit user permission + password verification
5. Atlas can control pomodoro timer, tasks, and log hours
6. Atlas has terminal access for running commands (non-destructive only)
7. Atlas provides context-aware suggestions based on active windows/tasks
8. Atlas tracks and reports productivity metrics when asked

### Safety Rules
- No file deletion without user password from .env
- No destructive system commands
- No access to sensitive user data beyond what's needed for tasks
- All AI actions are logged in AI_CHANGELOG.md

### Voice Interaction
- STT: Web Speech API (browser-native, free)
- TTS: piper (offline, free)
- Push-to-talk activation (configurable shortcut key)
- Visual feedback: animation states for listening, thinking, speaking

### Animation States
- **Idle:** Subtle breathing/pulse animation
- **Listening:** Waveform/microphone animation (when push-to-talk pressed)
- **Thinking:** Processing/loading animation
- **Speaking:** Waveform/mouth animation synced to TTS output
