interface ScoreTrendProps {
  /** Scores in the order the attempts were made (oldest first). */
  points: { id: string; percent: number; label: string }[];
  /** The point to mark as the best attempt. */
  bestId?: string;
}

const WIDTH = 132;
const HEIGHT = 36;
const PAD = 6;

/**
 * A sparkline of the score across attempts, on a fixed 0-100% scale. The
 * best attempt gets a filled marker; every point names itself on hover.
 */
export const ScoreTrend = ({ points, bestId }: ScoreTrendProps) => {
  if (points.length < 2) return null;

  const x = (index: number) =>
    PAD + (index / (points.length - 1)) * (WIDTH - PAD * 2);
  const y = (percent: number) =>
    HEIGHT - PAD - (percent / 100) * (HEIGHT - PAD * 2);

  return (
    <svg
      role="img"
      aria-label={`Score trend over ${points.length} attempts: ${points
        .map((point) => `${point.percent}%`)
        .join(", ")}`}
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="shrink-0 overflow-visible"
    >
      <polyline
        points={points
          .map((point, index) => `${x(index)},${y(point.percent)}`)
          .join(" ")}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-muted-foreground/70"
      />
      {points.map((point, index) => (
        <g key={point.id}>
          {point.id === bestId ? (
            <circle
              cx={x(index)}
              cy={y(point.percent)}
              r={4}
              strokeWidth={2}
              className="fill-brand stroke-background"
            />
          ) : (
            index === points.length - 1 && (
              <circle
                cx={x(index)}
                cy={y(point.percent)}
                r={3}
                strokeWidth={2}
                className="fill-muted-foreground stroke-background"
              />
            )
          )}
          {/* A larger invisible target, so each point is easy to hover. */}
          <circle
            cx={x(index)}
            cy={y(point.percent)}
            r={8}
            fill="transparent"
          >
            <title>{point.label}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
};
