'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { rupiah } from '@/lib/finance/format';

export interface ChartSeries { name: string; values: number[] }
interface Props { title: string; labels: string[]; series: ChartSeries[]; note?: string; unit?: string; period?: string }

const COLORS = ['var(--rd-chart-1)', 'var(--rd-chart-2)'];
const HEIGHT = 240;
const PAD = { top: 12, right: 16, bottom: 28, left: 56 };
const short = (value: number) => (value >= 1e9 ? `${value / 1e9} M` : value >= 1e6 ? `${value / 1e6} jt` : value >= 1e3 ? `${value / 1e3} rb` : String(value)).replace('.', ',');

/** Four even steps ending on a round number at or above the maximum. */
function axisMax(max: number, whole: boolean): number {
  if (max <= (whole ? 4 : 0)) return 4;
  const unit = 10 ** Math.floor(Math.log10(max / 4));
  return (whole ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((step) => step * unit * 4).find((top) => top >= max)!;
}

/** Up to two series on one axis: rupiah, or whole numbers of `unit`. */
export function LineChart({ title, labels, series, note, unit, period = 'Bulan' }: Props) {
  const show = (value: number) => (unit ? `${value.toLocaleString('id-ID')} ${unit}` : rupiah(value));
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, entry!.contentRect.width)));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const top = axisMax(Math.max(0, ...series.flatMap((line) => line.values)), !!unit);
  const x = (index: number) => PAD.left + (labels.length > 1 ? (index * (width - PAD.left - PAD.right)) / (labels.length - 1) : 0);
  const y = (value: number) => PAD.top + (1 - value / top) * (HEIGHT - PAD.top - PAD.bottom);
  const every = Math.ceil(labels.length / Math.max(2, Math.floor((width - PAD.left) / 64)));
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const position = event.clientX - event.currentTarget.getBoundingClientRect().left;
    setActive(Math.min(labels.length - 1, Math.max(0, Math.round(((position - PAD.left) / (width - PAD.left - PAD.right)) * (labels.length - 1)))));
  };
  const key = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (event.key === 'Escape') setActive(null);
    if (!step) return;
    event.preventDefault();
    setActive(Math.min(labels.length - 1, Math.max(0, (active ?? (step > 0 ? -1 : labels.length)) + step)));
  };

  return (
    <figure className="rounded-lg border border-border bg-surface p-4 sm:p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="font-semibold text-foreground">{title}</h2>
        {series.length > 1 && <ul className="flex flex-wrap gap-4 text-sm text-muted-foreground">{series.map((line, index) => <li key={line.name} className="flex items-center gap-2"><span className="h-0.5 w-4 rounded" style={{ background: COLORS[index] }} aria-hidden="true" />{line.name}</li>)}</ul>}
      </figcaption>
      <div ref={box} className="relative mt-4 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" tabIndex={0} role="group" aria-label={`${title}. Pakai panah kiri dan kanan untuk membaca tiap ${period.toLowerCase()}.`}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)} onKeyDown={key}>
        <svg width={width} height={HEIGHT} className="block max-w-full" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((step) => (
            <g key={step}><line x1={PAD.left} x2={width - PAD.right} y1={y((top * step) / 4)} y2={y((top * step) / 4)} stroke="var(--rd-border)" />
              <text x={PAD.left - 10} y={y((top * step) / 4) + 4} textAnchor="end" fontSize="12" fill="var(--rd-muted-foreground)">{top === 4 && step > 0 && !unit ? '' : short((top * step) / 4)}</text></g>
          ))}
          {labels.map((label, index) => (labels.length - 1 - index) % every === 0 && <text key={label} x={x(index)} y={HEIGHT - 8} textAnchor={index === labels.length - 1 ? 'end' : 'middle'} fontSize="12" fill="var(--rd-muted-foreground)">{label}</text>)}
          {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--rd-muted-foreground)" />}
          {series.map((line, index) => (
            <g key={line.name}>
              <polyline points={line.values.map((value, point) => `${x(point)},${y(value)}`).join(' ')} fill="none" stroke={COLORS[index]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {line.values.map((value, point) => (point === active || (active === null && point === line.values.length - 1)) && <circle key={point} cx={x(point)} cy={y(value)} r="5" fill={COLORS[index]} stroke="var(--rd-surface)" strokeWidth="2" />)}
            </g>
          ))}
        </svg>
        {active !== null && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-md border border-border bg-surface-overlay px-3 py-2 text-sm shadow-md" style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}>
            <p className="text-muted-foreground">{labels[active]}</p>
            {series.map((line, index) => <p key={line.name} className="flex items-center gap-2 text-foreground"><span className="h-0.5 w-3 rounded" style={{ background: COLORS[index] }} aria-hidden="true" /><strong className="tabular-nums">{show(line.values[active] ?? 0)}</strong>{series.length > 1 && line.name}</p>)}
          </div>
        )}
      </div>
      {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
      <details className="mt-3 text-sm"><summary className="w-fit text-muted-foreground hover:text-foreground">Lihat angkanya</summary>
        <div className="overflow-x-auto"><table className="mt-2 w-full max-w-xl tabular-nums"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-1.5 pr-4 font-medium">{period}</th>{series.map((line) => <th key={line.name} className="py-1.5 pr-4 text-right font-medium">{line.name}</th>)}</tr></thead>
          <tbody>{labels.map((label, index) => <tr key={label} className="border-b border-border/60 text-foreground"><td className="py-1.5 pr-4">{label}</td>{series.map((line) => <td key={line.name} className="whitespace-nowrap py-1.5 pr-4 text-right">{show(line.values[index] ?? 0)}</td>)}</tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}
