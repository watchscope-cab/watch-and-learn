import type { GeometryFigureType } from '../types/math';

export interface BasicShapePalette {
  isDark: boolean;
  stroke: string;
  accent: string;
  muted: string;
  fill: string;
  fillAlt: string;
  textFill: string;
  sw: number;
  compact: boolean;
  labels: Record<string, string>;
}

function polar(cx: number, cy: number, r: number, angleDegFromEastCCW: number) {
  const rad = (angleDegFromEastCCW * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function polarClock(cx: number, cy: number, r: number, cwDegFromNorth: number) {
  const rad = ((cwDegFromNorth - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function drawArrowHead(
  x: number,
  y: number,
  dirRad: number,
  color: string,
  size = 7,
) {
  const a1 = dirRad + Math.PI - 0.45;
  const a2 = dirRad + Math.PI + 0.45;
  const x1 = x + size * Math.cos(a1);
  const y1 = y + size * Math.sin(a1);
  const x2 = x + size * Math.cos(a2);
  const y2 = y + size * Math.sin(a2);
  return <polygon points={`${x},${y} ${x1},${y1} ${x2},${y2}`} fill={color} />;
}

const COMPASS_DEG: Record<string, number> = {
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: 225,
  W: 270,
  NW: 315,
};

export function renderBasicGeometryShape(
  type: GeometryFigureType,
  p: BasicShapePalette,
) {
  const { isDark, stroke, accent, muted, fill, fillAlt, textFill, sw, compact, labels: L } = p;
  const warn = isDark ? '#fb923c' : '#dc2626';

  switch (type) {
    case 'angle-measure': {
      const deg = Math.max(0, Math.min(360, Number(L.deg) || 60));
      const isBig = deg >= 160;
      const cx = isBig ? 160 : 122;
      const cy = deg > 180 && deg < 360 ? 92 : deg === 360 ? 100 : 134;
      const r = isBig ? 68 : 88;
      const arcR = deg === 360 ? 28 : deg > 180 ? 24 : 30;
      const endPt = polar(cx, cy, r, deg);
      const basePt = polar(cx, cy, r, 0);
      const arcEnd = polar(cx, cy, arcR, deg);
      const arcStart = polar(cx, cy, arcR, 0);
      const largeArc = deg > 180 ? 1 : 0;
      const midPt = polar(cx, cy, arcR + (deg > 180 ? 18 : 17), deg / 2);
      const sectorPath =
        deg > 0 && deg < 360
          ? `M ${cx} ${cy} L ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEnd.x} ${arcEnd.y} Z`
          : '';
      const arcPath =
        deg > 0 && deg < 360
          ? `M ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEnd.x} ${arcEnd.y}`
          : '';
      const baseRad = 0;
      const endRad = (-deg * Math.PI) / 180;

      return (
        <g>
          {/* Baseline ray */}
          <line x1={cx} y1={cy} x2={basePt.x} y2={basePt.y} stroke={stroke} strokeWidth={sw} />
          {drawArrowHead(basePt.x, basePt.y, baseRad, stroke, 8)}
          {/* Rotated ray */}
          {deg !== 0 && (
            <>
              <line x1={cx} y1={cy} x2={endPt.x} y2={endPt.y} stroke={deg === 360 ? accent : stroke} strokeWidth={sw} />
              {drawArrowHead(endPt.x, endPt.y, endRad, deg === 360 ? accent : stroke, 8)}
            </>
          )}
          {/* Angle marker */}
          {deg === 90 ? (
            <polyline
              points={`${cx + 20},${cy} ${cx + 20},${cy - 20} ${cx},${cy - 20}`}
              fill={fillAlt}
              stroke={accent}
              strokeWidth={1.8}
            />
          ) : deg === 360 ? (
            <>
              <circle cx={cx} cy={cy} r={arcR} fill={fillAlt} stroke={accent} strokeWidth={2} />
              {drawArrowHead(cx + arcR, cy - 2, Math.PI / 2, accent, 6.5)}
            </>
          ) : deg > 0 ? (
            <>
              <path d={sectorPath} fill={fillAlt} stroke="none" />
              <path d={arcPath} fill="none" stroke={accent} strokeWidth={2} />
            </>
          ) : (
            <line x1={cx + 22} y1={cy - 4} x2={cx + 68} y2={cy - 4} stroke={accent} strokeWidth={2} />
          )}
          <circle cx={cx} cy={cy} r="3.6" fill={accent} />
          {!compact && (
            <>
              <text
                x={deg === 0 ? cx + 44 : deg === 90 ? cx + 38 : deg === 360 ? cx : midPt.x}
                y={deg === 0 ? cy - 16 : deg === 90 ? cy - 24 : deg === 360 ? cy - 38 : midPt.y + 4}
                textAnchor="middle"
                fill={accent}
                fontSize="13"
                fontWeight="700"
              >
                {L.degLabel || `${deg}°`}
              </text>
              {L.kind && (
                <text x="160" y="182" textAnchor="middle" fill={textFill} fontSize="12" fontWeight="700">
                  {L.kind}
                </text>
              )}
            </>
          )}
        </g>
      );
    }

    case 'clock-angle': {
      const hour = Number(L.hour ?? 9) % 12;
      const minute = Number(L.minute ?? 0) % 60;
      const minDeg = minute * 6;
      const hourDeg = hour * 30 + minute * 0.5;
      const cx = 160;
      const cy = 94;
      const R = 68;
      const minPt = polarClock(cx, cy, 52, minDeg);
      const hrPt = polarClock(cx, cy, 35, hourDeg);

      // Draw minor angle wedge between the two hands
      let diff = ((minDeg - hourDeg) % 360 + 360) % 360;
      let startDeg = hourDeg;
      let endDeg = minDeg;
      if (diff > 180) {
        startDeg = minDeg;
        endDeg = hourDeg;
        diff = 360 - diff;
      }
      const arcR = 24;
      const a1 = polarClock(cx, cy, arcR, startDeg);
      const a2 = polarClock(cx, cy, arcR, endDeg);
      const wedgePath =
        diff > 0.5
          ? `M ${cx} ${cy} L ${a1.x} ${a1.y} A ${arcR} ${arcR} 0 0 1 ${a2.x} ${a2.y} Z`
          : '';
      const arcPath =
        diff > 0.5
          ? `M ${a1.x} ${a1.y} A ${arcR} ${arcR} 0 0 1 ${a2.x} ${a2.y}`
          : '';
      const labelPos = polarClock(cx, cy, arcR + 17, startDeg + diff / 2);

      return (
        <g>
          <circle cx={cx} cy={cy} r={R} fill={fill} stroke={stroke} strokeWidth={sw} />
          {/* 12 hour ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const p1 = polarClock(cx, cy, R - (i % 3 === 0 ? 8 : 5), i * 30);
            const p2 = polarClock(cx, cy, R, i * 30);
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={i % 3 === 0 ? stroke : muted}
                strokeWidth={i % 3 === 0 ? 2 : 1.2}
              />
            );
          })}
          {/* Wedge & arc */}
          {wedgePath && <path d={wedgePath} fill={fillAlt} stroke="none" />}
          {arcPath && <path d={arcPath} fill="none" stroke={accent} strokeWidth={2} />}
          {diff < 0.5 && (
            <circle cx={cx} cy={cy} r={22} fill="none" stroke={accent} strokeWidth={2} strokeDasharray="4 3" />
          )}
          {/* Hands */}
          <line x1={cx} y1={cy} x2={minPt.x} y2={minPt.y} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={hrPt.x} y2={hrPt.y} stroke={warn} strokeWidth={3.2} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="3.6" fill={textFill} />
          {!compact && (
            <>
              <text x={cx} y={cy - R + 19} textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">12</text>
              <text x={cx + R - 15} y={cy + 4} textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">3</text>
              <text x={cx} y={cy + R - 11} textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">6</text>
              <text x={cx - R + 15} y={cy + 4} textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">9</text>
              {L.angle && (
                <text
                  x={diff < 0.5 ? cx + 38 : labelPos.x}
                  y={diff < 0.5 ? cy - 20 : labelPos.y + 4}
                  textAnchor="middle"
                  fill={accent}
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {L.angle}
                </text>
              )}
              {L.time && (
                <text x={cx} y="183" textAnchor="middle" fill={muted} fontSize="11.5" fontWeight="700">
                  {L.time}
                </text>
              )}
            </>
          )}
        </g>
      );
    }

    case 'compass-rose': {
      const fromKey = (L.from || 'N').toUpperCase();
      const toKey = (L.to || 'E').toUpperCase();
      const cw = (L.dir || 'CW').toUpperCase() !== 'CCW';
      const fromDeg = COMPASS_DEG[fromKey] ?? 0;
      const toDeg = COMPASS_DEG[toKey] ?? 90;
      const turnDeg = cw
        ? ((toDeg - fromDeg) % 360 + 360) % 360 || 360
        : ((fromDeg - toDeg) % 360 + 360) % 360 || 360;
      const cx = 160;
      const cy = 96;
      const R = 58;
      const arcR = 30;
      const pFrom = polarClock(cx, cy, R - 4, fromDeg);
      const pTo = polarClock(cx, cy, R - 4, toDeg);
      const aFrom = polarClock(cx, cy, arcR, fromDeg);
      const aTo = polarClock(cx, cy, arcR, toDeg);
      const sweep = cw ? 1 : 0;
      const largeArc = turnDeg > 180 ? 1 : 0;
      const arcPath =
        turnDeg >= 359.5
          ? ''
          : `M ${aFrom.x} ${aFrom.y} A ${arcR} ${arcR} 0 ${largeArc} ${sweep} ${aTo.x} ${aTo.y}`;
      const labelDeg = cw ? fromDeg + turnDeg / 2 : fromDeg - turnDeg / 2;
      const labelPos = polarClock(cx, cy, arcR + 14, labelDeg);

      return (
        <g>
          <circle cx={cx} cy={cy} r={R} fill={fill} stroke={muted} strokeWidth={1.2} strokeDasharray="3 3" />
          {/* 8 compass spokes */}
          {Object.entries(COMPASS_DEG).map(([dir, deg]) => {
            const outer = polarClock(cx, cy, R, deg);
            const txt = polarClock(cx, cy, R + 16, deg);
            const isMain = deg % 90 === 0;
            const isActive = dir === fromKey || dir === toKey;
            return (
              <g key={dir}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isMain ? muted : gridStrokeLocal(isDark)}
                  strokeWidth={isMain ? 1.4 : 1}
                />
                {!compact && (
                  <text
                    x={txt.x}
                    y={txt.y + 4}
                    textAnchor="middle"
                    fill={isActive ? accent : isMain ? textFill : muted}
                    fontSize={isMain ? '12' : '10'}
                    fontWeight={isActive || isMain ? '700' : '600'}
                  >
                    {dir}
                  </text>
                )}
              </g>
            );
          })}
          {/* Turn arc */}
          {arcPath && <path d={arcPath} fill="none" stroke={warn} strokeWidth={2.2} />}
          {turnDeg >= 359.5 && <circle cx={cx} cy={cy} r={arcR} fill="none" stroke={warn} strokeWidth={2.2} />}
          {/* Start and end arrows */}
          <line x1={cx} y1={cy} x2={pFrom.x} y2={pFrom.y} stroke={stroke} strokeWidth={2.6} />
          {drawArrowHead(pFrom.x, pFrom.y, ((fromDeg - 90) * Math.PI) / 180, stroke, 7.5)}
          <line x1={cx} y1={cy} x2={pTo.x} y2={pTo.y} stroke={accent} strokeWidth={2.6} />
          {drawArrowHead(pTo.x, pTo.y, ((toDeg - 90) * Math.PI) / 180, accent, 7.5)}
          <circle cx={cx} cy={cy} r="3.2" fill={textFill} />
          {!compact && (
            <>
              <rect
                x={labelPos.x - 19}
                y={labelPos.y - 9}
                width="38"
                height="16"
                rx="4"
                fill={isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)'}
              />
              <text x={labelPos.x} y={labelPos.y + 3} textAnchor="middle" fill={warn} fontSize="11" fontWeight="700">
                {L.angle || `${turnDeg}°`}
              </text>
            </>
          )}
        </g>
      );
    }

    case 'ruler-segment': {
      const total = Math.max(1, Number(L.total) || 6);
      const scaleMax = Math.max(6, Math.ceil(total + 1));
      const x0 = 26;
      const rulerW = 268;
      const pxPerCm = rulerW / scaleMax;
      const segEndX = x0 + total * pxPerCm;
      const segName = L.name || 'AB';
      const p1 = segName[0] || 'A';
      const p2 = segName[1] || 'B';
      const markVal = L.mark !== undefined ? Number(L.mark) : NaN;
      const parts = Number(L.parts) || 0;
      const ticks: number[] = [];
      for (let i = 0; i <= scaleMax * 10; i++) ticks.push(i);

      return (
        <g>
          {/* Ruler bar */}
          <rect
            x={x0 - 8}
            y="108"
            width={rulerW + 16}
            height="36"
            rx="4"
            fill={isDark ? 'rgba(253,224,71,0.14)' : 'rgba(254,243,199,0.9)'}
            stroke={isDark ? '#fde047' : '#d97706'}
            strokeWidth={1.6}
          />
          {ticks.map((t) => {
            const x = x0 + (t / 10) * pxPerCm;
            const isCm = t % 10 === 0;
            const isHalf = t % 5 === 0;
            const h = isCm ? 15 : isHalf ? 10 : 6;
            if (scaleMax > 10 && !isCm && !isHalf) return null;
            return (
              <g key={t}>
                <line
                  x1={x}
                  y1="108"
                  x2={x}
                  y2={108 + h}
                  stroke={isDark ? '#fde68a' : '#92400e'}
                  strokeWidth={isCm ? 1.4 : 0.9}
                />
                {isCm && !compact && (
                  <text
                    x={x}
                    y="138"
                    textAnchor="middle"
                    fill={isDark ? '#fef08a' : '#78350f'}
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    {t / 10}
                  </text>
                )}
              </g>
            );
          })}
          {/* Drop guides */}
          <line x1={x0} y1="74" x2={x0} y2="108" stroke={muted} strokeWidth={1} strokeDasharray="3 3" />
          <line x1={segEndX} y1="74" x2={segEndX} y2="108" stroke={muted} strokeWidth={1} strokeDasharray="3 3" />
          {/* Main segment */}
          <line x1={x0} y1="74" x2={segEndX} y2="74" stroke={stroke} strokeWidth={3} />
          <circle cx={x0} cy="74" r="4" fill={stroke} />
          <circle cx={segEndX} cy="74" r="4" fill={stroke} />
          {/* Optional cut-off / midpoint mark */}
          {Number.isFinite(markVal) && markVal > 0 && markVal < total && (
            <g>
              <line
                x1={x0 + markVal * pxPerCm}
                y1="62"
                x2={x0 + markVal * pxPerCm}
                y2="108"
                stroke={warn}
                strokeWidth={1.6}
                strokeDasharray="3 2"
              />
              <circle cx={x0 + markVal * pxPerCm} cy="74" r="4" fill={warn} />
              {!compact && (
                <>
                  <text x={x0 + markVal * pxPerCm} y="56" textAnchor="middle" fill={warn} fontSize="11.5" fontWeight="700">
                    {L.markLabel || 'M'}
                  </text>
                  <text
                    x={x0 + (markVal * pxPerCm) / 2}
                    y="92"
                    textAnchor="middle"
                    fill={accent}
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {`${markVal} cm`}
                  </text>
                  <text
                    x={x0 + ((markVal + total) * pxPerCm) / 2}
                    y="92"
                    textAnchor="middle"
                    fill={textFill}
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {`${Number((total - markVal).toFixed(2))} cm`}
                  </text>
                </>
              )}
            </g>
          )}
          {/* Optional equal divisions */}
          {parts >= 2 && parts <= 6 && (
            <g>
              {Array.from({ length: parts - 1 }).map((_, idx) => {
                const pos = ((idx + 1) * total) / parts;
                const x = x0 + pos * pxPerCm;
                const divChar = String.fromCharCode(65 + idx);
                return (
                  <g key={idx}>
                    <line x1={x} y1="62" x2={x} y2="108" stroke={warn} strokeWidth={1.5} strokeDasharray="3 2" />
                    <circle cx={x} cy="74" r="3.6" fill={warn} />
                    {!compact && (
                      <text x={x} y="56" textAnchor="middle" fill={warn} fontSize="10.5" fontWeight="700">
                        {L.divLabels ? L.divLabels.split(',')[idx] || divChar : `${Number(pos.toFixed(2))}`}
                      </text>
                    )}
                  </g>
                );
              })}
              {!compact && (
                <text x={(x0 + segEndX) / 2} y="93" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">
                  {`Each part = ${Number((total / parts).toFixed(2))} cm`}
                </text>
              )}
            </g>
          )}
          {!compact && (
            <>
              <text x={x0} y="56" textAnchor="middle" fill={textFill} fontSize="12" fontWeight="700">{p1}</text>
              <text x={segEndX} y="56" textAnchor="middle" fill={textFill} fontSize="12" fontWeight="700">{p2}</text>
              <text x={(x0 + segEndX) / 2} y="34" textAnchor="middle" fill={accent} fontSize="12" fontWeight="700">
                {L.title || `${segName} = ${total} cm`}
              </text>
              <text x="160" y="168" textAnchor="middle" fill={muted} fontSize="10.5" fontWeight="600">
                Centimetre (cm) ruler scale
              </text>
            </>
          )}
        </g>
      );
    }

    case 'point-line-ray':
      return (
        <g>
          {/* Point */}
          <circle cx="96" cy="36" r="4.5" fill={accent} />
          {!compact && (
            <>
              <text x="96" y="24" textAnchor="middle" fill={textFill} fontSize="11.5" fontWeight="700">A</text>
              <text x="170" y="40" fill={muted} fontSize="11.5" fontWeight="600">Point — exact location</text>
            </>
          )}
          {/* Line AB */}
          <line x1="42" y1="78" x2="150" y2="78" stroke={stroke} strokeWidth={sw} />
          {drawArrowHead(42, 78, Math.PI, stroke, 7.5)}
          {drawArrowHead(150, 78, 0, stroke, 7.5)}
          <circle cx="74" cy="78" r="3" fill={stroke} />
          <circle cx="118" cy="78" r="3" fill={stroke} />
          {!compact && (
            <>
              <text x="74" y="68" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">A</text>
              <text x="118" y="68" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">B</text>
              <text x="170" y="82" fill={muted} fontSize="11.5" fontWeight="600">Line ↔AB (0 endpoints)</text>
            </>
          )}
          {/* Ray AB */}
          <line x1="56" y1="120" x2="148" y2="120" stroke={accent} strokeWidth={sw} />
          <circle cx="56" cy="120" r="3.8" fill={accent} />
          <circle cx="108" cy="120" r="3" fill={accent} />
          {drawArrowHead(148, 120, 0, accent, 7.5)}
          {!compact && (
            <>
              <text x="56" y="110" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">A</text>
              <text x="108" y="110" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">B</text>
              <text x="170" y="124" fill={muted} fontSize="11.5" fontWeight="600">Ray →AB (1 endpoint)</text>
            </>
          )}
          {/* Segment AB */}
          <line x1="56" y1="162" x2="136" y2="162" stroke={warn} strokeWidth={sw + 0.3} />
          <circle cx="56" cy="162" r="4" fill={warn} />
          <circle cx="136" cy="162" r="4" fill={warn} />
          {!compact && (
            <>
              <text x="56" y="152" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">A</text>
              <text x="136" y="152" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="700">B</text>
              <text x="170" y="166" fill={muted} fontSize="11.5" fontWeight="600">Segment AB (2 endpoints)</text>
            </>
          )}
        </g>
      );

    case 'points-on-line': {
      const count = Math.max(2, Math.min(8, Number(L.count) || 5));
      const rawNames = L.names ? L.names.split(',').map((s) => s.trim()) : [];
      const names = Array.from({ length: count }, (_, i) => rawNames[i] || String.fromCharCode(65 + i));
      const xStart = 42;
      const xEnd = 278;
      const step = (xEnd - xStart) / (count - 1);
      const y = 116;

      return (
        <g>
          {/* Counting arcs */}
          {Array.from({ length: count - 1 }).map((_, i) => {
            const x1 = xStart + i * step;
            const x2 = x1 + step;
            const mid = (x1 + x2) / 2;
            return (
              <path
                key={`arc-${i}`}
                d={`M ${x1} ${y - 6} Q ${mid} ${y - 36} ${x2} ${y - 6}`}
                fill="none"
                stroke={accent}
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            );
          })}
          {/* Main line segment */}
          <line x1={xStart} y1={y} x2={xEnd} y2={y} stroke={stroke} strokeWidth={sw + 0.5} />
          {names.map((nm, i) => {
            const cx = xStart + i * step;
            return (
              <g key={nm + i}>
                <circle cx={cx} cy={y} r="4.8" fill={accent} stroke={stroke} strokeWidth={1.5} />
                {!compact && (
                  <text x={cx} y={y + 22} textAnchor="middle" fill={textFill} fontSize="12.5" fontWeight="700">
                    {nm}
                  </text>
                )}
              </g>
            );
          })}
          {!compact && (
            <>
              <text x="160" y="48" textAnchor="middle" fill={accent} fontSize="13" fontWeight="700">
                {L.total || `${(count * (count - 1)) / 2} line segments`}
              </text>
              <text x="160" y="68" textAnchor="middle" fill={muted} fontSize="11" fontWeight="600">
                {`n = ${count} points → n(n − 1) ÷ 2 = ${(count * (count - 1)) / 2}`}
              </text>
            </>
          )}
        </g>
      );
    }

    case 'rays-vertex': {
      const count = Math.max(2, Math.min(7, Number(L.count) || 4));
      const vertex = L.vertex || 'A';
      const rawNames = L.names ? L.names.split(',').map((s) => s.trim()) : [];
      const names = Array.from({ length: count }, (_, i) => rawNames[i] || String.fromCharCode(66 + i));
      const vx = 78;
      const vy = 152;
      const rayLen = 136;
      const startDeg = 8;
      const endDeg = 76;
      const stepDeg = (endDeg - startDeg) / (count - 1);

      return (
        <g>
          {/* Angle arcs between adjacent rays */}
          {Array.from({ length: count - 1 }).map((_, i) => {
            const a1 = polar(vx, vy, 46 + i * 4, startDeg + i * stepDeg);
            const a2 = polar(vx, vy, 46 + i * 4, startDeg + (i + 1) * stepDeg);
            return (
              <path
                key={`ra-${i}`}
                d={`M ${a1.x} ${a1.y} A ${46 + i * 4} ${46 + i * 4} 0 0 0 ${a2.x} ${a2.y}`}
                fill="none"
                stroke={accent}
                strokeWidth={1.6}
              />
            );
          })}
          {/* Rays */}
          {names.map((nm, i) => {
            const deg = startDeg + i * stepDeg;
            const end = polar(vx, vy, rayLen, deg);
            const lbl = polar(vx, vy, rayLen + 14, deg);
            return (
              <g key={nm + i}>
                <line x1={vx} y1={vy} x2={end.x} y2={end.y} stroke={stroke} strokeWidth={sw} />
                {drawArrowHead(end.x, end.y, (-deg * Math.PI) / 180, stroke, 7.5)}
                {!compact && (
                  <text x={lbl.x} y={lbl.y + 4} textAnchor="middle" fill={textFill} fontSize="12" fontWeight="700">
                    {nm}
                  </text>
                )}
              </g>
            );
          })}
          <circle cx={vx} cy={vy} r="4.5" fill={accent} />
          {!compact && (
            <>
              <text x={vx - 12} y={vy + 14} textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">
                {vertex}
              </text>
              <text x="235" y="138" textAnchor="middle" fill={accent} fontSize="12.5" fontWeight="700">
                {L.total || `${(count * (count - 1)) / 2} angles`}
              </text>
              <text x="235" y="156" textAnchor="middle" fill={muted} fontSize="10.5" fontWeight="600">
                {`k = ${count} rays`}
              </text>
            </>
          )}
        </g>
      );
    }

    case 'spoked-wheel': {
      const spokes = Math.max(2, Number(L.spokes) || 12);
      const drawCount = Math.min(spokes, 24);
      const cx = 136;
      const cy = 98;
      const R = 68;
      const sectorDeg = 360 / drawCount;
      const p1 = polarClock(cx, cy, R, 0);
      const p2 = polarClock(cx, cy, R, Math.max(sectorDeg, 18));
      const wedgePath = `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${R} ${R} 0 0 1 ${p2.x} ${p2.y} Z`;
      const exactAngle = 360 / spokes;

      return (
        <g>
          <path d={wedgePath} fill={fillAlt} stroke="none" />
          <circle cx={cx} cy={cy} r={R} fill={fill} stroke={stroke} strokeWidth={sw + 0.8} />
          <circle cx={cx} cy={cy} r={R - 7} fill="none" stroke={muted} strokeWidth={1} />
          {Array.from({ length: drawCount }).map((_, i) => {
            const pt = polarClock(cx, cy, R - 2, i * sectorDeg);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={pt.x}
                y2={pt.y}
                stroke={i === 0 || i === 1 ? accent : muted}
                strokeWidth={i === 0 || i === 1 ? 2 : 1.1}
              />
            );
          })}
          <circle cx={cx} cy={cy} r="6" fill={accent} stroke={stroke} strokeWidth={1.5} />
          {!compact && (
            <>
              <text x="234" y="76" fill={accent} fontSize="13.5" fontWeight="700">
                {L.angle || `${Number(exactAngle.toFixed(2))}°`}
              </text>
              <text x="234" y="96" fill={textFill} fontSize="11" fontWeight="600">
                between each
              </text>
              <text x="234" y="112" fill={textFill} fontSize="11" fontWeight="600">
                consecutive pair
              </text>
              <text x="234" y="134" fill={muted} fontSize="10.5" fontWeight="600">
                {`360° ÷ ${spokes}`}
              </text>
            </>
          )}
        </g>
      );
    }

    default:
      return null;
  }
}

function gridStrokeLocal(isDark: boolean) {
  return isDark ? 'rgba(255,255,255,0.16)' : 'rgba(148,163,184,0.45)';
}
