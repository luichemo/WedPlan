/**
 * ლურჯი სუფრა: the blue printed tablecloth, drawn as vectors.
 * One colour of print (currentColor) with details cut back to the cloth (--cut).
 * Class names inside the drawings: pc = cut fill, ps = cut stroke, pw = print stroke (see globals.css).
 */
const dots = (pts: [number, number][], r: number) => pts.map(([x, y]) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join("");
const n = (v: number) => Math.round(v * 100) / 100;
const polar = (r: number, deg: number): [number, number] => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)];
const P = (r: number, deg: number) => polar(r, deg).map(n).join(" ");
const each = <T,>(count: number, f: (deg: number, i: number) => T) => Array.from({ length: count }, (_, i) => f((i * 360) / count, i));

/** Rows of triangles and dots around a circle, each as a single path. */
const teeth = (count: number, from: number, to: number, fill = 0.4) => each(count, (a) => { const h = (360 / count) * fill; return `M${P(from, a - h)}L${P(to, a)}L${P(from, a + h)}Z`; }).join("");
const dotRing = (count: number, r: number, size: number, turn = 0) => dots(each(count, (a) => polar(r, a + turn)), size);
const petals = (count: number, from: number, to: number, w = 0.32) => each(count, (a) => {
  const h = (360 / count) * w, mid = from + (to - from) * 0.55;
  return `M${P(from, a)}C${P(mid * 0.86, a - h)} ${P(mid * 1.12, a - h)} ${P(to, a)}C${P(mid * 1.12, a + h)} ${P(mid * 0.86, a + h)} ${P(from, a)}Z`;
}).join("");

const leaf = "M0 0C6-14 18-20 32-18 30-6 16 2 0 0ZM0 0C-6-14-18-20-32-18-30-6-16 2 0 0Z";
const branch = [100, 82, 64, 46, 30];
const bunch = [4, 3, 4, 3, 2].flatMap((count, row) => Array.from({ length: count }, (_, k): [number, number] => [40 + (k - (count - 1) / 2) * 15.5, 46 + row * 13]));

/** viewBox and drawing of every figure. */
export const FIGURES = {
  fish: [120, 56, `<path d="M30 28C44 7 78 3 107 25c3 2 3 4 0 6C78 53 44 49 30 28Z"/><path d="M36 28C25 23 15 12 3 9c5 8 7 13 7 19s-2 11-7 19c12-3 22-14 33-19Z"/><path d="M56 12C61 3 72 1 82 4c-4 2-6 5-7 9ZM60 44c4 7 12 9 20 7-3-2-5-4-6-7Z"/><path class="pc" d="${dots([[95, 25]], 2.8)}${dots([[46, 28], [54, 21], [54, 35], [62, 28], [70, 21], [70, 35], [76, 28], [62, 15.5], [62, 40.5]], 2.3)}"/><path d="M85 13c-6 9-6 21 0 30" class="ps" stroke-width="2.6"/><path d="M11 17l14 9M11 39l14-9M12 28h12" class="ps" stroke-width="2"/>`],
  bird: [140, 96, `<path d="M30 33c1-13 15-19 25-11 7 6 9 15 20 20 17 7 37-1 61-14-8 26-34 45-63 45-24 0-43-15-43-40Z"/><path d="M31 29 14 35l17 5Z"/><path d="M70 72l-3 18h-9M84 71l2 19h-9" class="pw" stroke-width="3.4"/><path d="M43 18 40 6M49 19l3-12M37 21l-7-9" class="pw" stroke-width="2.6"/><path d="${dots([[40, 4.5], [53, 5], [28.5, 10]], 2.6)}"/><path class="pc" d="${dots([[42, 29]], 2.8)}M54 48c12-4 30 1 40 9-13 9-34 8-40-9Z"/><path d="M36 42c4 3 9 3 13 0M103 44l9 10M112 39l8 9M121 35l6 6" class="ps" stroke-width="2.5"/><path d="M61 51c9-1 19 2 26 6-9 4-21 4-26-6Z"/>`],
  deer: [130, 130, `<path d="M44 70c14-7 38-7 52-2 9 3 13 9 12 18l-3 40h-8l-6-31c-10 4-24 4-34 0l-7 31h-8l-3-36c-1-9 0-15 5-20Z"/><path d="M46 76C36 67 33 54 31 44l-15-1c-4 0-5-5-2-7l17-8c7-3 12 1 14 8l10 33Z"/><path d="M106 72c6-1 9 4 9 10-5 0-8-2-10-5Z"/><path d="M35 29C34 17 27 10 18 4M33 19c-6 1-11 0-16-4M41 29c1-13 9-20 19-25M43 18c6 2 12 1 17-3M47 11c0-4 0-6-1-9" class="pw" stroke-width="4"/><path class="pc" d="${dots([[33, 37]], 2.5)}${dots([[58, 78], [70, 75], [82, 76], [94, 79], [64, 86], [76, 85], [88, 87]], 2.9)}"/><path d="M38 53l10-4M41 61l10-4" class="ps" stroke-width="2.6"/>`],
  jug: [70, 110, `<path d="M22 4h20l-3 9c0 10 3 14 9 22 8 10 13 20 11 36-2 17-12 33-27 33S8 88 5 71C3 55 8 45 16 35c6-8 9-12 9-22Z"/><path d="M42 12c20-2 22 18 9 28" class="pw" stroke-width="5"/><path d="M12 52l5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6M8 62h48M10 80h44M26 20h12" class="ps" stroke-width="2.5"/><path class="pc" d="${dots([[16, 71], [24, 71], [32, 71], [40, 71], [48, 71]], 3)}"/>`],
  grapes: [80, 110, `<path d="${dots(bunch, 7)}"/><path d="M40 40V22" class="pw" stroke-width="4"/><path d="M40 26C30 30 16 28 8 16c10-2 12-8 14-14 6 4 12 4 18 0 2 8 8 12 16 14-2 8-8 12-16 10Z"/><path d="M42 22c10-4 18 2 22 10s10 6 12 0" class="pw" stroke-width="3"/><path d="M36 24C28 20 22 16 18 14M36 22C34 14 30 10 26 7" class="ps" stroke-width="2.2"/>`],
  tree: [70, 120, `<path d="M35 118V14" class="pw" stroke-width="4.4"/>${branch.map((y, i) => `<path transform="translate(35 ${y}) scale(${n(1 - i * 0.13)})" d="${leaf}"/>`).join("")}<path d="M35 2c6 7 6 13 0 20-6-7-6-13 0-20Z"/>${branch.slice(0, 4).map((y, i) => `<path transform="translate(35 ${y}) scale(${n(1 - i * 0.13)})" d="M8-6 22-13M-8-6-22-13" class="ps" stroke-width="2.6"/>`).join("")}`],
  rosette: [100, 100, `<g transform="translate(50 50)"><path d="${petals(12, 13, 48)}"/><circle r="10"/><circle r="4.500" class="pc"/></g>`],
} as const satisfies Record<string, readonly [number, number, string]>;
export type Figure = keyof typeof FIGURES;

/** Every figure once per page; drawings refer to them by id. */
export const figureDefs = (Object.keys(FIGURES) as Figure[]).map((k) => `<symbol id="p-${k}" viewBox="0 0 ${FIGURES[k][0]} ${FIGURES[k][1]}">${FIGURES[k][2]}</symbol>`).join("");

/** A figure of the given width, centred on a point. */
const put = (id: Figure, x: number, y: number, w: number, rot = 0, flip = false) => {
  const h = (w * FIGURES[id][1]) / FIGURES[id][0];
  return `<use href="#p-${id}" x="${n(-w / 2)}" y="${n(-h / 2)}" width="${w}" height="${n(h)}" transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ""}${flip ? " scale(-1 1)" : ""}"/>`;
};

/** The round pattern in the middle of the cloth. Radius 342. */
export const medallion = `<path d="${petals(16, 22, 64)}${dotRing(32, 75, 2.6)}${teeth(40, 90, 104)}"/><circle r="17"/><circle r="10" class="pc"/><circle r="5"/><circle r="86" class="pw" stroke-width="2.4"/>${
  each(8, (a) => put("fish", ...polar(146, a), 84, a)).join("")}<path d="${dotRing(8, 150, 4, 22.5)}${dotRing(8, 135, 2.4, 22.5)}${dotRing(8, 165, 2.4, 22.5)}"/><circle r="186" class="pw" stroke-width="2.4"/><circle r="193" class="pw" stroke-width="5"/>${
  each(16, (a, i) => { const id = (["tree", "jug", "tree", "grapes"] as const)[i % 4]; return put(id, ...polar(246, a), id === "tree" ? 44 : id === "jug" ? 46 : 52, a); }).join("")
}<circle r="300" class="pw" stroke-width="5"/><circle r="308" class="pw" stroke-width="2"/><path d="${teeth(96, 312, 330, 0.38)}${dotRing(96, 338, 2.4, 1.875)}"/>`;

/** One repeat of the hem: 288 × 72. */
const saw = (y: number, tip: number, step: number, width: number) => Array.from({ length: width / step }, (_, i) => `M${i * step + 1.5} ${y}h${step - 3}L${i * step + step / 2} ${tip}Z`).join("");
export const HEM = { w: 288, h: 72 };
export const hem = `<path d="M0 1.500h288v2.500H0ZM0 68h288v2.500H0Z${saw(7, 15, 12, 288)}${saw(65, 57, 12, 288)}"/>${put("fish", 36, 36, 58)}${put("tree", 90, 36, 20)}${put("bird", 144, 35, 50)}${put("tree", 198, 36, 20)}${put("fish", 252, 36, 58, 0, true)}${put("rosette", 0, 36, 22)}${put("rosette", 288, 36, 22)}`;

/** Table tops seen from above, printed on a cloth-coloured base. */
export const tops = {
  round: `<path d="${teeth(30, 53, 45, 0.42)}${dotRing(20, 39, 1.5)}${petals(12, 9, 33)}"/><circle r="6.500"/><circle r="2.800" class="pc"/><circle r="56" class="pw" stroke-width="1.500"/>`,
  rect: `<g transform="translate(-60 -32)"><path d="${saw(6, 12, 10, 120)}${saw(58, 52, 10, 120)}"/></g>${put("rosette", 0, 0, 30)}${put("fish", -37, 0, 32)}${put("fish", 37, 0, 32, 0, true)}`,
  long: `<g transform="translate(-120 -24)"><path d="${saw(5, 11, 10, 240)}${saw(43, 37, 10, 240)}"/></g>${[-90, -30, 30, 90].map((x, i) => put("fish", x, 0, 34, 0, i > 1)).join("")}${[-60, 0, 60].map((x) => put("rosette", x, 0, 20)).join("")}`,
};

/** A printed border for a sheet of paper, as a border-image. Colours are baked in because CSS images don't inherit them. */
export function frame(ink: string) {
  const edge = `<path d="M0 3h96v2H0ZM0 41h96v1.500H0Z${saw(9, 22, 12, 96)}${dots(Array.from({ length: 8 }, (_, i) => [i * 12 + 6, 31]), 2)}"/>`;
  const corner = `<path d="M3 48V3H48V5H5V48ZM41 48V41H48V42.500H42.500V48Z"/><path transform="translate(24 24)" d="${petals(8, 3.5, 13, 0.34)}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192" fill="${ink}">${
    [0, 90, 180, 270].map((r) => `<g transform="rotate(${r} 96 96)">${corner}<g transform="translate(48 0)">${edge}</g></g>`).join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Text colour that stays readable on a given ink. */
export function onInk(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#171717" : "#ffffff";
}
