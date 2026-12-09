// Stands in for the graph while it loads: a few faint dots joined by lines
// in the middle of the page, where the graph itself appears.

const DOTS: [x: number, y: number, r: number][] = [
  [120, 70, 16],
  [215, 45, 13],
  [200, 140, 16],
  [95, 165, 13],
  [300, 105, 13],
  [330, 215, 16],
  [245, 245, 13],
  [50, 255, 11],
];

const LINES: [from: number, to: number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [2, 3],
  [2, 4],
  [5, 6],
];

export const GraphSkeleton = () => (
  <div
    role="status"
    aria-label="Loading the graph"
    className="flex h-full items-center justify-center"
  >
    <svg
      viewBox="0 0 380 290"
      className="w-[min(380px,70%)] animate-pulse text-foreground motion-reduce:animate-none"
      aria-hidden
    >
      {LINES.map(([from, to]) => (
        <line
          key={`${from}-${to}`}
          x1={DOTS[from][0]}
          y1={DOTS[from][1]}
          x2={DOTS[to][0]}
          y2={DOTS[to][1]}
          stroke="currentColor"
          strokeOpacity={0.08}
          strokeWidth={1.5}
        />
      ))}
      {DOTS.map(([x, y, r]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={r}
          fill="currentColor"
          fillOpacity={0.08}
        />
      ))}
    </svg>
  </div>
);
