'use client';
import * as React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { STATE_BY_CODE } from '@/lib/geo';
import { money, num } from '@/lib/format';

export interface MapPoint {
  code: string;
  name: string;
  amount: number;
  contracts?: number | null;
  topVendor?: string | null;
  note?: string | null;
}

export default function MapInner({ points, maxAmount }: { points: MapPoint[]; maxAmount: number }) {
  const radius = (amount: number) => {
    if (maxAmount <= 0 || amount <= 0) return 4;
    // sqrt scale keeps area proportional to value instead of exaggerating it
    return 5 + Math.sqrt(amount / maxAmount) * 24;
  };

  return (
    <MapContainer
      center={[38.6, -96.5]}
      zoom={4}
      minZoom={3}
      maxZoom={8}
      scrollWheelZoom={false}
      style={{ height: 420, width: '100%', borderRadius: 10 }}
      worldCopyJump
    >
      {/*
        OpenStreetMap's standard tiles are free and need no API key. CARTO's
        dark basemap was used here before, but it now answers HTTP 200 with a
        tile that just reads "API KEY REQUIRED" — a 200 that is not a working
        tile. The dark styling is applied in CSS instead (see .leaflet-tile in
        globals.css), which keeps the whole app key-free.
      */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {points.map((p) => {
        const geo = STATE_BY_CODE[p.code];
        if (!geo) return null;
        return (
          <CircleMarker
            key={p.code}
            center={[geo.lat, geo.lon]}
            radius={radius(p.amount)}
            pathOptions={{ color: '#38bdf8', weight: 1.5, fillColor: '#22d3ee', fillOpacity: 0.42 }}
          >
            <Popup>
              <div style={{ minWidth: 170 }}>
                <strong>{geo.name}</strong>
                <div style={{ marginTop: 4 }}>Obligations: <strong>{money(p.amount)}</strong></div>
                {p.contracts != null ? <div>Records: {num(p.contracts)}</div> : null}
                {p.topVendor ? <div style={{ marginTop: 4 }}>Top vendor: {p.topVendor}</div> : null}
                {p.note ? <div style={{ marginTop: 4, opacity: 0.75 }}>{p.note}</div> : null}
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
