# アーキテクチャ

Hibiki Live は、軽量な Express + WebSocket プロキシを介してブラウザのメディア入出力と Gemini Live API の認証を分離しています。

## システム構成

```text
ブラウザ (React 19 + HUD)
  ├─ Web Audio API (16 kHz PCM 入力 / 24 kHz PCM 再生)
  ├─ MediaDevices (カメラ・画面共有の JPEG フレーム送信)
  └─ WebSocket (/ws/live)
        │
        ▼
Express + ws サーバー (server.ts)
  ├─ GET /api/health
  ├─ /ws/live の WebSocket アップグレード処理
  └─ @google/genai (v1beta) live.connect()
        │
        ▼
Gemini Live API
  ├─ gemini-3.8-live
  └─ gemini-3.8-live-extended-thinking
```

## フロントエンド構成（`src/`）

- `src/hooks/useGeminiLiveSession.ts`: WebSocket 接続、PCM エンコード／デコード、マイク・カメラ・画面共有ストリーム、文字起こし状態を管理します。
- `src/components/LiveStage.tsx`: 中央のコアビジュアライザーとホログラフィック映像オーバーレイを表示します。
- `src/components/WaveformVisualizer.tsx`: 音量と状態に連動する Canvas ベースの多重リング演出です。
- `src/components/HudAudioMeter.tsx`: `MIC IN` / `CORE OUT` のレベルを dB 表示します。
- `src/components/ControlDock.tsx`: 音声・映像・画面共有・設定・接続制御の戦術スイッチ群です。
- `src/components/SettingsDrawer.tsx`: エンジンモード、音声ボイス、役割プリセット、システム指示の設定 UI です。
- `src/components/TranscriptPanel.tsx`: 話者フィルター・コピー・クリア・テキスト送信を備えたリアルタイム文字起こしパネルです。

## バックエンドプロキシ（`server.ts`）

- サーバー環境変数から `GEMINI_API_KEY` を読み込み、クライアント側へ鍵が露出しないようにします。
- 音声ボイス名（`Zephyr`, `Puck`, `Charon`, `Kore`, `Fenrir`）の検証とシステム指示のサニタイズを行います。
- `audio`, `video`, `text`, `audioStreamEnd` の各イベントをブラウザと Gemini Live API 間で双方向中継します。
