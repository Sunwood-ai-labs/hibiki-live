import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Hibiki Live",
  description: "J.A.R.V.I.S.-style holographic HUD studio for Gemini Live API",
  base: "/hibiki-live/",
  cleanUrls: true,
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/hibiki-live/logo.svg" }],
  ],
  themeConfig: {
    logo: "/logo.svg",
    socialLinks: [
      { icon: "github", link: "https://github.com/Sunwood-ai-labs/hibiki-live" },
    ],
    search: {
      provider: "local",
    },
  },
  locales: {
    root: {
      label: "English",
      lang: "en-US",
      themeConfig: {
        nav: [
          { text: "Home", link: "/" },
          { text: "Getting Started", link: "/guide/getting-started" },
          { text: "Usage", link: "/guide/usage" },
          { text: "Architecture", link: "/guide/architecture" },
          { text: "Troubleshooting", link: "/guide/troubleshooting" },
        ],
        sidebar: [
          {
            text: "Guide",
            items: [
              { text: "Getting Started", link: "/guide/getting-started" },
              { text: "Usage & HUD Controls", link: "/guide/usage" },
              { text: "Architecture", link: "/guide/architecture" },
              { text: "Troubleshooting", link: "/guide/troubleshooting" },
            ],
          },
        ],
      },
    },
    ja: {
      label: "日本語",
      lang: "ja-JP",
      link: "/ja/",
      title: "Hibiki Live",
      description: "Gemini Live API 向け J.A.R.V.I.S. 風ホログラフィック HUD スタジオ",
      themeConfig: {
        nav: [
          { text: "ホーム", link: "/ja/" },
          { text: "はじめに", link: "/ja/guide/getting-started" },
          { text: "使い方", link: "/ja/guide/usage" },
          { text: "アーキテクチャ", link: "/ja/guide/architecture" },
          { text: "トラブルシューティング", link: "/ja/guide/troubleshooting" },
        ],
        sidebar: [
          {
            text: "ガイド",
            items: [
              { text: "はじめに", link: "/ja/guide/getting-started" },
              { text: "使い方・HUD 操作", link: "/ja/guide/usage" },
              { text: "アーキテクチャ", link: "/ja/guide/architecture" },
              { text: "トラブルシューティング", link: "/ja/guide/troubleshooting" },
            ],
          },
        ],
      },
    },
  },
});
