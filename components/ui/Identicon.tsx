import { hashString } from "@/lib/avatar";
import { cn } from "@/lib/utils";

// Theme-aware: navy flips to light ink in dark mode so the mark stays legible.
const INKS = ["var(--cobalt)", "var(--ink)", "var(--volt)"] as const;

function cellsFor(seed: string) {
  let hash = hashString(seed.replace(/^u\//, "").toLowerCase());
  const cells: { x: number; y: number; fill: string }[] = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      hash = Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0;
      const roll = hash % 10;
      if (roll < 5) continue; // about half the cells stay paper
      const fill = INKS[roll === 9 ? 2 : roll % 2];
      cells.push({ x, y, fill });
      if (x < 2) cells.push({ x: 4 - x, y, fill });
    }
  }
  return cells;
}

/** A deterministic, mirrored 5×5 geometric mark for a handle, drawn only in cobalt, navy and volt. */
export function Identicon({ seed, size = 20, className }: { seed: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 5 5" width={size} height={size} shapeRendering="crispEdges" aria-hidden className={cn("shrink-0 border border-[var(--line-strong)] bg-[var(--surface)]", className)}>
      {cellsFor(seed).map((cell, index) => <rect key={index} x={cell.x} y={cell.y} width="1" height="1" style={{ fill: cell.fill }} />)}
    </svg>
  );
}
