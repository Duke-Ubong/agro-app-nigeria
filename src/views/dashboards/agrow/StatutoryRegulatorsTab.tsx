import React, { useMemo, useState } from 'react';
import {
  StatutoryAgencyId,
  NineStandardsPackage,
  LegacySystemBridge,
  Farmer,
} from '../../../types';
import {
  STATUTORY_AGENCIES,
  NINE_STANDARDS_DOCUMENTS,
  LEGACY_SYSTEMS_INVENTORY,
} from './telemetryData';
import { useApp } from '../../../context/AppContext';
import { FarmPolygonSvg } from '../../../components/common/FarmPolygonSvg';

type NdpcConsumerRole = 'nimc_officer' | 'commercial_buyer' | 'boa_lender' | 'nimet_research';

const NDPC_ROLE_META: Record<
  NdpcConsumerRole,
  { label: string; scope: string; consentPrefix: string; allowedFields: string[] }
> = {
  nimc_officer: {
    label: 'NIMC Identity Officer',
    scope: 'NIN Deduplication & Biometric Triage (Legal Mandate)',
    consentPrefix: 'NIDAP-STATUTORY',
    allowedFields: ['farmerCode', 'fullName', 'nin', 'phone', 'state', 'lga', 'verificationStatus'],
  },
  commercial_buyer: {
    label: 'Commercial Off-Taker (Buyer)',
    scope: 'Produce Sourcing & Contract Escrow (NDPA s.24 Minimized)',
    consentPrefix: 'CNS-2026-COMM',
    allowedFields: ['farmerCode', 'cooperativeName', 'state', 'lga', 'primaryCrops', 'totalFarmSizeHectares', 'verificationStatus'],
  },
  boa_lender: {
    label: 'BOA / NADF Credit Desk',
    scope: 'Collateral & eWR Underwriting (Consented Finance)',
    consentPrefix: 'CNS-2026-FIN',
    allowedFields: ['farmerCode', 'fullName', 'ninMasked', 'state', 'lga', 'totalFarmSizeHectares', 'farmsCount', 'verificationStatus'],
  },
  nimet_research: {
    label: 'NiMet / ARCN Climate Advisory',
    scope: 'Weather Alerts & Pest Surveillance (Pseudonymized Geo)',
    consentPrefix: 'CNS-2026-EXT',
    allowedFields: ['farmerCode', 'state', 'lga', 'primaryCrops', 'coordinatesCentroid'],
  },
};

export const StatutoryRegulatorsTab: React.FC = () => {
  const {
    telemetryEvents,
    emitTelemetryEvent,
    revokedConsentTokens,
    toggleConsentTokenRevocation,
    registryFarmers,
    farmPlots,
    orders,
    loans,
    farmerDeliveryPasses,
    coldFacilities,
    coldBookings,
    warehouseIntakes,
    farmerVouchers,
    weatherData,
    updateFarmerVerification,
    updateSingleFarmVerification,
    addBroadcast,
  } = useApp();

  const [selectedAgency, setSelectedAgency] = useState<StatutoryAgencyId>('nimc');
  const [streamFilter, setStreamFilter] = useState<'selected' | 'all'>('selected');

  // NIMC: filter toggle for queue vs verified ledger
  const [nimcViewMode, setNimcViewMode] = useState<'triage' | 'verified'>('triage');

  // NITDA: live standards review & Legacy JSON handshake inspector
  const [standardsList, setStandardsList] = useState<NineStandardsPackage[]>(NINE_STANDARDS_DOCUMENTS);
  const [selectedBridge, setSelectedBridge] = useState<LegacySystemBridge>(LEGACY_SYSTEMS_INVENTORY[0]);
  const [handshakeResult, setHandshakeResult] = useState<string | null>(null);

  // NDPC: selected farmer & role for field-minimization projection
  const [ndpcFarmerId, setNdpcFarmerId] = useState<string>(registryFarmers[0]?.id || 'frm_000');
  const [ndpcRole, setNdpcRole] = useState<NdpcConsumerRole>('commercial_buyer');

  // NiMet: broadcast composer connected to AppContext.addBroadcast
  const [nimetBroadcast, setNimetBroadcast] = useState({
    hazardType: 'Flash Flood & Heavy Rainfall Warning',
    targetZone: 'Benue & North-Central Basin',
    language: 'English, Hausa & Tiv',
    message:
      'NiMet Seasonal Alert: 65mm+ rainfall expected across Makurdi, Gboko & Bida floodplains in next 48h. Move harvested paddy and maize to elevated dry silos.',
    dispatchedMessage: '' as string,
  });

  // NASRDA: parcel view filter
  const [nasrdaFilter, setNasrdaFilter] = useState<'all' | 'pending'>('all');

  // ARCN: pest alert composer connected to AppContext.addBroadcast
  const [arcnAlertNote, setArcnAlertNote] = useState(
    'IITA / ARCN Field Notice: Inspect maize whorls for early Fall Armyworm and cassava cuttings for Mosaic Virus symptoms before wet-season peak.'
  );
  const [arcnDispatched, setArcnDispatched] = useState(false);

  // Live Registry Aggregations
  const registryStats = useMemo(() => {
    const verifiedFarmers = registryFarmers.filter((f) => f.verificationStatus === 'Verified');
    const provisionalFarmers = registryFarmers.filter((f) => f.verificationStatus === 'Provisional');
    const unverifiedFarmers = registryFarmers.filter((f) => f.verificationStatus === 'Unverified');
    const allFarms = registryFarmers.flatMap((f) =>
      f.farms.map((farm) => ({ ...farm, ownerName: f.fullName, ownerCode: f.farmerCode }))
    );
    const totalHa = registryFarmers.reduce((acc, f) => acc + f.totalFarmSizeHectares, 0);
    const pendingFarms = allFarms.filter((fm) => fm.verificationStatus !== 'Verified');
    const verifiedFarms = allFarms.filter((fm) => fm.verificationStatus === 'Verified');
    const totalPlots =
      farmPlots.length +
      allFarms.reduce((acc, fm) => acc + (fm.plots?.length || 0), 0);

    // Dynamic crop distribution across registry farms & plots
    const cropCounts: Record<string, number> = {};
    registryFarmers.forEach((farmer) => {
      farmer.primaryCrops.forEach((crop) => {
        cropCounts[crop] = (cropCounts[crop] || 0) + 1;
      });
    });

    return {
      verifiedFarmers,
      provisionalFarmers,
      unverifiedFarmers,
      triageQueue: [...unverifiedFarmers, ...provisionalFarmers],
      allFarms,
      pendingFarms,
      verifiedFarms,
      totalHa,
      totalPlots,
      cropCounts: Object.entries(cropCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6),
    };
  }, [registryFarmers, farmPlots]);

  // Live Finance / Escrow Aggregations for BOA / NADF
  const financeStats = useMemo(() => {
    const activeEscrowNaira = orders.reduce((acc, o) => acc + o.totalPrice, 0);
    const ewrValuationNaira = warehouseIntakes.reduce((acc, w) => acc + w.totalValuationNaira, 0);
    const activeColdEwrs = coldBookings.filter((b) => Boolean(b.coldEwrNumber)).length;
    const voucherCommittedNaira = farmerVouchers
      .filter((v) => v.status !== 'Blocked')
      .reduce((acc, v) => acc + v.subsidizedCostNaira, 0);
    const pendingLoansNaira = loans.reduce((acc, l) => acc + l.amount, 0);
    return {
      activeEscrowNaira,
      ewrValuationNaira,
      activeColdEwrs,
      voucherCommittedNaira,
      pendingLoansNaira,
    };
  }, [orders, warehouseIntakes, coldBookings, farmerVouchers, loans]);

  // Live Third-Party Access Records for NDPC (orders + loans + institutional queries)
  const ndpcAccessAudits = useMemo(() => {
    const baseRecords = [
      {
        id: 'CNS-2026-8812',
        party: 'Premium Agro Processors Ltd (Commercial Buyer)',
        purpose: 'White Maize Contract Escrow Settlement',
        scope: 'Crop Readiness, Aggregate Ha & Cluster (No NIN)',
        consentValid: true,
      },
      {
        id: 'CNS-2026-4409',
        party: 'BOA Regional Credit Underwriting Desk (Lender)',
        purpose: 'Seasonal Input & eWR Collateral Underwriting',
        scope: 'Verified Tenure, Tokenized NIN & Warehouse eWR',
        consentValid: true,
      },
      {
        id: 'CNS-2026-9904',
        party: 'Unverified Aggregator Marketing Feed (3rd Party)',
        purpose: 'Unsolicited Bulk SMS Solicitation',
        scope: 'Direct Phone Numbers Requested Without Consent',
        consentValid: false,
      },
    ];

    const liveOrderAudits = orders.slice(0, 2).map((o) => ({
      id: `CNS-ORD-${o.id.toUpperCase()}`,
      party: `${o.buyerName} (Verified Buyer)`,
      purpose: `Order #${o.id} Escrow Off-Take (${o.cropTitle})`,
      scope: `Dispatch Cluster: ${o.originState} (NIN Masked)`,
      consentValid: true,
    }));

    return [...liveOrderAudits, ...baseRecords];
  }, [orders]);

  // Dynamic Agency KPIs blending live session records with national AGROW baseline
  const agencyCoreMetrics = useMemo(() => {
    const base = STATUTORY_AGENCIES[selectedAgency].coreMetrics;
    if (selectedAgency === 'nimc') {
      const matchPct = Math.round(
        (registryStats.verifiedFarmers.length / Math.max(1, registryFarmers.length)) * 100
      );
      return [
        {
          label: 'Verified Farmer NINs',
          value: `${(1428950 + registryStats.verifiedFarmers.length).toLocaleString()}`,
          delta: `${registryStats.verifiedFarmers.length}/${registryFarmers.length} active portal records verified`,
          status: 'nominal' as const,
        },
        {
          label: 'Portal Identity Match Rate',
          value: `${matchPct}%`,
          delta: 'Live registry calculation',
          status: matchPct >= 60 ? ('nominal' as const) : ('warning' as const),
        },
        {
          label: 'Open Exception Triage',
          value: `${registryStats.triageQueue.length} Farmers`,
          delta: `${registryStats.unverifiedFarmers.length} unverified • ${registryStats.provisionalFarmers.length} provisional`,
          status: registryStats.triageQueue.length > 0 ? ('warning' as const) : ('nominal' as const),
        },
        base[2],
      ];
    }
    if (selectedAgency === 'nitda') {
      const approvedStd = standardsList.filter((s) => s.status === 'approved').length;
      const connectedNodes = LEGACY_SYSTEMS_INVENTORY.filter((l) => l.status === 'connected').length;
      const nitdaEvents = telemetryEvents.filter((e) => e.targetAgency === 'nitda').length;
      return [
        {
          label: 'Federated Legacy Nodes',
          value: `${connectedNodes} / ${LEGACY_SYSTEMS_INVENTORY.length} Live`,
          delta: 'NADMIS, NDFR, NFFR, NIDAP, NEEP, NADF, BOA',
          status: 'nominal' as const,
        },
        {
          label: 'Foundational Standards',
          value: `${approvedStd} / ${standardsList.length} Approved`,
          delta: `${standardsList.length - approvedStd} in NITDA technical review`,
          status: approvedStd === standardsList.length ? ('nominal' as const) : ('warning' as const),
        },
        {
          label: 'API Telemetry Events',
          value: `${nitdaEvents} Payloads`,
          delta: 'OpenAPI 3.1 validated',
          status: 'nominal' as const,
        },
        base[1],
      ];
    }
    if (selectedAgency === 'ndpc') {
      const revokedCount = Object.values(revokedConsentTokens).filter(Boolean).length;
      return [
        {
          label: 'Active Consent Tokens',
          value: `${ndpcAccessAudits.length - revokedCount} / ${ndpcAccessAudits.length}`,
          delta: `${revokedCount} revoked under NDPA s.24`,
          status: revokedCount > 0 ? ('warning' as const) : ('nominal' as const),
        },
        {
          label: 'Live Consumer Queries',
          value: `${(38240 + orders.length + loans.length).toLocaleString()}`,
          delta: `${orders.length} market • ${loans.length} credit lookups`,
          status: 'nominal' as const,
        },
        base[2],
        {
          label: 'Revocations Persisted',
          value: `${42 + revokedCount}`,
          delta: 'Logged to immutable audit trail',
          status: 'nominal' as const,
        },
      ];
    }
    if (selectedAgency === 'nasrda') {
      return [
        {
          label: 'Active Parcel Polygons',
          value: `${registryStats.allFarms.length} Parcels`,
          delta: `${registryStats.verifiedFarms.length} locked • ${registryStats.pendingFarms.length} pending`,
          status: registryStats.pendingFarms.length > 0 ? ('warning' as const) : ('nominal' as const),
        },
        {
          label: 'Portal Mapped Hectares',
          value: `${registryStats.totalHa.toFixed(1)} Ha`,
          delta: `National total: ${(642800 + registryStats.totalHa).toLocaleString()} Ha`,
          status: 'nominal' as const,
        },
        base[1],
        base[3],
      ];
    }
    if (selectedAgency === 'nihsa') {
      const activePasses = farmerDeliveryPasses.filter((p) => p.status !== 'settled');
      return [
        base[0],
        base[1],
        {
          label: 'Active Haulage Corridors',
          value: `${activePasses.length} Dispatched`,
          delta: `${farmerDeliveryPasses.length} total delivery passes screened`,
          status: 'nominal' as const,
        },
        base[3],
      ];
    }
    if (selectedAgency === 'arcn') {
      const coldPods = coldFacilities.filter((f) => f.scale === 'solar_pod').length;
      return [
        {
          label: 'Monitored Agronomic Plots',
          value: `${registryStats.totalPlots} Plots`,
          delta: `${registryStats.cropCounts.length} primary crop value chains`,
          status: 'nominal' as const,
        },
        {
          label: 'Active Cold Preservation Nodes',
          value: `${coldFacilities.length} Hubs`,
          delta: `${coldPods} off-grid solar cold pods live`,
          status: 'nominal' as const,
        },
        base[1],
        base[2],
      ];
    }
    if (selectedAgency === 'boa') {
      return [
        {
          label: 'Active Marketplace Escrow',
          value: `₦${(financeStats.activeEscrowNaira / 1_000_000).toFixed(2)}M`,
          delta: `${orders.length} escrow-backed trades live`,
          status: 'nominal' as const,
        },
        {
          label: 'Warehouse eWR Collateral',
          value: `₦${(financeStats.ewrValuationNaira / 1_000_000).toFixed(2)}M`,
          delta: `${warehouseIntakes.length} dry/cold receipts (${financeStats.activeColdEwrs} cold eWRs)`,
          status: 'nominal' as const,
        },
        {
          label: 'Subsidy Voucher Pool',
          value: `₦${(financeStats.voucherCommittedNaira / 1_000_000).toFixed(2)}M`,
          delta: `${farmerVouchers.length} registry-gated vouchers tracked`,
          status: 'nominal' as const,
        },
        {
          label: 'Credit Underwriting Pipeline',
          value: `₦${(financeStats.pendingLoansNaira / 1_000_000).toFixed(2)}M`,
          delta: `${loans.length} active farmer & co-op applications`,
          status: 'nominal' as const,
        },
      ];
    }
    return base;
  }, [
    selectedAgency,
    registryFarmers,
    registryStats,
    standardsList,
    telemetryEvents,
    revokedConsentTokens,
    ndpcAccessAudits,
    orders,
    loans,
    farmerDeliveryPasses,
    coldFacilities,
    warehouseIntakes,
    farmerVouchers,
    financeStats,
  ]);

  const activeAgencyMeta = STATUTORY_AGENCIES[selectedAgency];

  const filteredEvents =
    streamFilter === 'selected'
      ? telemetryEvents.filter((ev) => ev.targetAgency === selectedAgency)
      : telemetryEvents;

  const selectedNdpcFarmer: Farmer | undefined =
    registryFarmers.find((f) => f.id === ndpcFarmerId) || registryFarmers[0];

  const ndpcProjectedRecord = useMemo(() => {
    if (!selectedNdpcFarmer) return {};
    const roleMeta = NDPC_ROLE_META[ndpcRole];
    const allowed = new Set(roleMeta.allowedFields);
    return {
      _ndpcPolicy: {
        consumerRole: roleMeta.label,
        legalBasis: 'Nigeria Data Protection Act (NDPA) Section 24 — Data Minimization',
        consentToken: `${roleMeta.consentPrefix}-${selectedNdpcFarmer.farmerCode}`,
        purposeBinding: roleMeta.scope,
      },
      farmerCode: selectedNdpcFarmer.farmerCode,
      fullName: allowed.has('fullName') ? selectedNdpcFarmer.fullName : '[MASKED — NDPA s.24]',
      nin: allowed.has('nin')
        ? selectedNdpcFarmer.nin
        : allowed.has('ninMasked')
        ? `${selectedNdpcFarmer.nin.slice(0, 4)}***${selectedNdpcFarmer.nin.slice(-4)}`
        : '[RESTRICTED — NIMC ONLY]',
      phone: allowed.has('phone') ? selectedNdpcFarmer.phone : '[MASKED — USE RELAY]',
      cooperativeName: allowed.has('cooperativeName')
        ? selectedNdpcFarmer.cooperativeName || 'Independent Smallholder'
        : '[MASKED]',
      state: selectedNdpcFarmer.state,
      lga: selectedNdpcFarmer.lga,
      primaryCrops: allowed.has('primaryCrops') ? selectedNdpcFarmer.primaryCrops : '[MASKED]',
      totalFarmSizeHectares: allowed.has('totalFarmSizeHectares')
        ? selectedNdpcFarmer.totalFarmSizeHectares
        : '[AGGREGATED AT WARD LEVEL]',
      farmsCount: selectedNdpcFarmer.farms.length,
      coordinatesCentroid: allowed.has('coordinatesCentroid')
        ? selectedNdpcFarmer.farms[0]?.coordinatesLabel || 'Cluster Centroid'
        : '[PRECISE GPS RESTRICTED TO NASRDA/ADP]',
      verificationStatus: selectedNdpcFarmer.verificationStatus,
    };
  }, [selectedNdpcFarmer, ndpcRole]);

  const handleApproveStandard = (docId: string) => {
    setStandardsList((prev) =>
      prev.map((doc) => (doc.id === docId ? { ...doc, status: 'approved' } : doc))
    );
    const target = standardsList.find((d) => d.id === docId);
    if (target) {
      emitTelemetryEvent({
        actorType: 'supplier',
        actorName: 'NITDA Standards Committee',
        state: 'FCT Abuja',
        targetAgency: 'nitda',
        eventType: 'STANDARD_PACKAGE_APPROVED',
        summary: `Approved AGROW Foundational Standard #${target.number}: ${target.title}.`,
        metadata: { packageNumber: target.number, approvalRoute: target.approvalRoute },
        status: 'nominal',
      });
    }
  };

  const handleTestBridgeHandshake = (bridge: LegacySystemBridge) => {
    setSelectedBridge(bridge);
    setHandshakeResult(
      `✓ HTTP 200 OK via ${bridge.sampleEndpoint} · Schema Validated (NITDA v2.1) · ${bridge.latencyMs}ms round-trip`
    );
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName: `${bridge.acronym} Federation Node`,
      state: 'FCT Abuja',
      targetAgency: 'nitda',
      eventType: 'LEGACY_BRIDGE_HANDSHAKE',
      summary: `Verified live OpenAPI 3.1 exchange with ${bridge.acronym} (${bridge.recordsSynced.toLocaleString()} synced records).`,
      metadata: { node: bridge.acronym, latencyMs: bridge.latencyMs },
      status: 'nominal',
    });
  };

  const handleDispatchNimetBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nimetBroadcast.message.trim()) return;
    addBroadcast({
      title: `NiMet Advisory: ${nimetBroadcast.hazardType}`,
      body: `[${nimetBroadcast.language}] ${nimetBroadcast.message}`,
      targetRole: 'farmer',
      targetState: nimetBroadcast.targetZone,
      senderName: 'NiMet Early Warning Desk (Seat 08)',
      priority: 'urgent',
    });
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: 'NiMet / USSD *347*88# Gateway',
      state: nimetBroadcast.targetZone,
      targetAgency: 'nimet',
      eventType: 'CLIMATE_BULLETIN_DISPATCHED',
      summary: `Dispatched "${nimetBroadcast.hazardType}" to ${nimetBroadcast.targetZone} in ${nimetBroadcast.language}.`,
      metadata: { channel: 'App + USSD *347*88#' },
      status: 'nominal',
    });
    setNimetBroadcast((prev) => ({
      ...prev,
      dispatchedMessage: `Bulletin published to active Farmer Portal feeds and USSD *347*88# subscribers in ${prev.targetZone}.`,
    }));
  };

  const handleDispatchArcnAlert = () => {
    if (!arcnAlertNote.trim()) return;
    addBroadcast({
      title: 'ARCN / IITA Crop & Pest Surveillance Alert',
      body: arcnAlertNote,
      targetRole: 'farmer',
      targetState: 'All 36 States + FCT',
      senderName: 'ARCN / IITA Diagnostic Desk (Seat 12 & 13)',
      priority: 'urgent',
    });
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: 'ARCN / IITA Agronomy Desk',
      state: 'FCT Abuja',
      targetAgency: 'arcn',
      eventType: 'PEST_SURVEILLANCE_BROADCAST',
      summary: 'Published national agronomic pest/disease surveillance advisory to farmer extension feeds.',
      metadata: { channels: 'App + NEEP Extension' },
      status: 'nominal',
    });
    setArcnDispatched(true);
    setTimeout(() => setArcnDispatched(false), 4000);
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
              Joint Statutory Regulators Matrix • 8 Exclusive Federal Consoles
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white mt-1">
            Statutory Regulators Command Hub
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl mt-0.5">
            Live purpose-bound workspaces synced with active smallholder registries, warehouse eWRs, marketplace escrow, and transport corridors across all 36 States + FCT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-[#0E3123] border border-[#10B981]/40 text-xs font-mono text-[#10B981] flex items-center gap-2 tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span>{telemetryEvents.length} Live Ecosystem Events</span>
          </div>
        </div>
      </div>

      {/* Agency Sub-Selector Navigation Bar */}
      <div className="bg-white p-2 sm:p-2.5 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div className="text-[11px] font-bold text-[#55695E] uppercase tracking-wider px-2 py-1 flex items-center justify-between">
          <span>Select Regulatory Authority Workspace</span>
          <span className="font-mono text-[#059669] tabular-nums">8 Statutory Custodians</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 sm:gap-2 mt-1">
          {(Object.keys(STATUTORY_AGENCIES) as StatutoryAgencyId[]).map((agencyKey) => {
            const meta = STATUTORY_AGENCIES[agencyKey];
            const isSelected = selectedAgency === agencyKey;
            const agencyEventCount = telemetryEvents.filter((e) => e.targetAgency === agencyKey).length;
            return (
              <button
                key={agencyKey}
                type="button"
                onClick={() => setSelectedAgency(agencyKey)}
                className={`p-2.5 sm:p-3 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between min-h-[76px] ${
                  isSelected
                    ? 'bg-[#061811] text-white border-[#061811] shadow-sm'
                    : 'bg-[#F9FAF9] hover:bg-[#F0F4F1] text-[#1E2922] border-[#E3E8E4]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`font-mono text-[10px] font-bold tabular-nums ${
                      isSelected ? 'text-[#10B981]' : 'text-[#5D6E65]'
                    }`}
                  >
                    Seat {String(meta.jtwcSeat).padStart(2, '0')}
                  </span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isSelected ? 'text-[#10B981]' : 'text-[#687970]'
                    }`}
                  >
                    {agencyEventCount} ev
                  </span>
                </div>

                <div>
                  <div className="font-heading font-bold text-xs sm:text-sm tracking-tight leading-tight">
                    {meta.acronym}
                  </div>
                  <div
                    className={`text-[10px] truncate leading-tight mt-0.5 ${
                      isSelected ? 'text-[#C8D3CC]' : 'text-[#687970]'
                    }`}
                  >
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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-[#E7ECE8]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${activeAgencyMeta.accentBg} ${activeAgencyMeta.accentText} border ${activeAgencyMeta.accentBorder}`}
              >
                Seat {String(activeAgencyMeta.jtwcSeat).padStart(2, '0')} • {activeAgencyMeta.acronym}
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
            <div className="text-[11px] text-[#5D6E65]">Primary Ecosystem Data Feed</div>
            <div className="font-heading font-semibold text-xs text-[#061811] mt-0.5">
              {activeAgencyMeta.primaryActorStream}
            </div>
          </div>
        </div>

        {/* Dynamic Agency KPI Grid */}
        <div>
          <div className="text-xs font-bold text-[#55695E] uppercase tracking-wider mb-2.5">
            Live Agency Telemetry Indicators
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {agencyCoreMetrics.map((metric) => (
              <div
                key={metric.label}
                className="bg-[#F8FAF8] border border-[#E0E6E1] rounded-xl p-3.5 space-y-1"
              >
                <div className="text-xs text-[#5D6E65]">{metric.label}</div>
                <div className="font-heading font-bold text-lg sm:text-xl text-[#061811] tabular-nums">
                  {metric.value}
                </div>
                {metric.delta && (
                  <div
                    className={`text-[11px] font-medium ${
                      metric.status === 'warning' ? 'text-[#B45309]' : 'text-[#059669]'
                    }`}
                  >
                    {metric.delta}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Agency-Specific Operational Workbench */}
        <div className="pt-2">
          {/* 1. NIMC WORKBENCH */}
          {selectedAgency === 'nimc' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NIMC Identity Exception Triage &amp; Live Registry Sync
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Approvals here update each farmer&apos;s live status across the National Registry and NAGS-AP subsidy eligibility engine.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNimcViewMode('triage')}
                    className={`h-9 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                      nimcViewMode === 'triage'
                        ? 'bg-[#061811] text-white border-[#061811]'
                        : 'bg-white text-[#44544C] border-[#DCE3DE]'
                    }`}
                  >
                    Pending Triage ({registryStats.triageQueue.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNimcViewMode('verified')}
                    className={`h-9 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                      nimcViewMode === 'verified'
                        ? 'bg-[#061811] text-white border-[#061811]'
                        : 'bg-white text-[#44544C] border-[#DCE3DE]'
                    }`}
                  >
                    Verified NINs ({registryStats.verifiedFarmers.length})
                  </button>
                </div>
              </div>

              <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                {(nimcViewMode === 'triage'
                  ? registryStats.triageQueue
                  : registryStats.verifiedFarmers
                ).map((farmer) => (
                  <div
                    key={farmer.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#059669]">
                          {farmer.farmerCode}
                        </span>
                        <span className="font-heading font-semibold text-sm text-[#061811]">
                          {farmer.fullName}
                        </span>
                        <span className="text-xs text-[#5D6E65]">
                          ({farmer.lga}, {farmer.state})
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            farmer.verificationStatus === 'Verified'
                              ? 'bg-[#ECFDF5] text-[#059669]'
                              : farmer.verificationStatus === 'Provisional'
                              ? 'bg-[#FFFBEB] text-[#B45309]'
                              : 'bg-[#FEF2F2] text-[#DC2626]'
                          }`}
                        >
                          {farmer.verificationStatus}
                        </span>
                      </div>
                      <p className="text-xs text-[#44544C]">
                        {farmer.verificationNote || 'Pending biometric & ADP field review.'}
                      </p>
                      <div className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                        NIN: {farmer.nin.slice(0, 4)}***{farmer.nin.slice(-4)} · Holdings:{' '}
                        {farmer.totalFarmSizeHectares.toFixed(1)} Ha ({farmer.farms.length} farms)
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {farmer.verificationStatus !== 'Verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFarmerVerification(
                              farmer.id,
                              'Verified',
                              'NIN biometric match confirmed via NIMC Statutory Console.',
                              'Barr. Aliyu Abubakar (NIMC Seat 06)'
                            )
                          }
                          className="h-9 px-3 bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Validate NIN Match
                        </button>
                      )}
                      {farmer.verificationStatus !== 'Provisional' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFarmerVerification(
                              farmer.id,
                              'Provisional',
                              'Referred to State ADP for physical boundary walk while NIN resolves.',
                              'Barr. Aliyu Abubakar (NIMC Seat 06)'
                            )
                          }
                          className="h-9 px-3 border border-[#DCE3DE] text-[#44544C] hover:bg-gray-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Mark Provisional
                        </button>
                      )}
                      {farmer.verificationStatus !== 'Unverified' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFarmerVerification(
                              farmer.id,
                              'Unverified',
                              'Suspended pending biometric NIN deduplication check.',
                              'Barr. Aliyu Abubakar (NIMC Seat 06)'
                            )
                          }
                          className="h-9 px-3 border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Flag Mismatch
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {nimcViewMode === 'triage' && registryStats.triageQueue.length === 0 && (
                  <div className="p-6 text-center text-xs text-[#5D6E65] bg-[#F9FAF9]">
                    All active registry farmers currently have validated NIN records. Switch to &ldquo;Verified NINs&rdquo; to audit existing entries.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. NITDA WORKBENCH */}
          {selectedAgency === 'nitda' && (
            <div className="space-y-6">
              {/* Federated Legacy Systems Inventory & OpenAPI JSON Handshake */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-base text-[#061811]">
                      Federated Legacy Systems Bridge (Section B2.1 Inventory)
                    </h3>
                    <p className="text-xs text-[#5D6E65]">
                      Live OpenAPI 3.1 / REST &amp; GeoJSON federation nodes connecting federal ministries, partner registries, and financial systems.
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#0369A1] bg-[#F0F9FF] px-2.5 py-1 rounded border border-[#BAE6FD]">
                    7 of 7 Nodes Active
                  </span>
                </div>

                {handshakeResult && (
                  <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-mono rounded-xl">
                    {handshakeResult}
                  </div>
                )}

                <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAF8] border-b border-[#E0E6E1] text-[#55695E]">
                        <th className="p-3 font-bold">System</th>
                        <th className="p-3 font-bold">Custodian &amp; Interface Standard</th>
                        <th className="p-3 font-bold">Frequency</th>
                        <th className="p-3 font-bold text-right">Synced Records</th>
                        <th className="p-3 font-bold text-right">Latency</th>
                        <th className="p-3 font-bold text-right">JSON Payload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E0E6E1]">
                      {LEGACY_SYSTEMS_INVENTORY.map((bridge) => {
                        const isActive = selectedBridge.id === bridge.id;
                        return (
                          <tr
                            key={bridge.id}
                            className={isActive ? 'bg-[#F0F9FF]' : 'hover:bg-[#F9FAF9]'}
                          >
                            <td className="p-3">
                              <div className="font-mono font-bold text-[#0369A1]">{bridge.acronym}</div>
                              <div className="text-[11px] text-[#44544C] max-w-[200px]">
                                {bridge.fullName}
                              </div>
                            </td>
                            <td className="p-3">
                              <div className="font-semibold text-[#061811]">{bridge.custodian}</div>
                              <div className="text-[11px] text-[#5D6E65] font-mono">
                                {bridge.syncProtocol}
                              </div>
                            </td>
                            <td className="p-3 text-[#44544C]">{bridge.syncFrequency}</td>
                            <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#061811]">
                              {bridge.recordsSynced.toLocaleString()}
                            </td>
                            <td className="p-3 text-right font-mono tabular-nums text-[#059669] font-bold">
                              {bridge.latencyMs} ms
                            </td>
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleTestBridgeHandshake(bridge)}
                                className="h-8 px-3 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Inspect / Test JSON
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* OpenAPI JSON Request / Response Inspector */}
                <div className="bg-[#04120D] text-white rounded-xl border border-white/10 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10 text-xs">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-bold">
                        {selectedBridge.acronym}
                      </span>
                      <span className="text-[#10B981]">{selectedBridge.sampleEndpoint}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#9BB2A5]">
                      OpenAPI 3.1 • mTLS Verified
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] font-mono">
                    <div className="space-y-1">
                      <div className="text-[#9BB2A5] uppercase text-[10px]">Outbound Request Payload</div>
                      <pre className="p-3 rounded-lg bg-[#092017] border border-white/10 text-[#C8D3CC] overflow-x-auto leading-relaxed">
                        {selectedBridge.sampleRequestJson}
                      </pre>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[#10B981] uppercase text-[10px]">Gateway Validation Response</div>
                      <pre className="p-3 rounded-lg bg-[#092017] border border-[#10B981]/30 text-[#A7F3D0] overflow-x-auto leading-relaxed">
                        {selectedBridge.sampleResponseJson}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>

              {/* Nine Foundational Standards Governance (Section B3.1) */}
              <div className="space-y-3 pt-2 border-t border-[#E7ECE8]">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    Nine Foundational Standards Packages (Section B3.1 Governance)
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Prepared by JTWC Task Teams and reviewed by NITDA Technical Directorate before Ministerial endorsement.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {standardsList.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 rounded-xl border border-[#E0E6E1] bg-[#F8FAF8] flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono font-bold text-[#0369A1]">
                            Standard 0{doc.number}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                              doc.status === 'approved'
                                ? 'bg-[#ECFDF5] text-[#059669]'
                                : 'bg-[#FFFBEB] text-[#B45309]'
                            }`}
                          >
                            {doc.status === 'approved' ? 'Approved' : 'NITDA Review'}
                          </span>
                        </div>
                        <div className="font-heading font-bold text-sm text-[#061811]">
                          {doc.title}
                        </div>
                        <p className="text-[11px] text-[#44544C] leading-relaxed">
                          {doc.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#E3E8E4] flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-[#5D6E65] truncate">Owner: {doc.owner}</span>
                        {doc.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleApproveStandard(doc.id)}
                            className="px-2 py-1 rounded bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer shrink-0"
                          >
                            Concur &amp; Approve
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. NDPC WORKBENCH */}
          {selectedAgency === 'ndpc' && (
            <div className="space-y-6">
              {/* Role-Based Data Minimization Inspector */}
              <div className="p-4 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/60 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-base text-[#061811]">
                      NDPA Section 24 Field-Minimization &amp; Role Projection Engine
                    </h3>
                    <p className="text-xs text-[#44544C]">
                      Inspect how PII, NIN, phone numbers, and precise GPS bounds are masked dynamically based on consuming stakeholder scope.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#5B21B6] bg-white px-2.5 py-1 rounded border border-[#DDD6FE]">
                    Privacy-by-Design Active
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#5B21B6] uppercase mb-1">
                      Target Registry Farmer Record
                    </label>
                    <select
                      value={ndpcFarmerId}
                      onChange={(e) => setNdpcFarmerId(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-[#DDD6FE] bg-white text-xs font-semibold text-[#061811]"
                    >
                      {registryFarmers.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.farmerCode} — {f.fullName} ({f.state})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#5B21B6] uppercase mb-1">
                      Querying Consumer Role
                    </label>
                    <select
                      value={ndpcRole}
                      onChange={(e) => setNdpcRole(e.target.value as NdpcConsumerRole)}
                      className="w-full h-9 px-3 rounded-lg border border-[#DDD6FE] bg-white text-xs font-semibold text-[#061811]"
                    >
                      {(Object.keys(NDPC_ROLE_META) as NdpcConsumerRole[]).map((rk) => (
                        <option key={rk} value={rk}>
                          {NDPC_ROLE_META[rk].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="bg-[#04120D] text-[#A7F3D0] rounded-xl p-3.5 border border-white/10 font-mono text-[11px] overflow-x-auto">
                  <pre className="leading-relaxed">{JSON.stringify(ndpcProjectedRecord, null, 2)}</pre>
                </div>
              </div>

              {/* Third-Party Consent & Persistent Token Revocation Stream */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-base text-[#061811]">
                      Third-Party Consent Tokens &amp; Access Revocation Ledger
                    </h3>
                    <p className="text-xs text-[#5D6E65]">
                      Revocations persist across the platform and append an entry to System Governance Audit Trails.
                    </p>
                  </div>
                </div>

                <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                  {ndpcAccessAudits.map((item) => {
                    const isRevoked = Boolean(revokedConsentTokens[item.id]);
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#5B21B6]">{item.id}</span>
                            <span className="font-heading font-semibold text-sm text-[#061811]">
                              {item.party}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                isRevoked
                                  ? 'bg-[#FEF2F2] text-[#DC2626]'
                                  : item.consentValid
                                  ? 'bg-[#ECFDF5] text-[#059669]'
                                  : 'bg-[#FFFBEB] text-[#B45309]'
                              }`}
                            >
                              {isRevoked
                                ? 'Access Revoked'
                                : item.consentValid
                                ? 'Consent Verified'
                                : 'Unauthorized Scope'}
                            </span>
                          </div>
                          <div className="text-xs text-[#44544C]">
                            <strong>Purpose:</strong> {item.purpose} · <strong>Projection:</strong> {item.scope}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleConsentTokenRevocation(item.id, item.party, item.purpose)}
                          className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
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
            </div>
          )}

          {/* 4. NIMET WORKBENCH */}
          {selectedAgency === 'nimet' && (
            <div className="space-y-5">
              {/* Real State Weather Feeds from AppContext */}
              <div>
                <h3 className="font-heading font-bold text-base text-[#061811] mb-2">
                  Active Agro-Meteorological Corridor Stations
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {weatherData.map((w) => (
                    <div
                      key={w.state}
                      className="p-3.5 bg-[#F8FAF8] border border-[#E0E6E1] rounded-xl space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-[#061811]">
                        <span>{w.state}</span>
                        <span className="font-mono text-[#D97706] tabular-nums">{w.tempCelsius}°C</span>
                      </div>
                      <div className="text-xs font-semibold text-[#44544C]">{w.condition}</div>
                      <div className="text-[11px] text-[#5D6E65]">
                        Rain Prob: <strong className="font-mono tabular-nums">{w.rainForecastPercent}%</strong> ·{' '}
                        {w.advisoryText}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advisory Dispatcher connected to AppContext.addBroadcast */}
              <form
                onSubmit={handleDispatchNimetBroadcast}
                className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NiMet Weather Advisory Dispatcher (App + USSD *347*88#)
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#78350F] uppercase">
                      Hazard Alert Type
                    </label>
                    <input
                      type="text"
                      value={nimetBroadcast.hazardType}
                      onChange={(e) =>
                        setNimetBroadcast({ ...nimetBroadcast, hazardType: e.target.value })
                      }
                      className="w-full h-9 mt-1 px-3 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#78350F] uppercase">
                      Target Zone / Basin
                    </label>
                    <input
                      type="text"
                      value={nimetBroadcast.targetZone}
                      onChange={(e) =>
                        setNimetBroadcast({ ...nimetBroadcast, targetZone: e.target.value })
                      }
                      className="w-full h-9 mt-1 px-3 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#78350F] uppercase">
                      Delivery Languages
                    </label>
                    <input
                      type="text"
                      value={nimetBroadcast.language}
                      onChange={(e) =>
                        setNimetBroadcast({ ...nimetBroadcast, language: e.target.value })
                      }
                      className="w-full h-9 mt-1 px-3 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#78350F] uppercase">
                    Advisory Message Content
                  </label>
                  <textarea
                    rows={2}
                    value={nimetBroadcast.message}
                    onChange={(e) =>
                      setNimetBroadcast({ ...nimetBroadcast, message: e.target.value })
                    }
                    className="w-full mt-1 p-2.5 text-xs bg-white border border-[#FDE68A] rounded-lg text-[#061811]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs text-[#92400E] font-medium">
                    {nimetBroadcast.dispatchedMessage ||
                      'Publishes directly to active farmer & cooperative advisory feeds.'}
                  </span>
                  <button
                    type="submit"
                    className="h-9 px-4 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-heading font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Broadcast Climate Advisory
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 5. NIHSA WORKBENCH */}
          {selectedAgency === 'nihsa' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-heading font-bold text-base text-[#061811] mb-2">
                  River Basin Hydrological Telemetry &amp; Irrigation Corridors
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      basin: 'Lower Benue (Makurdi)',
                      stage: '7.85 m',
                      threshold: '8.50 m',
                      status: 'Warning (Amber)',
                      alert: true,
                    },
                    {
                      basin: 'Upper Niger (Kainji)',
                      stage: '141.2 m',
                      threshold: '142.5 m',
                      status: 'Nominal',
                      alert: false,
                    },
                    {
                      basin: 'Sokoto-Rima Basin',
                      stage: '4.20 m',
                      threshold: '6.00 m',
                      status: 'Nominal',
                      alert: false,
                    },
                    {
                      basin: 'Chad Basin (Hadejia)',
                      stage: '3.90 m',
                      threshold: '5.20 m',
                      status: 'Nominal',
                      alert: false,
                    },
                  ].map((b) => (
                    <div
                      key={b.basin}
                      className={`p-3.5 rounded-xl border space-y-1 ${
                        b.alert
                          ? 'bg-[#FFFBEB] border-[#FDE68A]'
                          : 'bg-[#ECFEFF] border-[#A5F3FC]'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#155E75]">{b.basin}</div>
                      <div className="font-heading font-bold text-lg text-[#061811] tabular-nums">
                        {b.stage}
                      </div>
                      <div className="text-[11px] text-[#0891B2]">
                        Limit: {b.threshold} · {b.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active Haulage Corridors Screened Against Basin Levels */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    Live Haulage Corridors Screened ({farmerDeliveryPasses.length} Passes)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      addBroadcast({
                        title: 'NIHSA Hydrological Haulage Advisory',
                        body: 'Lower Benue crossing near Makurdi is at Amber Stage (7.85m). Verified haulage fleets advised to maintain primary bridge corridor A344.',
                        targetRole: 'transporter',
                        targetState: 'Benue & North-Central',
                        senderName: 'NIHSA Hydrology Desk (Seat 10)',
                        priority: 'urgent',
                      })
                    }
                    className="h-8 px-3 rounded-lg bg-[#0891B2] hover:bg-[#0E7490] text-white text-xs font-semibold cursor-pointer"
                  >
                    Send Fleet Route Alert
                  </button>
                </div>

                <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                  {farmerDeliveryPasses.slice(0, 5).map((pass) => (
                    <div
                      key={pass.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#0891B2]">{pass.passCode}</span>
                          <span className="font-heading font-semibold text-[#061811]">
                            {pass.farmerName} · {pass.estimatedWeightMT} MT {pass.crop}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F0F4F1] text-[#061811] font-mono text-[10px] uppercase">
                            {pass.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="text-[#44544C] mt-0.5">
                          Origin: {pass.originLga || 'Field'}, {pass.originState} → Warehouse: {pass.warehouseLocation}
                          {pass.vehiclePlateNumber ? ` · Plate: ${pass.vehiclePlateNumber}` : ''}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded border border-[#A7F3D0] shrink-0">
                        Corridor Screened ✓
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. NASRDA WORKBENCH */}
          {selectedAgency === 'nasrda' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    NASRDA Parcel Boundary Polygons &amp; Geospatial Audit Grid
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Inspect real registered farm boundaries across Nigeria&apos;s 6 geopolitical zones and approve Sentinel-2 verified boundaries.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNasrdaFilter('all')}
                    className={`h-9 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                      nasrdaFilter === 'all'
                        ? 'bg-[#061811] text-white border-[#061811]'
                        : 'bg-white text-[#44544C] border-[#DCE3DE]'
                    }`}
                  >
                    All Parcels ({registryStats.allFarms.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNasrdaFilter('pending')}
                    className={`h-9 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                      nasrdaFilter === 'pending'
                        ? 'bg-[#061811] text-white border-[#061811]'
                        : 'bg-white text-[#44544C] border-[#DCE3DE]'
                    }`}
                  >
                    Pending Survey ({registryStats.pendingFarms.length})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(nasrdaFilter === 'pending'
                  ? registryStats.pendingFarms
                  : registryStats.allFarms.slice(0, 6)
                ).map((farm) => (
                  <div
                    key={farm.id}
                    className="p-3.5 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-bold text-[#4338CA]">{farm.farmCode}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                            farm.verificationStatus === 'Verified'
                              ? 'bg-[#ECFDF5] text-[#059669]'
                              : farm.verificationStatus === 'Provisional'
                              ? 'bg-[#FFFBEB] text-[#B45309]'
                              : 'bg-[#FEF2F2] text-[#DC2626]'
                          }`}
                        >
                          {farm.verificationStatus}
                        </span>
                      </div>
                      <div>
                        <div className="font-heading font-bold text-sm text-[#061811]">
                          {farm.name}
                        </div>
                        <div className="text-[11px] text-[#5D6E65]">
                          {farm.ownerName} · {farm.lga}, {farm.state}
                        </div>
                      </div>
                      <FarmPolygonSvg farm={farm} compact />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E3E8E4]">
                      <span className="text-[11px] font-mono text-[#44544C] tabular-nums">
                        {farm.irrigationType}
                      </span>
                      {farm.verificationStatus !== 'Verified' ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateSingleFarmVerification(
                              farm.farmerId,
                              farm.id,
                              'Verified',
                              'Dr. Halilu Shaba (NASRDA Seat 11)'
                            )
                          }
                          className="h-8 px-2.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Approve Boundary Lock
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#059669]">Locked ✓</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. ARCN / IITA WORKBENCH */}
          {selectedAgency === 'arcn' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 p-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading font-bold text-base text-[#061811]">
                      Live Crop Value-Chain Distribution (From Registry &amp; Plots)
                    </h3>
                    <span className="font-mono text-xs font-bold text-[#15803D]">
                      {registryFarmers.length} Farmers Tracked
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {registryStats.cropCounts.map(([crop, count]) => {
                      const pct = Math.round((count / Math.max(1, registryFarmers.length)) * 100);
                      return (
                        <div key={crop} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#061811]">{crop}</span>
                            <span className="font-mono text-[#15803D] tabular-nums">
                              {count} registered holdings ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#DCFCE7] overflow-hidden">
                            <div
                              className="h-full bg-[#15803D] rounded-full"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 p-4 rounded-xl border border-[#E0E6E1] bg-[#F8FAF8] space-y-3">
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    Agronomic &amp; Pest Surveillance Dispatch
                  </h3>
                  <textarea
                    rows={3}
                    value={arcnAlertNote}
                    onChange={(e) => setArcnAlertNote(e.target.value)}
                    className="w-full p-2.5 text-xs bg-white border border-[#DCE3DE] rounded-lg text-[#061811]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#15803D] font-medium">
                      {arcnDispatched
                        ? '✓ Surveillance advisory pushed to farmer feeds.'
                        : 'Synced with Component 2.1 soil & seed guidelines.'}
                    </span>
                    <button
                      type="button"
                      onClick={handleDispatchArcnAlert}
                      className="h-9 px-3.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Dispatch Advisory
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. BOA / NADF WORKBENCH */}
          {selectedAgency === 'boa' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#061811]">
                    BOA / NADF Controlled Escrow, Warehouse eWRs &amp; Credit Ledger
                  </h3>
                  <p className="text-xs text-[#5D6E65]">
                    Live roll-up from marketplace escrow orders, dry/cold electronic warehouse receipts, and NAGS-AP subsidy vouchers.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                  <div className="bg-[#FFFBEB] px-4 py-2.5 text-xs font-bold text-[#78350F]">
                    Active Electronic Warehouse Receipts ({warehouseIntakes.length})
                  </div>
                  {warehouseIntakes.slice(0, 4).map((w) => (
                    <div
                      key={w.id}
                      className="p-3 flex items-center justify-between gap-2 text-xs bg-white"
                    >
                      <div>
                        <div className="font-mono font-bold text-[#B45309]">{w.receiptNumber}</div>
                        <div className="font-semibold text-[#061811]">
                          {w.farmerName} · {w.netWeightMT} MT {w.crop}
                        </div>
                        <div className="text-[11px] text-[#5D6E65]">
                          {w.warehouseLocation} {w.isColdStorage ? `(${w.storageTempC}°C Cold)` : ''}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="font-bold text-[#061811]">
                          ₦{w.totalValuationNaira.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-[#059669]">Collateral Active</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border border-[#E0E6E1] rounded-xl overflow-hidden divide-y divide-[#E0E6E1]">
                  <div className="bg-[#FFFBEB] px-4 py-2.5 text-xs font-bold text-[#78350F]">
                    Active Smallholder Credit &amp; Escrow Pipeline ({loans.length} Loans / {orders.length} Trades)
                  </div>
                  {loans.slice(0, 4).map((ln) => (
                    <div
                      key={ln.id}
                      className="p-3 flex items-center justify-between gap-2 text-xs bg-white"
                    >
                      <div>
                        <div className="font-heading font-semibold text-[#061811]">
                          {ln.applicantName} ({ln.applicantState})
                        </div>
                        <div className="text-[11px] text-[#5D6E65]">{ln.purpose}</div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="font-bold text-[#061811]">
                          ₦{ln.amount.toLocaleString()}
                        </div>
                        <span className="text-[10px] font-bold uppercase text-[#059669]">
                          {ln.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Event-Driven Telemetry Console */}
      <div className="bg-[#04120D] text-white rounded-2xl border border-white/10 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <h3 className="font-heading font-bold text-base text-white">
                Event-Driven Ecosystem Telemetry Stream
              </h3>
            </div>
            <p className="text-xs text-[#9BB2A5] mt-0.5">
              Real-time events emitted automatically by Farmer, Cooperative, Buyer, Supplier, and Transporter actions across the platform.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStreamFilter('selected')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                streamFilter === 'selected'
                  ? 'bg-[#10B981] text-[#041710] font-bold'
                  : 'bg-white/10 hover:bg-white/15 text-[#C8D3CC]'
              }`}
            >
              {activeAgencyMeta.acronym} Feed (
              {telemetryEvents.filter((e) => e.targetAgency === selectedAgency).length})
            </button>
            <button
              type="button"
              onClick={() => setStreamFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                streamFilter === 'all'
                  ? 'bg-[#10B981] text-[#041710] font-bold'
                  : 'bg-white/10 hover:bg-white/15 text-[#C8D3CC]'
              }`}
            >
              All Agencies ({telemetryEvents.length})
            </button>
          </div>
        </div>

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
                    <span className="font-mono text-[#10B981] tabular-nums font-semibold">
                      {ev.timestamp}
                    </span>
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
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      ev.status === 'flagged'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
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
