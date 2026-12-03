import type {
  InstructionPreset,
  TranscriptEntry,
  TranscriptFilter,
  TranscriptRole,
  VoiceOption,
} from "../types/live";

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: "Zephyr", label: "Zephyr", tone: "明るく自然な標準ボイス" },
  { id: "Kore", label: "Kore", tone: "落ち着いた明瞭なトーン" },
  { id: "Puck", label: "Puck", tone: "軽快で親しみやすい声質" },
  { id: "Charon", label: "Charon", tone: "深みのある落ち着いた低音" },
  { id: "Fenrir", label: "Fenrir", tone: "力強くハキハキとした声質" },
];

export const INSTRUCTION_PRESETS: InstructionPreset[] = [
  {
    id: "general",
    label: "汎用アシスタント",
    summary: "自然な日本語での双方向会話・視覚サポート",
    instruction:
      "あなたは洗練された日本語のリアルタイム音声・マルチモーダル対話アシスタントです。自然な日本語で簡潔かつ分かりやすく応答してください。カメラ映像や共有画面が見える場合は、視覚情報も踏まえて的確に案内してください。",
  },
  {
    id: "code-pair",
    label: "コードレビュー相棒",
    summary: "画面共有のコードやエラーを音声で一緒に解析",
    instruction:
      "あなたはシニアソフトウェアエンジニアのペアプログラミング相棒です。ユーザーの音声質問や共有画面のコード・エラー出力を見て、原因と具体的な修正方針を日本語で簡潔に伝えてください。一度に長く話しすぎず、対話のテンポを大切にしてください。",
  },
  {
    id: "english-coach",
    label: "英会話コーチ",
    summary: "実践的な英会話とやさしい日本語フィードバック",
    instruction:
      "あなたは親切な英会話コーチです。普段は自然な英語で会話の相手をしつつ、ユーザーが日本語で質問したときや表現のアドバイスを求めたときは、日本語で簡潔に言い回しや発音のポイントを解説してください。",
  },
  {
    id: "design-critique",
    label: "デザイン・視覚ガイド",
    summary: "カメラや画面上のUI・資料をリアルタイム講評",
    instruction:
      "あなたはプロダクトデザイナー兼リサーチパートナーです。カメラや画面共有に映っているUI、資料、実物のデザインを観察し、良い点と改善のヒントを日本語で具体的かつ丁寧にフィードバックしてください。",
  },
];

let fallbackCounter = 0;

function createEntryId(role: TranscriptRole, now: number): string {
  fallbackCounter += 1;
  return `${role}-${now}-${fallbackCounter}`;
}

/**
 * Appends an incremental transcription fragment for a given speaker role.
 * If the latest entry belongs to the same speaker and is still streaming,
 * merges the fragment; otherwise finalizes prior streaming turns and appends a new entry.
 */
export function appendTranscriptChunk(
  entries: TranscriptEntry[],
  role: TranscriptRole,
  chunkText: string,
  finished: boolean,
  now: number = Date.now(),
  source: "voice" | "text" = "voice"
): TranscriptEntry[] {
  if (!chunkText) {
    if (!finished) return entries;
    return entries.map((entry, idx) =>
      idx === entries.length - 1 && entry.role === role && entry.isStreaming
        ? { ...entry, isStreaming: false }
        : entry
    );
  }

  const nextEntries = entries.map((entry, idx) => {
    const isLast = idx === entries.length - 1;
    if (!isLast && entry.isStreaming) {
      return { ...entry, isStreaming: false };
    }
    if (isLast && entry.role !== role && entry.isStreaming) {
      return { ...entry, isStreaming: false };
    }
    return entry;
  });

  const last = nextEntries[nextEntries.length - 1];
  if (last && last.role === role && last.isStreaming && last.source === source) {
    const updated: TranscriptEntry = {
      ...last,
      text: last.text + chunkText,
      isStreaming: !finished,
    };
    return [...nextEntries.slice(0, -1), updated];
  }

  const created: TranscriptEntry = {
    id: createEntryId(role, now),
    role,
    text: chunkText,
    timestamp: now,
    isStreaming: !finished,
    source,
  };
  return [...nextEntries, created];
}

/**
 * Marks all currently streaming entries (or entries for a specific role) as finalized.
 */
export function finalizeStreamingEntries(
  entries: TranscriptEntry[],
  role?: TranscriptRole
): TranscriptEntry[] {
  let changed = false;
  const result = entries.map((entry) => {
    if (entry.isStreaming && (!role || entry.role === role)) {
      changed = true;
      return { ...entry, isStreaming: false };
    }
    return entry;
  });
  return changed ? result : entries;
}

/**
 * Filters transcript entries by speaker filter tab.
 */
export function filterTranscriptEntries(
  entries: TranscriptEntry[],
  filter: TranscriptFilter
): TranscriptEntry[] {
  if (filter === "all") return entries;
  return entries.filter((entry) => entry.role === filter);
}

/**
 * Formats elapsed session seconds into MM:SS with zero-padded tabular digits.
 */
export function formatElapsedTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Formats HUD system uptime seconds into HH:MM:SS with zero-padded tabular digits.
 */
export function formatSystemUptime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Formats a Unix epoch timestamp (ms) into HH:MM:SS (24h).
 */
export function formatTimestamp(timestampMs: number): string {
  const date = new Date(timestampMs);
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

/**
 * Formats transcript entries into plain-text / Markdown log for clipboard export.
 */
export function formatTranscriptExport(entries: TranscriptEntry[]): string {
  if (entries.length === 0) return "";
  return entries
    .map((entry) => {
      const speaker = entry.role === "user" ? "あなた" : "Gemini";
      return `[${formatTimestamp(entry.timestamp)}] ${speaker}: ${entry.text.trim()}`;
    })
    .join("\n");
}
