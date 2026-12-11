// Title-screen artwork, drawn in code: a sunny meadow and a cut-away house where the Deckos go about their day.
// Everything here is decoration; it never reads or changes game state.
import { avatarColor } from '../../shared/avatar';
import type { PropsPainter } from '../render/props';

const VIEW = { x: 0, y: -50, w: 800, h: 810 };
const pct = (n: number, total: number): string => `${((n / total) * 100).toFixed(3)}%`;

/** Seeded scatter so the meadow looks the same on every launch. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function meadow(): string {
  const r = rng(7);
  const parts: string[] = [];
  // Soft mowed stripes, so the grass is not one flat colour.
  for (let i = 0; i < 9; i++)
    parts.push(
      `<rect x="${i * 200 - 100}" y="-50" width="100" height="1000" fill="#fff" opacity=".035" transform="rotate(14 800 450)"/>`,
    );
  for (let i = 0; i < 70; i++) {
    const x = r() * 1600;
    const y = r() * 900;
    parts.push(
      `<path d="M${x} ${y}q-3-9-6-11m6 11q0-10 1-13m-1 13q4-8 8-9" fill="none" stroke="#7fb05d" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>`,
    );
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * 1600;
    const y = r() * 900;
    const sway = `style="--d:${(r() * 3).toFixed(2)}s"`;
    const petal = ['#ffffff', '#fff3c2', '#ffd6e0'][Math.floor(r() * 3)];
    parts.push(
      `<g class="th-flower" ${sway} transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle cx="0" cy="-5" r="3.6" fill="${petal}"/><circle cx="5" cy="0" r="3.6" fill="${petal}"/><circle cx="0" cy="5" r="3.6" fill="${petal}"/><circle cx="-5" cy="0" r="3.6" fill="${petal}"/><circle r="3" fill="#ffc94d"/></g>`,
    );
  }
  return parts.join('');
}

function tree(x: number, y: number, size: number, fruit = ''): string {
  const s = size;
  const dots = fruit
    ? [
        [-18, -6],
        [14, -24],
        [8, 8],
        [-6, -30],
      ]
        .map(([dx, dy]) => `<circle cx="${dx! * s}" cy="${dy! * s - 60 * s}" r="${5 * s}" fill="${fruit}"/>`)
        .join('')
    : '';
  return `<g class="th-tree" transform="translate(${x} ${y})"><ellipse cx="0" cy="${4 * s}" rx="${46 * s}" ry="${12 * s}" fill="#4d7a3a" opacity=".28"/><rect x="${-9 * s}" y="${-40 * s}" width="${18 * s}" height="${46 * s}" rx="${6 * s}" fill="#9a6a3f"/><circle cx="${-26 * s}" cy="${-62 * s}" r="${34 * s}" fill="#5fa24f"/><circle cx="${26 * s}" cy="${-62 * s}" r="${34 * s}" fill="#5fa24f"/><circle cx="0" cy="${-86 * s}" r="${40 * s}" fill="#74b85d"/><circle cx="${-14 * s}" cy="${-96 * s}" r="${16 * s}" fill="#8ccc70" opacity=".7"/>${dots}</g>`;
}

function bush(x: number, y: number, size: number): string {
  const s = size;
  return `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="${4 * s}" rx="${44 * s}" ry="${9 * s}" fill="#3f6b32" opacity=".3"/><circle cx="${-22 * s}" cy="${-12 * s}" r="${24 * s}" fill="#5aa04a"/><circle cx="${20 * s}" cy="${-14 * s}" r="${26 * s}" fill="#68b155"/><circle cx="0" cy="${-26 * s}" r="${26 * s}" fill="#79c162"/></g>`;
}

export const BACKGROUND = `
<svg class="th-meadow" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="th-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3e08e"/><stop offset="1" stop-color="#a5d081"/></linearGradient>
    <radialGradient id="th-glow" cx=".3" cy=".5" r=".7"><stop offset="0" stop-color="#fff6c8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
  </defs>
  <rect x="-50" y="-50" width="1700" height="1000" fill="url(#th-grass)"/>
  ${meadow()}
  <path class="th-river" d="M1010-40C1060 90 880 150 960 270s190 120 250 200 60 170 150 230 160 100 300 130" fill="none" stroke="#e9d9a6" stroke-width="86" stroke-linecap="round"/>
  <path d="M1010-40C1060 90 880 150 960 270s190 120 250 200 60 170 150 230 160 100 300 130" fill="none" stroke="#8fd0e6" stroke-width="64" stroke-linecap="round"/>
  <path class="th-ripple" d="M1010-40C1060 90 880 150 960 270s190 120 250 200 60 170 150 230 160 100 300 130" fill="none" stroke="#d6f1fa" stroke-width="5" stroke-linecap="round" stroke-dasharray="26 54" opacity=".9"/>
  <ellipse cx="1180" cy="330" rx="20" ry="9" fill="#9aa8a6"/><ellipse cx="1195" cy="325" rx="12" ry="6" fill="#b5c1be"/>
  ${tree(1420, 200, 1.05, '#f08a3c')}
  ${tree(1140, 130, 0.85)}
  ${tree(1530, 560, 0.95)}
  ${tree(70, 130, 1.25)}
  ${tree(40, 640, 1.1)}
  ${tree(1020, 760, 0.8, '#e5584d')}
  ${bush(1320, 80, 0.9)}
  ${bush(1470, 420, 1)}
  ${bush(1010, 560, 0.8)}
  ${bush(1560, 820, 1.2)}
  ${bush(120, 840, 1.1)}
  <rect x="-50" y="-50" width="1700" height="1000" fill="url(#th-glow)"/>
</svg>`;

// ---------- the house ----------

function stairs(): string {
  const steps: string[] = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x = 470 + i * 16.5;
    const y = 690 - i * 36.25;
    steps.push(
      `<rect x="${x}" y="${y - 36}" width="${150 - i * 16.5}" height="36" fill="#cf9a5f"/><rect x="${x}" y="${y - 38}" width="${150 - i * 16.5}" height="7" rx="3" fill="#e8bd83"/>`,
    );
  }
  return `<path d="M470 690L602 400V690Z" fill="#b98350"/>${steps.join('')}<path d="M474 650L606 360" stroke="#8a5a32" stroke-width="5" stroke-linecap="round"/>`;
}

const HOUSE_BACK = `
<svg class="th-svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" aria-hidden="true">
  <defs>
    <clipPath id="th-in"><path d="M120 690V335L400 119L680 335V690Z"/></clipPath>
    <radialGradient id="th-lamp"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="400" cy="724" rx="340" ry="22" fill="#3f6b32" opacity=".3"/>
  <g class="th-smoke">
    <circle class="th-smoke-puff" cx="312" cy="18" r="13" fill="#fff"/><circle class="th-smoke-puff" style="--d:1.4s" cx="312" cy="18" r="11" fill="#fff"/><circle class="th-smoke-puff" style="--d:2.8s" cx="312" cy="18" r="12" fill="#fff"/>
  </g>
  <rect x="268" y="40" width="84" height="120" rx="8" fill="#f4e3c0"/><rect x="268" y="40" width="84" height="120" rx="8" fill="none" stroke="#e2cba0" stroke-width="3"/>
  <rect x="256" y="26" width="108" height="26" rx="9" fill="#f9edd0"/><rect x="274" y="30" width="72" height="9" rx="4" fill="#caa978"/>
  <path d="M104 706V326L400 98L696 326V706Z" fill="#f8ecd2" stroke="#f8ecd2" stroke-width="36" stroke-linejoin="round"/>
  <g clip-path="url(#th-in)">
    <rect x="100" y="90" width="600" height="320" fill="#f8e3b8"/>
    <rect x="100" y="400" width="600" height="300" fill="#f3d6a4"/>
    <path d="M180 90V700M260 90V700M340 90V700M420 90V700M500 90V700M580 90V700M660 90V700" stroke="#c99a5a" stroke-width="2" opacity=".14"/>
    <rect x="100" y="670" width="600" height="40" fill="#c98f55"/><rect x="100" y="670" width="600" height="8" fill="#dca66b"/>
    <path d="M100 692H700M240 678V710M420 678V710M580 678V710" stroke="#b27a45" stroke-width="2" opacity=".6"/>
    <!-- loft floor and landing -->
    <rect x="100" y="396" width="445" height="18" fill="#b9814a"/><rect x="100" y="396" width="445" height="6" fill="#dca66b"/>
    <rect x="600" y="396" width="100" height="18" fill="#b9814a"/><rect x="600" y="396" width="100" height="6" fill="#dca66b"/>
    ${stairs()}
    <!-- loft window -->
    <rect x="346" y="168" width="108" height="108" rx="14" fill="#c98f55"/>
    <rect x="356" y="178" width="88" height="88" rx="8" fill="#bfe6f2"/>
    <path d="M400 178V266M356 222H444" stroke="#c98f55" stroke-width="7"/>
    <path d="M366 190l22 0-22 22z" fill="#fff" opacity=".45"/>
    <rect x="338" y="272" width="124" height="10" rx="5" fill="#b9814a"/>
    <!-- loft: bed -->
    <rect x="132" y="338" width="18" height="62" rx="7" fill="#a56f3e"/>
    <rect x="326" y="358" width="14" height="42" rx="6" fill="#a56f3e"/>
    <rect x="144" y="372" width="190" height="26" rx="10" fill="#fdf3dc"/>
    <rect x="156" y="352" width="62" height="26" rx="13" fill="#fff"/>
    <!-- loft: nightstand + plant on landing -->
    <rect x="350" y="352" width="56" height="46" rx="6" fill="#c58f58"/><path d="M350 374H406" stroke="#9c6a3b" stroke-width="3"/>
    <circle cx="378" cy="364" r="3" fill="#6f4a28"/><circle cx="378" cy="386" r="3" fill="#6f4a28"/>
    <rect x="364" y="326" width="28" height="26" rx="4" fill="#e9c36c"/><rect x="368" y="320" width="20" height="8" rx="3" fill="#cfa04c"/>
    <ellipse cx="480" cy="398" rx="82" ry="8" fill="#cfe2a6"/>
    <g class="th-leafy"><rect x="604" y="356" width="40" height="40" rx="8" fill="#c8794d"/><rect x="600" y="350" width="48" height="12" rx="6" fill="#d98c5f"/>
      <path d="M624 350C596 320 600 290 612 276C622 300 626 322 624 350Z" fill="#4f9a4b"/><path d="M624 350C650 322 656 294 640 270C632 298 626 320 624 350Z" fill="#69b25a"/><path d="M624 350C618 316 624 296 626 262C640 296 634 326 624 350Z" fill="#5aa84f"/></g>
    <!-- hanging plant -->
    <path d="M556 214V262" stroke="#8a5a32" stroke-width="2.5"/>
    <g class="th-sway"><rect x="540" y="258" width="32" height="26" rx="9" fill="#d98c5f"/>
      <path d="M548 262C530 280 534 308 540 320M556 262C556 288 560 312 556 332M566 262C584 280 580 304 574 318" fill="none" stroke="#5aa84f" stroke-width="7" stroke-linecap="round"/>
      <circle cx="540" cy="322" r="6" fill="#74bb62"/><circle cx="556" cy="334" r="6" fill="#74bb62"/><circle cx="574" cy="320" r="6" fill="#74bb62"/></g>
    <!-- loft ceiling lamp -->
    <path d="M276 224V268" stroke="#8a5a32" stroke-width="2.5"/>
    <circle class="th-glow" cx="276" cy="284" r="62" fill="url(#th-lamp)"/>
    <path d="M254 292C254 270 264 266 276 266S298 270 298 292Z" fill="#e9a94c"/><ellipse cx="276" cy="293" rx="14" ry="4" fill="#ffe9a0"/>
    <!-- lower: kitchen wall -->
    <rect x="124" y="446" width="40" height="84" rx="8" fill="#c98f55"/><rect x="130" y="452" width="28" height="72" rx="5" fill="#bfe6f2"/><path d="M144 452V524M130 488H158" stroke="#c98f55" stroke-width="4"/>
    <rect x="172" y="520" width="126" height="9" rx="4" fill="#b9814a"/>
    <rect x="180" y="486" width="22" height="34" rx="6" fill="#e0a45a"/><rect x="178" y="480" width="26" height="9" rx="4" fill="#a56f3e"/>
    <rect x="212" y="492" width="22" height="28" rx="6" fill="#9fb86a"/><rect x="210" y="486" width="26" height="9" rx="4" fill="#a56f3e"/>
    <rect x="246" y="484" width="22" height="36" rx="6" fill="#e9c36c"/><rect x="244" y="478" width="26" height="9" rx="4" fill="#a56f3e"/>
    <rect x="276" y="498" width="18" height="22" rx="5" fill="#d98c5f"/>
    <path d="M172 556H290" stroke="#8a5a32" stroke-width="4" stroke-linecap="round"/>
    <circle cx="190" cy="578" r="11" fill="#7c6a5c"/><circle cx="190" cy="578" r="5" fill="#f3d6a4"/><path d="M190 556v11" stroke="#8a5a32" stroke-width="3"/>
    <circle cx="224" cy="578" r="9" fill="#a8a29a"/><path d="M224 556v13" stroke="#8a5a32" stroke-width="3"/>
    <path d="M260 556v26" stroke="#8a5a32" stroke-width="3"/><ellipse cx="260" cy="590" rx="6" ry="10" fill="#8a847c"/>
    <!-- lower: picture and lamp -->
    <rect x="306" y="462" width="62" height="48" rx="6" fill="#b9814a"/><rect x="312" y="468" width="50" height="36" rx="3" fill="#cfe7f0"/>
    <path d="M312 498L330 480L342 492L350 484L362 498V504H312Z" fill="#8fbb6f"/><circle cx="352" cy="478" r="5" fill="#ffe08a"/>
    <path d="M418 414V478" stroke="#8a5a32" stroke-width="2.5"/>
    <circle class="th-glow" cx="418" cy="500" r="68" fill="url(#th-lamp)"/>
    <path d="M394 506C394 482 404 478 418 478S442 482 442 506Z" fill="#e9a94c"/><ellipse cx="418" cy="507" rx="16" ry="4" fill="#ffe9a0"/>
    <!-- lower: rug, sofa back -->
    <ellipse cx="392" cy="690" rx="160" ry="14" fill="#f8e8c6"/><ellipse cx="392" cy="690" rx="120" ry="9" fill="none" stroke="#e5c78e" stroke-width="3"/>
    <rect x="548" y="578" width="136" height="80" rx="22" fill="#f3dd9a"/>
    <path d="M572 586V650M600 586V650M628 586V650M656 586V650M552 612H680M552 636H680" stroke="#e8c978" stroke-width="3" opacity=".8"/>
  </g>
  <!-- roof -->
  <path d="M60 342L400 80L740 342" fill="none" stroke="#3f566c" stroke-width="80" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M60 336L400 74L740 336" fill="none" stroke="#55708a" stroke-width="72" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M96 318L400 84L704 318" fill="none" stroke="#6a869f" stroke-width="10" stroke-linecap="round" opacity=".7"/>
  <path d="M120 350L400 135L680 350" fill="none" stroke="#46607a" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 20" opacity=".8"/>
  <g transform="translate(176 246) rotate(-37.7)"><rect x="-38" y="-24" width="76" height="48" rx="8" fill="#d9b27a"/><rect x="-31" y="-17" width="62" height="34" rx="4" fill="#bfe6f2"/><path d="M0-17V17M-31 0H31" stroke="#d9b27a" stroke-width="5"/></g>
  <path d="M92 360C70 410 90 440 76 500C62 560 92 590 80 640" fill="none" stroke="#5aa84f" stroke-width="5" stroke-linecap="round"/>
  <g fill="#6cb85c"><ellipse cx="80" cy="420" rx="12" ry="7" transform="rotate(-30 80 420)"/><ellipse cx="94" cy="470" rx="12" ry="7" transform="rotate(25 94 470)"/><ellipse cx="72" cy="530" rx="12" ry="7" transform="rotate(-20 72 530)"/><ellipse cx="88" cy="590" rx="12" ry="7" transform="rotate(30 88 590)"/><ellipse cx="82" cy="380" rx="11" ry="6" transform="rotate(20 82 380)"/></g>
</svg>`;

const HOUSE_FRONT = `
<svg class="th-svg th-front" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" aria-hidden="true">
  <!-- bed blanket -->
  <rect x="204" y="378" width="132" height="24" rx="10" fill="#8fbb7a"/>
  <path d="M236 380V400M268 380V400M300 380V400M206 390H334" stroke="#a9cf94" stroke-width="3"/>
  <!-- kitchen counter, stove and pot -->
  <rect x="128" y="610" width="170" height="80" rx="9" fill="#c98f55"/><rect x="124" y="602" width="178" height="16" rx="7" fill="#ecc994"/>
  <path d="M214 622V690M171 640H256" stroke="#a56f3e" stroke-width="3"/><circle cx="196" cy="660" r="3.5" fill="#6f4a28"/><circle cx="232" cy="660" r="3.5" fill="#6f4a28"/>
  <path d="M134 622C134 640 132 650 138 666" fill="none" stroke="#f5d86a" stroke-width="11" stroke-linecap="round"/>
  <g class="th-pot" transform="translate(52 0)"><rect x="186" y="578" width="58" height="30" rx="8" fill="#6d6a68"/><rect x="180" y="574" width="70" height="10" rx="5" fill="#85817e"/>
    <circle class="th-puff" cx="204" cy="560" r="9" fill="#fff"/><circle class="th-puff" style="--d:.9s" cx="220" cy="560" r="8" fill="#fff"/><circle class="th-puff" style="--d:1.6s" cx="212" cy="560" r="7" fill="#fff"/></g>
  <!-- table and laptop -->
  <rect x="296" y="628" width="182" height="16" rx="8" fill="#b9783f"/><rect x="296" y="628" width="182" height="5" rx="3" fill="#d59a5d"/>
  <rect x="312" y="642" width="11" height="48" rx="3" fill="#9c6633"/><rect x="452" y="642" width="11" height="48" rx="3" fill="#9c6633"/>
  <rect x="356" y="586" width="46" height="36" rx="5" fill="#dfe3e6"/><rect x="348" y="620" width="62" height="8" rx="3" fill="#c3c9cd"/>
  <circle cx="379" cy="604" r="5" fill="#f3f5f6"/>
  <rect x="436" y="610" width="18" height="20" rx="5" fill="#fff"/><path d="M454 616c9 0 9 10 0 10" fill="none" stroke="#fff" stroke-width="3"/>
  <circle class="th-puff th-puff-small" cx="445" cy="602" r="4" fill="#fff"/>
  <!-- sofa front -->
  <rect x="540" y="620" width="30" height="58" rx="12" fill="#f0d27e"/><rect x="662" y="620" width="30" height="58" rx="12" fill="#f0d27e"/>
  <rect x="560" y="650" width="112" height="30" rx="12" fill="#f6e3a6"/>
  <rect x="546" y="676" width="12" height="14" rx="3" fill="#a56f3e"/><rect x="674" y="676" width="12" height="14" rx="3" fill="#a56f3e"/>
  <!-- foreground bushes and flowers -->
  <g transform="translate(70 716)"><circle cx="0" cy="-14" r="26" fill="#5aa04a"/><circle cx="32" cy="-10" r="22" fill="#68b155"/><circle cx="14" cy="-28" r="22" fill="#79c162"/></g>
  <g transform="translate(735 716)"><circle cx="0" cy="-14" r="26" fill="#5aa04a"/><circle cx="-30" cy="-8" r="22" fill="#68b155"/><circle cx="-12" cy="-28" r="22" fill="#79c162"/></g>
  <g fill="#fff"><circle cx="150" cy="736" r="5"/><circle cx="640" cy="742" r="5"/><circle cx="700" cy="730" r="5"/></g><g fill="#ffc94d"><circle cx="150" cy="736" r="2.5"/><circle cx="640" cy="742" r="2.5"/><circle cx="700" cy="730" r="2.5"/></g>
</svg>`;

interface Resident {
  role: string;
  kind: string;
  color?: string;
  accessory: string;
  cx: number;
  foot: number;
  extra?: string;
}

const RESIDENTS: Resident[] = [
  {
    role: 'sleeper',
    kind: 'yellow',
    accessory: 'none',
    cx: 232,
    foot: 392,
    extra: '<span class="th-z" style="--d:0s">z</span><span class="th-z" style="--d:1s">Z</span>',
  },
  {
    role: 'gardener',
    kind: 'red',
    color: '#ee8fb0',
    accessory: 'flower',
    cx: 506,
    foot: 398,
    extra:
      '<svg class="th-can" viewBox="0 0 60 44" aria-hidden="true"><path d="M8 14h28v22a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#6aa3c8"/><path d="M36 20L56 8l2 5-20 14z" fill="#5b93b8"/><path d="M12 14c0-9 20-9 20 0" fill="none" stroke="#4f86ab" stroke-width="3"/><rect x="6" y="12" width="32" height="5" rx="2" fill="#8dbfde"/></svg><i class="th-drop" style="--d:0s"></i><i class="th-drop" style="--d:.35s"></i><i class="th-drop" style="--d:.7s"></i>',
  },
  {
    role: 'cook',
    kind: 'green',
    accessory: 'none',
    cx: 172,
    foot: 632,
    extra:
      '<svg class="th-hat" viewBox="0 0 60 48" aria-hidden="true"><path d="M10 44V30C-2 28-2 6 16 8c4-8 24-8 28 0 18-2 18 20 6 22v14z" fill="#fff"/><path d="M10 38h40" stroke="#e6e1d6" stroke-width="3"/></svg><svg class="th-spoon" viewBox="0 0 12 50" aria-hidden="true"><rect x="5" y="8" width="3" height="40" rx="1.5" fill="#a56f3e"/><ellipse cx="6.5" cy="8" rx="5" ry="7" fill="#c58f58"/></svg>',
  },
  { role: 'coder', kind: 'red', accessory: 'none', cx: 386, foot: 652 },
  {
    role: 'reader',
    kind: 'blue',
    accessory: 'glasses',
    cx: 618,
    foot: 654,
    extra:
      '<svg class="th-book" viewBox="0 0 56 40" aria-hidden="true"><path d="M2 8c12-4 20-2 26 3v27c-6-5-14-7-26-3z" fill="#e9c36c"/><path d="M54 8c-12-4-20-2-26 3v27c6-5 14-7 26-3z" fill="#f6dd96"/><path d="M28 11v27" stroke="#a56f3e" stroke-width="2.5"/></svg>',
  },
];

const RESIDENT_W = 204;
const RESIDENT_H = (RESIDENT_W * 172) / 240;

/** Fills the title's meadow and house, and paints each resident with the game's own Deckos. */
export function mountTitleArt(painter: PropsPainter): void {
  const sky = document.getElementById('title-meadow');
  const house = document.getElementById('title-house');
  if (!sky || !house || house.childElementCount) return;
  sky.innerHTML = BACKGROUND;
  const people = RESIDENTS.map((who, i) => {
    const left = pct(who.cx - RESIDENT_W / 2 - VIEW.x, VIEW.w);
    const top = pct(who.foot - RESIDENT_H * 0.9 - VIEW.y, VIEW.h);
    return `<div class="th-who th-${who.role}" style="left:${left};top:${top};width:${pct(RESIDENT_W, VIEW.w)};--i:${i}"><canvas width="240" height="172" aria-hidden="true"></canvas>${who.extra ?? ''}</div>`;
  }).join('');
  house.innerHTML = `${HOUSE_BACK}${people}${HOUSE_FRONT}`;
  for (const [i, canvas] of house.querySelectorAll<HTMLCanvasElement>('canvas').entries()) {
    const who = RESIDENTS[i]!;
    painter.portrait(canvas, who.kind, who.accessory, who.color ?? avatarColor(undefined, who.kind));
  }
}
