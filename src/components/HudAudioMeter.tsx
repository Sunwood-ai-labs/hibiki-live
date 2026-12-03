import { useEffect, useRef } from "react";
import type { ConnectionStatus } from "../types/live";

interface HudAudioMeterProps {
  labelJa: string;
  labelEn: string;
  sampleRateLabel: string;
  levelRef: React.RefObject<number>;
  status: ConnectionStatus;
  muted?: boolean;
  tone: "cyan" | "amber";
}

const SEGMENTS = 14;

export function HudAudioMeter({
  labelJa,
  labelEn,
  sampleRateLabel,
  levelRef,
  status,
  muted = false,
  tone,
}: HudAudioMeterProps) {
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const stateRef = useRef({ status, muted, tone });
  stateRef.current = { status, muted, tone };

  useEffect(() => {
    let rafId = 0;
    let smoothed = 0;
    let prevLit = -1;
    let prevReadout = "";
    let prevToneKey = "";

    const tick = () => {
      const { status: curStatus, muted: curMuted, tone: curTone } = stateRef.current;
      const raw = curStatus === "connected" && !curMuted ? (levelRef.current ?? 0) : 0;
      const target = Math.max(0, Math.min(1, raw));
      smoothed += (target - smoothed) * (target > smoothed ? 0.35 : 0.14);
      if (smoothed < 0.001) smoothed = 0;

      const litCount = Math.round(smoothed * SEGMENTS);
      const toneKey = `${curTone}-${curStatus}-${curMuted}`;

      if (litCount !== prevLit || toneKey !== prevToneKey) {
        prevLit = litCount;
        prevToneKey = toneKey;
        for (let i = 0; i < SEGMENTS; i++) {
          const el = barRefs.current[i];
          if (!el) continue;
          const active = i < litCount;
          if (active) {
            const isPeak = i >= SEGMENTS - 3;
            el.style.backgroundColor = isPeak || curTone === "amber" ? "#F59E0B" : "#00E5FF";
            el.style.opacity = "1";
          } else {
            el.style.backgroundColor = "rgba(0, 229, 255, 0.12)";
            el.style.opacity = "0.7";
          }
        }
      }

      let nextReadout = "-- dB";
      if (curMuted) {
        nextReadout = "MUTE";
      } else if (curStatus === "connected") {
        const db = smoothed <= 0.002 ? -60 : Math.max(-60, Math.round(20 * Math.log10(smoothed)));
        nextReadout = `${db} dB`;
      }

      if (readoutRef.current && nextReadout !== prevReadout) {
        prevReadout = nextReadout;
        readoutRef.current.textContent = nextReadout;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [levelRef]);

  return (
    <div className="rounded-md bg-[#040B18]/75 border border-[#00E5FF]/20 px-3 py-2">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-[11px] font-medium text-[#E2F4FF] whitespace-nowrap">
            {labelJa}
          </span>
          <span className="text-[10px] font-mono tracking-wider text-[#00E5FF]/70 whitespace-nowrap">
            {labelEn}
          </span>
        </div>
        <span
          ref={readoutRef}
          className="text-[10px] font-mono tabular-nums text-[#89B4CE] whitespace-nowrap shrink-0"
        >
          -- dB
        </span>
      </div>

      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${SEGMENTS}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {Array.from({ length: SEGMENTS }).map((_, i) => (
          <span
            key={i}
            ref={(el) => {
              barRefs.current[i] = el;
            }}
            className="h-1.5 rounded-[1px] bg-[#00E5FF]/15 transition-opacity duration-75"
          />
        ))}
      </div>

      <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-[#6B93AE]">
        <span>{sampleRateLabel}</span>
        <span>{muted ? "MUTED" : status === "connected" ? "LIVE" : "IDLE"}</span>
      </div>
    </div>
  );
}
