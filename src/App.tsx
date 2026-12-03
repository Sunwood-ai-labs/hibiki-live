import { useEffect, useState } from "react";
import { AlertTriangle, Info, PhoneCall, PhoneOff, X } from "lucide-react";
import type { ConnectionStatus, LiveSessionSettings } from "./types/live";
import { useGeminiLiveSession } from "./hooks/useGeminiLiveSession";
import {
  INSTRUCTION_PRESETS,
  formatElapsedTime,
  formatSystemUptime,
} from "./utils/transcript";
import { LiveStage } from "./components/LiveStage";
import { ControlDock } from "./components/ControlDock";
import { TranscriptPanel } from "./components/TranscriptPanel";
import { SettingsDrawer } from "./components/SettingsDrawer";

const INITIAL_SETTINGS: LiveSessionSettings = {
  modelMode: "standard",
  voiceName: "Zephyr",
  thinkingLevel: "MEDIUM",
  systemInstruction: INSTRUCTION_PRESETS[0].instruction,
  presetId: INSTRUCTION_PRESETS[0].id,
};

function getConnectionMeta(status: ConnectionStatus): {
  code: string;
  label: string;
  dotClass: string;
  textClass: string;
} {
  switch (status) {
    case "connected":
      return {
        code: "ONLINE",
        label: "ライブ接続中",
        dotClass: "bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]",
        textClass: "text-[#00E5FF]",
      };
    case "connecting":
      return {
        code: "LINKING",
        label: "接続中...",
        dotClass: "bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]",
        textClass: "text-[#F59E0B]",
      };
    case "error":
      return {
        code: "ALERT",
        label: "接続エラー",
        dotClass: "bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]",
        textClass: "text-[#F59E0B]",
      };
    default:
      return {
        code: "STANDBY",
        label: "未接続",
        dotClass: "bg-[#4B7594]",
        textClass: "text-[#89B4CE]",
      };
  }
}

export default function App() {
  const [settings, setSettings] = useState<LiveSessionSettings>(INITIAL_SETTINGS);
  const [appliedSettings, setAppliedSettings] = useState<LiveSessionSettings>(INITIAL_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [systemUptimeSeconds, setSystemUptimeSeconds] = useState(0);

  const session = useGeminiLiveSession(settings);
  const connectionMeta = getConnectionMeta(session.status);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSystemUptimeSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hasPendingSettings =
    settings.modelMode !== appliedSettings.modelMode ||
    settings.voiceName !== appliedSettings.voiceName ||
    settings.thinkingLevel !== appliedSettings.thinkingLevel ||
    settings.systemInstruction !== appliedSettings.systemInstruction;

  const handleConnect = () => {
    setAppliedSettings(settings);
    void session.connect(settings);
  };

  const handleApplyAndReconnect = () => {
    setAppliedSettings(settings);
    setIsSettingsOpen(false);
    void session.connect(settings);
  };

  const isConnected = session.status === "connected";
  const isConnecting = session.status === "connecting";

  return (
    <div className="min-h-screen lg:h-screen flex flex-col hud-bg text-[#E2F4FF]">
      {/* Top HUD Telemetry Bar */}
      <header className="h-14 shrink-0 bg-[#050C1B]/92 border-b border-[#00E5FF]/24 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => e.preventDefault()}
          className="inline-flex items-center gap-2.5 font-hud text-base sm:text-lg font-bold tracking-wider text-[#F0FAFF] whitespace-nowrap shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 text-[#00E5FF] shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.55" />
            <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
          <span>Hibiki Live</span>
        </a>

        {/* Zone 2: Real-Time HUD Connection & System Uptime Telemetry */}
        <div
          role="status"
          aria-live="polite"
          data-testid="connection-status"
          className="flex items-center gap-2 sm:gap-2.5 text-xs sm:text-sm min-w-0 truncate"
        >
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${connectionMeta.dotClass}`}
            aria-hidden="true"
          />
          <span className={`font-mono font-semibold tracking-wider hidden sm:inline whitespace-nowrap ${connectionMeta.textClass}`}>
            {connectionMeta.code}
          </span>
          <span className={`font-medium whitespace-nowrap ${connectionMeta.textClass}`}>
            {connectionMeta.label}
          </span>
          <span className="text-[#00E5FF]/30 hidden md:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#B4DCF0] hidden md:inline whitespace-nowrap">
            LINK {formatElapsedTime(session.elapsedSeconds)}
          </span>
          <span className="text-[#00E5FF]/30 hidden lg:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#89B4CE] hidden lg:inline whitespace-nowrap">
            UPTIME {formatSystemUptime(systemUptimeSeconds)}
          </span>
          <span className="text-[#00E5FF]/30 hidden xl:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-[#89B4CE] hidden xl:inline whitespace-nowrap">
            VOICE {settings.voiceName.toUpperCase()}
          </span>
        </div>

        {/* Zone 3: 1 Primary Tactical Action */}
        <div className="shrink-0">
          {isConnected || isConnecting ? (
            <button
              type="button"
              onClick={session.disconnect}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded text-xs sm:text-sm font-semibold border border-[#F59E0B] bg-[#F59E0B]/20 text-[#FFFBEB] hover:bg-[#F59E0B]/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
            >
              <PhoneOff className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>{isConnecting ? "接続を中止" : "対話を終了"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              className="inline-flex items-center gap-2 h-9 px-4 rounded text-xs sm:text-sm font-semibold border border-[#00E5FF] bg-[#00E5FF]/18 text-[#F0FAFF] hover:bg-[#00E5FF]/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF]"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              <span>対話を開始</span>
            </button>
          )}
        </div>
      </header>

      {/* Main HUD Workspace */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col gap-4 lg:overflow-hidden min-h-0">
        {/* Inline Error or Notice HUD Banners */}
        {session.errorMessage ? (
          <div
            role="alert"
            className="rounded bg-[#221204]/90 border border-[#F59E0B]/60 px-4 py-2.5 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#FEF3C7] shrink-0"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
              <p className="leading-snug">{session.errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={session.dismissError}
              aria-label="エラーメッセージを閉じる"
              className="text-[#F59E0B] hover:text-white p-1 rounded shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {session.noticeMessage ? (
          <div
            role="status"
            className="rounded bg-[#071830]/88 border border-[#00E5FF]/35 px-4 py-2.5 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#D2ECFA] shrink-0"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Info className="h-4 w-4 text-[#00E5FF] mt-0.5 shrink-0" aria-hidden="true" />
              <p className="leading-snug">{session.noticeMessage}</p>
            </div>
            <button
              type="button"
              onClick={session.dismissNotice}
              aria-label="お知らせを閉じる"
              className="text-[#89B4CE] hover:text-[#00E5FF] p-1 rounded shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {/* 2-Column Holographic Command Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_410px] xl:grid-cols-[minmax(0,1fr)_440px] gap-4 sm:gap-5 items-stretch min-h-0">
          {/* Left Column: J.A.R.V.I.S. Core Stage + Tactical Cockpit Switches */}
          <div className="flex flex-col gap-3.5 sm:gap-4 min-h-0">
            <LiveStage
              status={session.status}
              activeSpeaker={session.activeSpeaker}
              voiceName={settings.voiceName}
              activeModel={session.activeModel}
              isMicMuted={session.isMicMuted}
              isMicAvailable={session.isMicAvailable}
              isSpeakerMuted={session.isSpeakerMuted}
              videoMode={session.videoMode}
              videoStream={session.videoStream}
              elapsedSeconds={session.elapsedSeconds}
              systemUptimeSeconds={systemUptimeSeconds}
              framesSent={session.framesSent}
              inputAnalyserRef={session.inputAnalyserRef}
              outputAnalyserRef={session.outputAnalyserRef}
              inputLevelRef={session.inputLevelRef}
              outputLevelRef={session.outputLevelRef}
              onStopVideo={session.stopVideo}
            />

            <ControlDock
              status={session.status}
              isMicMuted={session.isMicMuted}
              isMicAvailable={session.isMicAvailable}
              isSpeakerMuted={session.isSpeakerMuted}
              videoMode={session.videoMode}
              isSettingsOpen={isSettingsOpen}
              onConnect={handleConnect}
              onDisconnect={session.disconnect}
              onToggleMic={session.toggleMicMute}
              onToggleCamera={() => void session.toggleCamera()}
              onToggleScreen={() => void session.toggleScreenShare()}
              onToggleSpeaker={session.toggleSpeakerMute}
              onToggleSettings={() => setIsSettingsOpen((open) => !open)}
            />
          </div>

          {/* Right Column: Translucent Glass Real-Time Transcript Log */}
          <TranscriptPanel
            entries={session.transcript}
            status={session.status}
            onSendText={session.sendTextMessage}
            onClear={session.clearTranscript}
          />
        </div>
      </main>

      <SettingsDrawer
        isOpen={isSettingsOpen}
        status={session.status}
        settings={settings}
        hasPendingChanges={hasPendingSettings}
        onChange={setSettings}
        onApplyAndReconnect={handleApplyAndReconnect}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
