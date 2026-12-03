# Architecture

Hibiki Live separates browser media capture from Gemini Live API authentication using a lightweight Express + WebSocket proxy.

## System Flow

```text
Browser (React 19 + HUD)
  ├─ Web Audio API (16 kHz PCM capture / 24 kHz PCM playback)
  ├─ MediaDevices (camera & screen capture JPEG frames)
  └─ WebSocket (/ws/live)
        │
        ▼
Express + ws Server (server.ts)
  ├─ GET /api/health
  ├─ WebSocket upgrade on /ws/live
  └─ @google/genai (v1beta) live.connect()
        │
        ▼
Gemini Live API
  ├─ gemini-3.8-live
  └─ gemini-3.8-live-extended-thinking
```

## Frontend Modules (`src/`)

- `src/hooks/useGeminiLiveSession.ts`: Manages WebSocket lifecycle, PCM encoding/decoding, microphone/camera/screen streams, and transcript state.
- `src/components/LiveStage.tsx`: Houses the central core visualizer and holographic video feed overlay.
- `src/components/WaveformVisualizer.tsx`: Canvas-based reactive multi-ring visualizer.
- `src/components/HudAudioMeter.tsx`: Displays `MIC IN` and `CORE OUT` levels in dB.
- `src/components/ControlDock.tsx`: Tactical switches for audio, video, screen share, settings, and link state.
- `src/components/SettingsDrawer.tsx`: Model mode, voice, role presets, and custom system instruction editor.
- `src/components/TranscriptPanel.tsx`: Real-time transcript viewer with speaker filters, copy/clear actions, and text input.

## Backend Proxy (`server.ts`)

- Reads `GEMINI_API_KEY` from the server environment so credentials never reach the client bundle.
- Validates requested voice names (`Zephyr`, `Puck`, `Charon`, `Kore`, `Fenrir`) and sanitizes system instructions.
- Streams `audio`, `video`, `text`, and `audioStreamEnd` events bidirectionally between the browser and Gemini Live API.
