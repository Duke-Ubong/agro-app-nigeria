import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { AgrowTelemetryEvent, Farm } from '../../types';
import { formatCoordinatePair, parseCoordinatePair } from '../../utils/geo';

export interface GeoPinItem {
  id: string;
  kind: 'live_telemetry' | 'farm_parcel';
  title: string;
  farmerName: string;
  farmCode?: string;
  farmerId?: string;
  farmId?: string;
  state: string;
  lga?: string;
  lat: number;
  lng: number;
  coordinatesLabel: string;
  accuracyMeters?: number;
  capturedAt?: string;
  timestampLabel?: string;
  sizeHectares?: number;
  irrigationType?: string;
  verificationStatus?: Farm['verificationStatus'] | 'Live Stream';
  sourceLabel: string;
}

interface GoogleFarmLocationMapProps {
  farms: Array<Farm & { ownerName: string; ownerCode?: string }>;
  telemetryEvents: AgrowTelemetryEvent[];
  focusedTarget?: { id: string; lat: number; lng: number; zoom?: number } | null;
  onApproveBoundary?: (farmerId: string, farmId: string) => void;
}

const DEFAULT_NIGERIA_CENTER = { lat: 9.082, lng: 8.6753 };
const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface AdvancedMarkerItemProps {
  pin: GeoPinItem;
  isSelected: boolean;
  onSelect: (pin: GeoPinItem, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}

const AdvancedMarkerItem: React.FC<AdvancedMarkerItemProps> = ({ pin, isSelected, onSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const colors =
    pin.kind === 'live_telemetry'
      ? { background: '#10B981', borderColor: '#022C22', glyphColor: '#022C22', glyph: '●' }
      : pin.verificationStatus === 'Verified'
      ? { background: '#059669', borderColor: '#064E3B', glyphColor: '#FFFFFF', glyph: '✓' }
      : { background: '#D97706', borderColor: '#78350F', glyphColor: '#FFFFFF', glyph: '!' };

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: pin.lat, lng: pin.lng }}
      title={`${pin.title} (${pin.coordinatesLabel})`}
      zIndex={isSelected ? 1000 : pin.kind === 'live_telemetry' ? 500 : 100}
      onClick={() => onSelect(pin, marker)}
    >
      <Pin
        background={colors.background}
        borderColor={colors.borderColor}
        glyphColor={colors.glyphColor}
        scale={isSelected ? 1.25 : pin.kind === 'live_telemetry' ? 1.15 : 0.95}
      >
        <span className="font-mono text-[10px] font-bold">{colors.glyph}</span>
      </Pin>
    </AdvancedMarker>
  );
};

interface MapCameraControllerProps {
  targetLat?: number;
  targetLng?: number;
  targetZoom?: number;
  focusSequence: number;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({
  targetLat,
  targetLng,
  targetZoom,
  focusSequence,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof targetLat !== 'number' || typeof targetLng !== 'number') return;
    map.panTo({ lat: targetLat, lng: targetLng });
    if (typeof targetZoom === 'number') {
      map.setZoom(targetZoom);
    }
  }, [map, targetLat, targetLng, targetZoom, focusSequence]);

  return null;
};

const MapLoadingGuard: React.FC<{ onStatusError?: (err: string) => void }> = ({ onStatusError }) => {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
      onStatusError?.(
        'Google Maps failed to initialize cleanly. Verify API key restrictions or quota status.'
      );
    }
  }, [status, onStatusError]);

  if (status === APILoadingStatus.LOADING || status === APILoadingStatus.NOT_LOADED) {
    return (
      <div className="absolute inset-0 z-10 bg-[#061811]/70 backdrop-blur-xs flex items-center justify-center text-xs text-white font-mono">
        Loading Google Satellite &amp; Vector Tiles...
      </div>
    );
  }

  return null;
};

export const GoogleFarmLocationMap: React.FC<GoogleFarmLocationMapProps> = ({
  farms,
  telemetryEvents,
  focusedTarget,
  onApproveBoundary,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [mapTypeId, setMapTypeId] = useState<'hybrid' | 'satellite' | 'roadmap' | 'terrain'>('hybrid');
  const [pinFilter, setPinFilter] = useState<'all' | 'live' | 'verified' | 'pending'>('all');
  const [selectedPin, setSelectedPin] = useState<GeoPinItem | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<google.maps.marker.AdvancedMarkerElement | null>(
    null
  );
  const [cameraGoal, setCameraGoal] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    seq: number;
  } | null>(null);
  const [mapLoadError, setMapLoadError] = useState<string | null>(null);

  // Build live telemetry pins + registered farm parcel pins
  const { liveGpsPins, farmPins, allPins } = useMemo(() => {
    const liveList: GeoPinItem[] = [];
    const seenCoords: Record<string, boolean> = {};

    telemetryEvents
      .filter(
        (ev) =>
          ev.targetAgency === 'nasrda' &&
          (ev.eventType === 'LIVE_GPS_COORDINATE_CAPTURED' ||
            ev.eventType === 'GPS_COORDINATES_UPDATED' ||
            ev.eventType === 'FARM_POLYGON_SUBMITTED')
      )
      .forEach((ev) => {
        const meta = ev.metadata || {};
        let lat = typeof meta.lat === 'number' ? meta.lat : Number(meta.lat);
        let lng = typeof meta.lng === 'number' ? meta.lng : Number(meta.lng);

        if (Number.isNaN(lat) || Number.isNaN(lng)) {
          const parsedFromMeta =
            typeof meta.coordinates === 'string' ? parseCoordinatePair(meta.coordinates) : null;
          if (parsedFromMeta) {
            lat = parsedFromMeta.lat;
            lng = parsedFromMeta.lng;
          }
        }

        if (Number.isNaN(lat) || Number.isNaN(lng)) return;

        const key = `${lat.toFixed(5)}:${lng.toFixed(5)}`;
        if (seenCoords[key]) return;
        seenCoords[key] = true;

        liveList.push({
          id: `live_${ev.id}`,
          kind: 'live_telemetry',
          title:
            typeof meta.farmName === 'string'
              ? meta.farmName
              : `${ev.actorName} Live Field Fix`,
          farmerName: ev.actorName,
          farmCode: typeof meta.farmCode === 'string' ? meta.farmCode : undefined,
          farmId: typeof meta.farmId === 'string' ? meta.farmId : undefined,
          state: ev.state,
          lga: typeof meta.lga === 'string' ? meta.lga : undefined,
          lat,
          lng,
          coordinatesLabel:
            typeof meta.coordinates === 'string'
              ? meta.coordinates
              : formatCoordinatePair(lat, lng) || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          accuracyMeters:
            typeof meta.accuracyMeters === 'number' ? meta.accuracyMeters : undefined,
          capturedAt: typeof meta.capturedAt === 'string' ? meta.capturedAt : undefined,
          timestampLabel: ev.timestamp,
          verificationStatus: 'Live Stream',
          sourceLabel:
            meta.source === 'device_gps' ? 'Device GPS Hardware' : 'Farmer Coordinate Push',
        });
      });

    const registeredList: GeoPinItem[] = [];
    farms.forEach((farm) => {
      const parsed =
        typeof farm.gpsLat === 'number' && typeof farm.gpsLng === 'number'
          ? { lat: farm.gpsLat, lng: farm.gpsLng }
          : parseCoordinatePair(farm.coordinatesLabel);
      if (!parsed) return;

      registeredList.push({
        id: `farm_${farm.id}`,
        kind: 'farm_parcel',
        title: farm.name,
        farmerName: farm.ownerName,
        farmCode: farm.farmCode,
        farmerId: farm.farmerId,
        farmId: farm.id,
        state: farm.state,
        lga: farm.lga,
        lat: parsed.lat,
        lng: parsed.lng,
        coordinatesLabel:
          farm.coordinatesLabel || formatCoordinatePair(parsed.lat, parsed.lng) || '',
        accuracyMeters: farm.gpsAccuracyMeters,
        capturedAt: farm.gpsCapturedAt,
        sizeHectares: farm.sizeHectares,
        irrigationType: farm.irrigationType,
        verificationStatus: farm.verificationStatus,
        sourceLabel:
          farm.gpsSource === 'device_gps' ? 'Device GPS Hardware' : 'Registry Survey Pin',
      });
    });

    return {
      liveGpsPins: liveList,
      farmPins: registeredList,
      allPins: [...liveList, ...registeredList],
    };
  }, [farms, telemetryEvents]);

  const visiblePins = useMemo(() => {
    if (pinFilter === 'live') return liveGpsPins;
    if (pinFilter === 'verified') {
      return farmPins.filter((p) => p.verificationStatus === 'Verified');
    }
    if (pinFilter === 'pending') {
      return farmPins.filter((p) => p.verificationStatus !== 'Verified');
    }
    return allPins;
  }, [allPins, farmPins, liveGpsPins, pinFilter]);

  const focusPin = useCallback((pin: GeoPinItem, zoomLevel = 15) => {
    setSelectedPin(pin);
    setSelectedMarker(null);
    setCameraGoal((prev) => ({
      lat: pin.lat,
      lng: pin.lng,
      zoom: zoomLevel,
      seq: (prev?.seq || 0) + 1,
    }));
  }, []);

  // Respond to external focus requests from NASRDA parcel cards or telemetry feed
  useEffect(() => {
    if (!focusedTarget) return;
    const matched = allPins.find(
      (p) =>
        p.farmId === focusedTarget.id ||
        p.id === focusedTarget.id ||
        (Math.abs(p.lat - focusedTarget.lat) < 0.0001 &&
          Math.abs(p.lng - focusedTarget.lng) < 0.0001)
    );
    setCameraGoal((prev) => ({
      lat: focusedTarget.lat,
      lng: focusedTarget.lng,
      zoom: focusedTarget.zoom || 16,
      seq: (prev?.seq || 0) + 1,
    }));
    if (matched) {
      setSelectedPin(matched);
    }
  }, [focusedTarget, allPins]);

  const handleMarkerSelect = useCallback(
    (pin: GeoPinItem, marker: google.maps.marker.AdvancedMarkerElement | null) => {
      setSelectedPin(pin);
      setSelectedMarker(marker);
    },
    []
  );

  const initialCenter = liveGpsPins[0]
    ? { lat: liveGpsPins[0].lat, lng: liveGpsPins[0].lng }
    : DEFAULT_NIGERIA_CENTER;

  return (
    <div className="bg-white rounded-2xl border border-[#C7D2FE] overflow-hidden shadow-xs">
      {/* Map Header Controls */}
      <div className="bg-[#061811] text-white px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#10B981] text-[#041710] font-mono text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#041710] animate-pulse" />
              GOOGLE MAPS LIVE GEOLOCATION
            </span>
            <span className="font-mono text-[11px] text-[#9BB2A5] tabular-nums">
              {liveGpsPins.length} Live Fixes · {farmPins.length} Mapped Parcels
            </span>
          </div>
          <h3 className="font-heading font-bold text-base text-white">
            NASRDA Live Farm Geolocation &amp; Satellite Verification Viewer
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'hybrid', label: 'Satellite + Labels' },
              { id: 'satellite', label: 'Pure Satellite' },
              { id: 'roadmap', label: 'Roadmap' },
              { id: 'terrain', label: 'Terrain' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setMapTypeId(mode.id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                mapTypeId === mode.id
                  ? 'bg-[#10B981] text-[#041710] border-[#10B981] font-bold'
                  : 'bg-[#092017] text-[#C8D3CC] border-white/15 hover:border-[#10B981]/50'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter & Legend Strip */}
      <div className="px-4 py-2.5 bg-[#F8FAF8] border-b border-[#E0E6E1] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All Coordinates (${allPins.length})` },
              { id: 'live', label: `Live Device GPS (${liveGpsPins.length})` },
              {
                id: 'verified',
                label: `Verified (${farmPins.filter((p) => p.verificationStatus === 'Verified').length})`,
              },
              {
                id: 'pending',
                label: `Pending Survey (${farmPins.filter((p) => p.verificationStatus !== 'Verified').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPinFilter(tab.id)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer tabular-nums ${
                pinFilter === tab.id
                  ? 'bg-[#061811] text-white border-[#061811]'
                  : 'bg-white text-[#44544C] border-[#DCE3DE] hover:border-[#061811]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#44544C]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] inline-block" /> Live Device GPS
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669] inline-block" /> Verified Parcel
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] inline-block" /> Pending Survey
          </span>
        </div>
      </div>

      {/* Map + Live Coordinates Sidebar Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Google Map Canvas (Explicit CSS Height Container) */}
        <div className="lg:col-span-8 relative h-[420px] sm:h-[480px] bg-[#061811]">
          {!apiKey ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-white space-y-2">
              <span className="material-symbols-outlined text-[32px] text-[#10B981]">
                satellite_alt
              </span>
              <p className="font-heading font-bold text-sm">Google Maps API Key Required</p>
              <p className="text-xs text-[#9BB2A5] max-w-md">
                Provisioned <code className="font-mono text-[#10B981]">VITE_GOOGLE_MAPS_API_KEY</code>{' '}
                is missing in runtime secrets. Reload the preview after key configuration.
              </p>
            </div>
          ) : (
            <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="NG">
              <MapLoadingGuard onStatusError={setMapLoadError} />
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                defaultCenter={initialCenter}
                defaultZoom={liveGpsPins[0] ? 13 : 6}
                mapTypeId={mapTypeId}
                gestureHandling="greedy"
                style={{ width: '100%', height: '100%' }}
              >
                <MapCameraController
                  targetLat={cameraGoal?.lat}
                  targetLng={cameraGoal?.lng}
                  targetZoom={cameraGoal?.zoom}
                  focusSequence={cameraGoal?.seq || 0}
                />

                {visiblePins.map((pin) => (
                  <AdvancedMarkerItem
                    key={pin.id}
                    pin={pin}
                    isSelected={selectedPin?.id === pin.id}
                    onSelect={handleMarkerSelect}
                  />
                ))}

                {selectedPin && (
                  <InfoWindow
                    anchor={selectedMarker || undefined}
                    position={!selectedMarker ? { lat: selectedPin.lat, lng: selectedPin.lng } : undefined}
                    maxWidth={290}
                    onCloseClick={() => {
                      setSelectedPin(null);
                      setSelectedMarker(null);
                    }}
                  >
                    <div className="p-1 space-y-1.5 text-xs text-[#061811]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#059669]">
                          {selectedPin.kind === 'live_telemetry'
                            ? 'LIVE GPS STREAM'
                            : selectedPin.farmCode || 'FARM PARCEL'}
                        </span>
                        <span className="text-[10px] font-semibold text-[#5D6E65]">
                          {selectedPin.sourceLabel}
                        </span>
                      </div>

                      <div className="font-heading font-bold text-sm text-[#061811]">
                        {selectedPin.title}
                      </div>

                      <div className="text-[11px] text-[#44544C]">
                        Farmer: <strong>{selectedPin.farmerName}</strong>
                        <br />
                        Location: {selectedPin.lga ? `${selectedPin.lga}, ` : ''}
                        {selectedPin.state}
                      </div>

                      <div className="p-1.5 rounded bg-[#F8FAF8] border border-[#E0E6E1] font-mono text-[10px] tabular-nums space-y-0.5">
                        <div>
                          Decimal: <strong>{selectedPin.lat.toFixed(6)}, {selectedPin.lng.toFixed(6)}</strong>
                        </div>
                        <div>DMS/Grid: {selectedPin.coordinatesLabel}</div>
                        {typeof selectedPin.accuracyMeters === 'number' && (
                          <div className="text-[#059669]">
                            Accuracy: ±{selectedPin.accuracyMeters} meters
                          </div>
                        )}
                      </div>

                      {selectedPin.farmerId &&
                        selectedPin.farmId &&
                        selectedPin.verificationStatus !== 'Verified' &&
                        onApproveBoundary && (
                          <button
                            type="button"
                            onClick={() =>
                              onApproveBoundary(selectedPin.farmerId!, selectedPin.farmId!)
                            }
                            className="w-full h-8 px-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Approve NASRDA Boundary Lock
                          </button>
                        )}
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          )}

          {mapLoadError && (
            <div className="absolute bottom-3 left-3 right-3 z-20 p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-900 font-medium shadow-md">
              {mapLoadError}
            </div>
          )}
        </div>

        {/* Live Transmitted Coordinates Queue */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E0E6E1] bg-[#F8FAF8] flex flex-col max-h-[480px]">
          <div className="px-3.5 py-2.5 border-b border-[#E0E6E1] bg-white flex items-center justify-between">
            <span className="font-heading font-bold text-xs text-[#061811]">
              Live Coordinate Feed ({visiblePins.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedPin(null);
                setSelectedMarker(null);
                setCameraGoal((prev) => ({
                  lat: DEFAULT_NIGERIA_CENTER.lat,
                  lng: DEFAULT_NIGERIA_CENTER.lng,
                  zoom: 6,
                  seq: (prev?.seq || 0) + 1,
                }));
              }}
              className="text-[11px] font-semibold text-[#059669] hover:underline cursor-pointer"
            >
              Reset Nigeria View
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E0E6E1]">
            {visiblePins.map((pin) => {
              const active = selectedPin?.id === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => focusPin(pin, 16)}
                  className={`w-full text-left p-3 space-y-1 transition-colors cursor-pointer ${
                    active ? 'bg-[#ECFDF5]' : 'bg-white hover:bg-[#F3F7F4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className={`font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                        pin.kind === 'live_telemetry'
                          ? 'bg-[#10B981]/20 text-[#065F46]'
                          : pin.verificationStatus === 'Verified'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : 'bg-[#FFFBEB] text-[#B45309]'
                      }`}
                    >
                      {pin.kind === 'live_telemetry' ? 'LIVE GPS FIX' : pin.farmCode || 'PARCEL'}
                    </span>
                    <span className="font-mono text-[#5D6E65] tabular-nums">
                      {pin.timestampLabel ||
                        (typeof pin.sizeHectares === 'number' ? `${pin.sizeHectares.toFixed(1)} Ha` : '')}
                    </span>
                  </div>

                  <div className="font-heading font-semibold text-xs text-[#061811] truncate">
                    {pin.title}
                  </div>
                  <div className="text-[11px] text-[#5D6E65] truncate">
                    {pin.farmerName} · {pin.lga ? `${pin.lga}, ` : ''}
                    {pin.state}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5 font-mono text-[10px] text-[#059669] tabular-nums">
                    <span>
                      {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
                    </span>
                    <span className="font-sans font-bold underline">Inspect →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
