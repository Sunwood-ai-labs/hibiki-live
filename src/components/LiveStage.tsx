import { useEffect, useRef } from "react";
import { Monitor, Video, X } from "lucide-react";
import type {
  ActiveSpeaker,
  ConnectionStatus,
  LiveVoiceName,
  VideoSourceMode,
} from "../types/live";
import { formatElapsedTime, formatSystemUptime } from "../utils/transcript";
import { HudAudioMeter } from "./HudAudioMeter";
import { HudCornerBrackets } from "./HudCornerBrackets";
import { WaveformVisualizer } from "./WaveformVisualizer";

interface LiveStageProps {
  status: ConnectionStatus;
  activeSpeaker: ActiveSpeaker;
  voiceName: LiveVoiceName;
  activeModel: string;
  isMicMuted: boolean;
  isMicAvailable: boolean;
  isSpeakerMuted: boolean;
  videoMode: VideoSourceMode;
  videoStream: MediaStream | null;
  elapsedSeconds: number;
  systemUptimeSeconds: number;
  framesSent: number;
  inputAnalyserRef: React.RefObject<AnalyserNode | null>;
  outputAnalyserRef: React.RefObject<AnalyserNode | null>;
  inputLevelRef: React.RefObject<number>;
  outputLevelRef: React.RefObject<number>;
  onStopVideo: () => void;
}

function getStageStatusCopy(
  status: ConnectionStatus,
  activeSpeaker: ActiveSpeaker,
  isMicMuted: boolean,
  isMicAvailable: boolean
): { code: string; heading: string; subline: string; tone: "cyan" | "amber" } {
  if (status === "connecting") {
    return {
      code: "SYNC // HANDSHAKE",
      heading: "ライブセッションに接続中...",
      subline: "Gemini Live API とリアルタイム音声ストリームを確立しています",
      tone: "amber",
    };
  }
  if (status === "error") {
    return {
      code: "ALERT // LINK LOST",
      heading: "接続が中断されました",
      subline: "上部のエラー内容を確認のうえ、再度「対話を開始」を押してください",
      tone: "amber",
    };
  }
  if (status === "disconnected") {
    return {
      code: "STANDBY // CORE READY",
      heading: "対話の準備ができています",
      subline: "「対話を開始」を押すと、マイク・カメラ・画面共有による双方向対話が始まります",
      tone: "cyan",
    };
  }
  if (activeSpeaker === "model") {
    return {
      code: "TX // VOICE SYNTHESIS",
      heading: "Gemini が応答中",
      subline: "途中で話しかけると、応答を自然に割り込み・中断できます",
      tone: "cyan",
    };
  }
  if (activeSpeaker === "thinking") {
    return {
      code: "COMPUTE // DEEP REASONING",
      heading: "内容を解析・思考中...",
      subline: "拡張思考モードで最適な回答を組み立てています",
      tone: "amber",
    };
  }
  if (activeSpeaker === "user") {
    return {
      code: "RX // AUDIO CAPTURE",
      heading: "あなたの声を聴取中",
      subline: "話し終えるとリアルタイムで音声応答が返ります",
      tone: "amber",
    };
  }
  if (!isMicAvailable) {
    return {
      code: "ONLINE // TEXT & VISION",
      heading: "接続中（テキスト・映像モード）",
      subline: "マイク未使用で接続中です。右側の入力欄から話しかけられます",
      tone: "cyan",
    };
  }
  if (isMicMuted) {
    return {
      code: "ONLINE // MIC MUTED",
      heading: "マイクをミュート中",
      subline: "話すときは下のマイクスイッチでミュートを解除してください",
      tone: "amber",
    };
  }
  return {
    code: "ONLINE // LISTENING",
    heading: "聴取待機中",
    subline: "そのまま日本語で話しかけてください",
    tone: "cyan",
  };
}

export function LiveStage({
  status,
  activeSpeaker,
  voiceName,
  activeModel,
  isMicMuted,
  isMicAvailable,
  isSpeakerMuted,
  videoMode,
  videoStream,
  elapsedSeconds,
  systemUptimeSeconds,
  framesSent,
  inputAnalyserRef,
  outputAnalyserRef,
  inputLevelRef,
  outputLevelRef,
  onStopVideo,
}: LiveStageProps) {
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videoEl = videoElRef.current;
    if (!videoEl) return;
    if (videoStream) {
      videoEl.srcObject = videoStream;
      videoEl.play().catch(() => {});
    } else {
      videoEl.srcObject = null;
    }
  }, [videoStream, videoMode]);

  const stageCopy = getStageStatusCopy(status, activeSpeaker, isMicMuted, isMicAvailable);
  const hasVideo = videoMode !== "none" && Boolean(videoStream);

  return (
    <section
      aria-label="J.A.R.V.I.S. ライブマルチモーダルHUDステージ"
      data-testid="live-stage"
      data-connection-status={status}
      data-video-mode={videoMode}
      className="relative flex-1 min-h-[380px] lg:min-h-[460px] w-full overflow-hidden rounded-lg hud-stage-glass text-[#E2F4FF] flex flex-col justify-between"
    >
      <HudCornerBrackets tone={stageCopy.tone} size="md" />

      {hasVideo ? (
        <>
          <video
            ref={videoElRef}
            autoPlay
            playsInline
            muted
            className={`absolute inset-0 h-full w-full ${
              videoMode === "camera" ? "object-cover -scale-x-100" : "object-contain bg-[#040812]"
            }`}
          />
          <div
            className="pointer-events-none absolute inset-0 hud-scanlines opacity-55"
            aria-hidden="true"
          />
          {/* Inner holographic optical targeting frame */}
          <div
            className="pointer-events-none absolute inset-3 sm:inset-4 border border-[#00E5FF]/35 rounded"
            aria-hidden="true"
          >
            <HudCornerBrackets tone="cyan" size="sm" />
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#040812]/90 via-[#040812]/45 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#040812]/95 via-[#040812]/60 to-transparent"
            aria-hidden="true"
          />
        </>
      ) : null}

      {/* Top HUD Telemetry Ribbon */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 text-xs border-b border-[#00E5FF]/15 bg-[#040A17]/55">
        <div className="flex items-center gap-2 min-w-0 truncate">
          {videoMode === "camera" ? (
            <span className="inline-flex items-center gap-1.5 text-[#00E5FF] font-semibold whitespace-nowrap">
              <Video className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              カメラ共有中 · OPTICAL
            </span>
          ) : videoMode === "screen" ? (
            <span className="inline-flex items-center gap-1.5 text-[#00E5FF] font-semibold whitespace-nowrap">
              <Monitor className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              画面共有中 · DISPLAY
            </span>
          ) : (
            <span className="font-hud tracking-wider text-[#00E5FF] font-semibold whitespace-nowrap">
              CORE TELEMETRY
            </span>
          )}
          <span className="text-[#00E5FF]/35" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#B4DCF0] whitespace-nowrap">
            {activeModel === "gemini-3.8-live-extended-thinking"
              ? "拡張思考モード"
              : "標準ライブ"}
          </span>
          <span className="text-[#00E5FF]/35 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-[#89B4CE] hidden sm:inline whitespace-nowrap">
            VOICE {voiceName.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {hasVideo ? (
            <>
              <span className="font-mono tabular-nums text-[#00E5FF]/90 hidden sm:inline whitespace-nowrap">
                1 FPS · FRM {framesSent}
              </span>
              <button
                type="button"
                onClick={onStopVideo}
                className="inline-flex items-center gap-1.5 rounded bg-[#071529]/90 hover:bg-[#F59E0B]/20 px-2.5 py-1.5 text-xs font-medium text-[#E2F4FF] border border-[#F59E0B]/55 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                映像を停止
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-3 font-mono tabular-nums text-[11px] text-[#89B4CE] whitespace-nowrap">
              <span>SYS {formatSystemUptime(systemUptimeSeconds)}</span>
              <span className="text-[#00E5FF]/35" aria-hidden="true">
                ·
              </span>
              <span className="text-[#00E5FF]">LINK {formatElapsedTime(elapsedSeconds)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Center Focal J.A.R.V.I.S. Core Visualizer (or clear optical feed area) */}
      {!hasVideo ? (
        <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-2 min-h-[210px]">
          <div className="h-52 w-52 sm:h-72 sm:w-72 lg:h-[300px] lg:w-[300px] max-w-full">
            <WaveformVisualizer
              status={status}
              activeSpeaker={activeSpeaker}
              isMicMuted={isMicMuted}
              inputAnalyserRef={inputAnalyserRef}
              outputAnalyserRef={outputAnalyserRef}
              inputLevelRef={inputLevelRef}
              outputLevelRef={outputLevelRef}
              variant="stage"
            />
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Bottom HUD Status & Live Audio Level Telemetry */}
      <div className="relative z-10 px-4 sm:px-6 pb-4 sm:pb-5 pt-3 border-t border-[#00E5FF]/15 bg-[#040A17]/65 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`text-[11px] font-mono tracking-widest ${
                stageCopy.tone === "amber" ? "text-[#F59E0B]" : "text-[#00E5FF]"
              }`}
            >
              {stageCopy.code}
            </p>
            <p className="mt-0.5 text-base sm:text-lg font-semibold tracking-tight text-[#F0FAFF]">
              {stageCopy.heading}
            </p>
            <p className="mt-0.5 text-xs text-[#89B4CE] leading-relaxed">
              {stageCopy.subline}
            </p>
          </div>

          {hasVideo ? (
            <div className="h-11 w-full sm:w-52 shrink-0 rounded bg-[#040B18]/85 border border-[#00E5FF]/30 px-2 py-1">
              <WaveformVisualizer
                status={status}
                activeSpeaker={activeSpeaker}
                isMicMuted={isMicMuted}
                inputAnalyserRef={inputAnalyserRef}
                outputAnalyserRef={outputAnalyserRef}
                inputLevelRef={inputLevelRef}
                outputLevelRef={outputLevelRef}
                variant="overlay"
              />
            </div>
          ) : (
            <div className="flex items-center gap-4 text-[11px] font-mono text-[#89B4CE] shrink-0">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                RX あなた
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2 w-2 rounded-full bg-[#00E5FF]" aria-hidden="true" />
                TX GEMINI
              </span>
            </div>
          )}
        </div>

        {/* Dual Live Audio Level Meters */}
        {!hasVideo ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <HudAudioMeter
              labelJa="マイク入力"
              labelEn="MIC IN"
              sampleRateLabel="PCM 16kHz"
              levelRef={inputLevelRef}
              status={status}
              muted={isMicMuted || !isMicAvailable}
              tone="amber"
            />
            <HudAudioMeter
              labelJa="音声応答"
              labelEn="CORE OUT"
              sampleRateLabel="PCM 24kHz"
              levelRef={outputLevelRef}
              status={status}
              muted={isSpeakerMuted}
              tone="cyan"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
