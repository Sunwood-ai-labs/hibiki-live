<div align="center">
  <img src="./docs/public/banner.svg" alt="Hibiki Live Banner" width="100%" />

  <h1>Hibiki Live</h1>

  <p>
    A J.A.R.V.I.S.-inspired holographic HUD web studio for real-time bidirectional voice, camera, screen sharing, and live transcription powered by the Gemini Live API.
  </p>

  <p>
    <a href="https://github.com/Sunwood-ai-labs/hibiki-live/actions/workflows/ci.yml"><img src="https://github.com/Sunwood-ai-labs/hibiki-live/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/Sunwood-ai-labs/hibiki-live/actions/workflows/deploy-pages.yml"><img src="https://github.com/Sunwood-ai-labs/hibiki-live/actions/workflows/deploy-pages.yml/badge.svg" alt="Deploy Docs" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-00E5FF.svg" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/React-19-38BDF8.svg" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-F59E0B.svg" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Gemini_Live_API-v1beta-0EA5E9.svg" alt="Gemini Live API" />
  </p>

  <p>
    <strong>Language:</strong>
    English | <a href="./README.ja.md">日本語</a>
    &nbsp;&bull;&nbsp;
    <strong>Docs:</strong>
    <a href="https://sunwood-ai-labs.github.io/hibiki-live/">English Docs</a> |
    <a href="https://sunwood-ai-labs.github.io/hibiki-live/ja/">日本語ドキュメント</a>
  </p>
</div>

## ✨ Overview

**Hibiki Live** pairs an Express + WebSocket proxy server with a React 19 holographic HUD interface so you can talk to Gemini in real time without exposing your `GEMINI_API_KEY` to the browser.

- **Real-time voice conversation**: Streams 16 kHz PCM microphone audio to Gemini Live and plays back 24 kHz PCM responses with barge-in interruption support.
- **Multimodal vision**: Toggle live camera (`camera`) or screen sharing (`display-capture`) feeds inside holographic HUD frames.
- **Holographic core visualizer**: Multi-ring reactive core HUD, live input/output audio meters, link uptime counters, and status telemetry.
- **Live transcript & text commands**: View real-time input/output transcripts, filter by speaker (`ALL` / `USER` / `CORE`), copy or clear logs, and send supplemental text commands mid-session.
- **Configurable live engine**: Switch between Standard Live (`gemini-3.8-live`) and Extended Thinking Live (`gemini-3.8-live-extended-thinking`), select from 5 voices (`Zephyr`, `Kore`, `Puck`, `Charon`, `Fenrir`), and customize role presets or system instructions.

## 🚀 Quick Start

### Prerequisites

- Node.js 22+
- A valid `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone and install

```bash
git clone https://github.com/Sunwood-ai-labs/hibiki-live.git
cd hibiki-live
npm install --legacy-peer-deps
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and set your API key:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

### 3. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000` in Google Chrome or Microsoft Edge, then click **`対話を開始` (`INITIATE LINK`)** to start a live session.

> [!NOTE]
> For screen sharing (`getDisplayMedia`), open the app directly in a top-level browser tab (Chrome / Edge). Embedded iframe previews (such as Google AI Studio's built-in preview frame) may block `display-capture` via Permissions-Policy.

## 🧩 Architecture

```text
Browser (React 19 + HUD + Web Audio / MediaDevices)
   │  WebSocket (/ws/live)
   │  - PCM 16kHz audio chunks, JPEG video frames, text prompts
   ▼
Express + ws Server (server.ts)
   │  @google/genai (v1beta Live API)
   │  - Server-side GEMINI_API_KEY injection
   │  - GET /api/health
   ▼
Gemini Live API (gemini-3.8-live / gemini-3.8-live-extended-thinking)
```

## 📁 Repository Structure

```text
hibiki-live/
├── server.ts                       # Express + WebSocket proxy to Gemini Live API
├── src/
│   ├── App.tsx                     # Main holographic HUD layout
│   ├── components/
│   │   ├── LiveStage.tsx           # Central core visualizer & video overlay stage
│   │   ├── WaveformVisualizer.tsx  # Reactive J.A.R.V.I.S.-style ring canvas
│   │   ├── HudAudioMeter.tsx       # MIC IN / CORE OUT level meters
│   │   ├── HudCornerBrackets.tsx   # Tactical HUD frame accents
│   │   ├── ControlDock.tsx         # Mic, camera, screen share, audio, settings dock
│   │   ├── SettingsDrawer.tsx      # Engine mode, voice, role presets & instructions
│   │   └── TranscriptPanel.tsx     # Live transcript log, filters & text input
│   ├── hooks/
│   │   └── useGeminiLiveSession.ts # WebSocket, Web Audio PCM & MediaDevices controller
│   └── utils/                      # PCM conversion & transcript helpers (+ tests)
├── docs/                           # Bilingual VitePress documentation
├── metadata.json                   # AI Studio capability & frame permission manifest
└── .github/workflows/              # CI and GitHub Pages deployment workflows
```

## 🛠️ Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite middleware development server on port `3000` |
| `npm run build` | Build production frontend assets with Vite into `dist/` |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run preview` | Preview the Vite production bundle |

## 📚 Documentation

Full bilingual documentation is hosted via VitePress on GitHub Pages:

- **English**: https://sunwood-ai-labs.github.io/hibiki-live/
  - [Getting Started](https://sunwood-ai-labs.github.io/hibiki-live/guide/getting-started)
  - [Usage & HUD Guide](https://sunwood-ai-labs.github.io/hibiki-live/guide/usage)
  - [Architecture](https://sunwood-ai-labs.github.io/hibiki-live/guide/architecture)
  - [Troubleshooting](https://sunwood-ai-labs.github.io/hibiki-live/guide/troubleshooting)
- **Japanese**: https://sunwood-ai-labs.github.io/hibiki-live/ja/

## 📄 License

This project is released under the [MIT License](./LICENSE).
