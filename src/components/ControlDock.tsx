import {
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  PhoneCall,
  PhoneOff,
  SlidersHorizontal,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { ConnectionStatus, VideoSourceMode } from "../types/live";
import { HudCornerBrackets } from "./HudCornerBrackets";

interface ControlDockProps {
  status: ConnectionStatus;
  isMicMuted: boolean;
  isMicAvailable: boolean;
  isSpeakerMuted: boolean;
  videoMode: VideoSourceMode;
  isSettingsOpen: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreen: () => void;
  onToggleSpeaker: () => void;
  onToggleSettings: () => void;
}

export function ControlDock({
  status,
  isMicMuted,
  isMicAvailable,
  isSpeakerMuted,
  videoMode,
  isSettingsOpen,
  onConnect,
  onDisconnect,
  onToggleMic,
  onToggleCamera,
  onToggleScreen,
  onToggleSpeaker,
  onToggleSettings,
}: ControlDockProps) {
  const isConnected = status === "connected";
  const isConnecting = status === "connecting";

  return (
    <div
      role="toolbar"
      aria-label="戦術コックピット操作スイッチ"
      className="relative w-full rounded-lg hud-glass p-3 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3"
    >
      <HudCornerBrackets size="sm" tone={isConnected ? "cyan" : "cyan"} />

      {/* Left group: Tactical Media Switches */}
      <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleMic}
          disabled={!isMicAvailable && isConnected}
          aria-pressed={!isMicMuted}
          aria-label={isMicMuted ? "マイクミュートを解除" : "マイクをミュート"}
          className={`relative overflow-hidden inline-flex flex-col items-center sm:items-start justify-center min-h-[48px] px-2 sm:px-3.5 py-1.5 rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] ${
            isMicMuted
              ? "bg-[#F59E0B]/15 text-[#FDE68A] border-[#F59E0B]/55 hover:bg-[#F59E0B]/25"
              : "bg-[#08172E]/85 text-[#E2F4FF] border-[#00E5FF]/30 hover:border-[#00E5FF]/65 hover:bg-[#0B2242]"
          } disabled:opacity-45 disabled:cursor-not-allowed`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-[2px] ${
              isMicMuted ? "bg-[#F59E0B]" : isConnected ? "bg-[#00E5FF]" : "bg-[#00E5FF]/35"
            }`}
          />
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium">
            {isMicMuted ? (
              <MicOff className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
            ) : (
              <Mic className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isMicMuted ? "ミュート中" : "マイク"}</span>
            <span className="sm:hidden">{isMicMuted ? "消音" : "マイク"}</span>
          </span>
          <span
            className={`hidden sm:inline text-[10px] font-mono tracking-wider ${
              isMicMuted ? "text-[#F59E0B]" : "text-[#00E5FF]/75"
            }`}
          >
            {isMicMuted ? "MIC MUTED" : "MIC READY"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          aria-pressed={videoMode === "camera"}
          aria-label={videoMode === "camera" ? "カメラをオフにする" : "カメラをオンにする"}
          className={`relative overflow-hidden inline-flex flex-col items-center sm:items-start justify-center min-h-[48px] px-2 sm:px-3.5 py-1.5 rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] ${
            videoMode === "camera"
              ? "bg-[#00E5FF]/20 text-[#F0FAFF] border-[#00E5FF] hover:bg-[#00E5FF]/30"
              : "bg-[#08172E]/85 text-[#E2F4FF] border-[#00E5FF]/30 hover:border-[#00E5FF]/65 hover:bg-[#0B2242]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-[2px] ${
              videoMode === "camera" ? "bg-[#00E5FF]" : "bg-[#00E5FF]/25"
            }`}
          />
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium">
            {videoMode === "camera" ? (
              <VideoOff className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" aria-hidden="true" />
            ) : (
              <Video className="h-3.5 w-3.5 text-[#00E5FF]/85 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {videoMode === "camera" ? "カメラ停止" : "カメラ"}
            </span>
            <span className="sm:hidden">カメラ</span>
          </span>
          <span className="hidden sm:inline text-[10px] font-mono tracking-wider text-[#00E5FF]/75">
            {videoMode === "camera" ? "OPTICAL ON" : "OPTICAL OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleScreen}
          aria-pressed={videoMode === "screen"}
          aria-label={videoMode === "screen" ? "画面共有を停止する" : "画面共有を開始する"}
          className={`relative overflow-hidden inline-flex flex-col items-center sm:items-start justify-center min-h-[48px] px-2 sm:px-3.5 py-1.5 rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] ${
            videoMode === "screen"
              ? "bg-[#00E5FF]/20 text-[#F0FAFF] border-[#00E5FF] hover:bg-[#00E5FF]/30"
              : "bg-[#08172E]/85 text-[#E2F4FF] border-[#00E5FF]/30 hover:border-[#00E5FF]/65 hover:bg-[#0B2242]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-[2px] ${
              videoMode === "screen" ? "bg-[#00E5FF]" : "bg-[#00E5FF]/25"
            }`}
          />
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium">
            {videoMode === "screen" ? (
              <MonitorOff className="h-3.5 w-3.5 text-[#00E5FF] shrink-0" aria-hidden="true" />
            ) : (
              <Monitor className="h-3.5 w-3.5 text-[#00E5FF]/85 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {videoMode === "screen" ? "共有停止" : "画面共有"}
            </span>
            <span className="sm:hidden">画面</span>
          </span>
          <span className="hidden sm:inline text-[10px] font-mono tracking-wider text-[#00E5FF]/75">
            {videoMode === "screen" ? "DISPLAY ON" : "DISPLAY OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSpeaker}
          aria-pressed={!isSpeakerMuted}
          aria-label={isSpeakerMuted ? "音声出力の消音を解除" : "音声出力を消音"}
          className={`relative overflow-hidden inline-flex flex-col items-center sm:items-start justify-center min-h-[48px] px-2 sm:px-3.5 py-1.5 rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] ${
            isSpeakerMuted
              ? "bg-[#F59E0B]/15 text-[#FDE68A] border-[#F59E0B]/55 hover:bg-[#F59E0B]/25"
              : "bg-[#08172E]/85 text-[#E2F4FF] border-[#00E5FF]/30 hover:border-[#00E5FF]/65 hover:bg-[#0B2242]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-[2px] ${
              isSpeakerMuted ? "bg-[#F59E0B]" : "bg-[#00E5FF]/35"
            }`}
          />
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium">
            {isSpeakerMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#00E5FF]/85 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isSpeakerMuted ? "消音中" : "音声出力"}</span>
            <span className="sm:hidden">{isSpeakerMuted ? "無音" : "出力"}</span>
          </span>
          <span
            className={`hidden sm:inline text-[10px] font-mono tracking-wider ${
              isSpeakerMuted ? "text-[#F59E0B]" : "text-[#00E5FF]/75"
            }`}
          >
            {isSpeakerMuted ? "SPK MUTED" : "AUDIO OUT"}
          </span>
        </button>
      </div>

      {/* Right group: Config & Tactical Master Link Switch */}
      <div className="grid grid-cols-[auto_1fr] sm:flex items-center gap-2 sm:ml-auto">
        <button
          type="button"
          onClick={onToggleSettings}
          aria-expanded={isSettingsOpen}
          aria-label="セッション設定を開く"
          className={`relative overflow-hidden inline-flex flex-col items-center sm:items-start justify-center min-h-[48px] px-3.5 py-1.5 rounded border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] ${
            isSettingsOpen
              ? "bg-[#00E5FF]/20 text-[#F0FAFF] border-[#00E5FF]"
              : "bg-[#071427]/85 text-[#C7E7FA] border-[#00E5FF]/25 hover:border-[#00E5FF]/60 hover:bg-[#0B203D]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
            <span>設定</span>
          </span>
          <span className="hidden sm:inline text-[10px] font-mono tracking-wider text-[#89B4CE]">
            SYS CONFIG
          </span>
        </button>

        {isConnected || isConnecting ? (
          <button
            type="button"
            onClick={onDisconnect}
            className="relative overflow-hidden inline-flex flex-col items-center justify-center min-h-[48px] px-5 py-1.5 rounded border border-[#F59E0B] bg-[#F59E0B]/20 hover:bg-[#F59E0B]/30 text-[#FFFBEB] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[2px] bg-[#F59E0B]"
            />
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <PhoneOff className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>{isConnecting ? "接続中止" : "対話を終了"}</span>
            </span>
            <span className="text-[10px] font-mono tracking-widest text-[#FCD34D]">
              {isConnecting ? "ABORT SYNC" : "TERMINATE LINK"}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onConnect}
            className="relative overflow-hidden inline-flex flex-col items-center justify-center min-h-[48px] px-5 py-1.5 rounded border border-[#00E5FF] bg-[#00E5FF]/18 hover:bg-[#00E5FF]/28 text-[#F0FAFF] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[2px] bg-[#00E5FF]"
            />
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <PhoneCall className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
              <span>対話を開始</span>
            </span>
            <span className="text-[10px] font-mono tracking-widest text-[#00E5FF]">
              INITIATE LINK
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
