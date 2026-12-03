export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error";

export type ActiveSpeaker = "idle" | "user" | "model" | "thinking";

export type VideoSourceMode = "none" | "camera" | "screen";

export type LiveModelMode = "standard" | "extended";

export type LiveVoiceName = "Zephyr" | "Puck" | "Charon" | "Kore" | "Fenrir";

export type TranscriptRole = "user" | "model";

export type TranscriptFilter = "all" | "user" | "model";

export interface TranscriptEntry {
  id: string;
  role: TranscriptRole;
  text: string;
  timestamp: number;
  isStreaming: boolean;
  source?: "voice" | "text";
}

export interface LiveSessionSettings {
  modelMode: LiveModelMode;
  voiceName: LiveVoiceName;
  thinkingLevel: "LOW" | "MEDIUM" | "HIGH";
  systemInstruction: string;
  presetId: string;
}

export interface VoiceOption {
  id: LiveVoiceName;
  label: string;
  tone: string;
}

export interface InstructionPreset {
  id: string;
  label: string;
  summary: string;
  instruction: string;
}

export interface ServerWsMessage {
  type:
    | "status"
    | "ready"
    | "audio"
    | "inputTranscript"
    | "outputTranscript"
    | "interrupted"
    | "turnComplete"
    | "interactionStatus"
    | "error"
    | "closed"
    | "pong";
  status?: string;
  model?: string;
  voiceName?: string;
  data?: string;
  mimeType?: string;
  text?: string;
  finished?: boolean;
  code?: string;
  message?: string;
  reason?: string;
}
