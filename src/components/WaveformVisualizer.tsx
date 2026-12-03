import { useEffect, useRef } from "react";
import type { ActiveSpeaker, ConnectionStatus } from "../types/live";

interface WaveformVisualizerProps {
  status: ConnectionStatus;
  activeSpeaker: ActiveSpeaker;
  isMicMuted: boolean;
  inputAnalyserRef: React.RefObject<AnalyserNode | null>;
  outputAnalyserRef: React.RefObject<AnalyserNode | null>;
  inputLevelRef: React.RefObject<number>;
  outputLevelRef: React.RefObject<number>;
  variant?: "stage" | "overlay";
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * clamped),
    Math.round(a[1] + (b[1] - a[1]) * clamped),
    Math.round(a[2] + (b[2] - a[2]) * clamped),
  ];
}

function rgba(rgb: [number, number, number], alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

const CYAN: [number, number, number] = [0, 229, 255];
const AMBER: [number, number, number] = [245, 158, 11];
const ICE: [number, number, number] = [196, 246, 255];

export function WaveformVisualizer({
  status,
  activeSpeaker,
  isMicMuted,
  inputAnalyserRef,
  outputAnalyserRef,
  inputLevelRef,
  outputLevelRef,
  variant = "stage",
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ status, activeSpeaker, isMicMuted });
  stateRef.current = { status, activeSpeaker, isMicMuted };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const radialBins = 64;
    const overlayBars = 36;
    const smoothedBins = new Float32Array(variant === "stage" ? radialBins : overlayBars);
    const freqBuffer = new Uint8Array(128);
    const waveBuffer = new Uint8Array(128);

    let rafId = 0;
    let width = 0;
    let height = 0;
    let lastTime = performance.now();

    // Smooth continuous reactor phase & theme blend
    let outerAngle = 0;
    let midAngle = 0;
    let innerAngle = 0;
    let smoothedEnergy = 0;
    let amberMix = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const drawOverlay = (t: number, dt: number) => {
      const { status: curStatus, activeSpeaker: curSpeaker, isMicMuted: curMuted } =
        stateRef.current;
      const isConnected = curStatus === "connected";
      const outLevel = outputLevelRef.current ?? 0;
      const inLevel = curMuted ? 0 : (inputLevelRef.current ?? 0);
      const isModelActive = curSpeaker === "model" || outLevel > 0.04;
      const isUserActive = !isModelActive && (curSpeaker === "user" || inLevel > 0.04);
      const isAmberMode =
        curStatus === "error" ||
        curStatus === "connecting" ||
        curSpeaker === "thinking" ||
        isUserActive;

      amberMix += ((isAmberMode ? 1 : 0) - amberMix) * Math.min(1, dt * 6);
      const mainRgb = mixRgb(CYAN, AMBER, amberMix);

      const activeAnalyser = isModelActive
        ? outputAnalyserRef.current
        : isUserActive
          ? inputAnalyserRef.current
          : null;

      let hasLiveBins = false;
      if (activeAnalyser && isConnected) {
        activeAnalyser.getByteFrequencyData(freqBuffer);
        for (let i = 0; i < 40; i++) {
          if (freqBuffer[i] > 2) {
            hasLiveBins = true;
            break;
          }
        }
      }

      const centerY = height * 0.5;
      const padX = 10;
      const usableW = Math.max(40, width - padX * 2);
      const stepX = usableW / overlayBars;
      const barW = Math.max(2, Math.min(3.5, stepX * 0.55));
      const maxH = height * 0.42;

      ctx.strokeStyle = rgba(mainRgb, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, centerY);
      ctx.lineTo(width - padX, centerY);
      ctx.stroke();

      for (let i = 0; i < overlayBars; i++) {
        const norm = i / (overlayBars - 1);
        const dist = Math.abs(norm - 0.5) * 2;
        const env = Math.cos(dist * Math.PI * 0.46);
        let target = 0.08;
        if (hasLiveBins) {
          const idx = Math.min(freqBuffer.length - 1, Math.floor(dist * 34) + 1);
          target = Math.max(0.08, (freqBuffer[idx] / 255) * env);
        } else if (isModelActive || isUserActive) {
          const level = isModelActive ? Math.max(0.28, outLevel) : Math.max(0.28, inLevel);
          target = Math.min(1, level * (0.55 + 0.4 * Math.sin(t * 8 + i * 0.5)) * env);
        } else if (isConnected) {
          target = (0.1 + 0.08 * Math.sin(t * 2.5 + i * 0.35)) * env;
        }
        smoothedBins[i] += (target - smoothedBins[i]) * 0.28;
        const h = Math.max(2, smoothedBins[i] * maxH);
        const x = padX + i * stepX + (stepX - barW) * 0.5;

        ctx.fillStyle = rgba(mainRgb, 0.9);
        ctx.fillRect(x, centerY - h, barW, h * 2);
      }
    };

    const drawReactorStage = (t: number, dt: number) => {
      const { status: curStatus, activeSpeaker: curSpeaker, isMicMuted: curMuted } =
        stateRef.current;

      const isConnected = curStatus === "connected";
      const isConnecting = curStatus === "connecting";
      const isError = curStatus === "error";

      const outLevel = outputLevelRef.current ?? 0;
      const inLevel = curMuted ? 0 : (inputLevelRef.current ?? 0);
      const isModelActive = curSpeaker === "model" || outLevel > 0.04;
      const isUserActive = !isModelActive && (curSpeaker === "user" || inLevel > 0.04);
      const isThinking = curSpeaker === "thinking";

      // Target energy & amber/cyan theme mix
      const targetEnergy = isModelActive
        ? Math.max(0.32, Math.min(1, outLevel * 1.15))
        : isUserActive
          ? Math.max(0.28, Math.min(1, inLevel * 1.2))
          : isThinking || isConnecting
            ? 0.42
            : isConnected
              ? 0.14
              : 0.05;

      const targetAmber =
        isError || isConnecting || isThinking || isUserActive ? 1 : 0;

      smoothedEnergy += (targetEnergy - smoothedEnergy) * Math.min(1, dt * (targetEnergy > smoothedEnergy ? 12 : 5));
      amberMix += (targetAmber - amberMix) * Math.min(1, dt * 5);

      const primaryRgb = mixRgb(CYAN, AMBER, amberMix);
      const secondaryRgb = mixRgb(AMBER, CYAN, amberMix);

      // Rotational dynamics react to state & amplitude
      const speedMul = reducedMotion
        ? 0
        : isThinking || isConnecting
          ? 2.4
          : isModelActive
            ? 1.5 + smoothedEnergy * 2.2
            : isUserActive
              ? 1.2 + smoothedEnergy * 1.8
              : isConnected
                ? 0.75
                : 0.28;

      outerAngle += dt * 0.18 * speedMul;
      midAngle -= dt * 0.34 * speedMul;
      innerAngle += dt * 0.56 * speedMul;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseR = Math.max(64, Math.min(width, height) * 0.44);
      const pulseScale = 1 + smoothedEnergy * 0.055;

      // Sample live Web Audio AnalyserNode when available
      const activeAnalyser = isModelActive
        ? outputAnalyserRef.current
        : isUserActive
          ? inputAnalyserRef.current
          : null;

      let hasLiveAudio = false;
      if (activeAnalyser && isConnected) {
        activeAnalyser.getByteFrequencyData(freqBuffer);
        activeAnalyser.getByteTimeDomainData(waveBuffer);
        for (let i = 0; i < 48; i++) {
          if (freqBuffer[i] > 2) {
            hasLiveAudio = true;
            break;
          }
        }
      }

      // 0. Subtle ambient core bloom
      const bloomGrad = ctx.createRadialGradient(cx, cy, baseR * 0.06, cx, cy, baseR * 1.15);
      bloomGrad.addColorStop(0, rgba(primaryRgb, 0.24 + smoothedEnergy * 0.22));
      bloomGrad.addColorStop(0.45, rgba(primaryRgb, 0.08 + smoothedEnergy * 0.08));
      bloomGrad.addColorStop(1, "rgba(4, 8, 18, 0)");
      ctx.fillStyle = bloomGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Subtle holographic crosshair axes
      ctx.strokeStyle = rgba(CYAN, 0.11);
      ctx.lineWidth = 1;
      const axisExtend = baseR * 1.06;
      ctx.beginPath();
      ctx.moveTo(cx - axisExtend, cy);
      ctx.lineTo(cx - baseR * 0.96, cy);
      ctx.moveTo(cx + baseR * 0.96, cy);
      ctx.lineTo(cx + axisExtend, cy);
      ctx.moveTo(cx, cy - axisExtend);
      ctx.lineTo(cx, cy - baseR * 0.96);
      ctx.moveTo(cx, cy + baseR * 0.96);
      ctx.lineTo(cx, cy + axisExtend);
      ctx.stroke();

      // 1. Outermost Degree Calibration Dial (72 ticks + 4 orbital brackets)
      const rOuter = baseR * 0.95;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(outerAngle);

      ctx.strokeStyle = rgba(primaryRgb, 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      const totalTicks = 72;
      for (let i = 0; i < totalTicks; i++) {
        const ang = (i / totalTicks) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const len = isMajor ? 8 : 3.5;
        ctx.strokeStyle = rgba(primaryRgb, isMajor ? 0.65 : 0.28);
        ctx.lineWidth = isMajor ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (rOuter - len), Math.sin(ang) * (rOuter - len));
        ctx.lineTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
        ctx.stroke();
      }

      // 4 glowing cardinal calibration arcs
      ctx.strokeStyle = rgba(primaryRgb, 0.72);
      ctx.lineWidth = 2;
      for (let q = 0; q < 4; q++) {
        const start = q * (Math.PI / 2) - 0.16;
        const end = q * (Math.PI / 2) + 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, rOuter + 5, start, end);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Counter-Rotating Segmented Arc Reactor Collar
      const rMid = baseR * 0.8 * pulseScale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(midAngle);

      // Dashed orbital guide
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = rgba(primaryRgb, 0.34);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, rMid + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3 heavy beveled holographic arcs (fast layered glow instead of shadowBlur)
      for (let s = 0; s < 3; s++) {
        const start = (s * Math.PI * 2) / 3 + 0.14;
        const end = start + Math.PI * 0.44;
        ctx.strokeStyle = rgba(primaryRgb, 0.24);
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, rMid, start, end);
        ctx.stroke();

        ctx.strokeStyle = rgba(primaryRgb, 0.9);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, rMid, start, end);
        ctx.stroke();

        // Companion thin accent arc in secondary tint
        ctx.strokeStyle = rgba(secondaryRgb, isConnected ? 0.58 : 0.24);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, rMid - 6, end + 0.08, end + 0.28);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Radial Frequency Spectrum Halo (64 bars)
      const rSpecBase = baseR * 0.57 * pulseScale;
      const maxSpike = baseR * 0.21;

      for (let i = 0; i < radialBins; i++) {
        const angle = (i / radialBins) * Math.PI * 2 - Math.PI / 2;
        // Symmetrical bin mapping for balanced J.A.R.V.I.S. core feel
        const symIndex = i < radialBins / 2 ? i : radialBins - 1 - i;

        let target = 0.06;
        if (hasLiveAudio) {
          const binIdx = Math.min(freqBuffer.length - 1, Math.floor((symIndex / (radialBins / 2)) * 42) + 1);
          const rawVal = freqBuffer[binIdx] / 255;
          target = Math.max(0.08, Math.min(1, rawVal * 0.95 + smoothedEnergy * 0.22));
        } else if (isModelActive || isUserActive) {
          const wave =
            0.5 +
            0.32 * Math.sin(t * 7.5 + symIndex * 0.55) +
            0.18 * Math.cos(t * 11.2 - symIndex * 0.35);
          target = Math.min(1, smoothedEnergy * wave);
        } else if (isThinking || isConnecting) {
          const sweep = 0.5 + 0.5 * Math.sin(t * 5.2 - angle * 2);
          target = 0.12 + sweep * 0.36;
        } else if (isConnected) {
          target = 0.08 + 0.07 * Math.sin(t * 2.4 + symIndex * 0.4);
        } else {
          target = 0.05 + 0.03 * Math.sin((reducedMotion ? 0 : t * 1.1) + symIndex * 0.45);
        }

        const lerp = reducedMotion ? 1 : target > smoothedBins[i] ? 0.38 : 0.16;
        smoothedBins[i] += (target - smoothedBins[i]) * lerp;

        const len = Math.max(3, smoothedBins[i] * maxSpike);
        const x1 = cx + Math.cos(angle) * rSpecBase;
        const y1 = cy + Math.sin(angle) * rSpecBase;
        const x2 = cx + Math.cos(angle) * (rSpecBase + len);
        const y2 = cy + Math.sin(angle) * (rSpecBase + len);

        ctx.strokeStyle = rgba(primaryRgb, 0.35 + smoothedBins[i] * 0.62);
        ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // 4. Inner Arc Reactor Coil Ring (10 reactor segments + gyroscope ticks)
      const rCoil = baseR * 0.46;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(innerAngle);

      const coils = 10;
      for (let c = 0; c < coils; c++) {
        const a0 = (c / coils) * Math.PI * 2 + 0.07;
        const a1 = ((c + 1) / coils) * Math.PI * 2 - 0.07;
        ctx.strokeStyle = rgba(primaryRgb, 0.48 + smoothedEnergy * 0.42);
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, rCoil, a0, a1);
        ctx.stroke();
      }

      // 3 triangular lock markers pointing inward
      ctx.fillStyle = rgba(primaryRgb, 0.9);
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(rCoil - 9, 0);
        ctx.lineTo(rCoil - 16, -3.5);
        ctx.lineTo(rCoil - 16, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 5. Polar Audio Oscilloscope Ring around the Core Nucleus
      const rWave = baseR * 0.31;
      ctx.save();
      ctx.beginPath();
      const wavePoints = 96;
      for (let i = 0; i <= wavePoints; i++) {
        const frac = i / wavePoints;
        const ang = frac * Math.PI * 2;
        let disp = 0;
        if (hasLiveAudio) {
          const idx = Math.floor(frac * (waveBuffer.length - 1));
          disp = ((waveBuffer[idx] - 128) / 128) * (baseR * 0.1);
        } else if (isModelActive || isUserActive) {
          disp = Math.sin(ang * 6 + t * 9) * (baseR * 0.055 * smoothedEnergy);
        } else if (isThinking || isConnecting) {
          disp = Math.sin(ang * 4 - t * 6) * (baseR * 0.03);
        } else {
          disp = Math.sin(ang * 3 + t * 2) * (baseR * 0.012);
        }
        const rr = rWave + disp;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = rgba(primaryRgb, 0.26);
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = rgba(ICE, 0.78 + smoothedEnergy * 0.2);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // 6. Central Core Medallion & Crisp State Telemetry Text
      const rCore = baseR * 0.25;
      const coreFill = ctx.createRadialGradient(cx, cy, 2, cx, cy, rCore);
      coreFill.addColorStop(0, rgba(ICE, 0.24 + smoothedEnergy * 0.22));
      coreFill.addColorStop(0.65, rgba(primaryRgb, 0.14 + smoothedEnergy * 0.12));
      coreFill.addColorStop(1, "rgba(4, 12, 24, 0.92)");
      ctx.fillStyle = coreFill;
      ctx.beginPath();
      ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgba(primaryRgb, 0.72);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
      ctx.stroke();

      // Crisp state label inside core
      let coreStatusEn = "STANDBY";
      let coreStatusJa = "待機";
      if (isError) {
        coreStatusEn = "ALERT";
        coreStatusJa = "警告";
      } else if (isConnecting) {
        coreStatusEn = "LINKING";
        coreStatusJa = "接続中";
      } else if (isModelActive) {
        coreStatusEn = "SPEAKING";
        coreStatusJa = "発話中";
      } else if (isThinking) {
        coreStatusEn = "COMPUTE";
        coreStatusJa = "処理中";
      } else if (isUserActive) {
        coreStatusEn = "LISTENING";
        coreStatusJa = "聴取中";
      } else if (isConnected) {
        coreStatusEn = curMuted ? "MUTED" : "ONLINE";
        coreStatusJa = curMuted ? "消音中" : "待機中";
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const mainFontSize = Math.max(10, Math.round(rCore * 0.34));
      ctx.font = `600 ${mainFontSize}px "IBM Plex Mono", monospace`;
      ctx.fillStyle = rgba(ICE, 0.96);
      ctx.fillText(coreStatusEn, cx, cy - mainFontSize * 0.42);

      const subFontSize = Math.max(9, Math.round(rCore * 0.26));
      ctx.font = `500 ${subFontSize}px "Noto Sans JP", sans-serif`;
      ctx.fillStyle = rgba(primaryRgb, 0.92);
      ctx.fillText(coreStatusJa, cx, cy + subFontSize * 0.78);
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      if (variant === "overlay") {
        drawOverlay(t, dt);
      } else {
        drawReactorStage(t, dt);
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [inputAnalyserRef, inputLevelRef, outputAnalyserRef, outputLevelRef, variant]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={variant === "stage" ? "waveform-canvas" : "overlay-waveform-canvas"}
      aria-label="J.A.R.V.I.S. コア音声波形ビジュアライザー"
      className="h-full w-full block"
    />
  );
}
