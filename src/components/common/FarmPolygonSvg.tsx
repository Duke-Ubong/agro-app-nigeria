import React, { useMemo } from 'react';
import { Farm } from '../../types';

interface FarmPolygonSvgProps {
  farm: Farm;
  compact?: boolean;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const FarmPolygonSvg: React.FC<FarmPolygonSvgProps> = ({ farm, compact = false }) => {
  const { points, vertexCoords, strokeColor, fillColor, badgeText, statusLabel } = useMemo(() => {
    const seedInput = `${farm.id}-${farm.farmCode}-${farm.coordinatesLabel || farm.lga}`;
    const baseHash = hashSeed(seedInput);
    const vertexCount = 5 + (baseHash % 3); // 5 to 7 vertices
    const cx = 120;
    const cy = 62;
    const rx = 68;
    const ry = 38;

    const coords: { x: number; y: number }[] = [];
    for (let i = 0; i < vertexCount; i += 1) {
      const angle = (Math.PI * 2 * i) / vertexCount - Math.PI / 2;
      const jitterHash = hashSeed(`${seedInput}-v${i}`);
      const rScale = 0.68 + ((jitterHash % 36) / 100);
      const x = Number((cx + Math.cos(angle) * rx * rScale).toFixed(1));
      const y = Number((cy + Math.sin(angle) * ry * rScale).toFixed(1));
      coords.push({ x, y });
    }

    const ptsString = coords.map((p) => `${p.x},${p.y}`).join(' ');

    const palette =
      farm.verificationStatus === 'Verified'
        ? {
            strokeColor: '#10B981',
            fillColor: 'rgba(16, 185, 129, 0.22)',
            badgeText: 'text-[#10B981]',
            statusLabel: 'NASRDA BOUNDARY LOCKED',
          }
        : farm.verificationStatus === 'Provisional'
        ? {
            strokeColor: '#F59E0B',
            fillColor: 'rgba(245, 158, 11, 0.22)',
            badgeText: 'text-[#F59E0B]',
            statusLabel: 'BOUNDARY WALK PENDING',
          }
        : {
            strokeColor: '#EF4444',
            fillColor: 'rgba(239, 68, 68, 0.20)',
            badgeText: 'text-[#EF4444]',
            statusLabel: 'SURVEY REQUIRED',
          };

    return {
      points: ptsString,
      vertexCoords: coords,
      ...palette,
    };
  }, [farm.id, farm.farmCode, farm.coordinatesLabel, farm.lga, farm.verificationStatus]);

  return (
    <div className="rounded-xl bg-[#04120D] border border-[#1B3A2C] p-3 text-white space-y-2">
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
        <span className={`font-bold ${badgeText}`}>{statusLabel}</span>
        <span className="text-[#9BB2A5] tabular-nums">
          {vertexCoords.length} Vertices · {farm.sizeHectares.toFixed(1)} Ha
        </span>
      </div>

      <div className="relative rounded-lg overflow-hidden bg-[#061811] border border-white/10">
        <svg
          viewBox="0 0 240 124"
          className={`w-full ${compact ? 'h-24' : 'h-32'} block`}
          role="img"
          aria-label={`Geospatial boundary polygon for ${farm.name}`}
        >
          {/* Survey coordinate grid */}
          <g stroke="rgba(155, 178, 165, 0.14)" strokeWidth="0.6">
            <line x1="0" y1="31" x2="240" y2="31" />
            <line x1="0" y1="62" x2="240" y2="62" />
            <line x1="0" y1="93" x2="240" y2="93" />
            <line x1="60" y1="0" x2="60" y2="124" />
            <line x1="120" y1="0" x2="120" y2="124" />
            <line x1="180" y1="0" x2="180" y2="124" />
          </g>

          {/* Parcel polygon */}
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Centroid crosshair */}
          <g stroke="rgba(255,255,255,0.45)" strokeWidth="0.8">
            <line x1="115" y1="62" x2="125" y2="62" />
            <line x1="120" y1="57" x2="120" y2="67" />
          </g>

          {/* Boundary vertex markers */}
          {vertexCoords.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r="3" fill="#04120D" stroke={strokeColor} strokeWidth="1.5" />
            </g>
          ))}

          {/* North orientation arrow */}
          <g transform="translate(216, 18)" className="font-mono">
            <circle cx="0" cy="0" r="9" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" />
            <text x="0" y="3" textAnchor="middle" fill="#9BB2A5" fontSize="8" fontWeight="bold">
              N
            </text>
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#9BB2A5] tabular-nums">
        <span>Centroid: {farm.coordinatesLabel || `${farm.lga}, ${farm.state}`}</span>
        <span>Tolerance: {farm.verificationStatus === 'Verified' ? '< 1.2m' : 'Pending Audit'}</span>
      </div>
    </div>
  );
};
