import { useEffect, useRef, useState } from "react";
import { Check, Copy, Send, Trash2 } from "lucide-react";
import type { ConnectionStatus, TranscriptEntry, TranscriptFilter } from "../types/live";
import {
  filterTranscriptEntries,
  formatTimestamp,
  formatTranscriptExport,
} from "../utils/transcript";
import { HudCornerBrackets } from "./HudCornerBrackets";

interface TranscriptPanelProps {
  entries: TranscriptEntry[];
  status: ConnectionStatus;
  onSendText: (text: string) => boolean;
  onClear: () => void;
}

const QUICK_PROMPTS = [
  "こんにちは。現在のシステム状況と、見えている・聞こえている内容を報告してください。",
  "共有している画面を解析して、改善ポイントを3点にまとめてください。",
  "次のプロジェクト計画を音声で壁打ちしながら整理してください。",
];

export function TranscriptPanel({
  entries,
  status,
  onSendText,
  onClear,
}: TranscriptPanelProps) {
  const [filter, setFilter] = useState<TranscriptFilter>("all");
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const filteredEntries = filterTranscriptEntries(entries, filter);
  const isConnected = status === "connected";

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [filteredEntries.length, entries[entries.length - 1]?.text]);

  const handleCopy = async () => {
    const text = formatTranscriptExport(entries);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked in restricted iframe
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    const sent = onSendText(trimmed);
    if (sent) {
      setDraft("");
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    if (isConnected) {
      onSendText(prompt);
    } else {
      setDraft(prompt);
      inputRef.current?.focus();
    }
  };

  return (
    <aside
      aria-label="リアルタイム文字起こしログ"
      className="relative flex flex-col rounded-lg hud-glass overflow-hidden h-[520px] lg:h-full min-h-0"
    >
      <HudCornerBrackets size="md" tone="cyan" />

      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#00E5FF]/18 bg-[#040B18]/65 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-[#F0FAFF] truncate">
            リアルタイム文字起こし
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-[#00E5FF]/85 whitespace-nowrap shrink-0">
            {entries.length}件
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            disabled={entries.length === 0}
            aria-label="文字起こしログをコピー"
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded text-xs font-medium text-[#89B4CE] hover:text-[#00E5FF] hover:bg-[#00E5FF]/10 transition-colors disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
                <span className="text-[#00E5FF] hidden sm:inline">コピー済み</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">コピー</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={entries.length === 0}
            aria-label="文字起こしログをクリア"
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded text-xs font-medium text-[#89B4CE] hover:text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">クリア</span>
          </button>
        </div>
      </div>

      {/* Filter Segmented Control */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-[#00E5FF]/14 bg-[#050E1E]/60">
        <div
          role="tablist"
          aria-label="話者フィルター"
          className="inline-flex items-center gap-1 p-1 bg-[#030812]/80 border border-[#00E5FF]/18 rounded w-full"
        >
          {(
            [
              { id: "all", label: "すべて", en: "ALL" },
              { id: "user", label: "あなた", en: "USER" },
              { id: "model", label: "Gemini", en: "CORE" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#00E5FF]/20 text-[#F0FAFF] border border-[#00E5FF]/55"
                    : "text-[#89B4CE] hover:text-[#E2F4FF] border border-transparent"
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] font-mono opacity-75 hidden sm:inline">
                  {tab.en}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transcript Stream Body */}
      <div
        ref={listRef}
        aria-live="polite"
        data-testid="transcript-list"
        className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-5 py-4 min-h-0"
      >
        {filteredEntries.length === 0 ? (
          <div className="h-full flex flex-col justify-between py-1">
            <div>
              <p className="text-[11px] font-mono tracking-widest text-[#00E5FF]/75">
                COMMS LOG // IDLE
              </p>
              <p className="mt-1 text-sm font-semibold text-[#F0FAFF]">
                {entries.length === 0
                  ? "会話ログの待機中です"
                  : "該当する話者のログはまだありません"}
              </p>
              <p className="mt-1.5 text-xs text-[#89B4CE] leading-relaxed">
                ライブ接続後にマイクで話しかけると、あなたと Gemini
                の発話がリアルタイムで文字起こしされます。カメラや画面共有と組み合わせた視覚対話にも対応しています。
              </p>
            </div>

            {entries.length === 0 ? (
              <div className="mt-5 pt-4 border-t border-[#00E5FF]/15">
                <p className="text-[11px] font-mono tracking-wider text-[#89B4CE] mb-2.5">
                  QUICK COMMANDS · クリックで{isConnected ? "送信" : "入力欄へセット"}
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleQuickPrompt(prompt)}
                      className="text-left text-xs text-[#D2ECFA] leading-relaxed px-3 py-2.5 rounded border border-[#00E5FF]/20 bg-[#061326]/70 hover:border-[#00E5FF]/55 hover:bg-[#0A203E]/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <ol className="divide-y divide-[#00E5FF]/14">
            {filteredEntries.map((entry) => {
              const isUser = entry.role === "user";
              return (
                <li key={entry.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-semibold ${
                          isUser ? "text-[#F59E0B]" : "text-[#00E5FF]"
                        }`}
                      >
                        {isUser ? "あなた" : "Gemini"}
                      </span>
                      <span className="text-[10px] font-mono text-[#6B93AE]">
                        {isUser ? "USER" : "CORE"}
                      </span>
                      <span className="text-[#00E5FF]/30" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#89B4CE]">
                        {formatTimestamp(entry.timestamp)}
                      </span>
                      {entry.source === "text" ? (
                        <>
                          <span className="text-[#00E5FF]/30" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[10px] font-mono text-[#6B93AE]">TEXT</span>
                        </>
                      ) : null}
                    </div>
                    {entry.isStreaming ? (
                      <span className="text-[11px] font-mono text-[#F59E0B] whitespace-nowrap">
                        {isUser ? "RX..." : "TX..."}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[14.5px] leading-[1.68] text-[#E6F6FF] whitespace-pre-wrap break-words">
                    {entry.text}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Bottom Quick Text Command Bar */}
      <form
        onSubmit={handleSubmit}
        className="px-4 py-3 border-t border-[#00E5FF]/18 bg-[#040B18]/80 flex items-center gap-2"
      >
        <label htmlFor="live-text-input" className="sr-only">
          テキストメッセージを送信
        </label>
        <input
          ref={inputRef}
          id="live-text-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            isConnected
              ? "テキストで補足・コマンドを送信..."
              : "接続後にテキスト送信も利用できます"
          }
          className="flex-1 min-w-0 h-10 rounded bg-[#07152B] border border-[#00E5FF]/28 px-3 text-sm text-[#F0FAFF] placeholder:text-[#6B93AE] focus:outline-none focus:border-[#00E5FF]"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="テキストを送信"
          className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded text-sm font-medium bg-[#00E5FF]/20 border border-[#00E5FF]/60 text-[#F0FAFF] hover:bg-[#00E5FF]/32 transition-colors disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF]"
        >
          <Send className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
          <span>送信</span>
        </button>
      </form>
    </aside>
  );
}
