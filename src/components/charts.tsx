'use client';
import * as React from 'react';
import {
  ResponsiveContainer, ComposedChart, Area, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, PieChart, Pie, Cell, Treemap,
} from 'recharts';
import { money, num, pct } from '@/lib/format';
import type { NamedAmount, TrendPoint } from '@/lib/types';
import { EmptyState } from './ui';

export const PALETTE = ['#38bdf8', '#22d3ee', '#818cf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#2dd4bf', '#fb923c', '#94a3b8'];

const axis = { stroke: 'rgb(var(--muted))', fontSize: 10, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />;

interface TipPayload { name?: string; value?: number | string; color?: string; payload?: Record<string, unknown> }

function Tip({ active, payload, label, valueFormat = money }: { active?: boolean; payload?: TipPayload[]; label?: string; valueFormat?: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-2.5 py-2 shadow-panel">
      {label ? <p className="mb-1 text-[11px] font-semibold text-fg">{label}</p> : null}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-1.5 text-[11px] text-muted">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
          <span>{p.name}</span>
          <span className="tabular ml-auto font-semibold text-fg">{typeof p.value === 'number' ? valueFormat(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

const shortMoney = (v: number) => money(v).replace('$', '');

export function TrendChart({ data, showState }: { data: TrendPoint[]; showState: boolean }) {
  if (!data.length) return <EmptyState title="No spending recorded" hint="No obligations match these filters in the selected period." />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 10, right: 8, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="fedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey="period" {...axis} />
        <YAxis {...axis} tickFormatter={shortMoney} width={52} />
        <Tooltip content={<Tip />} cursor={{ stroke: 'rgb(var(--accent))', strokeOpacity: 0.25 }} />
        <Legend wrapperStyle={{ fontSize: 10, color: 'rgb(var(--muted))' }} />
        <Area type="monotone" dataKey="federal" name="Federal obligations" stroke="#38bdf8" strokeWidth={2} fill="url(#fedFill)" connectNulls />
        {showState ? <Line type="monotone" dataKey="state" name="State (integrated portals)" stroke="#fbbf24" strokeWidth={2} dot={{ r: 2.5 }} connectNulls /> : null}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function HorizontalBars({ data, height = 300, valueKey = 'amount', nameKey = 'name', color = '#38bdf8' }: { data: NamedAmount[]; height?: number; valueKey?: string; nameKey?: string; color?: string }) {
  if (!data.length) return <EmptyState title="No results" hint="Nothing matched the current filters." />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
        {grid}
        <XAxis type="number" {...axis} tickFormatter={shortMoney} />
        <YAxis type="category" dataKey={nameKey} {...axis} width={150} tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)} />
        <Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--accent) / 0.06)' }} />
        <Bar dataKey={valueKey} name="Obligations" fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VerticalBars({ data, height = 260, color = '#22d3ee' }: { data: { name: string; amount: number }[]; height?: number; color?: string }) {
  if (!data.length) return <EmptyState title="No results" />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
        {grid}
        <XAxis dataKey="name" {...axis} interval={0} angle={-25} textAnchor="end" height={60} tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)} />
        <YAxis {...axis} tickFormatter={shortMoney} width={52} />
        <Tooltip content={<Tip />} cursor={{ fill: 'rgb(var(--accent) / 0.06)' }} />
        <Bar dataKey="amount" name="Obligations" fill={color} radius={[4, 4, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ShareDonut({ data, total }: { data: NamedAmount[]; total: number }) {
  const top = data.slice(0, 9);
  const rest = Math.max(total - top.reduce((s, d) => s + d.amount, 0), 0);
  const slices = rest > 0 ? [...top, { name: 'All other vendors in slice', amount: rest }] : top;
  if (!slices.length) return <EmptyState title="No vendor data" />;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={slices} dataKey="amount" nameKey="name" innerRadius="52%" outerRadius="80%" paddingAngle={1.5} stroke="rgb(var(--surface))" strokeWidth={2}>
          {slices.map((s, i) => (
            <Cell key={i} fill={s.name.startsWith('All other') ? 'rgb(var(--line))' : PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip content={<Tip />} />
        <Legend
          wrapperStyle={{ fontSize: 10, color: 'rgb(var(--muted))' }}
          formatter={(v: string) => (v.length > 26 ? `${v.slice(0, 25)}…` : v)}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

interface TreeNode { name: string; size: number; index?: number }
function TreemapCell(props: unknown) {
  const p = props as { x: number; y: number; width: number; height: number; name?: string; index?: number; size?: number };
  const { x, y, width, height, name = '', index = 0 } = p;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={PALETTE[index % PALETTE.length]} fillOpacity={0.85} stroke="rgb(var(--surface))" strokeWidth={2} rx={3} />
      {width > 68 && height > 26 ? (
        <text x={x + 6} y={y + 16} fill="#071018" fontSize={10} fontWeight={600}>
          {name.length > Math.floor(width / 6) ? `${name.slice(0, Math.floor(width / 6))}…` : name}
        </text>
      ) : null}
    </g>
  );
}

export function ShareTreemap({ data }: { data: NamedAmount[] }) {
  const nodes: TreeNode[] = data.slice(0, 20).map((d, i) => ({ name: d.name, size: Math.max(d.amount, 1), index: i }));
  if (!nodes.length) return <EmptyState title="No vendor data" />;
  return (
    <ResponsiveContainer width="100%" height={300}>
      <Treemap data={nodes} dataKey="size" aspectRatio={4 / 3} content={<TreemapCell />} isAnimationActive={false}>
        <Tooltip content={<Tip />} />
      </Treemap>
    </ResponsiveContainer>
  );
}

export function SetAsideChart({ setAside, other }: { setAside: number; other: number }) {
  const data = [
    { name: 'Small-business set-aside', amount: setAside },
    { name: 'Not set aside / unreported', amount: other },
  ];
  if (setAside + other <= 0) return <EmptyState title="No obligations to split" />;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={data} dataKey="amount" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="rgb(var(--surface))" strokeWidth={2}>
          <Cell fill="#34d399" />
          <Cell fill="rgb(var(--line))" />
        </Pie>
        <Tooltip content={<Tip />} />
        <Legend wrapperStyle={{ fontSize: 10, color: 'rgb(var(--muted))' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function GroupedCompare({ data }: { data: { code: string; obligations: number; awards: number; avgAward: number | null; vendors: number }[] }) {
  if (!data.length) return <EmptyState title="Select NAICS codes to compare" />;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
        {grid}
        <XAxis dataKey="code" {...axis} />
        <YAxis yAxisId="left" {...axis} tickFormatter={shortMoney} width={52} />
        <YAxis yAxisId="right" orientation="right" {...axis} tickFormatter={(v: number) => num(v)} width={44} />
        <Tooltip content={<Tip valueFormat={(v) => (v > 10000 ? money(v) : num(v))} />} cursor={{ fill: 'rgb(var(--accent) / 0.06)' }} />
        <Legend wrapperStyle={{ fontSize: 10, color: 'rgb(var(--muted))' }} />
        <Bar yAxisId="left" dataKey="obligations" name="Obligations" fill="#38bdf8" radius={[4, 4, 0, 0]} maxBarSize={36} />
        <Bar yAxisId="right" dataKey="awards" name="Award count" fill="#818cf8" radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MiniTrend({ data, color = '#38bdf8' }: { data: { period: string; amount: number }[]; color?: string }) {
  if (!data.length) return <p className="py-6 text-center text-[11px] text-muted">No trend data</p>;
  return (
    <ResponsiveContainer width="100%" height={70}>
      <ComposedChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
        <Tooltip content={<Tip />} />
        <Area type="monotone" dataKey="amount" name="Obligations" stroke={color} strokeWidth={1.8} fill={color} fillOpacity={0.14} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export { pct };
