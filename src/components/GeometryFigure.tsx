import type { BoardTheme, GeometryFigureSpec } from '../types/math';
import { renderBasicGeometryShape } from './BasicGeometryShapes';

interface GeometryFigureProps {
  spec: GeometryFigureSpec;
  theme?: BoardTheme;
  compact?: boolean;
  className?: string;
}

export function GeometryFigure({
  spec,
  theme = 'whiteboard',
  compact = false,
  className = '',
}: GeometryFigureProps) {
  const isDark = theme === 'chalkboard';
  const stroke = isDark ? '#f8fafc' : '#1e3a8a';
  const accent = isDark ? '#fde047' : '#047857';
  const muted = isDark ? '#cbd5e1' : '#475569';
  const fill = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(59,130,246,0.10)';
  const fillAlt = isDark ? 'rgba(253,224,71,0.16)' : 'rgba(16,185,129,0.14)';
  const gridStroke = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(148,163,184,0.35)';
  const textFill = isDark ? '#f8fafc' : '#0f172a';
  const sw = compact ? 2.4 : 2.2;
  const L = spec.labels || {};

  const renderShape = () => {
    switch (spec.type) {
      case 'triangle':
        return (
          <g>
            <polygon points="55,155 255,155 185,42" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="185" y1="42" x2="185" y2="155" stroke={accent} strokeWidth={1.8} strokeDasharray="5 4" />
            <polyline points="185,143 197,143 197,155" fill="none" stroke={accent} strokeWidth={1.5} />
            {!compact && (
              <>
                <text x="155" y="176" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.b || 'b (base)'}</text>
                <text x="178" y="122" textAnchor="end" fill={accent} fontSize="12.5" fontWeight="700">{L.h || 'h'}</text>
                <text x="108" y="90" fill={muted} fontSize="12" fontWeight="600">a</text>
                <text x="232" y="92" fill={muted} fontSize="12" fontWeight="600">c</text>
              </>
            )}
          </g>
        );

      case 'right-triangle':
        return (
          <g>
            <polygon points="65,155 250,155 65,45" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polyline points="65,137 83,137 83,155" fill="none" stroke={accent} strokeWidth={1.8} />
            <path d="M 218 155 A 32 32 0 0 0 222 138" fill="none" stroke={accent} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="54" y="104" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="158" y="176" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.b || 'b'}</text>
                <text x="172" y="88" fill={accent} fontSize="13" fontWeight="700">{L.c || 'c (hyp)'}</text>
                <text x="206" y="147" fill={accent} fontSize="12" fontWeight="700">θ</text>
                <text x="89" y="149" fill={muted} fontSize="11" fontWeight="600">90°</text>
              </>
            )}
          </g>
        );

      case 'equilateral-triangle':
        return (
          <g>
            <polygon points="82,158 238,158 160,30" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            {/* Tick marks on 3 equal sides */}
            <line x1="115" y1="88" x2="127" y2="95" stroke={accent} strokeWidth={1.8} />
            <line x1="205" y1="88" x2="193" y2="95" stroke={accent} strokeWidth={1.8} />
            <line x1="160" y1="152" x2="160" y2="164" stroke={accent} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="160" y="180" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="103" y="96" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="217" y="96" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="160" y="62" textAnchor="middle" fill={accent} fontSize="11" fontWeight="700">60°</text>
                <text x="107" y="150" fill={accent} fontSize="11" fontWeight="700">60°</text>
                <text x="197" y="150" fill={accent} fontSize="11" fontWeight="700">60°</text>
              </>
            )}
          </g>
        );

      case 'isosceles-triangle':
        return (
          <g>
            <polygon points="88,158 232,158 160,32" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="160" y1="32" x2="160" y2="158" stroke={accent} strokeWidth={1.6} strokeDasharray="5 4" />
            <polyline points="160,146 172,146 172,158" fill="none" stroke={accent} strokeWidth={1.4} />
            <line x1="118" y1="88" x2="129" y2="94" stroke={accent} strokeWidth={1.8} />
            <line x1="202" y1="88" x2="191" y2="94" stroke={accent} strokeWidth={1.8} />
            <path d="M 108 158 A 20 20 0 0 0 98 140" fill="none" stroke={accent} strokeWidth={1.6} />
            <path d="M 212 158 A 20 20 0 0 1 222 140" fill="none" stroke={accent} strokeWidth={1.6} />
            {!compact && (
              <>
                <text x="108" y="96" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="212" y="96" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="160" y="178" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.b || 'b'}</text>
                <text x="168" y="102" fill={accent} fontSize="12" fontWeight="700">h</text>
              </>
            )}
          </g>
        );

      case 'rectangle':
        return (
          <g>
            <rect x="58" y="52" width="204" height="104" fill={fill} stroke={stroke} strokeWidth={sw} rx="2" />
            <polyline points="58,68 74,68 74,52" fill="none" stroke={accent} strokeWidth={1.5} />
            <polyline points="246,156 246,140 262,140" fill="none" stroke={accent} strokeWidth={1.5} />
            <line x1="58" y1="156" x2="262" y2="52" stroke={accent} strokeWidth={1.5} strokeDasharray="5 4" />
            {!compact && (
              <>
                <text x="160" y="177" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.l || 'l (length)'}</text>
                <text x="48" y="108" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.w || 'w'}</text>
                <text x="166" y="94" fill={accent} fontSize="12" fontWeight="700">d</text>
              </>
            )}
          </g>
        );

      case 'square':
        return (
          <g>
            <rect x="96" y="42" width="128" height="128" fill={fill} stroke={stroke} strokeWidth={sw} rx="2" />
            <polyline points="96,58 112,58 112,42" fill="none" stroke={accent} strokeWidth={1.6} />
            <polyline points="208,170 208,154 224,154" fill="none" stroke={accent} strokeWidth={1.6} />
            {/* 4 equal tick marks */}
            <line x1="160" y1="36" x2="160" y2="48" stroke={accent} strokeWidth={1.8} />
            <line x1="160" y1="164" x2="160" y2="176" stroke={accent} strokeWidth={1.8} />
            <line x1="90" y1="106" x2="102" y2="106" stroke={accent} strokeWidth={1.8} />
            <line x1="218" y1="106" x2="230" y2="106" stroke={accent} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="160" y="191" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.s || 's'}</text>
                <text x="82" y="110" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.s || 's'}</text>
              </>
            )}
          </g>
        );

      case 'parallelogram':
        return (
          <g>
            <polygon points="88,52 268,52 228,152 48,152" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="88" y1="52" x2="88" y2="152" stroke={accent} strokeWidth={1.8} strokeDasharray="5 4" />
            <polyline points="88,139 101,139 101,152" fill="none" stroke={accent} strokeWidth={1.5} />
            {/* Parallel arrows */}
            <polyline points="172,47 180,52 172,57" fill="none" stroke={stroke} strokeWidth={1.8} />
            <polyline points="134,147 142,152 134,157" fill="none" stroke={stroke} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="142" y="175" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.b || 'b (base)'}</text>
                <text x="96" y="106" fill={accent} fontSize="13" fontWeight="700">{L.h || 'h'}</text>
                <text x="256" y="106" fill={muted} fontSize="12" fontWeight="600">a</text>
              </>
            )}
          </g>
        );

      case 'trapezoid':
        return (
          <g>
            <polygon points="98,52 218,52 266,154 54,154" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="98" y1="52" x2="98" y2="154" stroke={accent} strokeWidth={1.8} strokeDasharray="5 4" />
            <polyline points="98,141 111,141 111,154" fill="none" stroke={accent} strokeWidth={1.5} />
            <polyline points="154,47 162,52 154,57" fill="none" stroke={stroke} strokeWidth={1.8} />
            <polyline points="154,149 162,154 154,159" fill="none" stroke={stroke} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="158" y="42" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="160" y="176" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.b || 'b'}</text>
                <text x="106" y="108" fill={accent} fontSize="13" fontWeight="700">{L.h || 'h'}</text>
              </>
            )}
          </g>
        );

      case 'rhombus':
        return (
          <g>
            <polygon points="160,32 252,102 160,172 68,102" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="160" y1="32" x2="160" y2="172" stroke={accent} strokeWidth={1.6} strokeDasharray="5 4" />
            <line x1="68" y1="102" x2="252" y2="102" stroke={accent} strokeWidth={1.6} strokeDasharray="5 4" />
            <polyline points="160,90 172,90 172,102" fill="none" stroke={accent} strokeWidth={1.5} />
            {!compact && (
              <>
                <text x="214" y="60" fill={textFill} fontSize="13" fontWeight="700">{L.s || 's'}</text>
                <text x="122" y="96" fill={accent} fontSize="12" fontWeight="700">d₁</text>
                <text x="167" y="142" fill={accent} fontSize="12" fontWeight="700">d₂</text>
              </>
            )}
          </g>
        );

      case 'pentagon':
        return (
          <g>
            <polygon
              points="160,30 238,86 208,172 112,172 82,86"
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {!compact && (
              <>
                <text x="160" y="191" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.s || 's'}</text>
                <text x="160" y="62" textAnchor="middle" fill={accent} fontSize="12" fontWeight="700">108°</text>
                <text x="160" y="114" textAnchor="middle" fill={muted} fontSize="11" fontWeight="600">5 equal sides</text>
              </>
            )}
          </g>
        );

      case 'hexagon':
        return (
          <g>
            <polygon
              points="116,40 204,40 248,104 204,168 116,168 72,104"
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <line x1="160" y1="104" x2="116" y2="40" stroke={gridStroke} strokeWidth={1.4} strokeDasharray="4 3" />
            <line x1="160" y1="104" x2="204" y2="40" stroke={gridStroke} strokeWidth={1.4} strokeDasharray="4 3" />
            <line x1="160" y1="104" x2="248" y2="104" stroke={gridStroke} strokeWidth={1.4} strokeDasharray="4 3" />
            <line x1="160" y1="104" x2="204" y2="168" stroke={gridStroke} strokeWidth={1.4} strokeDasharray="4 3" />
            <line x1="160" y1="104" x2="116" y2="168" stroke={gridStroke} strokeWidth={1.4} strokeDasharray="4 3" />
            <line x1="160" y1="104" x2="72" y2="104" stroke={gridStroke} strokeWidth={1.4} strokeDasharray="4 3" />
            {!compact && (
              <>
                <text x="160" y="186" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.s || 's'}</text>
                <text x="128" y="64" fill={accent} fontSize="11" fontWeight="700">120°</text>
              </>
            )}
          </g>
        );

      case 'circle':
        return (
          <g>
            <circle cx="160" cy="102" r="68" fill={fill} stroke={stroke} strokeWidth={sw} />
            <circle cx="160" cy="102" r="3.5" fill={accent} />
            <line x1="160" y1="102" x2="228" y2="102" stroke={accent} strokeWidth={2} />
            <line x1="92" y1="102" x2="160" y2="102" stroke={muted} strokeWidth={1.6} strokeDasharray="5 4" />
            <line x1="112" y1="54" x2="208" y2="54" stroke={stroke} strokeWidth={1.3} strokeDasharray="4 3" opacity={0.7} />
            {!compact && (
              <>
                <text x="155" y="121" textAnchor="end" fill={textFill} fontSize="12" fontWeight="700">O</text>
                <text x="194" y="95" textAnchor="middle" fill={accent} fontSize="13" fontWeight="700">{L.r || 'r'}</text>
                <text x="160" y="48" textAnchor="middle" fill={muted} fontSize="11" fontWeight="600">chord</text>
                <text x="160" y="188" textAnchor="middle" fill={muted} fontSize="12" fontWeight="600">d = 2r</text>
              </>
            )}
          </g>
        );

      case 'semicircle':
        return (
          <g>
            <path d="M 76 144 A 84 84 0 0 1 244 144 Z" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="160" cy="144" r="3.5" fill={accent} />
            <line x1="160" y1="144" x2="160" y2="60" stroke={accent} strokeWidth={1.8} strokeDasharray="5 4" />
            {!compact && (
              <>
                <text x="168" y="106" fill={accent} fontSize="13" fontWeight="700">{L.r || 'r'}</text>
                <text x="160" y="168" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">d = 2r</text>
              </>
            )}
          </g>
        );

      case 'sector':
        return (
          <g>
            <circle cx="152" cy="112" r="68" fill="none" stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
            <path d="M 152 112 L 220 112 A 68 68 0 0 0 186 53 Z" fill={fillAlt} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M 176 112 A 24 24 0 0 0 164 91" fill="none" stroke={accent} strokeWidth={1.8} />
            <circle cx="152" cy="112" r="3.2" fill={accent} />
            {!compact && (
              <>
                <text x="190" y="128" fill={textFill} fontSize="13" fontWeight="700">{L.r || 'r'}</text>
                <text x="178" y="100" fill={accent} fontSize="12" fontWeight="700">θ</text>
                <text x="216" y="72" fill={accent} fontSize="12" fontWeight="700">arc l</text>
              </>
            )}
          </g>
        );

      case 'cube':
        return (
          <g>
            {/* Hidden back edges */}
            <line x1="130" y1="42" x2="130" y2="128" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="130" y1="128" x2="226" y2="128" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="130" y1="128" x2="88" y2="164" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            {/* Front & visible faces */}
            <polygon points="88,78 184,78 226,42 130,42" fill={fillAlt} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="184,78 226,42 226,128 184,164" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="88" y="78" width="96" height="86" fill={fill} stroke={stroke} strokeWidth={sw} />
            {!compact && (
              <>
                <text x="136" y="185" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="76" y="126" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="216" y="156" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
              </>
            )}
          </g>
        );

      case 'cuboid':
        return (
          <g>
            <line x1="112" y1="48" x2="112" y2="120" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="112" y1="120" x2="256" y2="120" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="112" y1="120" x2="66" y2="156" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <polygon points="66,84 210,84 256,48 112,48" fill={fillAlt} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="210,84 256,48 256,120 210,156" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="66" y="84" width="144" height="72" fill={fill} stroke={stroke} strokeWidth={sw} />
            {!compact && (
              <>
                <text x="138" y="178" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.l || 'l'}</text>
                <text x="56" y="124" textAnchor="end" fill={textFill} fontSize="13" fontWeight="700">{L.h || 'h'}</text>
                <text x="244" y="148" fill={textFill} fontSize="13" fontWeight="700">{L.w || 'w'}</text>
              </>
            )}
          </g>
        );

      case 'cylinder':
        return (
          <g>
            <path d="M 104 52 L 104 148 A 56 18 0 0 0 216 148 L 216 52 Z" fill={fill} stroke={stroke} strokeWidth={sw} />
            <ellipse cx="160" cy="148" rx="56" ry="18" fill="none" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <path d="M 104 148 A 56 18 0 0 0 216 148" fill="none" stroke={stroke} strokeWidth={sw} />
            <ellipse cx="160" cy="52" rx="56" ry="18" fill={fillAlt} stroke={stroke} strokeWidth={sw} />
            <line x1="160" y1="52" x2="216" y2="52" stroke={accent} strokeWidth={2} />
            <line x1="160" y1="52" x2="160" y2="148" stroke={accent} strokeWidth={1.6} strokeDasharray="4 4" />
            <circle cx="160" cy="52" r="2.8" fill={accent} />
            {!compact && (
              <>
                <text x="188" y="27" textAnchor="middle" fill={accent} fontSize="12" fontWeight="700">{L.r || 'r'}</text>
                <text x="228" y="104" fill={textFill} fontSize="13" fontWeight="700">{L.h || 'h'}</text>
              </>
            )}
          </g>
        );

      case 'cone':
        return (
          <g>
            <polygon points="160,30 100,148 220,148" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <ellipse cx="160" cy="148" rx="60" ry="18" fill={fillAlt} stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <path d="M 100 148 A 60 18 0 0 0 220 148" fill="none" stroke={stroke} strokeWidth={sw} />
            <line x1="160" y1="30" x2="160" y2="148" stroke={accent} strokeWidth={1.8} strokeDasharray="5 4" />
            <line x1="160" y1="148" x2="220" y2="148" stroke={accent} strokeWidth={2} />
            <polyline points="160,136 172,136 172,148" fill="none" stroke={accent} strokeWidth={1.4} />
            {!compact && (
              <>
                <text x="150" y="96" textAnchor="end" fill={accent} fontSize="13" fontWeight="700">{L.h || 'h'}</text>
                <text x="190" y="142" textAnchor="middle" fill={accent} fontSize="12" fontWeight="700">{L.r || 'r'}</text>
                <text x="202" y="88" fill={textFill} fontSize="13" fontWeight="700">l</text>
              </>
            )}
          </g>
        );

      case 'sphere':
        return (
          <g>
            <circle cx="160" cy="102" r="66" fill={fill} stroke={stroke} strokeWidth={sw} />
            <ellipse cx="160" cy="102" rx="66" ry="20" fill="none" stroke={muted} strokeWidth={1.5} strokeDasharray="5 4" />
            <path d="M 94 102 A 66 20 0 0 0 226 102" fill="none" stroke={stroke} strokeWidth={1.6} />
            <circle cx="160" cy="102" r="3" fill={accent} />
            <line x1="160" y1="102" x2="226" y2="102" stroke={accent} strokeWidth={2} />
            {!compact && (
              <>
                <text x="152" y="96" textAnchor="end" fill={textFill} fontSize="12" fontWeight="700">O</text>
                <text x="194" y="94" textAnchor="middle" fill={accent} fontSize="13" fontWeight="700">{L.r || 'r'}</text>
              </>
            )}
          </g>
        );

      case 'hemisphere':
        return (
          <g>
            <path d="M 88 122 A 72 72 0 0 0 232 122 Z" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <ellipse cx="160" cy="122" rx="72" ry="22" fill={fillAlt} stroke={stroke} strokeWidth={sw} />
            <circle cx="160" cy="122" r="3" fill={accent} />
            <line x1="160" y1="122" x2="232" y2="122" stroke={accent} strokeWidth={2} />
            {!compact && (
              <>
                <text x="196" y="114" textAnchor="middle" fill={accent} fontSize="13" fontWeight="700">{L.r || 'r'}</text>
                <text x="160" y="168" textAnchor="middle" fill={muted} fontSize="11" fontWeight="600">flat circular base</text>
              </>
            )}
          </g>
        );

      case 'triangular-prism':
        return (
          <g>
            <line x1="184" y1="146" x2="64" y2="146" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="184" y1="146" x2="226" y2="54" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="184" y1="146" x2="262" y2="146" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <polygon points="64,146 144,146 108,68" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="108,68 226,54 262,146 144,146" fill={fillAlt} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="108" y1="68" x2="108" y2="146" stroke={accent} strokeWidth={1.6} strokeDasharray="4 4" />
            {!compact && (
              <>
                <text x="104" y="168" textAnchor="middle" fill={textFill} fontSize="12" fontWeight="700">{L.b || 'b'}</text>
                <text x="115" y="118" fill={accent} fontSize="12" fontWeight="700">{L.h || 'h'}</text>
                <text x="212" y="168" textAnchor="middle" fill={textFill} fontSize="12" fontWeight="700">L</text>
              </>
            )}
          </g>
        );

      case 'square-pyramid':
        return (
          <g>
            <line x1="160" y1="30" x2="112" y2="122" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="112" y1="122" x2="246" y2="122" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <line x1="112" y1="122" x2="78" y2="160" stroke={muted} strokeWidth={1.4} strokeDasharray="4 4" />
            <polygon points="160,30 78,160 212,160" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="160,30 212,160 246,122" fill={fillAlt} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="160" y1="30" x2="160" y2="141" stroke={accent} strokeWidth={1.8} strokeDasharray="5 4" />
            <circle cx="160" cy="141" r="2.5" fill={accent} />
            {!compact && (
              <>
                <text x="145" y="180" textAnchor="middle" fill={textFill} fontSize="13" fontWeight="700">{L.a || 'a'}</text>
                <text x="167" y="102" fill={accent} fontSize="13" fontWeight="700">{L.h || 'h'}</text>
              </>
            )}
          </g>
        );

      case 'angles-types':
        return (
          <g>
            {/* Acute */}
            <polyline points="20,90 76,90" stroke={stroke} strokeWidth={sw} fill="none" />
            <polyline points="20,90 62,48" stroke={stroke} strokeWidth={sw} fill="none" />
            <path d="M 42 90 A 22 22 0 0 0 36 74" fill="none" stroke={accent} strokeWidth={1.8} />
            <text x="48" y="110" textAnchor="middle" fill={textFill} fontSize="10.5" fontWeight="700">Acute</text>

            {/* Right */}
            <polyline points="96,90 150,90" stroke={stroke} strokeWidth={sw} fill="none" />
            <polyline points="96,90 96,38" stroke={stroke} strokeWidth={sw} fill="none" />
            <polyline points="96,75 111,75 111,90" fill="none" stroke={accent} strokeWidth={1.8} />
            <text x="122" y="110" textAnchor="middle" fill={textFill} fontSize="10.5" fontWeight="700">Right 90°</text>

            {/* Obtuse */}
            <polyline points="212,90 264,90" stroke={stroke} strokeWidth={sw} fill="none" />
            <polyline points="212,90 176,52" stroke={stroke} strokeWidth={sw} fill="none" />
            <path d="M 232 90 A 20 20 0 0 0 198 76" fill="none" stroke={accent} strokeWidth={1.8} />
            <text x="218" y="110" textAnchor="middle" fill={textFill} fontSize="10.5" fontWeight="700">Obtuse</text>

            {/* Straight */}
            <line x1="92" y1="158" x2="228" y2="158" stroke={stroke} strokeWidth={sw} />
            <circle cx="160" cy="158" r="3" fill={accent} />
            <path d="M 136 158 A 24 24 0 0 1 184 158" fill="none" stroke={accent} strokeWidth={1.8} />
            <text x="160" y="179" textAnchor="middle" fill={textFill} fontSize="10.5" fontWeight="700">Straight 180°</text>
          </g>
        );

      case 'complementary-angles':
        return (
          <g>
            <line x1="96" y1="156" x2="236" y2="156" stroke={stroke} strokeWidth={sw} />
            <line x1="96" y1="156" x2="96" y2="38" stroke={stroke} strokeWidth={sw} />
            <line x1="96" y1="156" x2="206" y2="66" stroke={accent} strokeWidth={sw} />
            <polyline points="96,136 116,136 116,156" fill="none" stroke={muted} strokeWidth={1.5} />
            <path d="M 138 156 A 42 42 0 0 0 128 130" fill="none" stroke={accent} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="148" y="144" fill={accent} fontSize="13" fontWeight="700">α</text>
                <text x="114" y="106" fill={textFill} fontSize="13" fontWeight="700">β</text>
                <text x="166" y="180" textAnchor="middle" fill={muted} fontSize="12" fontWeight="700">α + β = 90°</text>
              </>
            )}
          </g>
        );

      case 'supplementary-angles':
        return (
          <g>
            <line x1="48" y1="142" x2="272" y2="142" stroke={stroke} strokeWidth={sw} />
            <line x1="160" y1="142" x2="212" y2="54" stroke={accent} strokeWidth={sw} />
            <path d="M 122 142 A 38 38 0 0 1 180 109" fill="none" stroke={stroke} strokeWidth={1.7} />
            <path d="M 180 109 A 38 38 0 0 1 198 142" fill="none" stroke={accent} strokeWidth={1.9} />
            <circle cx="160" cy="142" r="3" fill={accent} />
            {!compact && (
              <>
                <text x="130" y="114" fill={textFill} fontSize="13" fontWeight="700">β</text>
                <text x="190" y="132" fill={accent} fontSize="13" fontWeight="700">α</text>
                <text x="160" y="172" textAnchor="middle" fill={muted} fontSize="12" fontWeight="700">α + β = 180°</text>
              </>
            )}
          </g>
        );

      case 'parallel-transversal':
        return (
          <g>
            <line x1="42" y1="70" x2="278" y2="70" stroke={stroke} strokeWidth={sw} />
            <line x1="42" y1="138" x2="278" y2="138" stroke={stroke} strokeWidth={sw} />
            <line x1="112" y1="176" x2="216" y2="28" stroke={accent} strokeWidth={sw} />
            <polyline points="240,65 248,70 240,75" fill="none" stroke={stroke} strokeWidth={1.8} />
            <polyline points="240,133 248,138 240,143" fill="none" stroke={stroke} strokeWidth={1.8} />
            {!compact && (
              <>
                <text x="260" y="62" fill={muted} fontSize="11" fontWeight="700">l₁</text>
                <text x="260" y="130" fill={muted} fontSize="11" fontWeight="700">l₂</text>
                <text x="220" y="34" fill={accent} fontSize="12" fontWeight="700">t</text>
                <text x="198" y="62" fill={textFill} fontSize="12" fontWeight="700">∠1</text>
                <text x="150" y="90" fill={accent} fontSize="12" fontWeight="700">∠3</text>
                <text x="136" y="130" fill={textFill} fontSize="12" fontWeight="700">∠5</text>
                <text x="102" y="158" fill={accent} fontSize="12" fontWeight="700">∠6</text>
              </>
            )}
          </g>
        );

      case 'coordinate-plane':
        return (
          <g>
            {/* Grid */}
            {[80, 120, 160, 200, 240].map((x) => (
              <line key={`gx-${x}`} x1={x} y1="24" x2={x} y2="176" stroke={gridStroke} strokeWidth={1} />
            ))}
            {[40, 74, 108, 142].map((y) => (
              <line key={`gy-${y}`} x1="48" y1={y} x2="272" y2={y} stroke={gridStroke} strokeWidth={1} />
            ))}
            {/* Axes */}
            <line x1="48" y1="142" x2="276" y2="142" stroke={stroke} strokeWidth={2} />
            <line x1="80" y1="176" x2="80" y2="20" stroke={stroke} strokeWidth={2} />
            {/* Rise / Run triangle */}
            <line x1="120" y1="108" x2="240" y2="108" stroke={accent} strokeWidth={1.6} strokeDasharray="5 4" />
            <line x1="240" y1="108" x2="240" y2="40" stroke={accent} strokeWidth={1.6} strokeDasharray="5 4" />
            <polyline points="228,108 228,96 240,96" fill="none" stroke={accent} strokeWidth={1.4} />
            {/* Line segment */}
            <line x1="120" y1="108" x2="240" y2="40" stroke={stroke} strokeWidth={2.5} />
            <circle cx="120" cy="108" r="4.5" fill={accent} />
            <circle cx="240" cy="40" r="4.5" fill={accent} />
            {!compact && (
              <>
                <text x="278" y="146" fill={textFill} fontSize="12" fontWeight="700">x</text>
                <text x="76" y="18" textAnchor="end" fill={textFill} fontSize="12" fontWeight="700">y</text>
                <text x="112" y="128" textAnchor="middle" fill={textFill} fontSize="11.5" fontWeight="700">{L.p1 || '(x₁, y₁)'}</text>
                <text x="236" y="30" textAnchor="middle" fill={textFill} fontSize="11.5" fontWeight="700">{L.p2 || '(x₂, y₂)'}</text>
                <text x="180" y="124" textAnchor="middle" fill={accent} fontSize="11.5" fontWeight="700">{L.run || 'Δx (run)'}</text>
                <text x="246" y="78" fill={accent} fontSize="11.5" fontWeight="700">{L.rise || 'Δy'}</text>
              </>
            )}
          </g>
        );
      default:
        return renderBasicGeometryShape(spec.type, {
          isDark,
          stroke,
          accent,
          muted,
          fill,
          fillAlt,
          textFill,
          sw,
          compact,
          labels: L,
        });
    }
  };

  return (
    <figure
      data-testid="geometry-figure"
      data-figure-type={spec.type}
      className={`m-0 flex flex-col items-center ${className}`}
    >
      <svg
        viewBox="-14 0 348 200"
        role="img"
        aria-label={spec.caption || `${spec.type} geometry figure`}
        className={compact ? 'w-full h-24 sm:h-28' : 'w-full max-w-[360px] h-auto'}
      >
        {renderShape()}
      </svg>
      {!compact && spec.caption && (
        <figcaption
          className={`mt-1 text-[11px] sm:text-xs font-sans text-center ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {spec.caption}
        </figcaption>
      )}
    </figure>
  );
}
