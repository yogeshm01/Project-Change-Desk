const series = (n: number) => Array.from({ length: n }, (_, i) => i);
function Tower({
  x,
  y,
  w,
  d,
  n,
}: {
  x: number;
  y: number;
  w: number;
  d: number;
  n: number;
}) {
  const h = n * 31;
  return (
    <g
      transform={`translate(${x} ${y})`}
      stroke="currentColor"
      strokeWidth="1.15"
    >
      <path
        d={`M0 0 L${w} ${w * 0.33} v${h} L0 ${h} L${-d} ${h} V${d * 0.48} Z`}
        fill="var(--blueprint)"
      />
      <g transform="skewY(18.26)">
        <rect width={w} height={h} fill="currentColor" fillOpacity=".05" />
        {series(n).map((i) => (
          <g key={i} transform={`translate(0 ${i * 31})`}>
            <rect width={w} height="5" fill="currentColor" fillOpacity=".25" />
            <path d={`M0 19 H${w} M0 21 H${w} M0 28 H${w}`} strokeWidth=".6" />
            {series(10).map((j) => (
              <path
                key={j}
                d={`M${(w * (j + 0.5)) / 10} 5v23`}
                strokeWidth={j % 3 ? 0.55 : 2.4}
              />
            ))}
          </g>
        ))}
      </g>
      <g transform="skewY(-25.64)">
        <rect
          x={-d}
          width={d}
          height={h}
          fill="currentColor"
          fillOpacity=".12"
        />
        {series(n).map((i) => (
          <path
            key={i}
            d={`M0 ${i * 31}h-${d}v5h${d} M0 ${i * 31 + 24}h-${d}`}
          />
        ))}
        {series(15).map((j) => (
          <path
            key={j}
            d={`M${(-d * (j + 1)) / 16} 0v${h}`}
            strokeWidth={j % 4 ? 0.65 : 2.5}
          />
        ))}
      </g>
      <path
        d={`M0 -55 V${h} M-45 -15 L${w + 75} ${(w + 75) * 0.33} M40 -19.2 L${-d - 80} ${(d + 80) * 0.48}`}
        opacity=".55"
        strokeWidth=".7"
      />
    </g>
  );
}
export function Blueprint() {
  return (
    <svg
      className="blueprint"
      aria-hidden="true"
      viewBox="0 0 740 480"
      fill="none"
      preserveAspectRatio="xMidYMax slice"
    >
      <g
        stroke="currentColor"
        opacity=".5"
        strokeWidth=".8"
        strokeDasharray="7 5"
      >
        <path d="M0 50H740M20 125H730M50 0V480M690 0V480M0 330H740M560 0V480M172 0V480" />
      </g>
      <Tower x={560} y={165} w={164} d={130} n={13} />
      <Tower x={172} y={228} w={131} d={86} n={10} />
      <Tower x={355} y={50} w={177} d={112} n={16} />
      <Tower x={455} y={246} w={190} d={140} n={9} />
      <Tower x={220} y={367} w={150} d={150} n={5} />
      <g stroke="currentColor" strokeWidth=".8">
        <path d="M50 50V330M43 57l14 -14M43 337l14 -14M690 50v75M683 57l14 -14M683 132l14 -14" />
      </g>
    </svg>
  );
}
export function Brand() {
  return (
    <div className="brand">
      <svg
        width="34"
        height="36"
        viewBox="0 0 34 36"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M1 10L16 1V34L1 26Z M19 1L33 9V16L19 8Z M19 12L33 20V27L19 19Z M19 23L29 29L19 34Z" />
      </svg>
      Project Change Desk
    </div>
  );
}
