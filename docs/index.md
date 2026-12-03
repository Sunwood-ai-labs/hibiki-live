---
layout: home

hero:
  name: "Hibiki Live"
  text: "Holographic HUD for Gemini Live"
  tagline: "Real-time bidirectional voice, camera, screen sharing, and live transcription in a J.A.R.V.I.S.-inspired web studio."
  image:
    src: /logo.svg
    alt: Hibiki Live Logo
  actions:
    - theme: brand
      text: Getting Started
      link: /guide/getting-started
    - theme: alt
      text: Usage & HUD Guide
      link: /guide/usage
    - theme: alt
      text: 日本語ドキュメント
      link: /ja/

features:
  - title: Bidirectional Live Voice
    details: Streams 16 kHz PCM microphone audio to Gemini Live and plays back 24 kHz PCM responses with barge-in support.
  - title: Camera & Screen Sharing
    details: Toggle live optical camera or screen capture feeds inside tactical HUD frames so Gemini sees what you see.
  - title: Holographic Core HUD
    details: Reactive multi-ring core visualizer, MIC IN / CORE OUT meters, live uptime telemetry, and responsive layout.
  - title: Secure WebSocket Proxy
    details: Keeps GEMINI_API_KEY strictly on the Express + ws server side while streaming low-latency sessions over /ws/live.
---
