import { useId, type CSSProperties, type ReactNode } from "react";
import { figureDefs, FIGURES, frame, HEM, hem, medallion, tops, type Figure } from "@/lib/print";

/** React rewrites raw markup whenever this object is new, which would pull a drawing out from under a guest being dragged onto it. */
const made = new Map<string, { dangerouslySetInnerHTML: { __html: string } }>();
const html = (s: string) => made.get(s) ?? made.set(s, { dangerouslySetInnerHTML: { __html: s } }).get(s)!;

/** Figures shared by every drawing on the page. Rendered once, in the root layout. */
export function PrintDefs() {
  return <svg aria-hidden width="0" height="0" className="absolute"><defs {...html(figureDefs)} /></svg>;
}

export function Motif({ id, className = "" }: { id: Figure; className?: string }) {
  return <svg aria-hidden className={`print ${className}`} viewBox={`0 0 ${FIGURES[id][0]} ${FIGURES[id][1]}`}><use href={`#p-${id}`} /></svg>;
}

export function Medallion({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <svg aria-hidden className={`print ${className}`} style={style} viewBox="-344 -344 688 688" {...html(medallion)} />;
}

/** A strip of the printed border, centred so both ends are cut the same way. */
export function Hem({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden className={`print block h-[72px] w-full ${className}`}>
      <defs><pattern id={id} width={HEM.w} height={HEM.h} patternUnits="userSpaceOnUse" {...html(hem)} /></defs>
      <svg x="50%" className="overflow-visible"><rect x={-HEM.w * 9.5} width={HEM.w * 19} height={HEM.h} fill={`url(#${id})`} transform={`translate(${HEM.w / 2} 0)`} /></svg>
    </svg>
  );
}

/** Blue cloth with its weave and ironed folds. */
export function Cloth({ children, className = "", style }: { children?: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`cloth ${className}`} style={style}>{children}</div>;
}

/** A sheet with a printed border. `ink` is the colour of the print, `width` the thickness of the border. */
export function Paper({ ink = "#1d3f8f", width = 32, children, className = "", style }: { ink?: string; width?: number; children?: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={className} style={{ borderStyle: "solid", borderColor: "transparent", borderWidth: width, borderImage: `${frame(ink)} 48 / ${width}px round`, ...style }}>{children}</div>;
}

export type Seat = { state: "yes" | "wait" | "free" | "over"; name?: string };
type Shape = "round" | "rect" | "long";
const SIZE: Record<Shape, [number, number]> = { round: [160, 160], rect: [168, 112], long: [288, 96] };

/** Where the chairs go: [x, y, turn]. */
function chairs(shape: Shape, count: number): [number, number, number][] {
  if (shape === "round") return Array.from({ length: count }, (_, i) => { const a = (i * 360) / count, r = (a * Math.PI) / 180; return [70 * Math.sin(r), -70 * Math.cos(r), a]; });
  const [w, h] = shape === "rect" ? [120, 64] : [240, 48];
  const ends = count >= 6 ? 2 : 0, top = Math.ceil((count - ends) / 2), bottom = count - ends - top;
  const row = (k: number, y: number, turn: number): [number, number, number][] => Array.from({ length: k }, (_, i) => [((i + 0.5) / k - 0.5) * (w - 8), y, turn]);
  return [...row(top, -h / 2 - 9, 0), ...(ends ? [[w / 2 + 9, 0, 90] as [number, number, number]] : []), ...row(bottom, h / 2 + 9, 180).reverse(), ...(ends ? [[-w / 2 - 9, 0, 270] as [number, number, number]] : [])];
}

/** A dressed table seen from above. Chairs fill as guests confirm. */
export function TableTop({ shape, seats, className = "", label }: { shape: string; seats: Seat[]; className?: string; label?: string }) {
  const s: Shape = shape === "rect" || shape === "long" ? shape : "round";
  const [w, h] = SIZE[s];
  const spots = chairs(s, Math.max(1, seats.length));
  const chair = Math.min(15, s === "round" ? (420 / Math.max(1, seats.length)) * 0.78 : ((s === "rect" ? 112 : 232) / Math.max(1, Math.ceil(seats.length / 2))) * 0.78);
  return (
    <svg role="img" aria-label={label} className={`tabletop ${className}`} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}>
      {seats.map((x, i) => (
        <rect key={i} className={`seat seat-${x.state}`} x={-chair / 2} y={-4.5} width={chair} height={9} rx={Math.min(4, chair / 2)} transform={`translate(${Math.round(spots[i][0] * 10) / 10} ${Math.round(spots[i][1] * 10) / 10}) rotate(${Math.round(spots[i][2] * 10) / 10})`}>
          {x.name && <title>{x.name}</title>}
        </rect>
      ))}
      {s === "round" ? <circle r="60" className="top" /> : s === "rect" ? <rect x="-60" y="-32" width="120" height="64" rx="4" className="top" /> : <rect x="-120" y="-24" width="240" height="48" rx="4" className="top" />}
      <g className="print" {...html(tops[s])} />
    </svg>
  );
}

/** The couple's wordmark, with the rosette from the cloth. */
export function Mark({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`flex min-w-0 items-center gap-2.5 font-serif text-lg ${className}`}><Motif id="rosette" className="size-6 shrink-0" /><span className="truncate">{children}</span></span>;
}
