'use client';
import dynamic from 'next/dynamic';
import { Skeleton } from './ui';
import type { MapPoint } from './map-inner';

/** Leaflet touches `window` at import time, so load it client-side only. */
const MapInner = dynamic(() => import('./map-inner'), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full" />,
});

export function UsMap({ points }: { points: MapPoint[] }) {
  const max = points.reduce((m, p) => Math.max(m, p.amount), 0);
  return (
    <div className="p-3">
      <MapInner points={points} maxAmount={max} />
      <p className="mt-2 text-[10px] text-muted">
        Circle area is proportional to obligations. Basemap © OpenStreetMap contributors — free, no API key. Tiles require network access and will not render inside a sandboxed preview.
      </p>
    </div>
  );
}

export type { MapPoint };
