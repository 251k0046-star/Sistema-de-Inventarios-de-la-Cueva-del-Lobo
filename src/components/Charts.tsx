import { useState } from 'react';
import type { EnrichedProduct, OperationsResearchMetrics } from '../types/inventory';

interface AbcParetoChartProps {
  products: EnrichedProduct[];
  currency: string;
}

export function AbcParetoChart({ products, currency }: AbcParetoChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (products.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
        Agrega productos para visualizar la curva ABC de Pareto.
      </div>
    );
  }

  const topItems = products.slice(0, 12);
  const maxVal = Math.max(...topItems.map((p) => p.or.annualConsumptionValue), 1);
  const w = 640;
  const h = 250;
  const padL = 52;
  const padR = 44;
  const padT = 18;
  const padB = 46;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const slotW = plotW / topItems.length;
  const barW = Math.min(34, Math.max(12, slotW * 0.62));

  const linePoints = topItems
    .map((item, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const cy = padT + plotH - (Math.min(100, item.cumulativeValuePct) / 100) * plotH;
      return `${cx.toFixed(1)},${cy.toFixed(1)}`;
    })
    .join(' ');

  const y80 = padT + plotH * 0.2;
  const y95 = padT + plotH * 0.05;
  const hovered = hoveredIdx !== null ? topItems[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-teal-700 inline-block" />
            Clase A (0–80%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-amber-600 inline-block" />
            Clase B (80–95%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" />
            Clase C (95–100%)
          </span>
        </div>
        <span className="font-mono tabular-nums text-slate-700">
          {hovered
            ? `${hovered.sku} · Consumo anual: ${currency}${hovered.or.annualConsumptionValue.toLocaleString('es-MX', { maximumFractionDigits: 0 })} · Acum: ${hovered.cumulativeValuePct.toFixed(1)}%`
            : 'Pasa el cursor sobre cada barra para inspeccionar'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Diagrama de Pareto ABC de consumo anual"
      >
        {[0, 25, 50, 75, 100].map((pct) => {
          const y = padT + plotH - (pct / 100) * plotH;
          return (
            <g key={pct}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text
                x={w - padR + 6}
                y={y + 3}
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {pct}%
              </text>
            </g>
          );
        })}

        <line x1={padL} y1={y80} x2={w - padR} y2={y80} stroke="#0f766e" strokeDasharray="4 4" strokeWidth="1" />
        <line x1={padL} y1={y95} x2={w - padR} y2={y95} stroke="#d97706" strokeDasharray="4 4" strokeWidth="1" />

        {topItems.map((item, idx) => {
          const barH = (item.or.annualConsumptionValue / maxVal) * plotH;
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const y = padT + plotH - barH;
          const fill =
            item.abcClass === 'A'
              ? '#0f766e'
              : item.abcClass === 'B'
                ? '#d97706'
                : '#94a3b8';

          return (
            <g
              key={item.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, barH)}
                rx={2}
                fill={fill}
                opacity={hoveredIdx === null || hoveredIdx === idx ? 0.92 : 0.45}
              />
              <text
                x={padL + idx * slotW + slotW / 2}
                y={h - 24}
                textAnchor="middle"
                className="fill-slate-600 text-[9px] font-mono"
              >
                {item.sku.replace('CL-', '')}
              </text>
              <text
                x={padL + idx * slotW + slotW / 2}
                y={h - 11}
                textAnchor="middle"
                className="fill-slate-400 text-[9px] font-semibold"
              >
                {item.abcClass}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#0f172a"
          strokeWidth="2"
          points={linePoints}
        />

        {topItems.map((item, idx) => {
          const cx = padL + idx * slotW + slotW / 2;
          const cy = padT + plotH - (Math.min(100, item.cumulativeValuePct) / 100) * plotH;
          return (
            <circle
              key={`pt-${item.id}`}
              cx={cx}
              cy={cy}
              r={hoveredIdx === idx ? 4.5 : 3}
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          );
        })}

        <text x={4} y={padT + 8} className="fill-slate-500 text-[10px] font-mono">
          {currency}{(maxVal / 1000).toFixed(0)}k
        </text>
        <text x={4} y={padT + plotH} className="fill-slate-500 text-[10px] font-mono">
          {currency}0
        </text>
      </svg>
    </div>
  );
}

interface EoqCostCurveChartProps {
  D: number;
  S: number;
  H: number;
  metrics: OperationsResearchMetrics;
  currency: string;
}

export function EoqCostCurveChart({ D, S, H, metrics, currency }: EoqCostCurveChartProps) {
  const qStar = Math.max(1, metrics.eoqExact);
  const qMin = Math.max(1, qStar * 0.25);
  const qMax = qStar * 2.2;
  const steps = 40;

  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const q = qMin + ((qMax - qMin) * i) / steps;
    const ord = (D / q) * S;
    const hold = (q / 2) * H;
    const total = ord + hold;
    return { q, ord, hold, total };
  });

  const maxCost = Math.max(...points.map((p) => Math.max(p.total, p.ord, p.hold)), 1);
  const w = 560;
  const h = 230;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (q: number) => padL + ((q - qMin) / (qMax - qMin)) * plotW;
  const toY = (c: number) => padT + plotH - (Math.min(maxCost, c) / maxCost) * plotH;

  const totalPath = points.map((p) => `${toX(p.q).toFixed(1)},${toY(p.total).toFixed(1)}`).join(' ');
  const ordPath = points.map((p) => `${toX(p.q).toFixed(1)},${toY(p.ord).toFixed(1)}`).join(' ');
  const holdPath = points.map((p) => `${toX(p.q).toFixed(1)},${toY(p.hold).toFixed(1)}`).join(' ');

  const optX = toX(qStar);
  const optTotalY = toY((D / qStar) * S + (qStar / 2) * H);
  const optInterY = toY((qStar / 2) * H);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-slate-900 inline-block" />
          Costo Total Anual CT(Q)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-teal-700 inline-block" />
          Costo de Mantener (Q/2·H)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-amber-600 inline-block" />
          Costo de Ordenar (D/Q·S)
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label="Curvas de costo EOQ de Wilson">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * (1 - f);
          const val = maxCost * f;
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[10px] font-mono tabular-nums">
                {currency}{val.toFixed(0)}
              </text>
            </g>
          );
        })}

        <polyline fill="none" stroke="#d97706" strokeWidth="1.75" points={ordPath} />
        <polyline fill="none" stroke="#0f766e" strokeWidth="1.75" points={holdPath} />
        <polyline fill="none" stroke="#0f172a" strokeWidth="2.25" points={totalPath} />

        <line x1={optX} y1={padT} x2={optX} y2={padT + plotH} stroke="#0f766e" strokeDasharray="4 4" strokeWidth="1.25" />
        <circle cx={optX} cy={optTotalY} r={4} fill="#0f172a" stroke="#fff" strokeWidth="1.5" />
        <circle cx={optX} cy={optInterY} r={4} fill="#0f766e" stroke="#fff" strokeWidth="1.5" />

        <text x={optX} y={h - 10} textAnchor="middle" className="fill-teal-800 text-[10px] font-mono font-semibold">
          Q* = {qStar.toFixed(1)} u
        </text>
        <text x={padL} y={h - 10} textAnchor="start" className="fill-slate-400 text-[10px] font-mono">
          {qMin.toFixed(0)} u
        </text>
        <text x={w - padR} y={h - 10} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
          {qMax.toFixed(0)} u
        </text>
      </svg>
    </div>
  );
}

interface SawtoothChartProps {
  metrics: OperationsResearchMetrics;
  currentStock: number;
  leadTimeDays: number;
}

export function SawtoothInventoryChart({
  metrics,
  currentStock,
  leadTimeDays,
}: SawtoothChartProps) {
  const q = Math.max(1, metrics.eoqUnits);
  const ss = Math.max(0, metrics.safetyStock);
  const rop = Math.max(ss, metrics.reorderPoint);
  const maxStock = Math.max(q + ss, currentStock, rop * 1.15, 10);
  const cycle = Math.max(1, metrics.cycleDays);

  const w = 560;
  const h = 230;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const totalDays = cycle * 2.4;
  const toX = (day: number) => padL + (day / totalDays) * plotW;
  const toY = (units: number) => padT + plotH - (Math.min(maxStock, Math.max(0, units)) / maxStock) * plotH;

  const peak = q + ss;
  const points = [
    `${toX(0).toFixed(1)},${toY(peak).toFixed(1)}`,
    `${toX(cycle).toFixed(1)},${toY(ss).toFixed(1)}`,
    `${toX(cycle).toFixed(1)},${toY(peak).toFixed(1)}`,
    `${toX(cycle * 2).toFixed(1)},${toY(ss).toFixed(1)}`,
    `${toX(cycle * 2).toFixed(1)},${toY(peak).toFixed(1)}`,
    `${toX(totalDays).toFixed(1)},${toY(peak - (totalDays - cycle * 2) * metrics.dailyDemand).toFixed(1)}`,
  ].join(' ');

  const ySS = toY(ss);
  const yROP = toY(rop);
  const yCurrent = toY(currentStock);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-slate-900 inline-block" />
          Nivel de inventario Q*
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-amber-600 inline-block" />
          Punto de Reorden (ROP)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 bg-teal-50 border border-teal-600 inline-block" />
          Stock de Seguridad (SS)
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label="Gráfico diente de sierra del inventario">
        <rect
          x={padL}
          y={ySS}
          width={plotW}
          height={Math.max(0, padT + plotH - ySS)}
          fill="#f0fdfa"
        />

        {[0, 0.5, 1].map((f) => {
          const y = padT + plotH * (1 - f);
          const val = maxStock * f;
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[10px] font-mono tabular-nums">
                {val.toFixed(0)}
              </text>
            </g>
          );
        })}

        <line x1={padL} y1={ySS} x2={w - padR} y2={ySS} stroke="#0f766e" strokeWidth="1.25" strokeDasharray="3 3" />
        <line x1={padL} y1={yROP} x2={w - padR} y2={yROP} stroke="#d97706" strokeWidth="1.5" strokeDasharray="5 3" />
        <line x1={padL} y1={yCurrent} x2={w - padR} y2={yCurrent} stroke="#2563eb" strokeWidth="1.25" />

        <polyline fill="none" stroke="#0f172a" strokeWidth="2" points={points} />

        <text x={w - padR - 4} y={yROP - 4} textAnchor="end" className="fill-amber-700 text-[10px] font-mono font-semibold">
          ROP: {rop.toFixed(1)} u (L={leadTimeDays}d)
        </text>
        <text x={w - padR - 4} y={Math.min(padT + plotH - 4, ySS - 4)} textAnchor="end" className="fill-teal-800 text-[10px] font-mono">
          SS: {ss.toFixed(1)} u
        </text>
        <text x={padL + 6} y={Math.max(padT + 10, yCurrent - 4)} className="fill-blue-700 text-[10px] font-mono font-semibold">
          Stock actual: {currentStock} u
        </text>

        <text x={toX(cycle / 2)} y={h - 10} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
          Ciclo T* = {cycle.toFixed(1)} días
        </text>
        <text x={toX(cycle * 1.5)} y={h - 10} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
          Ciclo 2
        </text>
      </svg>
    </div>
  );
}
