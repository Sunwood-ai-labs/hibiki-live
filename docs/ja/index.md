---
layout: home

hero:
  name: "Hibiki Live"
  text: "Gemini Live 向けホログラフィック HUD"
  tagline: "リアルタイム双方向音声・カメラ・画面共有・リアルタイム文字起こしを備えた、J.A.R.V.I.S. 風のマルチモーダル対話スタジオ。"
  image:
    src: /logo.svg
    alt: Hibiki Live ロゴ
  actions:
    - theme: brand
      text: はじめに
      link: /ja/guide/getting-started
    - theme: alt
      text: 使い方・HUD ガイド
      link: /ja/guide/usage
    - theme: alt
      text: English Docs
      link: /

features:
  - title: リアルタイム双方向音声
    details: 16 kHz PCM マイク音声を Gemini Live にストリーミングし、24 kHz PCM の音声応答を割り込み対応で再生します。
  - title: カメラ・画面共有対応
    details: カメラ映像や画面共有をワンクリックで切り替え、HUD フレーム内に表示しながら Gemini と視覚共有できます。
  - title: ホログラフィックコア HUD
    details: 音声・応答状態に連動する多重同心円ビジュアライザー、MIC IN / CORE OUT メーター、稼働テレメトリを搭載。
  - title: 安全な WebSocket プロキシ
    details: Express + ws サーバー側で GEMINI_API_KEY を保持し、/ws/live 経由で安全かつ低遅延に接続します。
---
