// "Nexy" — the NextGen Jittipat mascot. Original hand-built SVG, no external assets.
// A blue bean-shaped creator: circuit-node antenna (from the J logo), play-button belly.
// mascot(pose, opts) returns an SVG string. Poses: wave, camera, clapper, pencil, laptop, point, celebrate, rest.

const C = {
  ink: "#15120f", body: "#2e7dff", shade: "#1d58d6", hi: "#8fd0ff", belly: "#f6eedd",
  cheek: "#ff7d8e", node: "#37d3ff", yellow: "#ffd23f", red: "#ff5134", paper: "#fbf5e8",
  metal: "#d9dde4", metal2: "#aeb5c1", dark: "#2a2622"
};
let uidN = 0;

const limb = (d, cls = "") =>
  `<g class="${cls}"><path d="${d}" fill="none" stroke="${C.ink}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${C.body}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${C.body}" stroke="${C.ink}" stroke-width="4"/>`;
export const sparkle = (x, y, s = 1, fill = C.yellow) => {
  const k = 13 * s, q = 2.4 * s;
  return `<path d="M${x} ${y - k} C${x + q} ${y - q} ${x + q} ${y - q} ${x + k} ${y} C${x + q} ${y + q} ${x + q} ${y + q} ${x} ${y + k} C${x - q} ${y + q} ${x - q} ${y + q} ${x - k} ${y} C${x - q} ${y - q} ${x - q} ${y - q} ${x} ${y - k}Z" fill="${fill}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
};

function face(mouth, look) {
  const [px, py] = look;
  const mouths = {
    happy: `<path d="M107 147 Q120 162 133 147 Q120 153 107 147Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`,
    wow: `<ellipse cx="120" cy="152" rx="8" ry="10" fill="${C.ink}"/><ellipse cx="120" cy="156" rx="4.5" ry="3.5" fill="${C.cheek}"/>`,
    focus: `<path d="M111 151 Q120 147 129 151" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`,
    grin: `<path d="M104 145 Q120 166 136 145Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M110 147 L130 147 L128 151 L112 151Z" fill="#fff"/>`
  };
  return `<g class="m-face">
    <path d="M83 95 Q95 87 107 93" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M133 93 Q145 87 157 95" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>
    <g class="m-eyes">
      <ellipse cx="97" cy="119" rx="16.5" ry="19.5" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
      <ellipse cx="143" cy="119" rx="16.5" ry="19.5" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
      <g class="m-pupils" style="transform:translate(${px}px,${py}px)">
        <circle cx="99" cy="122" r="8.5" fill="${C.ink}"/><circle cx="145" cy="122" r="8.5" fill="${C.ink}"/>
        <circle cx="102" cy="118" r="3" fill="#fff"/><circle cx="148" cy="118" r="3" fill="#fff"/>
      </g>
    </g>
    <ellipse cx="77" cy="145" rx="10" ry="6" fill="${C.cheek}" opacity=".75"/>
    <ellipse cx="163" cy="145" rx="10" ry="6" fill="${C.cheek}" opacity=".75"/>
    ${mouths[mouth] || mouths.happy}
  </g>`;
}

function body() {
  return `
    <ellipse cx="96" cy="237" rx="20" ry="10" fill="${C.shade}" stroke="${C.ink}" stroke-width="4"/>
    <ellipse cx="146" cy="237" rx="20" ry="10" fill="${C.shade}" stroke="${C.ink}" stroke-width="4"/>
    <path class="m-antenna" d="M121 61 C119 45 126 33 139 25" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
    <g class="m-node"><circle cx="143" cy="21" r="9.5" fill="${C.node}" stroke="${C.ink}" stroke-width="4"/><circle cx="143" cy="21" r="3.2" fill="#fff"/></g>
    <path d="M121 60 C168 58 197 96 196 148 C195 204 164 233 119 232 C76 231 46 203 45 150 C44 97 74 62 121 60Z" fill="${C.body}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M169 93 C189 117 193 170 173 202 C161 220 141 228 121 229 C151 214 173 186 177 150 C179 128 176 108 169 93Z" fill="${C.shade}"/>
    <ellipse cx="80" cy="100" rx="13" ry="7" transform="rotate(-32 80 100)" fill="${C.hi}" opacity=".85"/>
    <path d="M84 177 C84 151 156 151 156 177 C156 207 136 221 120 221 C104 221 84 207 84 177Z" fill="${C.belly}" stroke="${C.ink}" stroke-width="4"/>
    <path d="M113 174 L131 184 L113 194Z" fill="${C.body}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
}

const POSES = {
  rest: { mouth: "happy", look: [0, 0], back: "", front: limb("M56 150 C40 160 36 178 44 190") + hand(45, 192) + limb("M186 150 C202 160 206 178 198 190") + hand(197, 192) },
  wave: { mouth: "grin", look: [2, -1], back: "",
    front: limb("M56 150 C40 160 36 178 44 190") + hand(45, 192) +
      `<g class="m-wave">${limb("M186 140 C204 126 212 106 208 86")}${hand(207, 82)}</g>` },
  point: { mouth: "happy", look: [4, 0], back: "",
    front: limb("M56 150 C40 160 36 178 44 190") + hand(45, 192) + `<g class="m-point">${limb("M187 150 C205 147 222 142 238 136")}${hand(240, 135)}</g>` },
  celebrate: { mouth: "wow", look: [0, -3], back: "",
    front: limb("M56 140 C38 124 30 104 34 84") + hand(35, 80) + limb("M186 140 C204 124 212 104 208 84") + hand(207, 80) +
      `<g class="m-spark">${sparkle(6, 52, 1.1)}${sparkle(236, 40, .9, C.node)}${sparkle(244, 110, .7, C.red)}${sparkle(-4, 120, .6, C.node)}</g>` },
  camera: { mouth: "focus", look: [4, 2], back: "",
    front: limb("M186 152 C198 162 204 174 206 184") + limb("M58 152 C80 172 118 178 146 168") + hand(148, 168) +
      `<g class="m-prop">
        <rect x="152" y="113" width="42" height="13" rx="5" fill="${C.dark}" stroke="${C.ink}" stroke-width="4"/>
        <rect x="138" y="124" width="84" height="54" rx="11" fill="${C.dark}" stroke="${C.ink}" stroke-width="4.5"/>
        <rect x="146" y="132" width="20" height="12" rx="3" fill="#4a4540"/>
        <circle cx="186" cy="152" r="19" fill="#3d3833" stroke="${C.ink}" stroke-width="4"/>
        <circle cx="186" cy="152" r="10" fill="${C.node}" stroke="${C.ink}" stroke-width="3"/>
        <circle cx="182" cy="148" r="3.2" fill="#fff"/>
        <circle class="m-rec" cx="211" cy="134" r="4.5" fill="${C.red}"/>
      </g>` + hand(206, 186) },
  clapper: { mouth: "grin", look: [-4, -2], back: "",
    front: `<g class="m-prop m-clap">
        <rect x="-14" y="100" width="78" height="56" rx="5" fill="${C.dark}" stroke="${C.ink}" stroke-width="4.5"/>
        <path d="M-4 118 H54 M-4 131 H40 M-4 144 H48" stroke="${C.paper}" stroke-width="3.5" stroke-linecap="round"/>
        <g class="m-clap-top"><rect x="-14" y="84" width="78" height="16" rx="3" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>
          <path d="M0 86 L-8 98 M16 86 L8 98 M32 86 L24 98 M48 86 L40 98 M62 86 L56 96" stroke="${C.ink}" stroke-width="5"/></g>
      </g>` + limb("M58 150 C48 152 42 150 36 146") + hand(33, 145) + limb("M186 150 C202 160 206 178 198 190") + hand(197, 192) },
  pencil: { mouth: "happy", look: [3, -2], back: "",
    front: limb("M56 150 C40 160 36 178 44 190") + hand(45, 192) +
      `<g class="m-prop" transform="rotate(28 206 130)">
        <rect x="196" y="34" width="22" height="18" rx="4" fill="#ff9aac" stroke="${C.ink}" stroke-width="4"/>
        <rect x="196" y="50" width="22" height="9" fill="${C.metal2}" stroke="${C.ink}" stroke-width="4"/>
        <rect x="196" y="58" width="22" height="120" fill="${C.yellow}" stroke="${C.ink}" stroke-width="4"/>
        <path d="M203 60 V176" stroke="#e5b52a" stroke-width="3"/>
        <path d="M196 178 L218 178 L207 206Z" fill="#f4d3a8" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M203 196 L211 196 L207 206Z" fill="${C.ink}"/>
      </g>` + limb("M186 150 C198 150 204 146 208 140") + hand(210, 139) },
  laptop: { mouth: "focus", look: [0, 6], back: "",
    front: `<g class="m-prop">
        <path d="M70 158 L170 158 L180 214 L60 214Z" fill="${C.metal}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="120" cy="185" r="8" fill="${C.body}" stroke="${C.ink}" stroke-width="3"/>
        <path d="M44 214 L196 214 L204 228 L36 228Z" fill="${C.metal2}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/>
      </g>` + limb("M56 154 C48 178 52 198 66 210") + hand(68, 212) + limb("M186 154 C194 178 190 198 176 210") + hand(174, 212) +
      `<g class="m-code"><text x="196" y="112" font-family="ui-monospace,monospace" font-size="20" font-weight="700" fill="${C.node}" stroke="${C.ink}" stroke-width="1">&lt;/&gt;</text></g>` }
};

export const POSE_FOR_KIND = { video: "camera", motion: "clapper", graphic: "pencil", code: "laptop", other: "point" };

export function mascot(pose = "rest", opts = {}) {
  const p = POSES[pose] || POSES.rest;
  const id = "mk" + (++uidN);
  const outline = opts.outline !== false;
  const label = opts.label || "มาสคอต Nexy";
  return `<svg class="mascot pose-${pose} ${opts.cls || ""}" viewBox="-34 -8 314 290" role="img" aria-label="${label}">
    ${outline ? `<defs><filter id="${id}" x="-15%" y="-15%" width="130%" height="130%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/>
      <feFlood flood-color="${C.paper}"/><feComposite in2="d" operator="in" result="o"/>
      <feOffset in="d" dx="5" dy="7" result="sd"/><feFlood flood-color="${C.ink}" flood-opacity=".28"/><feComposite in2="sd" operator="in" result="s"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` : ""}
    <g ${outline ? `filter="url(#${id})"` : ""}><g class="m-bob">${p.back}${body()}${face(p.mouth, p.look)}${p.front}</g></g>
  </svg>`;
}

/* ---------- hand-drawn doodles for pop-ups ---------- */
export function doodle(type, color = C.yellow) {
  const s = `stroke="${C.ink}" stroke-linecap="round" stroke-linejoin="round"`;
  switch (type) {
    case "squiggle":
      return `<svg class="doodle" viewBox="0 0 160 40" aria-hidden="true"><path class="draw" d="M6 26 C18 6 28 6 36 22 S54 38 64 20 S84 4 94 20 S114 36 124 18 S146 6 154 16" fill="none" stroke="${color}" stroke-width="7" ${s.replace(C.ink, color)}/></svg>`;
    case "arrow":
      return `<svg class="doodle" viewBox="0 0 120 90" aria-hidden="true"><path class="draw" d="M8 14 C40 6 86 18 96 66" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="draw" d="M80 56 L97 72 L110 50" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    case "star":
      return `<svg class="doodle" viewBox="-30 -30 60 60" aria-hidden="true">${sparkle(0, 0, 1.9, color)}</svg>`;
    case "burst": {
      let d = ""; const n = 14;
      for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 34 : 48 + (i % 4 ? 0 : 4); d += (i ? "L" : "M") + (60 + Math.cos(a) * r).toFixed(1) + " " + (60 + Math.sin(a) * r).toFixed(1); }
      return `<svg class="doodle" viewBox="0 0 120 120" aria-hidden="true"><path d="${d}Z" fill="${color}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/></svg>`;
    }
    case "swirl":
      return `<svg class="doodle" viewBox="0 0 100 100" aria-hidden="true"><path class="draw" d="M50 50 m0 -4 a4 4 0 1 1 -4 4 a10 10 0 1 1 14 -10 a18 18 0 1 1 -26 22 a28 28 0 1 1 40 -36" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/></svg>`;
    case "film":
      return `<svg class="doodle" viewBox="0 0 150 60" aria-hidden="true"><rect x="4" y="6" width="142" height="48" rx="4" fill="${C.dark}" stroke="${C.ink}" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${12 + i * 19}" y="11" width="9" height="7" rx="1.5" fill="${C.paper}"/><rect x="${12 + i * 19}" y="42" width="9" height="7" rx="1.5" fill="${C.paper}"/>`).join("")}<rect x="14" y="22" width="36" height="16" rx="2" fill="${color}"/><rect x="57" y="22" width="36" height="16" rx="2" fill="${C.node}"/><rect x="100" y="22" width="36" height="16" rx="2" fill="${C.red}"/></svg>`;
    default:
      return "";
  }
}
export const MCOLORS = C;
