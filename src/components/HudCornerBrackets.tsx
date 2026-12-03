interface HudCornerBracketsProps {
  tone?: "cyan" | "amber";
  size?: "sm" | "md";
}

export function HudCornerBrackets({
  tone = "cyan",
  size = "md",
}: HudCornerBracketsProps) {
  const colorClass = tone === "amber" ? "border-[#F59E0B]" : "border-[#00E5FF]";
  const dimClass = size === "sm" ? "h-2.5 w-2.5" : "h-3.5 w-3.5";

  return (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 ${dimClass} border-t-2 border-l-2 ${colorClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 right-0 ${dimClass} border-t-2 border-r-2 ${colorClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 left-0 ${dimClass} border-b-2 border-l-2 ${colorClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 right-0 ${dimClass} border-b-2 border-r-2 ${colorClass}`}
      />
    </>
  );
}
