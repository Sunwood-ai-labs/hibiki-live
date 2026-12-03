import "dotenv/config";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  InteractionStatus,
  Modality,
  ThinkingLevel,
  type LiveServerMessage,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(["Zephyr", "Puck", "Charon", "Kore", "Fenrir"]);

const DEFAULT_SYSTEM_INSTRUCTION =
  "あなたは洗練された日本語のリアルタイム音声・マルチモーダル対話アシスタントです。自然な日本語で簡潔かつ分かりやすく応答してください。カメラ映像や共有画面が見える場合は、視覚情報も踏まえて的確に案内してください。";

type LiveModelMode = "standard" | "extended";

interface SetupPayload {
  modelMode?: LiveModelMode;
  voiceName?: string;
  systemInstruction?: string;
  thinkingLevel?: "LOW" | "MEDIUM" | "HIGH";
}

interface ClientWsMessage {
  type: "setup" | "audio" | "video" | "text" | "audioStreamEnd" | "ping";
  config?: SetupPayload;
  data?: string;
  mimeType?: string;
  text?: string;
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function formatServerError(err: unknown): { code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|403|PERMISSION_DENIED/i.test(raw)) {
    return {
      code: "API_KEY_ERROR",
      message:
        "APIキーの認証に失敗しました。Settings > Secrets パネルで GEMINI_API_KEY を確認してください。",
    };
  }
  if (/429|RESOURCE_EXHAUSTED/i.test(raw)) {
    return {
      code: "RATE_LIMIT",
      message:
        "リクエスト上限に達しました。しばらく待ってから再接続するか、課金有効なAPIキーをご確認ください。",
    };
  }
  if (/404|NOT_FOUND/i.test(raw)) {
    return {
      code: "MODEL_NOT_FOUND",
      message: "指定されたライブモデルに接続できませんでした。",
    };
  }
  return {
    code: "LIVE_CONNECTION_ERROR",
    message: raw || "Gemini Live API との接続中にエラーが発生しました。",
  };
}

function resolveThinkingLevel(level?: string): ThinkingLevel {
  if (level === "LOW") return ThinkingLevel.LOW;
  if (level === "HIGH") return ThinkingLevel.HIGH;
  return ThinkingLevel.MEDIUM;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 10 * 1024 * 1024 });

  server.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`)
      .pathname;
    if (pathname === "/ws/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", (clientWs) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null = null;
    let sessionPromise: Promise<Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null> | null =
      null;
    let closedByClient = false;

    const cleanupSession = () => {
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close errors during teardown
        }
        liveSession = null;
      }
      sessionPromise = null;
    };

    const startLiveSession = (setupConfig: SetupPayload = {}) => {
      if (sessionPromise) return;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        sendJson(clientWs, {
          type: "error",
          code: "MISSING_API_KEY",
          message:
            "GEMINI_API_KEY が未設定です。AI Studio の Settings > Secrets パネルで API キーを設定してください。",
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        apiVersion: "v1beta",
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const isExtended = setupConfig.modelMode === "extended";
      const selectedModel = isExtended
        ? "gemini-3.8-live-extended-thinking"
        : "gemini-3.8-live";
      const safeVoice =
        setupConfig.voiceName && ALLOWED_VOICES.has(setupConfig.voiceName)
          ? setupConfig.voiceName
          : "Zephyr";
      const safeInstruction =
        typeof setupConfig.systemInstruction === "string" &&
        setupConfig.systemInstruction.trim().length > 0
          ? setupConfig.systemInstruction.trim().slice(0, 4000)
          : DEFAULT_SYSTEM_INSTRUCTION;

      sendJson(clientWs, {
        type: "status",
        status: "connecting",
        model: selectedModel,
        voiceName: safeVoice,
      });

      const liveConfig: Record<string, unknown> = {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: safeVoice },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: safeInstruction,
      };

      if (isExtended) {
        liveConfig.thinkingConfig = {
          thinkingLevel: resolveThinkingLevel(setupConfig.thinkingLevel),
        };
      }

      sessionPromise = ai.live
        .connect({
          model: selectedModel,
          config: liveConfig,
          callbacks: {
            onopen: () => {
              sendJson(clientWs, {
                type: "status",
                status: "connecting",
                model: selectedModel,
                voiceName: safeVoice,
              });
            },
            onmessage: (message: LiveServerMessage) => {
              if (closedByClient) return;

              if (message.setupComplete) {
                sendJson(clientWs, {
                  type: "status",
                  status: "connected",
                  model: selectedModel,
                  voiceName: safeVoice,
                });
                sendJson(clientWs, { type: "ready" });
              }

              const serverContent = message.serverContent;
              if (!serverContent) return;

              const inputTranscription = serverContent.inputTranscription;
              if (inputTranscription?.text) {
                sendJson(clientWs, {
                  type: "inputTranscript",
                  text: inputTranscription.text,
                  finished: Boolean(inputTranscription.finished),
                });
              }

              const outputTranscription = serverContent.outputTranscription;
              if (outputTranscription?.text) {
                sendJson(clientWs, {
                  type: "outputTranscript",
                  text: outputTranscription.text,
                  finished: Boolean(outputTranscription.finished),
                });
              }

              const parts = serverContent.modelTurn?.parts ?? [];
              for (const part of parts) {
                if (part.inlineData?.data) {
                  sendJson(clientWs, {
                    type: "audio",
                    data: part.inlineData.data,
                    mimeType: part.inlineData.mimeType || "audio/pcm;rate=24000",
                  });
                }
              }

              if (serverContent.interrupted) {
                sendJson(clientWs, { type: "interrupted" });
              }

              if (serverContent.turnComplete) {
                sendJson(clientWs, { type: "turnComplete" });
              }

              if (serverContent.interactionStatus) {
                const statusValue =
                  serverContent.interactionStatus === InteractionStatus.IN_PROGRESS
                    ? "in_progress"
                    : "idle";
                sendJson(clientWs, {
                  type: "interactionStatus",
                  status: statusValue,
                });
              }
            },
            onerror: (err: unknown) => {
              const formatted = formatServerError(err);
              sendJson(clientWs, {
                type: "error",
                code: formatted.code,
                message: formatted.message,
              });
            },
            onclose: (evt: { reason?: string } | undefined) => {
              if (!closedByClient) {
                sendJson(clientWs, {
                  type: "closed",
                  reason: evt?.reason || "",
                });
              }
              liveSession = null;
              sessionPromise = null;
            },
          },
        })
        .then((session) => {
          if (closedByClient) {
            try {
              session.close();
            } catch {
              // ignore
            }
            return null;
          }
          liveSession = session;
          return session;
        })
        .catch((err) => {
          const formatted = formatServerError(err);
          sendJson(clientWs, {
            type: "error",
            code: formatted.code,
            message: formatted.message,
          });
          sessionPromise = null;
          return null;
        });
    };

    clientWs.on("message", (raw) => {
      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientWsMessage;
      } catch {
        return;
      }

      if (msg.type === "ping") {
        sendJson(clientWs, { type: "pong" });
        return;
      }

      if (msg.type === "setup") {
        startLiveSession(msg.config);
        return;
      }

      if (!sessionPromise) return;

      if (msg.type === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
        const audioData = msg.data;
        sessionPromise.then((session) => {
          if (!session || closedByClient) return;
          try {
            session.sendRealtimeInput({
              audio: { data: audioData, mimeType: "audio/pcm;rate=16000" },
            });
          } catch {
            // Ignore transient send after close
          }
        });
        return;
      }

      if (msg.type === "video" && typeof msg.data === "string" && msg.data.length > 0) {
        const videoData = msg.data;
        const mimeType = msg.mimeType || "image/jpeg";
        sessionPromise.then((session) => {
          if (!session || closedByClient) return;
          try {
            session.sendRealtimeInput({
              video: { data: videoData, mimeType },
            });
          } catch {
            // Ignore transient send after close
          }
        });
        return;
      }

      if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim().length > 0) {
        const text = msg.text.trim();
        sessionPromise.then((session) => {
          if (!session || closedByClient) return;
          try {
            session.sendRealtimeInput({ text });
          } catch {
            // Ignore transient send after close
          }
        });
        return;
      }

      if (msg.type === "audioStreamEnd") {
        sessionPromise.then((session) => {
          if (!session || closedByClient) return;
          try {
            session.sendRealtimeInput({ audioStreamEnd: true });
          } catch {
            // Ignore transient send after close
          }
        });
      }
    });

    clientWs.on("close", () => {
      closedByClient = true;
      cleanupSession();
    });

    clientWs.on("error", () => {
      closedByClient = true;
      cleanupSession();
    });
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Not found");
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, "0.0.0.0", () => {
    console.log(`Hibiki Live server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
