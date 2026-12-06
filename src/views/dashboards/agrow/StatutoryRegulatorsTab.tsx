import React, { useState, useEffect } from 'react';
import { StatutoryAgencyId, AgrowTelemetryEvent } from '../../../types';
import { STATUTORY_AGENCIES, INITIAL_TELEMETRY_EVENTS, AgencyMetadata } from './telemetryData';

export const StatutoryRegulatorsTab: React.FC = () => {
  const [selectedAgency, setSelectedAgency] = useState<StatutoryAgencyId>('nimc');
  const [telemetryEvents, setTelemetryEvents] = useState<AgrowTelemetryEvent[]>(INITIAL_TELEMETRY_EVENTS);
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);
  const [streamFilter, setStreamFilter] = useState<'selected' | 'all'>('selected');

  // Interactive state for NIMC Exception Triage
  const [exceptions, setExceptions] = useState<
    { id: string; name: string; coop: string; state: string; nin: string; issue: string; resolved: boolean }[]
  >([
    {
      id: 'EXC-01',
      name: 'Musa Bello',
      coop: 'Katsina Maize Cluster',
      state: 'Katsina',
      nin: '48291038472',
      issue: 'Coop roster has "Musa Bello", NIMC record has "Musa Aliyu Bello"',
      resolved: false,
    },
    {
      id: 'EXC-02',
      name: 'Blessing Okon',
      coop: 'Cross River Cassava Union',
      state: 'Cross River',
      nin: '99283746192',
      issue: 'DOB discrepancy between ADP enumerator form and NIMC NIN core',
      resolved: false,
    },
    {
      id: 'EXC-03',
      name: 'Usman Dan-Lami',
      coop: 'Sokoto Rice Hub',
      state: 'Sokoto',
      nin: '11029384756',
      issue: 'Provisional registration pending biometric fingerprint refresh',
      resolved: false,
    },
  ]);

  // Interactive state for NDPC Access Revocations
  const [revokedTokens, setRevokedTokens] = useState<Record<string, boolean>>({});

  // Interactive state for NiMet Broadcast Composer
  const [broadcastState, setBroadcastState] = useState({
    hazardType: 'Flash Flood & Heavy Rainfall Warning',
    targetZone: 'North-Central & Benue Basin',
    language: 'English & Hausa',
    message: 'NiMet High-Risk Alert: 70mm+ torrential rainfall expected across Benue & Niger basins next 48h. Evacuate grain bags to elevated storage.',
    dispatched: false,
  });

  // Interactive state for NITDA Schema Conformance Tester
  const [testPayloadResult, setTestPayloadResult] = useState<string | null>(null);

  // Live streaming simulator effect
  useEffect(() => {
    if (!isLiveStreaming) return;

    const interval = setInterval(() => {
      const agencies: StatutoryAgencyId[] = ['nimc', 'nitda', 'ndpc', 'nimet', 'nihsa', 'nasrda', 'arcn', 'boa'];
      const randomAgency = agencies[Math.floor(Math.random() * agencies.length)];
      const actorTypes: ('farmer' | 'cooperative' | 'buyer' | 'transporter' | 'supplier')[] = [
        'farmer',
        'cooperative',
        'buyer',
        'transporter',
        'supplier',
      ];
      const randomActor = actorTypes[Math.floor(Math.random() * actorTypes.length)];

      const sampleEvents: Record<StatutoryAgencyId, { eventType: string; summary: string; state: string; metadata: Record<string, string | number> }> = {
        nimc: {
          eventType: 'NIN_VERIFY_SUCCESS',
          summary: 'Smallholder NIN verified via biometric mobile scanner in cluster hub.',
          state: 'Kaduna State',
          metadata: { matchScore: '99.6%', cluster: 'Zaria Zone' },
        },
        nitda: {
          eventType: 'API_GATEWAY_PING',
          summary: 'AgTech partner endpoint handshake completed with zero latency spike.',
          state: 'Kano State',
          metadata: { latencyMs: 76, protocol: 'REST / OAuth2' },
        },
        ndpc: {
          eventType: 'CONSENT_AUTHORIZATION',
          summary: 'Grain buyer verified data processing notice before viewing farm yield records.',
          state: 'Ogun State',
          metadata: { consentToken: 'CNS-2026-LIVE', scope: 'Yield Verified' },
        },
        nimet: {
          eventType: 'WEATHER_GROUND_TRUTH',
          summary: 'Farmer logged local soil moisture condition confirming NiMet forecast.',
          state: 'Plateau State',
          metadata: { soilMoisture: 'Adequate', lga: 'Mangu' },
        },
        nihsa: {
          eventType: 'BASIN_STAGE_UPDATE',
          summary: 'Lower Benue hydrological station reported river gauge at 7.42m (Safe).',
          state: 'Benue State',
          metadata: { waterLevelM: 7.42, thresholdM: 8.5 },
        },
        nasrda: {
          eventType: 'POLYGON_GPS_VALIDATED',
          summary: 'New 18.2 Ha farm boundary polygon ingested with zero coordinate clash.',
          state: 'Oyo State',
          metadata: { hectares: 18.2, accuracyM: 1.4 },
        },
        arcn: {
          eventType: 'SOIL_FERTILITY_UPDATE',
          summary: 'ADP field extension officer logged NPK test sample for yam cluster.',
          state: 'Enugu State',
          metadata: { phValue: 6.4, organicMatter: '2.8%' },
        },
        boa: {
          eventType: 'ESCROW_SETTLEMENT_LOG',
          summary: 'Commercial buyer released ₦18,400,000 off-take payment to maize cooperative.',
          state: 'Kaduna State',
          metadata: { escrowRef: 'ESC-2026-88', tonnage: 50 },
        },
      };

      const template = sampleEvents[randomAgency];
      const newEvent: AgrowTelemetryEvent = {
        id: `ev-live-${Date.now()}`,
        timestamp: 'Just now',
        actorType: randomActor,
        actorName: `${randomActor.toUpperCase()} Live Participant`,
        state: template.state,
        targetAgency: randomAgency,
        eventType: template.eventType,
        summary: template.summary,
        metadata: template.metadata,
        status: 'nominal',
      };

      setTelemetryEvents((prev) => [newEvent, ...prev.slice(0, 24)]);
    }, 4500);

    return () => clearInterval(interval);
  }, [isLiveStreaming]);

  const activeAgencyMeta = STATUTORY_AGENCIES[selectedAgency];

  const filteredEvents = streamFilter === 'selected'
    ? telemetryEvents.filter((ev) => ev.targetAgency === selectedAgency)
    : telemetryEvents;

  const handleResolveException = (id: string) => {
    setExceptions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, resolved: true } : item))
    );
  };

  const handleToggleRevoke = (id: string) => {
    setRevokedTokens((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDispatchBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    setBroadcastState((prev) => ({ ...prev, dispatched: true }));
    setTimeout(() => {
      setBroadcastState((prev) => ({ ...prev, dispatched: false }));
    }, 4000);
  };

  const handleRunSchemaTest = () => {
    setTestPayloadResult('Testing JSON payload against NITDA Digital Agri Schema v2.1...');
    setTimeout(() => {
      setTestPayloadResult('✓ PASSED: Schema conformance 100% (Zero validation errors, 68ms execution)');
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Institutional Header Banner */}
      <div className="bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#10B981] text-[#041710] font-heading font-bold text-[10px] tracking-wider px-2 py-0.5 rounded uppercase">
              AGROW Component 2.2
            </span>
            <span className="text-xs text-[#9BB2A5]">
              Joint Statutory Regulators Matrix • 8 Specialized Workspaces
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white mt-1">
            Statutory Regulators Command Hub
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl mt-0.5">
            Dedicated consoles for each federal authority with real-time telemetry streaming from smallholders, cooperatives, commercial off-takers, transporters, and input suppliers.
          </p>
        </div>

        {/* Live Streaming Toggle & Stats */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsLiveStreaming(!isLiveStreaming)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-heading font-semibold flex items-center gap-2 border transition-all cursor-pointer ${
              isLiveStreaming
                ? 'bg-[#0E3123] border-[#10B981]/50 text-[#10B981]'
                : 'bg-white/5 border-white/15 text-[#9BB2A5]'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isLiveStreaming ? 'bg-[#10B981] animate-ping' : 'bg-gray-400'}`} />
            <span>{isLiveStreaming ? 'Live Stream: Active' : 'Live Stream: Paused'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const testEv: AgrowTelemetryEvent = {
                id: `manual-${Date.now()}`,
                timestamp: 'Just now',
                actorType: 'farmer',
                actorName: 'Danladi Garba (Smallholder)',
                state: 'Kano State',
                targetAgency: selectedAgency,
                eventType: 'MANUAL_TEST_EVENT',
                summary: `Manual operational event triggered directly into ${activeAgencyMeta.acronym} console.`,
                metadata: { channel: 'Web/Mobile', testFlag: true },
                status: 'nominal',
              };
              setTelemetryEvents((prev) => [testEv, ...prev]);
            }}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/20 transition-colors cursor-pointer"
          >
            + Inject Test Event
          </button>
        </div>
      </div>

      {/* Agency Sub-Selector Navigation Bar (Exclusive views for each body) */}
      <div className="bg-white p-2 sm:p-2.5 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div className="text-[11px] font-bold text-[#55695E] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
          <span>Select Regulatory Authority Dashboard</span>
          <span className="font-mono text-[#059669] tabular-nums">8 Federal Custodians</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 sm:gap-2 mt-1">
          {(Object.keys(STATUTORY_AGENCIES) as StatutoryAgencyId[]).map((agencyKey) => {
            const meta = STATUTORY_AGENCIES[agencyKey];
            const isSelected = selectedAgency === agencyKey;
            return (
              <button
                key={agencyKey}
                type="button"
                onClick={() => setSelectedAgency(agencyKey)}
                className={`p-2.5 sm:p-3 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between min-h-[72px] ${
                  isSelected
                    ? 'bg-[#061811] text-white border-[#061811] shadow-sm'
                    : 'bg-[#F9FAF9] hover:bg-[#F0F4F1] text-[#1E2922] border-[#E3E8E4]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className={`font-mono text-[10px] font-bold tabular-nums ${isSelected ? 'text-[#10B981]' : 'text-[#5D6E65]'}`}>
                    Seat 0{meta.jtwcSeat}
                  </span>
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />}
                </div>

                <div>
                  <div className="font-heading font-bold text-xs sm:text-sm tracking-tight leading-tight">
                    {meta.acronym}
                  </div>
                  <div className={`text-[10px] truncate leading-tight mt-0.5 ${isSelected ? 'text-[#C8D3CC]' : 'text-[#687970]'}`}>
                    {meta.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Agency Active Workspace Card */}
      <div className="bg-white rounded-2xl border border-[#DCE3DE] p-5 sm:p-6 space-y-6 shadow-xs">
        {/* Workspace Top Details */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-[#E7ECE8]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${activeAgencyMeta.accentBg} ${activeAgencyMeta.accentText} border ${activeAgencyMeta.accentBorder}`}>
                Seat 0{activeAgencyMeta.jtwcSeat} • {activeAgencyMeta.acronym}
              </span>
              <span className="text-xs text-[#5D6E65]">Statutory Mandate under AGROW Component 2.2</span>
            </div>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#061811]">
              {activeAgencyMeta.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#44544C] max-w-3xl leading-relaxed">
              {activeAgencyMeta.mandateUnderAgrow}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE3DE] text-left sm:text-right shrink-0">
            <div className="text-[11px] text-[#5D6E65]">Primary Non-Gov Actor Ingestion</div>
            <div className="font-heading font-semibold text-xs text-[#061811] mt-0.5">
              {activeAgencyMeta.primaryActorStream}
            </div>
          </div>
        </div>

        {/* Agency-Exclusive Key Telemetry Grid */}
        <div>
          <div className="text-xs font-bold text-[#55695E] uppercase tracking-wider mb-2.5">
            Authoritative Agency Indicators
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {activeAgencyMeta.coreMetrics.map((metric) => (
              <div
                key={metric.label}
                className="bg-[#F8FAF8] border border-[#E0E6E1] rounded-xl p-3.5 space-y-1"
              >
                <div className="text-xs text-[#5D6E65]">{metric.label}</div>
                <div className="font-heading font-bold text-lg sm:text-xl text-[#061811] tabular-nums">
                  {metric.value}
                </div>
                {metric.delta && (
                  <div className={`text-[11px] font-medium ${
                    metric.status === 'warning' ? 'text-[#B45309]' : 'text-[#059669]'
                  }`}>
                    {metric.delta}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Specialized Operational Workbench Specific to the Selected Office */}
        <div className="pt-2">
          {selectedAgency === 'nimc' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NIMC Identity Exception Triage &amp; Deduplication Queue
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Reviewing name mismatches, DOB discrepancies, and provisional farm records flagged by ADP field officers.
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded border border-[#A7F3D0]">
                  {exceptions.filter((e) => !e.resolved).length} Pending Review
                </span>
              </div>

              <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                {exceptions.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      item.resolved ? 'bg-[#F9FAF9] opacity-70' : 'bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#059669]">{item.id}</span>
                        <span className="font-heading font-semibold text-sm text-[#061811]">{item.name}</span>
                        <span className="text-xs text-[#5D6E65]">({item.coop} • {item.state})</span>
                        {item.resolved && (
                          <span className="bg-[#ECFDF5] text-[#059669] text-[10px] font-bold px-2 py-0.5 rounded">
                            Resolved ✓
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#44544C]">{item.issue}</p>
                      <div className="font-mono text-[11px] text-[#6B7280]">
                        NIN: {item.nin.slice(0, 4)}***{item.nin.slice(-4)}
                      </div>
                    </div>

                    {!item.resolved && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleResolveException(item.id)}
                          className="px-3 py-1.5 bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Validate NIN Match
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveException(item.id)}
                          className="px-3 py-1.5 border border-[#DCE3DE] text-[#44544C] hover:bg-gray-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Refer to ADP Field
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedAgency === 'nitda' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NITDA API Conformance &amp; Schema Validation Workbench
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Test private provider and input supplier payloads against OpenAPI 3.1 &amp; ISO 27001 data baseline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRunSchemaTest}
                  className="px-3.5 py-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Run Schema Test
                </button>
              </div>

              {testPayloadResult && (
                <div className="p-3 bg-[#F0F9FF] border border-[#BAE6FD] text-[#0369A1] text-xs font-mono rounded-lg">
                  {testPayloadResult}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl border border-[#E0E6E1] bg-[#F8FAF8]">
                  <div className="text-xs text-[#5D6E65]">API Endpoint Protocol</div>
                  <div className="font-heading font-bold text-sm text-[#061811] mt-1">REST / OAuth 2.0 (mTLS)</div>
                  <div className="text-[11px] text-[#059669] mt-0.5">Strict JWT claims enforced</div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E0E6E1] bg-[#F8FAF8]">
                  <div className="text-xs text-[#5D6E65]">Cybersecurity Baseline</div>
                  <div className="font-heading font-bold text-sm text-[#061811] mt-1">Zero-Trust WAF Active</div>
                  <div className="text-[11px] text-[#059669] mt-0.5">Zero intrusion anomalies</div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E0E6E1] bg-[#F8FAF8]">
                  <div className="text-xs text-[#5D6E65]">Federated Legacy Bridges</div>
                  <div className="font-heading font-bold text-sm text-[#061811] mt-1">7 of 7 Connected</div>
                  <div className="text-[11px] text-[#059669] mt-0.5">NADMIS, NDFR, NFFR, BOA, NEEP</div>
                </div>
              </div>
            </div>
          )}

          {selectedAgency === 'ndpc' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NDPC Farmer Privacy Audit &amp; Third-Party Access Stream
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Live audit trail of commercial buyers, banks, and transporters querying farmer registries under NDPA Section 24.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#5B21B6] bg-[#F5F3FF] px-2.5 py-1 rounded border border-[#DDD6FE]">
                  100% Purpose Bound
                </span>
              </div>

              <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                {[
                  {
                    id: 'REQ-8821',
                    party: 'Dangote Flour Mills Ltd (Buyer)',
                    purpose: 'Wheat Contract Escrow Settlement',
                    farmersAccessed: '120 Farmers (Yield & Weight)',
                    consentValid: true,
                  },
                  {
                    id: 'REQ-8822',
                    party: 'Stanbic IBTC Agribusiness Desk (Bank)',
                    purpose: 'Smallholder Credit Underwriting',
                    farmersAccessed: '45 Farmers (Crop History)',
                    consentValid: true,
                  },
                  {
                    id: 'REQ-8823',
                    party: 'Cross-Border Grain Traders Ltd (Merchant)',
                    purpose: 'Bulk Marketing Solicitation',
                    farmersAccessed: '10 Farmers (Phone Numbers)',
                    consentValid: false,
                  },
                ].map((item) => {
                  const isRevoked = revokedTokens[item.id];
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#5B21B6]">{item.id}</span>
                          <span className="font-heading font-semibold text-sm text-[#061811]">{item.party}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            item.consentValid && !isRevoked ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FEF2F2] text-[#DC2626]'
                          }`}>
                            {isRevoked ? 'Access Revoked' : item.consentValid ? 'Consent Verified' : 'Unauthorized Scope'}
                          </span>
                        </div>
                        <div className="text-xs text-[#44544C]">
                          <strong>Purpose:</strong> {item.purpose} • <strong>Scope:</strong> {item.farmersAccessed}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleRevoke(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                          isRevoked
                            ? 'bg-[#059669] text-white border-[#059669]'
                            : 'bg-white text-[#DC2626] border-[#DC2626]/40 hover:bg-red-50'
                        }`}
                      >
                        {isRevoked ? 'Restore Access Token' : 'Revoke Access Token'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedAgency === 'nimet' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NiMet Weather Advisory Dispatcher (USSD *347*88# &amp; SMS)
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Broadcast localized seasonal predictions and extreme climate warnings directly to verified smallholders.
                  </p>
                </div>
              </div>

              <form onSubmit={handleDispatchBroadcast} className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#78350F] uppercase">Hazard Alert Type</label>
                    <input
                      type="text"
                      value={broadcastState.hazardType}
                      onChange={(e) => setBroadcastState({ ...broadcastState, hazardType: e.target.value })}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#78350F] uppercase">Target Zone / Basin</label>
                    <input
                      type="text"
                      value={broadcastState.targetZone}
                      onChange={(e) => setBroadcastState({ ...broadcastState, targetZone: e.target.value })}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#78350F] uppercase">Delivery Languages</label>
                    <input
                      type="text"
                      value={broadcastState.language}
                      onChange={(e) => setBroadcastState({ ...broadcastState, language: e.target.value })}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#78350F] uppercase">Advisory Message Content</label>
                  <textarea
                    rows={2}
                    value={broadcastState.message}
                    onChange={(e) => setBroadcastState({ ...broadcastState, message: e.target.value })}
                    className="w-full mt-1 p-2 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#92400E]">
                    {broadcastState.dispatched ? '✓ Broadcast queued to 286,400 smallholders across target zone.' : 'Estimated reach: ~286,400 active subscribers'}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-heading font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Broadcast Weather Advisory
                  </button>
                </div>
              </form>
            </div>
          )}

          {selectedAgency === 'nihsa' && (
            <div className="space-y-4">
              <h3 className="font-heading font-bold text-base text-[#061811]">
                River Basin Hydrological Telemetry &amp; Flood Corridors
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {[
                  { basin: 'Lower Benue (Makurdi)', stage: '7.85 m', threshold: '8.50 m', status: 'Warning (Amber)' },
                  { basin: 'Upper Niger (Kainji Reservoir)', stage: '141.2 m', threshold: '142.5 m', status: 'Nominal' },
                  { basin: 'Sokoto-Rima Basin', stage: '4.20 m', threshold: '6.00 m', status: 'Nominal' },
                  { basin: 'Chad Basin (Hadejia-Jama’are)', stage: '3.90 m', threshold: '5.20 m', status: 'Nominal' },
                ].map((b) => (
                  <div key={b.basin} className="p-3.5 bg-[#ECFEFF] border border-[#A5F3FC] rounded-xl space-y-1">
                    <div className="text-xs font-semibold text-[#155E75]">{b.basin}</div>
                    <div className="font-heading font-bold text-base text-[#061811] tabular-nums">{b.stage}</div>
                    <div className="text-[11px] text-[#0891B2]">Limit: {b.threshold} • {b.status}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedAgency === 'nasrda' && (
            <div className="space-y-4">
              <h3 className="font-heading font-bold text-base text-[#061811]">
                NASRDA Farm Polygon Boundary GIS &amp; Conflict Resolution
              </h3>
              <div className="p-4 bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="font-heading font-bold text-sm text-[#3730A3]">
                    642,800 Hectares Validated with <span className="font-mono tabular-nums">&lt;2.0m</span> GPS Precision
                  </div>
                  <p className="text-xs text-[#4338CA]">
                    Remote sensing cross-referenced with Sentinel-2 satellite imagery. 14 boundary overlap tickets flagged for ADP surveyor field validation.
                  </p>
                </div>
                <button
                  type="button"
                  className="px-3.5 py-1.5 bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  Inspect Overlap Conflicts
                </button>
              </div>
            </div>
          )}

          {selectedAgency === 'arcn' && (
            <div className="space-y-4">
              <h3 className="font-heading font-bold text-base text-[#061811]">
                ARCN / IITA Soil Health Database &amp; Crop Surveillance
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl">
                  <div className="text-xs font-semibold text-[#166534]">National Soil pH Median</div>
                  <div className="font-heading font-bold text-lg text-[#061811] mt-1 tabular-nums">6.28 (Slightly Acidic)</div>
                  <div className="text-[11px] text-[#15803D] mt-0.5">Optimal for Maize, Yam &amp; Cassava</div>
                </div>
                <div className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl">
                  <div className="text-xs font-semibold text-[#166534]">Active Disease Alerts</div>
                  <div className="font-heading font-bold text-lg text-[#061811] mt-1 tabular-nums">2 Outbreaks Tracked</div>
                  <div className="text-[11px] text-[#B45309] mt-0.5">Enugu (Cassava) &amp; Kaduna (Armyworm)</div>
                </div>
                <div className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl">
                  <div className="text-xs font-semibold text-[#166534]">Traceable Seed Batches</div>
                  <div className="font-heading font-bold text-lg text-[#061811] mt-1 tabular-nums">1,280 Registered</div>
                  <div className="text-[11px] text-[#15803D] mt-0.5">NASC Certified Quality</div>
                </div>
              </div>
            </div>
          )}

          {selectedAgency === 'boa' && (
            <div className="space-y-4">
              <h3 className="font-heading font-bold text-base text-[#061811]">
                BOA / NADF Digital Warehouse Receipts (eWR) &amp; Escrow Hub
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl">
                  <div className="text-xs font-semibold text-[#78350F]">Total Escrow Payouts</div>
                  <div className="font-heading font-bold text-lg text-[#061811] mt-1 tabular-nums">₦4,820,400,000</div>
                  <div className="text-[11px] text-[#059669] mt-0.5">100% Escrow protected trades</div>
                </div>
                <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl">
                  <div className="text-xs font-semibold text-[#78350F]">Active eWR Collateral</div>
                  <div className="font-heading font-bold text-lg text-[#061811] mt-1 tabular-nums">₦1,240,000,000</div>
                  <div className="text-[11px] text-[#059669] mt-0.5">Locked in certified warehouses</div>
                </div>
                <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl">
                  <div className="text-xs font-semibold text-[#78350F]">Farmer Credit Accounts</div>
                  <div className="font-heading font-bold text-lg text-[#061811] mt-1 tabular-nums">184,500 Farmers</div>
                  <div className="text-[11px] text-[#059669] mt-0.5">96.2% On-time repayment rate</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Robust Real-Time Telemetry Streaming Console */}
      <div className="bg-[#04120D] text-white rounded-2xl border border-white/10 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping" />
              <h3 className="font-heading font-bold text-base text-white">
                Live Data Ingestion Stream from Non-Governmental Participants
              </h3>
            </div>
            <p className="text-xs text-[#9BB2A5] mt-0.5">
              Live operational pings generated by Smallholders, Cooperatives, Commercial Buyers, Transporters, and Input Suppliers across 36 States + FCT.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStreamFilter('selected')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                streamFilter === 'selected'
                  ? 'bg-[#10B981] text-[#041710] font-bold'
                  : 'bg-white/10 hover:bg-white/15 text-[#C8D3CC]'
              }`}
            >
              {activeAgencyMeta.acronym} Feed ({telemetryEvents.filter((e) => e.targetAgency === selectedAgency).length})
            </button>
            <button
              type="button"
              onClick={() => setStreamFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                streamFilter === 'all'
                  ? 'bg-[#10B981] text-[#041710] font-bold'
                  : 'bg-white/10 hover:bg-white/15 text-[#C8D3CC]'
              }`}
            >
              All Agencies ({telemetryEvents.length})
            </button>
          </div>
        </div>

        {/* Streaming Log Rows */}
        <div className="space-y-2 max-h-[360px] overflow-y-auto custom-scrollbar pr-1">
          {filteredEvents.map((ev) => {
            const agency = STATUTORY_AGENCIES[ev.targetAgency];
            return (
              <div
                key={ev.id}
                className="p-3 rounded-xl bg-[#092017] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[#10B981] tabular-nums font-semibold">{ev.timestamp}</span>
                    <span className="text-white/30">•</span>
                    <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-white/10 text-white font-bold">
                      {ev.actorType}
                    </span>
                    <span className="font-heading font-bold text-white">{ev.actorName}</span>
                    <span className="text-[#9BB2A5]">({ev.state})</span>
                    <span className="text-white/30">→</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 font-bold">
                      {agency.acronym}
                    </span>
                  </div>
                  <p className="text-[#C8D3CC] leading-relaxed">{ev.summary}</p>
                </div>

                <div className="shrink-0 flex items-center gap-2 font-mono text-[11px] text-[#A6BEB1]">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    ev.status === 'flagged'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {ev.eventType}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
