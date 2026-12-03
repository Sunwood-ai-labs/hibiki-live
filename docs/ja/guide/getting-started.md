# はじめに

このガイドでは、**Hibiki Live** をローカル環境または Google AI Studio で起動する手順を説明します。

## 前提環境

- **Node.js 22 以上**
- [Google AI Studio](https://aistudio.google.com/) の **Gemini API キー**
- モダンなデスクトップブラウザ（マイク・カメラ・画面共有の利用には **Google Chrome** または **Microsoft Edge** を推奨）

## インストール

```bash
git clone https://github.com/Sunwood-ai-labs/hibiki-live.git
cd hibiki-live
npm install --legacy-peer-deps
```

## 環境変数の設定

`.env.example` を `.env` にコピーします：

```bash
cp .env.example .env
```

`.env` に `GEMINI_API_KEY` を設定します：

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

| 変数名 | 必須 | 説明 |
| --- | --- | --- |
| `GEMINI_API_KEY` | はい | `server.ts` から Gemini Live API に接続するためのサーバー側 API キー |
| `PORT` | いいえ | Express + WebSocket サーバーの待受ポート（デフォルト: `3000`） |

## ローカル起動

```bash
npm run dev
```

Chrome または Edge で `http://localhost:3000` を開きます。サーバーの疎通は `GET /api/health` で確認できます。

## 本番ビルド

```bash
npm run build
NODE_ENV=production npm run start
```
