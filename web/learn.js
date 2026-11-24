// Clearfeed — Learn section: onboarding, lessons (3 depth levels), quizzes, spaced repetition.
import { LESSONS, LTOPICS } from "./learn-data.js";

const Y = "#FFD23F", TL = "#19C3B1", PK = "#FF8FA3", W = "#fff", LV = "#EDE9FE", DV = "#3B2A8F";
const d = (s) => `style="animation-delay:${s}s"`;

/* ---------- animated scenes (viewBox 350x230) ---------- */
const SC = {
  microwave: () => `<rect x="20" y="30" width="310" height="170" rx="18" fill="${DV}"/><rect x="36" y="46" width="210" height="138" rx="10" fill="#2A1D6E"/>
    <rect x="262" y="52" width="52" height="126" rx="8" fill="#4B37B8"/><circle cx="288" cy="80" r="9" fill="${Y}"/><circle cx="288" cy="108" r="9" fill="${LV}"/><rect x="274" y="132" width="28" height="8" rx="4" fill="${TL}"/>
    <rect x="44" y="96" width="30" height="40" rx="6" fill="#E85D75"/><text x="59" y="152" text-anchor="middle" font-size="10" font-weight="700" fill="#FFD0D0">magnetron</text>
    ${[0, .5, 1].map((t) => `<path class="a-wave" ${d(t)} d="M84 116q10-14 20 0t20 0 20 0" fill="none" stroke="${Y}" stroke-width="4" stroke-linecap="round"/>`).join("")}
    <path d="M168 150h56l-6 26h-44z" fill="${W}"/><ellipse cx="196" cy="150" rx="28" ry="6" fill="#BFE9FF"/>`,
  molecules: () => [[95, 90, 0], [175, 125, 0.15], [255, 85, 0.3], [130, 170, 0.1], [235, 165, 0.25]].map(([x, y, t]) =>
    `<g class="a-jig" style="transform-origin:${x}px ${y}px;animation-delay:${t}s"><circle cx="${x}" cy="${y}" r="20" fill="#E85D75"/><circle cx="${x - 22}" cy="${y + 16}" r="11" fill="${W}"/><circle cx="${x + 22}" cy="${y + 16}" r="11" fill="${W}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="${W}">O</text></g>`).join("")
    + `<path class="a-dash" d="M10 30q30-20 60 0t60 0 60 0 60 0 60 0 60 0" fill="none" stroke="${Y}" stroke-width="3" stroke-dasharray="8 8" opacity=".8"/>`,
  heat: () => `<path d="M110 160h130l-12 50h-106z" fill="${W}"/><ellipse cx="175" cy="160" rx="65" ry="12" fill="#FDBA74"/>
    ${[130, 175, 220].map((x, k) => `<path class="a-rise" ${d(k * .5)} d="M${x} 140q-12-16 0-32t0-32" fill="none" stroke="${Y}" stroke-width="5" stroke-linecap="round"/>`).join("")}
    <circle class="a-pulse" cx="175" cy="160" r="14" fill="#FB923C" opacity=".6"/>`,
  standing: () => `<rect x="20" y="30" width="310" height="170" rx="16" fill="${DV}"/>
    <path class="a-breathe" d="M30 115q35-55 70 0t70 0 70 0 70 0 50 0" fill="none" stroke="${Y}" stroke-width="5"/>
    <path class="a-breathe" style="animation-delay:-1s" d="M30 115q35 55 70 0t70 0 70 0 70 0 50 0" fill="none" stroke="${Y}" stroke-width="5" opacity=".5"/>
    ${[65, 135, 205, 275].map((x, k) => `<circle cx="${x}" cy="115" r="14" fill="${k % 2 ? "#60A5FA" : "#F87171"}" class="a-pulse" ${d(k * .3)}/>`).join("")}
    <ellipse class="a-spin" style="transform-origin:175px 185px" cx="175" cy="185" rx="80" ry="8" fill="${LV}" opacity=".5"/>`,
  spark: () => `<rect x="20" y="30" width="310" height="170" rx="16" fill="${DV}"/><path d="M120 150l90-70 12 12-90 70z" fill="#CBD5E1"/><circle cx="125" cy="162" r="14" fill="#CBD5E1"/>
    ${[[214, 78], [226, 92], [204, 70]].map(([x, y], k) => `<path class="a-blink" ${d(k * .2)} d="M${x} ${y}l10-16-3 12 12-6-10 14 4-2" fill="none" stroke="${Y}" stroke-width="3" stroke-linejoin="round"/>`).join("")}
    ${[0, .6].map((t) => `<path class="a-bounce" ${d(t)} d="M40 60q14-10 28 0t28 0" fill="none" stroke="${Y}" stroke-width="4" stroke-linecap="round"/>`).join("")}`,
  prices: () => `<path d="M90 70h170l-18 110H108z" fill="${W}"/><path d="M120 70q55-60 110 0" fill="none" stroke="${W}" stroke-width="6"/>
    ${[[60, 40, "₪9"], [270, 60, "₪12"], [70, 150, "₪23"], [280, 160, "₪41"]].map(([x, y, t], k) => `<g class="a-float" ${d(k * .4)}><rect x="${x - 24}" y="${y - 16}" width="52" height="30" rx="8" fill="${Y}"/><text x="${x + 2}" y="${y + 5}" text-anchor="middle" font-size="15" font-weight="800" fill="#2B1B00">${t}</text></g>`).join("")}
    <path class="a-arrowup" d="M175 160V100m-14 14l14-14 14 14" fill="none" stroke="#E85D75" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  shrink: () => `<g class="a-shrink" style="transform-origin:175px 115px"><circle cx="175" cy="115" r="70" fill="${Y}"/><circle cx="175" cy="115" r="56" fill="none" stroke="#D9A900" stroke-width="5"/><text x="175" y="132" text-anchor="middle" font-size="48" font-weight="900" fill="#7A5A00">₪</text></g>
    ${[0, .7, 1.4].map((t) => `<circle class="a-fall" ${d(t)} cx="${240 + t * 20}" cy="80" r="7" fill="${Y}"/>`).join("")}`,
  demand: () => `${[0, 1, 2, 3, 4].map((k) => `<g class="a-hop" ${d(k * .15)}><circle cx="${50 + k * 40}" cy="120" r="14" fill="${LV}"/><rect x="${38 + k * 40}" y="138" width="24" height="40" rx="10" fill="${LV}"/></g>`).join("")}
    <rect x="270" y="110" width="50" height="70" rx="8" fill="${W}"/><rect x="280" y="120" width="30" height="20" rx="4" fill="${Y}"/><text x="295" y="165" text-anchor="middle" font-size="12" font-weight="800" fill="#E85D75">1</text>
    <path class="a-arrowup" d="M295 95V45m-12 12l12-12 12 12" fill="none" stroke="#E85D75" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  dial: () => `<path d="M70 170a105 105 0 0 1 210 0" fill="none" stroke="${LV}" stroke-width="22" stroke-linecap="round" opacity=".35"/>
    <path d="M70 170a105 105 0 0 1 60-95" fill="none" stroke="${TL}" stroke-width="22" stroke-linecap="round"/><path d="M220 75a105 105 0 0 1 60 95" fill="none" stroke="#E85D75" stroke-width="22" stroke-linecap="round"/>
    <g class="a-needle" style="transform-origin:175px 170px"><path d="M175 170L175 82" stroke="${W}" stroke-width="7" stroke-linecap="round"/></g><circle cx="175" cy="170" r="14" fill="${Y}"/>
    <text x="175" y="215" text-anchor="middle" font-size="16" font-weight="800" fill="${W}">%</text>`,
  growth: () => `<path d="M40 200H320M40 200V30" stroke="${LV}" stroke-width="3" opacity=".6"/>
    ${[12, 16, 22, 30, 42, 58, 80, 108, 145].map((h, k) => `<rect class="a-grow" x="${52 + k * 30}" y="${200 - h}" width="20" height="${h}" rx="5" fill="${k > 6 ? Y : TL}" style="transform-origin:${62 + k * 30}px 200px;animation-delay:${k * .12}s"/>`).join("")}
    <path class="a-draw" d="M62 186C150 180 230 150 302 52" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" stroke-dasharray="320"/>`,
  coins: () => [0, 1, 2, 3, 4].map((k) => `<g class="a-drop" ${d(k * .25)}><ellipse cx="175" cy="${180 - k * 18}" rx="56" ry="14" fill="${k === 4 ? TL : Y}"/><ellipse cx="175" cy="${176 - k * 18}" rx="56" ry="14" fill="${k === 4 ? "#5EEAD4" : "#FFE27A"}"/></g>`).join("") + `<text x="270" y="70" font-size="22" font-weight="900" fill="${TL}" class="a-float">+5%</text>`,
  snowball: () => `<path d="M10 80L340 200" stroke="${LV}" stroke-width="5" opacity=".5"/><g class="a-roll"><circle cx="0" cy="0" r="26" fill="${W}"/><circle cx="-8" cy="-6" r="5" fill="#C7D2FE"/><circle cx="9" cy="8" r="4" fill="#C7D2FE"/></g>`,
  clock: () => `<circle cx="175" cy="115" r="80" fill="${W}"/><circle cx="175" cy="115" r="70" fill="none" stroke="${LV}" stroke-width="4"/>
    ${[...Array(12)].map((_, k) => `<rect x="173" y="48" width="4" height="12" rx="2" fill="${DV}" transform="rotate(${k * 30} 175 115)"/>`).join("")}
    <g class="a-spin" style="transform-origin:175px 115px;animation-duration:4s"><rect x="172" y="60" width="6" height="58" rx="3" fill="#E85D75"/></g><g class="a-spin" style="transform-origin:175px 115px;animation-duration:48s"><rect x="171" y="80" width="8" height="38" rx="4" fill="${DV}"/></g><circle cx="175" cy="115" r="8" fill="${Y}"/>`,
  tokens: () => ["How", " do", " plan", "es", " fly", "?"].map((t, k) => `<g class="a-pop" ${d(k * .25)}><rect x="${16 + k * 55}" y="90" width="${Math.max(44, t.length * 12)}" height="44" rx="12" fill="${k % 2 ? TL : Y}"/><text x="${16 + k * 55 + Math.max(44, t.length * 12) / 2}" y="118" text-anchor="middle" font-size="16" font-weight="800" fill="#1F1A00">${t.trim()}</text></g>`).join("")
    + ["0.12", "0.87", "0.33", "0.51", "0.09", "0.70"].map((t, k) => `<text class="a-pop" ${d(1.6 + k * .1)} x="${38 + k * 55}" y="170" text-anchor="middle" font-size="12" font-weight="700" fill="${LV}">${t}</text>`).join(""),
  predict: () => `<rect x="20" y="40" width="200" height="50" rx="14" fill="${W}"/><text x="36" y="72" font-size="18" font-weight="700" fill="#1F2937">The sky is …</text>
    ${[["blue", 82], ["clear", 9], ["falling", 3]].map(([w, p], k) => `<g class="a-pop" ${d(.3 + k * .3)}><rect x="${238}" y="${36 + k * 48}" width="${Math.max(24, p)}" height="34" rx="8" fill="${k ? LV : Y}" opacity="${k ? .7 : 1}"/><text x="238" y="${30 + k * 48}" font-size="13" font-weight="700" fill="${W}">${w} ${p}%</text></g>`).join("")}
    <path class="a-dash" d="M220 65h14" stroke="${Y}" stroke-width="3" stroke-dasharray="4 4"/><text class="a-blink" x="200" y="140" font-size="40" fill="${Y}">▌</text>`,
  neural: () => { const L = [[60, [60, 115, 170]], [150, [40, 90, 140, 190]], [240, [40, 90, 140, 190]], [310, [90, 140]]]; let s = "";
    for (let i = 0; i < L.length - 1; i++) for (const a of L[i][1]) for (const b of L[i + 1][1]) s += `<path class="a-dash" style="animation-delay:${(a + b) % 7 / 7}s" d="M${L[i][0]} ${a}L${L[i + 1][0]} ${b}" stroke="${LV}" stroke-width="1.6" stroke-dasharray="5 6" opacity=".55"/>`;
    for (const [x, ys] of L) ys.forEach((y, k) => (s += `<circle class="a-pulse" style="animation-delay:${(x + k * 40) % 9 / 9}s" cx="${x}" cy="${y}" r="13" fill="${x === 310 ? Y : x === 60 ? TL : W}"/>`)); return s; },
  attention: () => ["The", "cat", "sat", "because", "it", "was", "tired"].map((w, k) => `<text x="${20 + k * 47}" y="190" font-size="15" font-weight="700" fill="${k === 4 ? Y : W}">${w}</text>`).join("")
    + [[1, 5], [3, 3], [6, 2]].map(([to, sw], k) => `<path class="a-draw" ${d(k * .4)} d="M${34 + 4 * 47} 172Q${(34 + 4 * 47 + 34 + to * 47) / 2} ${60 - k * 10} ${34 + to * 47} 172" fill="none" stroke="${Y}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="320" opacity="${1 - k * .25}"/>`).join(""),
  check: () => `<rect x="40" y="40" width="190" height="150" rx="14" fill="${W}"/>${[64, 88, 112, 136, 160].map((y, k) => `<rect x="60" y="${y}" width="${[150, 120, 140, 90, 130][k]}" height="10" rx="5" fill="${k === 2 ? "#FCA5A5" : "#CBD5E1"}"/>`).join("")}
    <g class="a-scan"><circle cx="210" cy="110" r="38" fill="rgba(255,255,255,.25)" stroke="${Y}" stroke-width="8"/><path d="M238 138l40 40" stroke="${Y}" stroke-width="12" stroke-linecap="round"/></g>`,
  spectrum: () => `<path d="M40 115l90-45v90z" fill="${LV}" opacity=".9"/><path d="M10 115h40" stroke="${W}" stroke-width="8"/>
    ${["#8B5CF6", "#3B82F6", "#22C55E", "#EAB308", "#F97316", "#EF4444"].map((c, k) => `<path class="a-draw" ${d(k * .12)} d="M120 115L340 ${50 + k * 26}" stroke="${c}" stroke-width="9" stroke-dasharray="260"/>`).join("")}`,
  scatter: () => `<path class="a-dash" d="M0 115H350" stroke="${W}" stroke-width="6" stroke-dasharray="14 10"/>
    ${[[110, 115], [200, 115], [280, 115]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="9" fill="${TL}"/>` + [-60, -20, 25, 70, 120, 160].map((a, j) => `<path class="a-ray" style="animation-delay:${(k * 3 + j) * .12}s;transform-origin:${x}px ${y}px" d="M${x} ${y}l${Math.cos(a * Math.PI / 180) * 55} ${Math.sin(a * Math.PI / 180) * 55}" stroke="#60A5FA" stroke-width="4" stroke-linecap="round"/>`).join("")).join("")}
    <path d="M300 115h50" stroke="#F87171" stroke-width="6"/>`,
  sky: () => `<rect x="0" y="0" width="350" height="230" fill="#60A5FA" opacity=".55"/><circle class="a-pulse" cx="280" cy="55" r="28" fill="#FDE68A"/><rect y="180" width="350" height="50" fill="#22C55E" opacity=".7"/>
    <g fill="${W}"><circle cx="120" cy="190" r="12"/><rect x="110" y="200" width="20" height="30" rx="8"/></g>${[0, 1, 2, 3, 4, 5].map((k) => `<path class="a-dash" ${d(k * .3)} d="M${30 + k * 50} ${30 + (k % 3) * 25}L120 185" stroke="#DBEAFE" stroke-width="2" stroke-dasharray="6 8"/>`).join("")}`,
  sunset: () => `<defs><linearGradient id="ss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6D28D9"/><stop offset=".6" stop-color="#F97316"/><stop offset="1" stop-color="#FDE68A"/></linearGradient></defs><rect width="350" height="230" rx="16" fill="url(#ss)"/>
    <circle class="a-sink" cx="175" cy="160" r="36" fill="#FB7185"/><rect y="170" width="350" height="60" fill="#1E1B4B"/><path d="M20 190h60M120 205h90M240 192h80" stroke="#FDBA74" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  clouds: () => `<rect width="350" height="230" rx="16" fill="#60A5FA" opacity=".5"/>${[[90, 90, 0], [230, 130, 1]].map(([x, y, k]) => `<g class="a-drift" ${d(k)}><circle cx="${x}" cy="${y}" r="34" fill="${W}"/><circle cx="${x + 38}" cy="${y + 6}" r="28" fill="${W}"/><circle cx="${x - 36}" cy="${y + 10}" r="24" fill="${W}"/><rect x="${x - 60}" y="${y + 10}" width="126" height="26" rx="13" fill="${W}"/></g>`).join("")}`,
  knesset: () => { let s = `<rect x="60" y="180" width="230" height="16" rx="6" fill="${LV}" opacity=".5"/>`; let n = 0;
    for (const [r, c] of [[60, 20], [90, 30], [120, 40], [150, 30]]) for (let i = 0; i < c && n < 120; i++, n++) { const a = Math.PI + (i + .5) / c * Math.PI; s += `<circle class="a-seat" style="animation-delay:${(n % 40) * .05}s" cx="${175 + Math.cos(a) * r}" cy="${180 + Math.sin(a) * r}" r="4.6" fill="${n < 64 ? Y : LV}"/>`; } return s; },
  bill: () => `<g class="a-float"><rect x="110" y="30" width="130" height="170" rx="12" fill="${W}"/>${[60, 80, 100, 120, 140].map((y, k) => `<rect x="128" y="${y}" width="${[94, 80, 94, 60, 86][k]}" height="8" rx="4" fill="#CBD5E1"/>`).join("")}<rect x="128" y="168" width="50" height="14" rx="7" fill="${Y}"/></g>
    <g class="a-write"><path d="M250 150l40-40 10 10-40 40-14 4z" fill="${TL}"/></g>`,
  readings: () => `<path d="M40 115H310" stroke="${LV}" stroke-width="6" stroke-linecap="round" opacity=".4"/><path class="a-draw" d="M40 115H310" stroke="${Y}" stroke-width="6" stroke-linecap="round" stroke-dasharray="270"/>
    ${[[60, "1"], [140, "ועדה"], [220, "2"], [295, "3"]].map(([x, t], k) => `<g class="a-pop" ${d(k * .5)}><circle cx="${x}" cy="115" r="${k === 1 ? 26 : 20}" fill="${k === 1 ? TL : W}"/><text x="${x}" y="${k === 1 ? 120 : 121}" text-anchor="middle" font-size="${k === 1 ? 13 : 17}" font-weight="800" fill="${DV}">${t}</text></g>`).join("")}`,
  vote: () => `<rect x="50" y="160" width="250" height="20" rx="10" fill="${LV}" opacity=".35"/><rect class="a-fillbar" x="50" y="160" width="160" height="20" rx="10" fill="${Y}" style="transform-origin:50px 170px"/>
    <text x="50" y="148" font-size="16" font-weight="800" fill="${Y}">✓ 64</text><text x="300" y="148" text-anchor="end" font-size="16" font-weight="800" fill="${LV}">✗ 52</text>
    ${[0, 1, 2, 3, 4].map((k) => `<g class="a-hop" ${d(k * .12)}><rect x="${95 + k * 36}" y="${60 + (k % 2) * 8}" width="12" height="40" rx="6" fill="${W}"/><circle cx="${101 + k * 36}" cy="${52 + (k % 2) * 8}" r="9" fill="${W}"/></g>`).join("")}`,
  seal: () => `<rect x="90" y="30" width="170" height="170" rx="12" fill="${W}"/>${[60, 80, 100, 120].map((y) => `<rect x="110" y="${y}" width="130" height="8" rx="4" fill="#CBD5E1"/>`).join("")}<g class="a-stamp" style="transform-origin:220px 165px"><circle cx="220" cy="165" r="34" fill="none" stroke="#E85D75" stroke-width="6"/><path d="M204 166l11 11 21-24" fill="none" stroke="#E85D75" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  orbit: () => `<circle cx="175" cy="115" r="48" fill="#3B82F6"/><path d="M140 95q20 10 30-4t30 6M150 135q14-8 28 2" fill="none" stroke="#22C55E" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="175" cy="115" rx="140" ry="62" fill="none" stroke="${LV}" stroke-width="2" stroke-dasharray="4 6" opacity=".6"/>
    ${[0, 1, 2].map((k) => `<g class="a-orbit" style="transform-origin:175px 115px;animation-delay:${-k * 3}s"><g transform="translate(315 115)"><rect x="-6" y="-6" width="12" height="12" rx="2" fill="${Y}"/><rect x="-22" y="-3" width="12" height="6" fill="${TL}"/><rect x="10" y="-3" width="12" height="6" fill="${TL}"/></g></g>`).join("")}`,
  signal: () => `<g transform="translate(60 50)"><rect x="-8" y="-8" width="16" height="16" rx="3" fill="${Y}"/><rect x="-28" y="-4" width="16" height="8" fill="${TL}"/><rect x="12" y="-4" width="16" height="8" fill="${TL}"/></g>
    ${[0, .5, 1].map((t) => `<circle class="a-ripple" ${d(t)} cx="60" cy="50" r="20" fill="none" stroke="${Y}" stroke-width="4"/>`).join("")}
    <rect x="250" y="120" width="48" height="84" rx="10" fill="${W}"/><rect x="256" y="130" width="36" height="58" rx="4" fill="#C7D2FE"/><text x="274" y="165" text-anchor="middle" font-size="11" font-weight="800" fill="${DV}">0.07s</text>`,
  circles: () => `${[[110, 100, 80], [230, 90, 90], [170, 170, 70]].map(([x, y, r], k) => `<circle class="a-pop" ${d(k * .4)} cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${[Y, TL, PK][k]}" stroke-width="4"/>`).join("")}<circle class="a-pulse" cx="172" cy="118" r="10" fill="${W}"/><path class="a-pop" style="animation-delay:1.3s" d="M172 98c-10 0-17 7-17 16 0 12 17 26 17 26s17-14 17-26c0-9-7-16-17-16z" fill="#E85D75"/>`,
  city: () => `${[[30, 90], [80, 50], [140, 110], [250, 60], [300, 100]].map(([x, y]) => `<rect x="${x}" y="${y}" width="44" height="${200 - y}" rx="4" fill="${LV}" opacity=".55"/>`).join("")}<rect x="190" y="160" width="20" height="36" rx="6" fill="${Y}"/>
    <path class="a-draw" d="M330 10L260 100L200 160" fill="none" stroke="${Y}" stroke-width="3" stroke-dasharray="200"/><path class="a-draw" style="animation-delay:.6s" d="M20 20L120 120L200 160" fill="none" stroke="${PK}" stroke-width="3" stroke-dasharray="230"/>`,
};
const scene = (k) => `<svg viewBox="0 0 350 230" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${(SC[k] || SC.neural)()}</svg>`;

/* ---------- Pip ---------- */
export const pip = (mood = "think", w = 92) => `<svg width="${w}" height="${w}" viewBox="0 0 120 120" aria-hidden="true">
  <line x1="60" y1="30" x2="60" y2="15" stroke="#0B8F82" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="12" r="6.5" fill="#FFD23F"/>
  ${mood === "happy" ? `<ellipse cx="14" cy="64" rx="9" ry="16" fill="#19C3B1" transform="rotate(-24 14 64)"/><ellipse cx="106" cy="64" rx="9" ry="16" fill="#19C3B1" transform="rotate(24 106 64)"/>` : ""}
  <ellipse cx="60" cy="70" rx="46" ry="42" fill="#19C3B1"/>
  ${mood === "happy" ? `<path d="M34 62q10-12 20 0M66 62q10-12 20 0" fill="none" stroke="#0B2F2B" stroke-width="4" stroke-linecap="round"/><path d="M44 80q16 18 32 0z" fill="#0B2F2B"/>`
    : mood === "sad" ? `<circle cx="44" cy="64" r="11" fill="#fff"/><circle cx="76" cy="64" r="11" fill="#fff"/><circle cx="44" cy="67" r="5" fill="#0B2F2B"/><circle cx="76" cy="67" r="5" fill="#0B2F2B"/><path d="M50 92q10-6 20 0" fill="none" stroke="#0B2F2B" stroke-width="3.5" stroke-linecap="round"/>`
    : `<circle cx="44" cy="62" r="12" fill="#fff"/><circle cx="76" cy="62" r="12" fill="#fff"/><circle cx="47" cy="59" r="5.5" fill="#0B2F2B"/><circle cx="79" cy="59" r="5.5" fill="#0B2F2B"/><path d="M50 86q10 6 20 0" fill="none" stroke="#0B2F2B" stroke-width="3.5" stroke-linecap="round"/><path d="M36 44q8-8 16-3M68 41q8-5 16 3" fill="none" stroke="#0B2F2B" stroke-width="3.2" stroke-linecap="round"/>`}
  <circle cx="30" cy="80" r="6" fill="#FF8FA3" opacity=".7"/><circle cx="90" cy="80" r="6" fill="#FF8FA3" opacity=".7"/></svg>`;

/* ---------- i18n ---------- */
const TX = {
  he: { hi: "היי Hai!", sub: "מה נלמד היום?", cont: "המשך", start: "התחל", review: (n) => `${n} שאלות מחכות לחזרה`, reviewBtn: "לחזרה", reviewSub: "חזרה במרווחים עוזרת לזכור לאורך זמן", all: "הכול", min: (m) => `${m} דק׳`, done: "הושלם", depth: "רמת הסבר", lv: ["פשוט", "רגיל", "מומחה"], lvd: ["בלי מונחים, כמו לחבר", "הסבר מלא וברור", "מספרים, נוסחאות ומונחים"],
    step: (a, b) => `שלב ${a} מתוך ${b}`, next: "הבא", toQuiz: "לבוחן", check: "בדיקה מהירה", cont2: "המשך", correct: ["יפה מאוד!", "בדיוק!", "מעולה!"], wrong: "כמעט!", answer: "התשובה הנכונה:", finish: "סיום",
    resT: (s, n) => `${s} מתוך ${n} נכונות`, resS: "השאלות יחזרו אליך לחזרה בימים הקרובים – כך זה נשאר בזיכרון.", again: "עוד שיעור", home: "חזרה ללמידה", revDone: "סיימת את החזרה!", revNone: "אין כרגע שאלות לחזרה – מעולה.",
    ob1: "היי, אני פיפ!", ob1s: "אני אעזור לך ללמוד דברים מעניינים ב־5 דקות ביום. בלי לחץ, בלי רצפים, בלי ניקוד.", ob2: "מה מעניין אותך?", ob2s: "אפשר לבחור כמה. תמיד אפשר לשנות.", ob3: "איך להסביר לך?", ob3s: "אפשר להחליף רמה בכל שלב בשיעור.", go: "יאללה", nextB: "הבא", skip: "דלג", new: "חדש", soon: "שיעורים נוספים יתווספו בהמשך." },
  en: { hi: "Hi Hai!", sub: "What shall we learn today?", cont: "Continue", start: "Start", review: (n) => `${n} questions ready to review`, reviewBtn: "Review", reviewSub: "Spaced review helps it stick long-term", all: "All", min: (m) => `${m} min`, done: "Done", depth: "Explanation depth", lv: ["Simple", "Standard", "Expert"], lvd: ["No jargon, like a friend", "Full, clear explanation", "Numbers, formulas and terms"],
    step: (a, b) => `STEP ${a} OF ${b}`, next: "Next", toQuiz: "Quiz", check: "QUICK CHECK", cont2: "Continue", correct: ["Nice one!", "Exactly!", "Great!"], wrong: "Almost!", answer: "Correct answer:", finish: "Finish",
    resT: (s, n) => `${s} of ${n} correct`, resS: "These questions will come back for review over the next days — that's how it sticks.", again: "Another lesson", home: "Back to Learn", revDone: "Review complete!", revNone: "Nothing to review right now — nice.",
    ob1: "Hi, I'm Pip!", ob1s: "I'll help you learn interesting things in 5 minutes a day. No pressure, no streaks, no points.", ob2: "What interests you?", ob2s: "Pick as many as you like. You can change it anytime.", ob3: "How should I explain?", ob3s: "You can switch levels at any step of a lesson.", go: "Let's go", nextB: "Next", skip: "Skip", new: "New", soon: "More lessons are on the way." },
};
const INTERVALS = [0, 1, 3, 7, 14, 30, 60]; // days, Leitner boxes

/* ---------- state ---------- */
let ctx, L;
const st = () => ctx.load("learn", { onboarded: false, topics: Object.keys(LTOPICS), level: 1, done: {}, srs: {}, filter: "all" });
const put = (v) => ctx.save("learn", v);
const lang = () => ctx.lang();
const t = () => TX[lang()];
const txt = (o) => (typeof o === "string" ? o : o[lang()]);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function initLearn(c) { ctx = c; }
export function dueCount() { if (!ctx) return 0; const s = st(), now = Date.now(); return Object.values(s.srs).filter((c) => c.due <= now).length; }

/* ---------- Learn home (rendered into #list) ---------- */
export function renderLearn(root, c) {
  ctx = c; const s = st();
  if (!s.onboarded) return renderOnboarding(root, 0, s);
  const tp = (k) => LTOPICS[k], lv = s.level;
  const pool = LESSONS.filter((l) => s.topics.includes(l.topic));
  const next = pool.find((l) => !s.done[l.id]) || LESSONS.find((l) => !s.done[l.id]) || pool[0] || LESSONS[0];
  const due = dueCount();
  const shown = LESSONS.filter((l) => s.filter === "all" || l.topic === s.filter).sort((a, b) => (!!s.done[a.id] - !!s.done[b.id]) || (s.topics.includes(b.topic) - s.topics.includes(a.topic)));
  root.innerHTML = `<div class="lh">
    <section class="lhero"><div class="lpip a-bob">${pip("think", 84)}</div><div class="lht"><div class="h">${esc(t().hi)}</div><div class="s">${esc(t().sub)}</div></div>
      <div class="lnext"><div class="tag" style="background:${tp(next.topic).soft};color:${tp(next.topic).color}">${esc(txt(tp(next.topic)))} · ${t().min(next.min)}</div><div class="tt" dir="auto">${esc(txt(next.title))}</div>
      <button class="ybtn" data-l="${next.id}">${esc(s.done[next.id] ? t().start : (Object.keys(s.done).length ? t().cont : t().start))}</button></div></section>
    ${due ? `<section class="lrev"><div class="ri">${ctx.icon("bell")}</div><div class="rt"><b>${esc(t().review(due))}</b><span>${esc(t().reviewSub)}</span></div><button class="pbtn" data-review>${esc(t().reviewBtn)}</button></section>` : ""}
    <div class="ldepth"><span>${esc(t().depth)}</span><div class="lseg">${t().lv.map((n, k) => `<button data-lv="${k}" class="${k === lv ? "on" : ""}">${esc(n)}</button>`).join("")}</div></div>
    <nav class="lchips">${["all", ...Object.keys(LTOPICS)].map((k) => `<button data-lf="${k}" class="${s.filter === k ? "on" : ""}">${esc(k === "all" ? t().all : txt(LTOPICS[k]))}</button>`).join("")}</nav>
    <div class="lgrid">${shown.map((l) => `<button class="lcard ${s.done[l.id] ? "done" : ""}" data-l="${l.id}">
      <div class="lart" style="background:${tp(l.topic).color}">${scene(l.scene)}${s.done[l.id] ? `<span class="ldone">✓</span>` : `<span class="lnew">${esc(t().new)}</span>`}</div>
      <div class="lmeta" style="color:${tp(l.topic).color}">${esc(txt(tp(l.topic)))} · <span>${t().min(l.min)}</span></div><div class="ltitle" dir="auto">${esc(txt(l.title))}</div></button>`).join("")}</div>
    <div class="lsoon">${esc(t().soon)}</div></div>`;
  root.onclick = (e) => {
    const l = e.target.closest("[data-l]"); if (l) return openLesson(l.dataset.l);
    if (e.target.closest("[data-review]")) return openReview();
    const lvb = e.target.closest("[data-lv]"); if (lvb) { const s2 = st(); s2.level = +lvb.dataset.lv; put(s2); return renderLearn(root, ctx); }
    const f = e.target.closest("[data-lf]"); if (f) { const s2 = st(); s2.filter = f.dataset.lf; put(s2); return renderLearn(root, ctx); }
  };
}

function renderOnboarding(root, stepN, s) {
  const T = t(); let body = "";
  if (stepN === 0) body = `<div class="obpip a-bob">${pip("happy", 140)}</div><h2>${esc(T.ob1)}</h2><p>${esc(T.ob1s)}</p><button class="ybtn wide" data-ob="1">${esc(T.go)}</button>`;
  if (stepN === 1) body = `<div class="obpip small a-bob">${pip("think", 84)}</div><h2>${esc(T.ob2)}</h2><p>${esc(T.ob2s)}</p>
    <div class="obopts">${Object.entries(LTOPICS).map(([k, v]) => `<button data-tp="${k}" class="${s.topics.includes(k) ? "on" : ""}" style="--c:${v.color};--s:${v.soft}">${scene(LESSONS.find((l) => l.topic === k)?.scene || "neural")}<span>${esc(txt(v))}</span></button>`).join("")}</div>
    <button class="ybtn wide" data-ob="2" ${s.topics.length ? "" : "disabled"}>${esc(T.nextB)}</button>`;
  if (stepN === 2) body = `<div class="obpip small a-bob">${pip("think", 84)}</div><h2>${esc(T.ob3)}</h2><p>${esc(T.ob3s)}</p>
    <div class="oblv">${T.lv.map((n, k) => `<button data-obl="${k}" class="${s.level === k ? "on" : ""}"><b>${esc(n)}</b><span>${esc(T.lvd[k])}</span></button>`).join("")}</div>
    <button class="ybtn wide" data-ob="3">${esc(T.go)}</button>`;
  root.innerHTML = `<div class="ob"><div class="obdots">${[0, 1, 2].map((k) => `<i class="${k <= stepN ? "on" : ""}"></i>`).join("")}</div>${body}</div>`;
  root.onclick = (e) => {
    const s2 = st();
    const tp = e.target.closest("[data-tp]"); if (tp) { const k = tp.dataset.tp; s2.topics = s2.topics.includes(k) ? s2.topics.filter((x) => x !== k) : [...s2.topics, k]; put(s2); return renderOnboarding(root, 1, s2); }
    const ol = e.target.closest("[data-obl]"); if (ol) { s2.level = +ol.dataset.obl; put(s2); return renderOnboarding(root, 2, s2); }
    const ob = e.target.closest("[data-ob]"); if (ob) { const n = +ob.dataset.ob; if (n === 3) { s2.onboarded = true; put(s2); return renderLearn(root, ctx); } return renderOnboarding(root, n, s2); }
  };
}

/* ---------- lesson player (Lesson artboard) ---------- */
let LS = null; // {lesson, i}
function overlay() { let o = document.getElementById("lesson"); if (!o) { o = document.createElement("div"); o.id = "lesson"; document.body.appendChild(o); } o.hidden = false; document.body.style.overflow = "hidden"; return o; }
function closeOverlay() { const o = document.getElementById("lesson"); if (o) { o.hidden = true; o.innerHTML = ""; } document.body.style.overflow = ""; LS = null; ctx.refresh(); }
export function openLesson(id) { const lesson = LESSONS.find((l) => l.id === id); if (!lesson) return; LS = { lesson, i: 0 }; drawStep(); }
function drawStep() {
  const o = overlay(), { lesson, i } = LS, n = lesson.steps.length, step = lesson.steps[i], s = st(), lv = s.level, he = lang() === "he";
  const body = step[(he ? 1 : 4) + lv], term = step[he ? 7 : 8];
  const tp = LTOPICS[lesson.topic];
  o.className = "lplayer";
  o.innerHTML = `<div class="ltop"><button class="lx" data-x aria-label="close">${ctx.icon("close")}</button><div class="lprog">${lesson.steps.map((_, k) => `<span class="${k <= i ? "on" : ""}"></span>`).join("")}<span></span></div></div>
    <div class="lhead"><div class="lpill">${esc(txt(tp).toUpperCase())} · ${t().min(lesson.min)}</div><div class="ltt" dir="auto">${esc(txt(lesson.title))}</div></div>
    <div class="lscene" key="${i}">${scene(step[0])}</div>
    <div class="lpipw a-bob">${pip("think", 84)}</div>
    <div class="lcap"><div class="lcr"><div class="lstep">${esc(t().step(i + 1, n))}</div><div class="lseg sm">${t().lv.map((x, k) => `<button data-lv="${k}" class="${k === lv ? "on" : ""}">${esc(x)}</button>`).join("")}</div></div>
      <div class="lbody" dir="auto">${esc(body)}</div>
      ${term ? `<div class="lterm" dir="auto">${esc(term)}</div>` : ""}
      <div class="lnav"><button class="lback" data-prev ${i ? "" : "disabled"} aria-label="back">${ctx.icon(he ? "chevR" : "chevL")}</button><button class="ybtn grow" data-next>${esc(i === n - 1 ? t().toQuiz : t().next)}</button></div></div>`;
  o.onclick = (e) => {
    if (e.target.closest("[data-x]")) return closeOverlay();
    const lvb = e.target.closest("[data-lv]"); if (lvb) { const s2 = st(); s2.level = +lvb.dataset.lv; put(s2); return drawStep(); }
    if (e.target.closest("[data-prev]") && LS.i > 0) { LS.i--; return drawStep(); }
    if (e.target.closest("[data-next]")) { if (LS.i < n - 1) { LS.i++; return drawStep(); } return startQuiz(lesson.quiz.map((q, k) => ({ q, id: `${lesson.id}:${k}`, lesson })), "lesson"); }
  };
  swipe(o, (dir) => { if (dir === "next" && LS.i < n - 1) { LS.i++; drawStep(); } else if (dir === "prev" && LS.i > 0) { LS.i--; drawStep(); } });
}
function swipe(el, cb) {
  let x0 = 0, y0 = 0;
  el.ontouchstart = (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
  el.ontouchend = (e) => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 70 && Math.abs(dy) < 60) { const fwd = lang() === "he" ? dx > 0 : dx < 0; cb(fwd ? "next" : "prev"); } };
}

/* ---------- quiz (Quiz artboard) + spaced repetition ---------- */
let QZ = null;
function startQuiz(list, mode) { QZ = { list, k: 0, score: 0, mode, answered: false }; drawQ(); }
function drawQ() {
  const o = overlay(), { list, k } = QZ, item = list[k], he = lang() === "he", q = item.q;
  const opts = q[he ? 1 : 3], letters = he ? ["א", "ב", "ג", "ד"] : ["A", "B", "C", "D"];
  o.className = "lquiz";
  o.innerHTML = `<div class="qtop"><button class="qx" data-x aria-label="close">${ctx.icon("close")}</button><div class="qbar"><i style="width:${(k / list.length) * 100}%"></i></div><div class="qn">${k + 1}/${list.length}</div></div>
    <div class="qhead"><div class="qk">${esc(QZ.mode === "review" ? txt(item.lesson.title) : t().check)}</div><div class="qq" dir="auto">${esc(q[he ? 0 : 2])}</div></div>
    <div class="qopts" role="radiogroup">${opts.map((x, j) => `<button role="radio" data-o="${j}"><span class="ql">${letters[j]}</span><span class="qt" dir="auto">${esc(x)}</span></button>`).join("")}</div>
    <div class="qfb" hidden></div>`;
  o.onclick = (e) => {
    if (e.target.closest("[data-x]")) return closeOverlay();
    const b = e.target.closest("[data-o]"); if (b && !QZ.answered) return answer(+b.dataset.o);
    if (e.target.closest("[data-cont]")) { QZ.k++; QZ.answered = false; return QZ.k < QZ.list.length ? drawQ() : drawResult(); }
  };
  o.ontouchstart = o.ontouchend = null;
}
function answer(j) {
  QZ.answered = true; const o = document.getElementById("lesson"), item = QZ.list[QZ.k], q = item.q, ok = j === q[4], he = lang() === "he";
  if (ok) QZ.score++;
  const btns = [...o.querySelectorAll("[data-o]")];
  btns.forEach((b, x) => { b.disabled = true; if (x === q[4]) b.classList.add("right"); else if (x === j) b.classList.add("bad"); });
  if (btns[q[4]]) btns[q[4]].insertAdjacentHTML("beforeend", `<span class="qok">${he ? "נכון" : "Correct"}</span>`);
  // Leitner update
  const s = st(), c = s.srs[item.id] || { box: 0, due: 0 };
  c.box = ok ? Math.min(c.box + 1, INTERVALS.length - 1) : 0;
  c.due = Date.now() + (ok ? INTERVALS[c.box] * 864e5 : 10 * 60e3);
  if (c.box === 0 && ok) c.due = Date.now() + 864e5;
  s.srs[item.id] = c; put(s);
  navigator.vibrate?.(ok ? 10 : [20, 40, 20]);
  const fb = o.querySelector(".qfb"); fb.hidden = false; fb.className = "qfb " + (ok ? "ok" : "no");
  fb.innerHTML = `<div class="qfr"><div class="qpip ${ok ? "a-hopy" : ""}">${pip(ok ? "happy" : "sad", 76)}</div><div><div class="qft">${esc(ok ? t().correct[QZ.k % 3] : t().wrong)}</div><div class="qfs" dir="auto">${ok ? "" : `<b>${esc(t().answer)}</b> ${esc(q[he ? 1 : 3][q[4]])}. `}${esc(q[he ? 5 : 6])}</div></div></div>
    <button class="qcont" data-cont>${esc(t().cont2)}</button>`;
}
function drawResult() {
  const o = overlay(), { score, list, mode } = QZ;
  if (mode === "lesson") { const s = st(); s.done[list[0].lesson.id] = Date.now(); put(s); }
  const great = score >= Math.ceil(list.length * .66);
  o.className = "lres";
  o.innerHTML = `<div class="rwrap"><div class="rpip a-hopy">${pip(great ? "happy" : "think", 150)}</div>
    <h2>${esc(mode === "review" ? t().revDone : t().resT(score, list.length))}</h2>${mode === "review" ? `<p>${esc(t().resT(score, list.length))}</p>` : `<p>${esc(t().resS)}</p>`}
    <div class="rstars">${list.map((_, k) => `<i class="${k < score ? "on" : ""}"></i>`).join("")}</div>
    <button class="ybtn wide" data-home>${esc(t().home)}</button>${mode === "lesson" ? `<button class="ghostbtn" data-more>${esc(t().again)}</button>` : ""}</div>`;
  o.onclick = (e) => {
    if (e.target.closest("[data-home]")) return closeOverlay();
    if (e.target.closest("[data-more]")) { const s = st(); const n = LESSONS.find((l) => !s.done[l.id] && s.topics.includes(l.topic)) || LESSONS.find((l) => !s.done[l.id]); return n ? openLesson(n.id) : closeOverlay(); }
  };
}
export function openReview() {
  const s = st(), now = Date.now();
  const due = Object.entries(s.srs).filter(([, c]) => c.due <= now).sort((a, b) => a[1].box - b[1].box).slice(0, 10)
    .map(([id]) => { const [lid, qi] = id.split(":"); const lesson = LESSONS.find((l) => l.id === lid); return lesson && lesson.quiz[+qi] ? { id, q: lesson.quiz[+qi], lesson } : null; }).filter(Boolean);
  if (!due.length) return ctx.toast(t().revNone);
  startQuiz(due, "review");
}
document.addEventListener("keydown", (e) => { const o = document.getElementById("lesson"); if (!o || o.hidden) return; if (e.key === "Escape") closeOverlay(); });
