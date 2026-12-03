# Getting Started

This guide walks you through running **Hibiki Live** locally or in Google AI Studio.

## Prerequisites

- **Node.js 22+**
- A **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)
- A modern desktop browser (**Google Chrome** or **Microsoft Edge** recommended for microphone, camera, and screen sharing)

## Installation

```bash
git clone https://github.com/Sunwood-ai-labs/hibiki-live.git
cd hibiki-live
npm install --legacy-peer-deps
```

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env`:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-side API key used by `server.ts` to connect to Gemini Live API |
| `PORT` | No | Listening port for the Express + WebSocket server (default: `3000`) |

## Run Locally

```bash
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge. You can verify the server health endpoint at `GET /api/health`.

## Production Build

```bash
npm run build
NODE_ENV=production npm run start
```
