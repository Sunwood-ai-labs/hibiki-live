import { useEffect } from "react";
import { RefreshCw, X } from "lucide-react";
import type { ConnectionStatus, LiveSessionSettings } from "../types/live";
import { INSTRUCTION_PRESETS, VOICE_OPTIONS } from "../utils/transcript";

interface SettingsDrawerProps {
  isOpen: boolean;
  status: ConnectionStatus;
  settings: LiveSessionSettings;
  hasPendingChanges: boolean;
  onChange: (next: LiveSessionSettings) => void;
  onApplyAndReconnect: () => void;
  onClose: () => void;
}

export function SettingsDrawer({
  isOpen,
  status,
  settings,
  hasPendingChanges,
  onChange,
  onApplyAndReconnect,
  onClose,
}: SettingsDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isConnected = status === "connected" || status === "connecting";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#02060E]/75"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
        className="w-full max-w-md bg-[#060F20] h-full border-l border-[#00E5FF]/35 flex flex-col shadow-2xl text-[#E2F4FF]"
      >
        <div className="px-6 py-4 border-b border-[#00E5FF]/20 bg-[#040B18] flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono tracking-widest text-[#00E5FF]">
              SYSTEM CONFIGURATION
            </p>
            <h2 id="settings-drawer-title" className="text-base font-semibold text-[#F0FAFF]">
              ライブセッション設定
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="設定パネルを閉じる"
            className="inline-flex items-center justify-center h-9 w-9 rounded border border-[#00E5FF]/25 text-[#89B4CE] hover:text-[#00E5FF] hover:border-[#00E5FF]/60 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll px-6 py-4 space-y-5">
          {/* Live Model Mode */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold text-[#00E5FF] tracking-wide">
              対話エンジン · ENGINE MODE
            </legend>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...settings, modelMode: "standard" })}
                aria-pressed={settings.modelMode === "standard"}
                className={`text-left px-3.5 py-3 rounded border transition-colors ${
                  settings.modelMode === "standard"
                    ? "border-[#00E5FF] bg-[#00E5FF]/18 text-[#F0FAFF]"
                    : "border-[#00E5FF]/20 bg-[#08172E]/70 text-[#C7E7FA] hover:border-[#00E5FF]/45"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">標準ライブ（低遅延）</span>
                  <span className="text-[10px] font-mono text-[#00E5FF]">STANDARD</span>
                </div>
                <div className="mt-0.5 text-xs text-[#89B4CE]">
                  自然なテンポで即座に応答するリアルタイム会話モード
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChange({ ...settings, modelMode: "extended" })}
                aria-pressed={settings.modelMode === "extended"}
                className={`text-left px-3.5 py-3 rounded border transition-colors ${
                  settings.modelMode === "extended"
                    ? "border-[#F59E0B] bg-[#F59E0B]/16 text-[#FFFBEB]"
                    : "border-[#00E5FF]/20 bg-[#08172E]/70 text-[#C7E7FA] hover:border-[#00E5FF]/45"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">拡張思考ライブ（深い推論）</span>
                  <span className="text-[10px] font-mono text-[#F59E0B]">EXT-THINK</span>
                </div>
                <div className="mt-0.5 text-xs text-[#89B4CE]">
                  複雑な相談や技術レビュー向けに思考ステップを併用
                </div>
              </button>
            </div>

            {settings.modelMode === "extended" ? (
              <div className="pt-2">
                <label
                  htmlFor="thinking-level-select"
                  className="block text-xs font-medium text-[#89B4CE] mb-1.5"
                >
                  思考の深さ · REASONING DEPTH
                </label>
                <select
                  id="thinking-level-select"
                  value={settings.thinkingLevel}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      thinkingLevel: e.target.value as "LOW" | "MEDIUM" | "HIGH",
                    })
                  }
                  className="w-full h-10 rounded border border-[#00E5FF]/30 bg-[#07152B] px-3 text-sm text-[#F0FAFF] focus:outline-none focus:border-[#00E5FF]"
                >
                  <option value="LOW">軽め（レスポンス重視）</option>
                  <option value="MEDIUM">標準（バランス重視）</option>
                  <option value="HIGH">深め（精密な分析）</option>
                </select>
              </div>
            ) : null}
          </fieldset>

          {/* Voice Selection */}
          <fieldset className="space-y-2.5 pt-4 border-t border-[#00E5FF]/15">
            <legend className="text-xs font-semibold text-[#00E5FF] tracking-wide">
              音声ボイス · VOICE PROFILE
            </legend>
            <div className="grid grid-cols-1 gap-2">
              {VOICE_OPTIONS.map((voice) => {
                const selected = settings.voiceName === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    onClick={() => onChange({ ...settings, voiceName: voice.id })}
                    aria-pressed={selected}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded border text-left transition-colors ${
                      selected
                        ? "border-[#00E5FF] bg-[#00E5FF]/16 text-[#F0FAFF]"
                        : "border-[#00E5FF]/20 bg-[#08172E]/65 text-[#C7E7FA] hover:border-[#00E5FF]/45"
                    }`}
                  >
                    <div>
                      <span className="text-sm font-mono font-semibold text-[#F0FAFF]">
                        {voice.label}
                      </span>
                      <span className="mx-2 text-[#00E5FF]/35" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-[#89B4CE]">{voice.tone}</span>
                    </div>
                    {selected ? (
                      <span className="text-[10px] font-mono tracking-wider text-[#00E5FF] whitespace-nowrap">
                        ACTIVE
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Role / System Instruction Presets */}
          <fieldset className="space-y-2.5 pt-4 border-t border-[#00E5FF]/15">
            <legend className="text-xs font-semibold text-[#00E5FF] tracking-wide">
              アシスタントの役割 · DIRECTIVE PRESETS
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {INSTRUCTION_PRESETS.map((preset) => {
                const selected = settings.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...settings,
                        presetId: preset.id,
                        systemInstruction: preset.instruction,
                      })
                    }
                    aria-pressed={selected}
                    className={`text-left px-3 py-2.5 rounded border transition-colors ${
                      selected
                        ? "border-[#00E5FF] bg-[#00E5FF]/18 text-[#F0FAFF]"
                        : "border-[#00E5FF]/20 bg-[#08172E]/65 text-[#C7E7FA] hover:border-[#00E5FF]/45"
                    }`}
                  >
                    <div className="text-xs font-semibold">{preset.label}</div>
                    <div className="mt-1 text-[11px] leading-snug text-[#89B4CE]">
                      {preset.summary}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <label
                htmlFor="system-instruction-input"
                className="block text-xs font-medium text-[#89B4CE] mb-1.5"
              >
                システム指示（自由に編集可能）
              </label>
              <textarea
                id="system-instruction-input"
                rows={4}
                value={settings.systemInstruction}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    presetId: "custom",
                    systemInstruction: e.target.value,
                  })
                }
                className="w-full rounded border border-[#00E5FF]/28 bg-[#07152B] p-3 text-xs leading-relaxed text-[#E2F4FF] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </fieldset>
        </div>

        <div className="px-6 py-4 border-t border-[#00E5FF]/20 bg-[#040B18] flex items-center justify-between gap-3">
          {isConnected && hasPendingChanges ? (
            <button
              type="button"
              onClick={onApplyAndReconnect}
              className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded text-sm font-semibold border border-[#F59E0B] bg-[#F59E0B]/20 text-[#FFFBEB] hover:bg-[#F59E0B]/30 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>新しい設定で再接続</span>
            </button>
          ) : (
            <p className="text-xs text-[#89B4CE]">
              {isConnected
                ? "設定変更は次回の接続時に反映されます"
                : "設定は次回の「対話を開始」から適用されます"}
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded text-sm font-medium border border-[#00E5FF]/30 bg-[#08172E] text-[#E2F4FF] hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
