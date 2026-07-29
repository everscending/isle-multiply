// Flat paper-cutout scenery behind the play area — sky/water plus one prop
// cluster that makes each island read as itself at a glance (dock, reef
// posts, watermill, market stalls). Interim placeholder for the generated
// hero art tracked in assets/INVENTORY.md (island-*-bg, still `todo/gen`);
// swapping in that art later is a single case in this switch.

import type { IslandId } from '../engine/skills';

const STROKE = 'var(--ink)';

function SkyAndWater({ skyTo, water }: { skyTo: number; water: string }) {
  return (
    <>
      <rect x={0} y={0} width={1280} height={skyTo} style={{ fill: 'var(--sky)' }} />
      <rect x={0} y={skyTo} width={1280} height={800 - skyTo} style={{ fill: water }} />
    </>
  );
}

function Crate({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={size} height={size} rx={4} style={{ fill: 'var(--parchment)', stroke: STROKE }} strokeWidth={3.5} />
      <path d={`M0 ${size / 2} H${size} M${size / 2} 0 V${size}`} style={{ stroke: STROKE }} strokeWidth={3} opacity={0.6} />
    </g>
  );
}

function Palm({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-7} y={-92} width={14} height={92} rx={5} style={{ fill: 'var(--timber-dark)', stroke: STROKE }} strokeWidth={3.5} />
      <path
        d="M-5 -86 Q-64 -78 -50 -32 Q-18 -54 -3 -42 Z"
        style={{ fill: 'var(--teal)', stroke: STROKE }}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path
        d="M5 -86 Q68 -78 56 -32 Q22 -54 3 -42 Z"
        style={{ fill: 'var(--lime)', stroke: STROKE }}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
    </g>
  );
}

function CoralBlob({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} style={{ fill, stroke: STROKE }} strokeWidth={3} />;
}

/** A shore/landmass silhouette — an ellipse centered off-canvas so only a
 * curved coastline edge shows, the same "circle standing in for land" idiom
 * ChartScreen's IslandArt already uses for the Chart's island glyphs. */
function Land({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} style={{ fill: 'var(--parchment-dark)', stroke: STROKE }} strokeWidth={4} />;
}

function Stall({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={50} width={140} height={90} style={{ fill: 'var(--parchment)', stroke: STROKE }} strokeWidth={3.5} />
      <path d="M-14 50 H154 L140 0 H0 Z" style={{ fill: 'var(--paper)', stroke: STROKE }} strokeWidth={3.5} strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${-14 + i * 39} 50 L${5 + i * 39} 0 L${44 + i * 39} 0 L${25 + i * 39} 50 Z`} style={{ fill: i % 2 === 0 ? 'var(--coral)' : 'var(--timber)' }} />
      ))}
    </g>
  );
}

export function IslandBackdrop({ id }: { id: IslandId }) {
  switch (id) {
    case 'harbor':
      return (
        <svg viewBox="0 0 1280 800" width="100%" height="100%" aria-hidden="true">
          <SkyAndWater skyTo={340} water="var(--sea-1)" />

          {/* pennant flags strung across the harbor sky, island to island */}
          <path d="M150 90 Q640 40 1130 110" fill="none" style={{ stroke: STROKE }} strokeWidth={3} strokeDasharray="2 10" />
          {Array.from({ length: 8 }, (_, i) => {
            const t = i / 7;
            const px = 150 + t * 980;
            const py = 90 + (110 - 90) * t - Math.sin(t * Math.PI) * 30;
            return <path key={i} d={`M${px - 16} ${py} L${px + 16} ${py} L${px} ${py + 34} Z`} style={{ fill: i % 2 === 0 ? 'var(--coral)' : 'var(--teal)', stroke: STROKE }} strokeWidth={3.5} />;
          })}

          {/* the harbor's own shore, so the dock reads as built off land, not floating on open water */}
          <Land cx={-60} cy={820} rx={520} ry={340} />
          <Land cx={1340} cy={820} rx={280} ry={280} />

          {/* dock jutting from the shore out over the water */}
          <rect x={0} y={560} width={430} height={28} style={{ fill: 'var(--timber)', stroke: STROKE }} strokeWidth={4} />
          {[40, 200, 360].map((px) => (
            <rect key={px} x={px} y={588} width={20} height={110} style={{ fill: 'var(--timber-dark)', stroke: STROKE }} strokeWidth={3.5} />
          ))}

          {/* stacked cargo crates on the pier itself — kept clear of the parrot's
              corner in the footer below, which sits on top of this backdrop */}
          <Crate x={235} y={470} size={60} />
          <Crate x={305} y={495} size={50} />

          <Palm x={1150} y={760} />
        </svg>
      );

    case 'reef':
      return (
        <svg viewBox="0 0 1280 800" width="100%" height="100%" aria-hidden="true">
          <SkyAndWater skyTo={300} water="var(--teal)" />

          {/* posts rising from the shallows, a gap left open for the drum's run-up */}
          {[
            { x: 110, h: 80 },
            { x: 250, h: 120 },
            { x: 400, h: 60 },
            { x: 900, h: 65 },
            { x: 1040, h: 115 },
            { x: 1170, h: 85 },
          ].map(({ x, h }) => (
            <rect key={x} x={x} y={760 - h} width={18} height={h} style={{ fill: 'var(--timber-dark)', stroke: STROKE }} strokeWidth={3.5} />
          ))}

          <CoralBlob x={130} y={730} r={90} fill="var(--coral)" />
          <CoralBlob x={230} y={755} r={60} fill="var(--coral-dark)" />
          <CoralBlob x={1130} y={735} r={95} fill="var(--coral)" />
          <CoralBlob x={1020} y={760} r={55} fill="var(--coral-dark)" />

          {/* sandy shores framing the lagoon on both sides */}
          <path d="M0 720 Q160 660 320 740 L320 800 L0 800 Z" style={{ fill: 'var(--parchment-dark)', stroke: STROKE }} strokeWidth={3} />
          <path d="M1280 730 Q1130 670 980 745 L980 800 L1280 800 Z" style={{ fill: 'var(--parchment-dark)', stroke: STROKE }} strokeWidth={3} />
        </svg>
      );

    case 'mills':
      return (
        <svg viewBox="0 0 1280 800" width="100%" height="100%" aria-hidden="true">
          <SkyAndWater skyTo={300} water="var(--lime)" />
          {/* the mill stream at the shoreline, not open sea — this is an inland forest scene */}
          <rect x={0} y={720} width={1280} height={80} style={{ fill: 'var(--sea-1)' }} />

          {/* forest line along the top edges */}
          {[60, 160, 1120, 1220].map((cx, i) => (
            <circle key={cx} cx={cx} cy={280} r={i % 2 === 0 ? 70 : 55} style={{ fill: i % 2 === 0 ? 'var(--teal)' : 'var(--teal-dark)', stroke: STROKE }} strokeWidth={3.5} />
          ))}

          {/* watermill, left-mid */}
          <rect x={260} y={380} width={170} height={260} style={{ fill: 'var(--parchment)', stroke: STROKE }} strokeWidth={4} />
          <path d="M250 380 L345 300 L440 380 Z" style={{ fill: 'var(--coral)', stroke: STROKE }} strokeWidth={4} strokeLinejoin="round" />
          <circle cx={190} cy={470} r={78} style={{ fill: 'none', stroke: STROKE }} strokeWidth={4} />
          <circle cx={190} cy={470} r={14} style={{ fill: 'var(--timber-dark)', stroke: STROKE }} strokeWidth={3} />
          {Array.from({ length: 6 }, (_, i) => {
            const angle = (i * Math.PI) / 3;
            return (
              <line
                key={i}
                x1={190 + Math.cos(angle) * 14}
                y1={470 + Math.sin(angle) * 14}
                x2={190 + Math.cos(angle) * 78}
                y2={470 + Math.sin(angle) * 78}
                style={{ stroke: STROKE }}
                strokeWidth={4}
              />
            );
          })}

          {/* stacked timber planks, bottom-right */}
          {[0, 1, 2].map((i) => (
            <rect key={i} x={940 + (i % 2) * 12} y={640 - i * 34} width={230} height={26} rx={4} style={{ fill: 'var(--timber)', stroke: STROKE }} strokeWidth={3.5} />
          ))}
        </svg>
      );

    case 'cove':
      return (
        <svg viewBox="0 0 1280 800" width="100%" height="100%" aria-hidden="true">
          <SkyAndWater skyTo={300} water="var(--teal)" />
          <path d="M0 660 Q400 590 640 640 Q900 590 1280 650 L1280 800 L0 800 Z" style={{ fill: 'var(--parchment-dark)', stroke: STROKE }} strokeWidth={3.5} />

          <Stall x={90} y={470} />
          <Stall x={1050} y={470} />

          {/* small boats pulled ashore */}
          <path d="M420 720 Q490 700 560 720 L545 745 L435 745 Z" style={{ fill: 'var(--timber)', stroke: STROKE }} strokeWidth={3.5} />
          <path d="M720 730 Q790 710 860 730 L845 755 L735 755 Z" style={{ fill: 'var(--coral-dark)', stroke: STROKE }} strokeWidth={3.5} />
        </svg>
      );
  }
}
