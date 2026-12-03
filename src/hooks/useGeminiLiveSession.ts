import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ActiveSpeaker,
  ConnectionStatus,
  LiveSessionSettings,
  ServerWsMessage,
  TranscriptEntry,
  VideoSourceMode,
} from "../types/live";
import {
  computeRmsLevel,
  decodeBase64PcmToFloat32,
  encodeMicPcmToBase64,
  INPUT_SAMPLE_RATE,
  OUTPUT_SAMPLE_RATE,
} from "../utils/audioPcm";
import { appendTranscriptChunk, finalizeStreamingEntries } from "../utils/transcript";

const VIDEO_FPS_INTERVAL_MS = 1000;
const MAX_VIDEO_DIMENSION = 1024;
const JPEG_QUALITY = 0.72;

export interface UseGeminiLiveSessionReturn {
  status: ConnectionStatus;
  activeSpeaker: ActiveSpeaker;
  activeModel: string;
  isMicMuted: boolean;
  isMicAvailable: boolean;
  isSpeakerMuted: boolean;
  videoMode: VideoSourceMode;
  videoStream: MediaStream | null;
  elapsedSeconds: number;
  framesSent: number;
  transcript: TranscriptEntry[];
  errorMessage: string | null;
  noticeMessage: string | null;
  inputAnalyserRef: React.RefObject<AnalyserNode | null>;
  outputAnalyserRef: React.RefObject<AnalyserNode | null>;
  inputLevelRef: React.RefObject<number>;
  outputLevelRef: React.RefObject<number>;
  connect: (overrideSettings?: LiveSessionSettings) => Promise<void>;
  disconnect: () => void;
  toggleMicMute: () => void;
  toggleSpeakerMute: () => void;
  toggleCamera: () => Promise<void>;
  toggleScreenShare: () => Promise<void>;
  stopVideo: () => void;
  sendTextMessage: (text: string) => boolean;
  clearTranscript: () => void;
  dismissError: () => void;
  dismissNotice: () => void;
}

export function useGeminiLiveSession(
  settings: LiveSessionSettings
): UseGeminiLiveSessionReturn {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [activeSpeaker, setActiveSpeaker] = useState<ActiveSpeaker>("idle");
  const [activeModel, setActiveModel] = useState<string>("gemini-3.8-live");
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isMicAvailable, setIsMicAvailable] = useState(true);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [videoMode, setVideoMode] = useState<VideoSourceMode>("none");
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [framesSent, setFramesSent] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const settingsRef = useRef<LiveSessionSettings>(settings);
  settingsRef.current = settings;

  const wsRef = useRef<WebSocket | null>(null);
  const isMicMutedRef = useRef<boolean>(false);
  const isSpeakerMutedRef = useRef<boolean>(false);
  const statusRef = useRef<ConnectionStatus>("disconnected");

  // Audio capture (16kHz target)
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const inputLevelRef = useRef<number>(0);

  // Audio playback (24kHz Gemini Live PCM output)
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputLevelRef = useRef<number>(0);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Video capture (1 FPS JPEG streaming)
  const videoStreamRef = useRef<MediaStream | null>(null);
  const videoCaptureElRef = useRef<HTMLVideoElement | null>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoIntervalRef = useRef<number | null>(null);

  // Session timers
  const elapsedIntervalRef = useRef<number | null>(null);
  const userSpeechDecayRef = useRef<number | null>(null);
  const modelSpeakingCountRef = useRef<number>(0);

  const updateStatus = useCallback((next: ConnectionStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const stopAllPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear();
    modelSpeakingCountRef.current = 0;
    outputLevelRef.current = 0;
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const stopVideo = useCallback(() => {
    if (videoIntervalRef.current !== null) {
      window.clearInterval(videoIntervalRef.current);
      videoIntervalRef.current = null;
    }
    if (videoStreamRef.current) {
      for (const track of videoStreamRef.current.getTracks()) {
        track.onended = null;
        track.stop();
      }
      videoStreamRef.current = null;
    }
    if (videoCaptureElRef.current) {
      videoCaptureElRef.current.srcObject = null;
      videoCaptureElRef.current = null;
    }
    setVideoStream(null);
    setVideoMode("none");
  }, []);

  const stopMicCapture = useCallback(() => {
    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (inputAnalyserRef.current) {
      try {
        inputAnalyserRef.current.disconnect();
      } catch {
        // ignore
      }
      inputAnalyserRef.current = null;
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    inputLevelRef.current = 0;
  }, []);

  const stopOutputAudio = useCallback(() => {
    stopAllPlayback();
    if (outputGainRef.current) {
      try {
        outputGainRef.current.disconnect();
      } catch {
        // ignore
      }
      outputGainRef.current = null;
    }
    if (outputAnalyserRef.current) {
      try {
        outputAnalyserRef.current.disconnect();
      } catch {
        // ignore
      }
      outputAnalyserRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }
  }, [stopAllPlayback]);

  const stopElapsedTimer = useCallback(() => {
    if (elapsedIntervalRef.current !== null) {
      window.clearInterval(elapsedIntervalRef.current);
      elapsedIntervalRef.current = null;
    }
  }, []);

  const disconnect = useCallback(() => {
    if (userSpeechDecayRef.current !== null) {
      window.clearTimeout(userSpeechDecayRef.current);
      userSpeechDecayRef.current = null;
    }
    stopElapsedTimer();
    stopMicCapture();
    stopOutputAudio();
    stopVideo();

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }

    setTranscript((prev) => finalizeStreamingEntries(prev));
    setActiveSpeaker("idle");
    updateStatus("disconnected");
  }, [stopElapsedTimer, stopMicCapture, stopOutputAudio, stopVideo, updateStatus]);

  const scheduleAudioChunk = useCallback((base64Pcm: string) => {
    let ctx = outputAudioCtxRef.current;
    if (!ctx) {
      ctx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
      const gain = ctx.createGain();
      gain.gain.value = isSpeakerMutedRef.current ? 0 : 1;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      outputAudioCtxRef.current = ctx;
      outputGainRef.current = gain;
      outputAnalyserRef.current = analyser;
      nextStartTimeRef.current = ctx.currentTime;
    }

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const samples = decodeBase64PcmToFloat32(base64Pcm);
    if (samples.length === 0) return;

    const rms = computeRmsLevel(samples);
    outputLevelRef.current = Math.min(1, rms * 2.4);

    const audioBuffer = ctx.createBuffer(1, samples.length, OUTPUT_SAMPLE_RATE);
    audioBuffer.copyToChannel(samples, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputGainRef.current!);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    modelSpeakingCountRef.current += 1;
    setActiveSpeaker("model");

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      modelSpeakingCountRef.current = Math.max(0, modelSpeakingCountRef.current - 1);
      if (modelSpeakingCountRef.current === 0) {
        outputLevelRef.current = 0;
        setActiveSpeaker((current) => (current === "model" ? "idle" : current));
      }
    };

    source.start(startAt);
  }, []);

  const startMicPipeline = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setIsMicAvailable(false);
      setNoticeMessage(
        "このブラウザ環境ではマイク入力が利用できません。テキスト入力でリアルタイム対話を続けられます。"
      );
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;

      const audioCtx = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
      inputAudioCtxRef.current = audioCtx;
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      inputAnalyserRef.current = analyser;

      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      // Connect through a zero-gain node to avoid local mic echo while keeping processor active
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;

      source.connect(analyser);
      analyser.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      processor.onaudioprocess = (event) => {
        if (isMicMutedRef.current || statusRef.current !== "connected") {
          inputLevelRef.current = 0;
          return;
        }
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) return;

        const inputData = event.inputBuffer.getChannelData(0);
        const rms = computeRmsLevel(inputData);
        inputLevelRef.current = Math.min(1, rms * 3.2);

        if (rms > 0.025 && modelSpeakingCountRef.current === 0) {
          setActiveSpeaker("user");
          if (userSpeechDecayRef.current !== null) {
            window.clearTimeout(userSpeechDecayRef.current);
          }
          userSpeechDecayRef.current = window.setTimeout(() => {
            setActiveSpeaker((prev) => (prev === "user" ? "idle" : prev));
          }, 650);
        }

        const base64Pcm = encodeMicPcmToBase64(inputData, audioCtx.sampleRate);
        ws.send(JSON.stringify({ type: "audio", data: base64Pcm }));
      };

      setIsMicAvailable(true);
      return true;
    } catch (err) {
      setIsMicAvailable(false);
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setNoticeMessage(
          "マイクの権限が許可されませんでした。ブラウザ設定からマイクを許可するか、下のテキスト欄から対話できます。"
        );
      } else {
        setNoticeMessage(
          "利用可能なマイクが見つかりませんでした。テキスト入力や画面共有で対話を続けられます。"
        );
      }
      return false;
    }
  }, []);

  const startVideoFrameLoop = useCallback((stream: MediaStream) => {
    const hiddenVideo = document.createElement("video");
    hiddenVideo.srcObject = stream;
    hiddenVideo.muted = true;
    hiddenVideo.playsInline = true;
    hiddenVideo.play().catch(() => {});
    videoCaptureElRef.current = hiddenVideo;

    if (!videoCanvasRef.current) {
      videoCanvasRef.current = document.createElement("canvas");
    }

    const sendFrame = () => {
      const ws = wsRef.current;
      const vid = videoCaptureElRef.current;
      const canvas = videoCanvasRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN || statusRef.current !== "connected") return;
      if (!vid || !canvas || vid.readyState < 2 || vid.videoWidth === 0 || vid.videoHeight === 0) {
        return;
      }

      const scale = Math.min(
        1,
        MAX_VIDEO_DIMENSION / Math.max(vid.videoWidth, vid.videoHeight)
      );
      const targetW = Math.max(1, Math.round(vid.videoWidth * scale));
      const targetH = Math.max(1, Math.round(vid.videoHeight * scale));
      if (canvas.width !== targetW) canvas.width = targetW;
      if (canvas.height !== targetH) canvas.height = targetH;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(vid, 0, 0, targetW, targetH);

      const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
      const base64 = dataUrl.split(",")[1];
      if (base64) {
        ws.send(JSON.stringify({ type: "video", data: base64, mimeType: "image/jpeg" }));
        setFramesSent((count) => count + 1);
      }
    };

    // Send first frame slightly after track initializes, then strictly 1 FPS
    window.setTimeout(sendFrame, 350);
    videoIntervalRef.current = window.setInterval(sendFrame, VIDEO_FPS_INTERVAL_MS);
  }, []);

  const connect = useCallback(
    async (overrideSettings?: LiveSessionSettings) => {
      disconnect();
      setErrorMessage(null);
      setNoticeMessage(null);
      setElapsedSeconds(0);
      setFramesSent(0);
      updateStatus("connecting");

      const activeConfig = overrideSettings ?? settingsRef.current;

      // Pre-initialize output AudioContext inside user gesture so browser autoplay unlocks
      try {
        const outCtx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
        const gain = outCtx.createGain();
        gain.gain.value = isSpeakerMutedRef.current ? 0 : 1;
        const analyser = outCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.78;
        gain.connect(analyser);
        analyser.connect(outCtx.destination);
        outputAudioCtxRef.current = outCtx;
        outputGainRef.current = gain;
        outputAnalyserRef.current = analyser;
        nextStartTimeRef.current = outCtx.currentTime;
        if (outCtx.state === "suspended") {
          await outCtx.resume();
        }
      } catch {
        // Will retry lazily when audio arrives
      }

      // Start mic pipeline (gracefully degrades to text/vision if unavailable)
      await startMicPipeline();

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws/live`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: "setup",
              config: {
                modelMode: activeConfig.modelMode,
                voiceName: activeConfig.voiceName,
                thinkingLevel: activeConfig.thinkingLevel,
                systemInstruction: activeConfig.systemInstruction,
              },
            })
          );
        };

        ws.onmessage = (event) => {
          let msg: ServerWsMessage;
          try {
            msg = JSON.parse(event.data) as ServerWsMessage;
          } catch {
            return;
          }

          if (msg.type === "status") {
            if (msg.model) setActiveModel(msg.model);
            if (msg.status === "connected") {
              updateStatus("connected");
              stopElapsedTimer();
              elapsedIntervalRef.current = window.setInterval(() => {
                setElapsedSeconds((s) => s + 1);
              }, 1000);
            } else if (msg.status === "connecting") {
              updateStatus("connecting");
            }
            return;
          }

          if (msg.type === "ready") {
            updateStatus("connected");
            return;
          }

          if (msg.type === "audio" && msg.data) {
            scheduleAudioChunk(msg.data);
            return;
          }

          if (msg.type === "inputTranscript" && typeof msg.text === "string") {
            setTranscript((prev) =>
              appendTranscriptChunk(prev, "user", msg.text!, Boolean(msg.finished))
            );
            return;
          }

          if (msg.type === "outputTranscript" && typeof msg.text === "string") {
            setTranscript((prev) =>
              appendTranscriptChunk(prev, "model", msg.text!, Boolean(msg.finished))
            );
            return;
          }

          if (msg.type === "interrupted") {
            stopAllPlayback();
            setTranscript((prev) => finalizeStreamingEntries(prev, "model"));
            setActiveSpeaker("idle");
            return;
          }

          if (msg.type === "turnComplete") {
            setTranscript((prev) => finalizeStreamingEntries(prev));
            if (modelSpeakingCountRef.current === 0) {
              setActiveSpeaker("idle");
            }
            return;
          }

          if (msg.type === "interactionStatus") {
            if (msg.status === "in_progress") {
              setActiveSpeaker((prev) => (prev === "model" ? prev : "thinking"));
            } else if (msg.status === "idle") {
              setTranscript((prev) => finalizeStreamingEntries(prev));
              if (modelSpeakingCountRef.current === 0) {
                setActiveSpeaker("idle");
              }
            }
            return;
          }

          if (msg.type === "error") {
            setErrorMessage(
              msg.message || "Gemini Live API との接続でエラーが発生しました。"
            );
            updateStatus("error");
            stopElapsedTimer();
            stopMicCapture();
            stopAllPlayback();
            stopVideo();
            return;
          }

          if (msg.type === "closed") {
            stopElapsedTimer();
            stopMicCapture();
            stopAllPlayback();
            stopVideo();
            setTranscript((prev) => finalizeStreamingEntries(prev));
            setActiveSpeaker("idle");
            if (statusRef.current !== "error") {
              updateStatus("disconnected");
              if (msg.reason) {
                setNoticeMessage(`セッションが終了しました（${msg.reason}）`);
              }
            }
          }
        };

        ws.onerror = () => {
          setErrorMessage("ライブサーバーとの WebSocket 接続に失敗しました。");
          updateStatus("error");
          stopElapsedTimer();
        };

        ws.onclose = () => {
          if (wsRef.current === ws) {
            wsRef.current = null;
            stopElapsedTimer();
            stopMicCapture();
            stopAllPlayback();
            stopVideo();
            setActiveSpeaker("idle");
            if (statusRef.current !== "error") {
              updateStatus("disconnected");
            }
          }
        };
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "接続の初期化に失敗しました。"
        );
        updateStatus("error");
      }
    },
    [
      disconnect,
      scheduleAudioChunk,
      startMicPipeline,
      stopAllPlayback,
      stopElapsedTimer,
      stopMicCapture,
      stopVideo,
      updateStatus,
    ]
  );

  const toggleMicMute = useCallback(() => {
    setIsMicMuted((prev) => {
      const next = !prev;
      isMicMutedRef.current = next;
      if (next && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "audioStreamEnd" }));
      }
      return next;
    });
  }, []);

  const toggleSpeakerMute = useCallback(() => {
    setIsSpeakerMuted((prev) => {
      const next = !prev;
      isSpeakerMutedRef.current = next;
      if (outputGainRef.current && outputAudioCtxRef.current) {
        outputGainRef.current.gain.setValueAtTime(
          next ? 0 : 1,
          outputAudioCtxRef.current.currentTime
        );
      }
      return next;
    });
  }, []);

  const toggleCamera = useCallback(async () => {
    if (videoMode === "camera") {
      stopVideo();
      return;
    }

    stopVideo();
    setErrorMessage(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage("このブラウザ環境ではカメラ機能を利用できません。");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
      });
      videoStreamRef.current = stream;
      setVideoStream(stream);
      setVideoMode("camera");

      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          stopVideo();
        };
      }
      startVideoFrameLoop(stream);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setErrorMessage("カメラのアクセス権限が拒否されました。ブラウザ設定をご確認ください。");
      } else {
        setErrorMessage("利用可能なカメラが見つかりませんでした。");
      }
    }
  }, [startVideoFrameLoop, stopVideo, videoMode]);

  const toggleScreenShare = useCallback(async () => {
    if (videoMode === "screen") {
      stopVideo();
      return;
    }

    stopVideo();
    setErrorMessage(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setErrorMessage("このブラウザ環境では画面共有を利用できません。");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 5, max: 15 },
        },
        audio: false,
      });
      videoStreamRef.current = stream;
      setVideoStream(stream);
      setVideoMode("screen");

      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          stopVideo();
        };
      }
      startVideoFrameLoop(stream);
    } catch (err) {
      const name =
        err instanceof Error
          ? err.name
          : typeof err === "object" && err !== null && "name" in err
            ? String((err as { name?: unknown }).name ?? "")
            : "";
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message?: unknown }).message ?? "")
            : String(err ?? "");
      const lowerMessage = message.toLowerCase();

      const isPolicyBlocked =
        name === "SecurityError" ||
        lowerMessage.includes("permissions policy") ||
        lowerMessage.includes("display-capture") ||
        lowerMessage.includes("disallowed");

      if (isPolicyBlocked) {
        setErrorMessage(
          "画面共有がブラウザまたはプレビューの権限ポリシーによりブロックされました。権限設定をご確認いただくか、別タブで開いてお試しください。"
        );
      } else if (name === "AbortError" || name === "NotAllowedError") {
        // User canceled screen picker — keep clean without scary error
        setNoticeMessage("画面共有がキャンセルされました。");
      } else {
        setErrorMessage("画面共有を開始できませんでした。");
      }
    }
  }, [startVideoFrameLoop, stopVideo, videoMode]);

  const sendTextMessage = useCallback((text: string): boolean => {
    const trimmed = text.trim();
    if (!trimmed) return false;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || statusRef.current !== "connected") {
      setNoticeMessage("テキストを送信するには、まず「対話を開始」からライブ接続してください。");
      return false;
    }
    ws.send(JSON.stringify({ type: "text", text: trimmed }));
    setTranscript((prev) =>
      appendTranscriptChunk(prev, "user", trimmed, true, Date.now(), "text")
    );
    return true;
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  const dismissError = useCallback(() => setErrorMessage(null), []);
  const dismissNotice = useCallback(() => setNoticeMessage(null), []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    status,
    activeSpeaker,
    activeModel,
    isMicMuted,
    isMicAvailable,
    isSpeakerMuted,
    videoMode,
    videoStream,
    elapsedSeconds,
    framesSent,
    transcript,
    errorMessage,
    noticeMessage,
    inputAnalyserRef,
    outputAnalyserRef,
    inputLevelRef,
    outputLevelRef,
    connect,
    disconnect,
    toggleMicMute,
    toggleSpeakerMute,
    toggleCamera,
    toggleScreenShare,
    stopVideo,
    sendTextMessage,
    clearTranscript,
    dismissError,
    dismissNotice,
  };
}
