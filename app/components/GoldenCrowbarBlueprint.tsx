import { CROWBAR_SPECS, type CrowbarSpec } from "~/lib/crowbarAnnounceTimeline";

interface GoldenCrowbarBlueprintProps {
  elapsedMs: number;
  /** When true, immediately displays all technical specification callouts. */
  revealAll?: boolean;
}

/**
 * Full 24-inch gooseneck wrecking crowbar silhouette path in the 1000x420 blueprint coordinate space.
 * Left: sweeping gooseneck J-hook with forged V-notch nail-puller claw.
 * Center: 3/4" hexagonal forged bar stock.
 * Right: gently upturned tapered flat chisel pry end.
 */
const CROWBAR_OUTLINE_PATH = [
  // Start at top-right of main hex shaft, sweep up onto the tapered chisel blade
  "M 740 214",
  "C 782 213, 826 203, 872 194",
  // Sharp ground chisel tip
  "L 872 200",
  // Underside of tapered chisel sweeping back into hex shaft
  "C 830 223, 784 240, 740 242",
  // Bottom edge of straight hexagonal shaft
  "L 285 242",
  // Bottom-inner curve rising into the gooseneck arch
  "C 256 242, 240 230, 224 202",
  "C 210 178, 204 162, 190 162",
  "C 175 162, 166 174, 156 202",
  // Inner claw prong tip
  "L 151 212",
  // Forged V-notch nail-puller slot
  "L 145 190",
  "L 134 205",
  // Outer claw prong sweeping up around the gooseneck shoulder & crest
  "L 124 201",
  "C 138 158, 158 134, 192 134",
  "C 220 134, 236 154, 250 182",
  "C 262 204, 272 214, 285 214",
  "Z",
].join(" ");

/** Upper chamfer highlight facet tracing the top ridge of the gooseneck, shaft, and chisel. */
const TOP_BEVEL_PATH = [
  "M 740 214",
  "C 782 213, 826 203, 872 194",
  "L 870 197",
  "C 825 207, 782 219, 740 221",
  "L 285 221",
  "C 268 221, 256 208, 244 185",
  "C 231 160, 217 142, 192 142",
  "C 163 142, 146 163, 132 202",
  "L 124 201",
  "C 138 158, 158 134, 192 134",
  "C 220 134, 236 154, 250 182",
  "C 262 204, 272 214, 285 214",
  "Z",
].join(" ");

/** Lower burnished bronze-gold shadow facet along the underside of the bar. */
const BOTTOM_BEVEL_PATH = [
  "M 740 235",
  "C 783 233, 828 218, 872 199",
  "L 872 200",
  "C 830 223, 784 240, 740 242",
  "L 285 242",
  "C 256 242, 240 230, 224 202",
  "C 210 178, 204 162, 190 162",
  "C 175 162, 166 174, 156 202",
  "L 151 212",
  "L 148 205",
  "C 159 172, 171 155, 190 155",
  "C 208 155, 217 174, 231 198",
  "C 246 224, 260 235, 285 235",
  "Z",
].join(" ");

/** Ground flat chisel bevel at the right tip. */
const CHISEL_BEVEL_PATH = "M 824 204 L 872 194 L 872 200 L 832 217 Z";

/** Sculpted bevel highlight around the gooseneck claw spoon & nail-puller slot. */
const CLAW_BEVEL_PATH =
  "M 124 201 L 134 205 L 145 190 L 151 212 L 159 194 C 154 182, 146 177, 134 176 Z";

function leaderPolyline(spec: CrowbarSpec): string {
  const { target, elbow, anchor } = spec;
  return `${target.x},${target.y} ${elbow.x},${elbow.y} ${anchor.x},${anchor.y}`;
}

function SpecCard({ spec, visible }: { spec: CrowbarSpec; visible: boolean }) {
  return (
    <article
      className={`announce-spec-card is-${spec.slot}${visible ? " is-visible" : ""}`}
      aria-hidden={!visible}
    >
      <div className="announce-spec-tag">{spec.tag}</div>
      <h3 className="announce-spec-title">{spec.headline}</h3>
      <p className="announce-spec-pitch">{spec.pitch}</p>
      <p className="announce-spec-reality">{spec.reality}</p>
    </article>
  );
}

export function GoldenCrowbarBlueprint({ elapsedMs, revealAll = false }: GoldenCrowbarBlueprintProps) {
  const visibleSpecs = CROWBAR_SPECS.map((spec) => ({
    spec,
    visible: revealAll || elapsedMs >= spec.revealAtMs,
  }));

  const bySlot = new Map(visibleSpecs.map((entry) => [entry.spec.slot, entry]));
  const topRow = [bySlot.get("top-left"), bySlot.get("top-right")].filter(
    (entry): entry is (typeof visibleSpecs)[number] => Boolean(entry)
  );
  const bottomRow = [bySlot.get("bottom-left"), bySlot.get("bottom-right")].filter(
    (entry): entry is (typeof visibleSpecs)[number] => Boolean(entry)
  );

  return (
    <div className="announce-blueprint" aria-label="2026 Golden Crowbar technical schematic">
      <div className="announce-blueprint-meta" aria-hidden="true">
        <span>SPEC SHEET // GC-2026-AU</span>
        <span>SCALE 1:2 · 24.0&quot; SOLID 24K GOLD</span>
      </div>

      {/* Three-band projector layout: top specs, unobstructed crowbar schematic, bottom specs */}
      <div className="announce-stage-wrap">
        <div className="announce-specs-row is-top">
          {topRow.map(({ spec, visible }) => (
            <SpecCard key={spec.id} spec={spec} visible={visible} />
          ))}
        </div>

        <svg
          viewBox="0 0 1000 215"
          className="announce-crowbar-svg"
          role="img"
          aria-label="Illustration of a 24-inch solid gold hexagonal gooseneck crowbar with technical callout lines"
        >
          <defs>
            {/* Subtle engineering blueprint grid */}
            <pattern id="gc-grid-minor" width="25" height="25" patternUnits="userSpaceOnUse">
              <path
                d="M 25 0 L 0 0 0 25"
                fill="none"
                stroke="rgba(226, 167, 46, 0.06)"
                strokeWidth="0.75"
              />
            </pattern>
            <pattern id="gc-grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#gc-grid-minor)" />
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke="rgba(226, 167, 46, 0.12)"
                strokeWidth="1"
              />
            </pattern>

            {/* Studio radial glow behind the crowbar */}
            <radialGradient id="gc-studio-glow" cx="50%" cy="54%" r="44%">
              <stop offset="0%" stopColor="#f5c84c" stopOpacity="0.22" />
              <stop offset="52%" stopColor="#d9941a" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#090b10" stopOpacity="0" />
            </radialGradient>

            {/* Primary 24K gold satin metallic gradient across the bar */}
            <linearGradient id="gc-gold-body" x1="0%" y1="0%" x2="100%" y2="20%">
              <stop offset="0%" stopColor="#e8b83a" />
              <stop offset="16%" stopColor="#fce48b" />
              <stop offset="32%" stopColor="#cf8e16" />
              <stop offset="50%" stopColor="#f6ce56" />
              <stop offset="68%" stopColor="#b8780b" />
              <stop offset="86%" stopColor="#fae084" />
              <stop offset="100%" stopColor="#c78712" />
            </linearGradient>

            {/* Vertical specular roll across hexagonal middle face */}
            <linearGradient id="gc-gold-vertical" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fff8d4" stopOpacity="0.5" />
              <stop offset="28%" stopColor="#f8d264" stopOpacity="0.18" />
              <stop offset="58%" stopColor="#8a5605" stopOpacity="0.28" />
              <stop offset="88%" stopColor="#ffe58f" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#3a2102" stopOpacity="0.55" />
            </linearGradient>

            {/* Bright sunlit top chamfer bevel */}
            <linearGradient id="gc-gold-top-bevel" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fff2b2" />
              <stop offset="24%" stopColor="#fffce8" />
              <stop offset="48%" stopColor="#f5c94d" />
              <stop offset="72%" stopColor="#fff7cc" />
              <stop offset="100%" stopColor="#fae07c" />
            </linearGradient>

            {/* Deep antique burnished bottom chamfer */}
            <linearGradient id="gc-gold-bottom-bevel" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6e4304" />
              <stop offset="35%" stopColor="#a66c0a" />
              <stop offset="62%" stopColor="#5c3603" />
              <stop offset="85%" stopColor="#b87a10" />
              <stop offset="100%" stopColor="#704404" />
            </linearGradient>

            {/* Ground chisel edge bright reflection */}
            <linearGradient id="gc-chisel-gleam" x1="0%" y1="0%" x2="100%" y2="40%">
              <stop offset="0%" stopColor="#c98916" />
              <stop offset="55%" stopColor="#fff6c7" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>

            {/* Claw spoon ground highlight */}
            <linearGradient id="gc-claw-gleam" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff5bd" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#d99a1e" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#5e3703" stopOpacity="0.8" />
            </linearGradient>

            {/* Travelling light sheen clipped to crowbar silhouette */}
            <linearGradient id="gc-sheen" x1="0%" y1="0%" x2="100%" y2="25%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="42%" stopColor="#fff8d6" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="58%" stopColor="#fff4b8" stopOpacity="0" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <clipPath id="gc-crowbar-clip">
              <path d={CROWBAR_OUTLINE_PATH} />
            </clipPath>

            <filter id="gc-bar-shadow" x="-8%" y="-20%" width="116%" height="165%">
              <feDropShadow dx="0" dy="14" stdDeviation="11" floodColor="#000000" floodOpacity="0.7" />
              <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#f2bf3c" floodOpacity="0.18" />
            </filter>

            <filter id="gc-dot-glow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Blueprint grid + subtle radial lighting */}
          <rect x="0" y="0" width="1000" height="215" fill="url(#gc-grid-major)" />
          <ellipse cx="500" cy="112" rx="440" ry="96" fill="url(#gc-studio-glow)" />

          {/* Corner engineering brackets */}
          <g stroke="rgba(226, 167, 46, 0.32)" strokeWidth="1.2" fill="none">
            <path d="M 16 28 L 16 12 L 32 12" />
            <path d="M 968 12 L 984 12 L 984 28" />
            <path d="M 16 187 L 16 203 L 32 203" />
            <path d="M 968 203 L 984 203 L 984 187" />
          </g>

          {/* Frame crowbar + dimension line tightly inside the 1000x215 schematic band */}
          <g transform="translate(0, -104)">
          {/* Faint horizontal datum centerline */}
          <line
            x1="78"
            y1="228"
            x2="922"
            y2="228"
            stroke="rgba(226, 167, 46, 0.14)"
            strokeWidth="1"
            strokeDasharray="6 6"
          />

          {/* Engineering length dimension line beneath the crowbar */}
          <g className="announce-dimension" aria-hidden="true">
            <line x1="124" y1="258" x2="124" y2="294" stroke="rgba(226, 167, 46, 0.42)" strokeWidth="1.2" />
            <line x1="872" y1="210" x2="872" y2="294" stroke="rgba(226, 167, 46, 0.42)" strokeWidth="1.2" />
            <line x1="124" y1="286" x2="328" y2="286" stroke="rgba(226, 167, 46, 0.55)" strokeWidth="1.2" />
            <line x1="672" y1="286" x2="872" y2="286" stroke="rgba(226, 167, 46, 0.55)" strokeWidth="1.2" />
            <path d="M 133 281 L 124 286 L 133 291" fill="none" stroke="rgba(226, 167, 46, 0.75)" strokeWidth="1.4" />
            <path d="M 863 281 L 872 286 L 863 291" fill="none" stroke="rgba(226, 167, 46, 0.75)" strokeWidth="1.4" />
            <text
              x="500"
              y="291"
              textAnchor="middle"
              fill="rgba(255, 224, 128, 0.9)"
              fontSize="13.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              letterSpacing="1.8"
            >
              24.0 IN (609.6 MM) · 999.9 FINE AU
            </text>
          </g>

          {/* Soft floating surface shadow */}
          <ellipse cx="505" cy="262" rx="345" ry="12" fill="rgba(0, 0, 0, 0.45)" filter="url(#gc-dot-glow)" />

          {/* Photorealistic Solid 24K Gold Crowbar */}
          <g className="announce-crowbar-float" filter="url(#gc-bar-shadow)">
            {/* Base bullion body */}
            <path d={CROWBAR_OUTLINE_PATH} fill="url(#gc-gold-body)" />
            {/* Vertical cylindrical/hex shading roll */}
            <path d={CROWBAR_OUTLINE_PATH} fill="url(#gc-gold-vertical)" />
            {/* Upper bright chamfer facet */}
            <path d={TOP_BEVEL_PATH} fill="url(#gc-gold-top-bevel)" opacity="0.92" />
            {/* Lower dark burnished chamfer facet */}
            <path d={BOTTOM_BEVEL_PATH} fill="url(#gc-gold-bottom-bevel)" opacity="0.92" />
            {/* Forged hex transition collars */}
            <path
              d="M 285 214 L 292 221 L 292 235 L 285 242"
              fill="none"
              stroke="rgba(90, 52, 4, 0.45)"
              strokeWidth="1.5"
            />
            <path
              d="M 740 214 L 734 221 L 734 235 L 740 242"
              fill="none"
              stroke="rgba(90, 52, 4, 0.45)"
              strokeWidth="1.5"
            />
            {/* Crisp specular hex ridge highlights */}
            <line
              x1="288"
              y1="221"
              x2="736"
              y2="221"
              stroke="rgba(255, 253, 232, 0.85)"
              strokeWidth="1.15"
            />
            <line
              x1="288"
              y1="235"
              x2="736"
              y2="235"
              stroke="rgba(82, 47, 3, 0.65)"
              strokeWidth="1.1"
            />
            {/* Ground chisel bevel */}
            <path d={CHISEL_BEVEL_PATH} fill="url(#gc-chisel-gleam)" opacity="0.9" />
            {/* Claw spoon bevel & inner nail-slot shadow */}
            <path d={CLAW_BEVEL_PATH} fill="url(#gc-claw-gleam)" opacity="0.72" />
            <path
              d="M 134 205 L 145 190 L 151 212"
              fill="none"
              stroke="#4a2b02"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Engraved gold hallmark stamp on center flat facet */}
            <text
              x="512"
              y="231.5"
              textAnchor="middle"
              fill="rgba(79, 46, 3, 0.56)"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              letterSpacing="2.4"
            >
              TABVAR · 999.9 FINE AU · 2026
            </text>
            <text
              x="512"
              y="232.2"
              textAnchor="middle"
              fill="rgba(255, 248, 210, 0.35)"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              letterSpacing="2.4"
            >
              TABVAR · 999.9 FINE AU · 2026
            </text>

            {/* Animated travelling metallic sheen across the gold */}
            <g clipPath="url(#gc-crowbar-clip)">
              <rect
                className="announce-crowbar-sheen"
                x="-260"
                y="110"
                width="260"
                height="160"
                fill="url(#gc-sheen)"
              />
            </g>

            {/* Fine rim stroke for crisp definition against the dark backdrop */}
            <path
              d={CROWBAR_OUTLINE_PATH}
              fill="none"
              stroke="rgba(255, 240, 179, 0.52)"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </g>
          </g>

          {/* Blueprint leader lines & pulsing target reticles for each revealed spec */}
          {visibleSpecs.map(({ spec, visible }) => (
            <g
              key={spec.id}
              className={`announce-leader${visible ? " is-visible" : ""}`}
              aria-hidden="true"
            >
              <polyline
                points={leaderPolyline(spec)}
                fill="none"
                stroke="#f5c84c"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="announce-leader-line"
              />
              <circle
                cx={spec.target.x}
                cy={spec.target.y}
                r="12"
                fill="none"
                stroke="rgba(245, 200, 76, 0.65)"
                strokeWidth="1.4"
                className="announce-reticle-ring"
              />
              <circle
                cx={spec.target.x}
                cy={spec.target.y}
                r="4.5"
                fill="#fff6cc"
                stroke="#d9941a"
                strokeWidth="1.6"
                filter="url(#gc-dot-glow)"
              />
              <circle cx={spec.anchor.x} cy={spec.anchor.y} r="3" fill="#f5c84c" />
            </g>
          ))}
        </svg>

        <div className="announce-specs-row is-bottom">
          {bottomRow.map(({ spec, visible }) => (
            <SpecCard key={spec.id} spec={spec} visible={visible} />
          ))}
        </div>
      </div>
    </div>
  );
}
