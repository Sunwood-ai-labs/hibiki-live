<div align="center">
  <img src="./docs/public/banner.svg" alt="Hibiki Live バナー" width="100%" />

  <h1>Hibiki Live</h1>

  <p>
    Gemini Live API によるリアルタイム双方向音声・カメラ・画面共有・リアルタイム文字起こしを備えた、J.A.R.V.I.S. 風ホログラフィック HUD Web アプリです。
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
    <strong>言語:</strong>
    <a href="./README.md">English</a> | 日本語
    &nbsp;&bull;&nbsp;
    <strong>ドキュメント:</strong>
    <a href="https://sunwood-ai-labs.github.io/hibiki-live/ja/">日本語ドキュメント</a> |
    <a href="https://sunwood-ai-labs.github.io/hibiki-live/">English Docs</a>
  </p>
</div>

## ✨ 概要

**Hibiki Live** は、Express + WebSocket プロキシサーバーと React 19 製のホログラフィック HUD UI を組み合わせ、`GEMINI_API_KEY` をブラウザ側に露出させずに Gemini Live API とリアルタイム対話できるスタジオアプリです。

- **リアルタイム双方向音声会話**: マイクの 16 kHz PCM 音声を送信し、Gemini の 24 kHz PCM 音声応答を低遅延で再生（割り込み発話にも対応）。
- **マルチモーダル視覚入力**: カメラ（`camera`）および画面共有（`display-capture`）をワンクリックで切り替え、ホログラムフレーム内に表示しながら AI と対話可能。
- **ホログラフィックコア HUD**: 音声レベル・状態に応じて変化する多重同心円ビジュアライザー、入出力オーディオメーター、稼働時間・接続テレメトリ表示。
- **リアルタイム文字起こし＆テキスト送信**: ユーザー・Gemini 双方の文字起こしをリアルタイム表示し、話者フィルター（`すべて` / `あなた` / `Gemini`）、コピー、クリア、テキスト補足送信に対応。
- **柔軟なセッション設定**: 標準ライブ（`gemini-3.8-live`）と拡張思考ライブ（`gemini-3.8-live-extended-thinking`）の切替、5種類の音声ボイス（`Zephyr`, `Kore`, `Puck`, `Charon`, `Fenrir`）、役割プリセット・システム指示の自由編集が可能。

## 🚀 クイックスタート

### 前提環境

- Node.js 22 以上
- [Google AI Studio](https://aistudio.google.com/) の `GEMINI_API_KEY`

### 1. クローンと依存パッケージのインストール

```bash
git clone https://github.com/Sunwood-ai-labs/hibiki-live.git
cd hibiki-live
npm install --legacy-peer-deps
```

### 2. 環境変数の設定

```bash
cp .env.example .env
```

`.env` を編集して API キーを設定します：

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

### 3. 開発サーバーの起動

```bash
npm run dev
```

Google Chrome または Microsoft Edge で `http://localhost:3000` を開き、**`対話を開始`（`INITIATE LINK`）** をクリックしてライブ接続を開始します。

> [!NOTE]
> 画面共有（`getDisplayMedia`）を利用する場合は、Google Chrome / Edge などの通常のトップレベルタブで開いてください。Google AI Studio の内蔵プレビューなどの iframe 環境では、Permissions-Policy により `display-capture` がブロックされる場合があります。

## 🧩 アーキテクチャ

```text
ブラウザ (React 19 + HUD + Web Audio / MediaDevices)
   │  WebSocket (/ws/live)
   │  - PCM 16kHz 音声チャンク、JPEG 映像フレーム、テキスト送信
   ▼
Express + ws サーバー (server.ts)
   │  @google/genai (v1beta Live API)
   │  - サーバー側で GEMINI_API_KEY を安全に付与
   │  - GET /api/health
   ▼
Gemini Live API (gemini-3.8-live / gemini-3.8-live-extended-thinking)
```

## 📁 リポジトリ構成

```text
hibiki-live/
├── server.ts                       # Gemini Live API への Express + WebSocket プロキシ
├── src/
│   ├── App.tsx                     # メインのホログラフィック HUD レイアウト
│   ├── components/
│   │   ├── LiveStage.tsx           # 中央コアビジュアライザー＆映像オーバーレイ
│   │   ├── WaveformVisualizer.tsx  # J.A.R.V.I.S. 風の多重リング Canvas 演出
│   │   ├── HudAudioMeter.tsx       # MIC IN / CORE OUT オーディオレベルメーター
│   │   ├── HudCornerBrackets.tsx   # HUD 四隅のコーナーフレーム装飾
│   │   ├── ControlDock.tsx         # マイク・カメラ・画面共有・音声出力・設定ドック
│   │   ├── SettingsDrawer.tsx      # エンジン・ボイス・役割プリセット・指示設定
│   │   └── TranscriptPanel.tsx     # リアルタイム文字起こしログ＆テキスト送信
│   ├── hooks/
│   │   └── useGeminiLiveSession.ts # WebSocket・Web Audio PCM・MediaDevices 制御
│   └── utils/                      # PCM 変換・文字起こしユーティリティ（テスト付き）
├── docs/                           # VitePress バイリンガルドキュメント
├── metadata.json                   # AI Studio 機能・フレーム権限マニフェスト
└── .github/workflows/              # CI および GitHub Pages デプロイワークフロー
```

## 🛠️ 利用可能なスクリプト

| コマンド | 説明 |
| --- | --- |
| `npm run dev` | Express + Vite ミドルウェア開発サーバーをポート `3000` で起動 |
| `npm run build` | Vite で本番用フロントエンドを `dist/` にビルド |
| `npm run lint` | TypeScript の型チェックを実行（`tsc --noEmit`） |
| `npm run preview` | Vite の本番ビルドをプレビュー |

## 📚 ドキュメント

GitHub Pages 上で VitePress 製の英語／日本語ドキュメントを公開しています：

- **日本語**: https://sunwood-ai-labs.github.io/hibiki-live/ja/
  - [はじめに（Getting Started）](https://sunwood-ai-labs.github.io/hibiki-live/ja/guide/getting-started)
  - [使い方・HUD ガイド](https://sunwood-ai-labs.github.io/hibiki-live/ja/guide/usage)
  - [アーキテクチャ](https://sunwood-ai-labs.github.io/hibiki-live/ja/guide/architecture)
  - [トラブルシューティング](https://sunwood-ai-labs.github.io/hibiki-live/ja/guide/troubleshooting)
- **English**: https://sunwood-ai-labs.github.io/hibiki-live/

## 📄 ライセンス

本プロジェクトは [MIT License](./LICENSE) のもとで公開されています。
