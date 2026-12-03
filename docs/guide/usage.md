# Usage & HUD Controls

**Hibiki Live** presents all real-time controls in a tactical HUD layout.

## Starting and Ending a Live Link

1. Click **`対話を開始` (`INITIATE LINK`)** in the bottom control dock.
2. Wait until the top telemetry bar switches to **`ONLINE ライブ接続中`** (`ONLINE // LISTENING`).
3. Speak naturally into your microphone, or type supplemental messages in the right-hand transcript panel.
4. Click **`対話を終了` (`TERMINATE LINK`)** to cleanly close the session.

## Control Dock

| Control | Function |
| --- | --- |
| **マイク (`MIC READY` / `MIC MUTED`)** | Mute or unmute microphone input (16 kHz PCM). |
| **カメラ (`OPTICAL OFF`)** | Enable or disable live webcam frames sent to Gemini. |
| **画面共有 (`DISPLAY OFF`)** | Share a screen, window, or browser tab with Gemini. |
| **音声出力 (`AUDIO OUT` / `SPK MUTED`)** | Mute or unmute Gemini audio playback (24 kHz PCM). |
| **設定 (`SYS CONFIG`)** | Open the live session configuration drawer. |

## Session Configuration (`SYS CONFIG`)

- **Engine Mode**:
  - `標準ライブ（低遅延）` — `gemini-3.8-live`
  - `拡張思考ライブ（深い推論）` — `gemini-3.8-live-extended-thinking` (with configurable thinking level)
- **Voice Profile**: `Zephyr`, `Kore`, `Puck`, `Charon`, `Fenrir`
- **Role Presets**: General assistant, code review partner, English conversation coach, and visual design guide
- **System Instruction**: Freely editable custom instructions

## Live Transcript & Quick Commands

- Filter messages by **`すべて ALL`**, **`あなた USER`**, or **`Gemini CORE`**.
- Use **`コピー`** to copy the transcript or **`クリア`** to reset the log.
- Send text prompts during an active link via the bottom-right input box.
