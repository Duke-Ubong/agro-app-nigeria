import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Listing, ListingType, NonGovParticipantRole } from '../../types';
import {
  ROLE_MARKETPLACE_PROFILES,
  inferListingTargets,
} from '../../data/nbsMarketData';
import { MarketSurveillancePanel } from '../../components/marketplace/MarketSurveillancePanel';

const NIGERIAN_STATES = [
  'All States',
  'Benue State',
  'Kaduna State',
  'Kano State',
  'Ogun State',
  'Lagos State',
  'Plateau State',
  'FCT Abuja',
  'Enugu State',
  'Ondo State',
];

const NON_GOV_ROLES: NonGovParticipantRole[] = [
  'farmer',
  'cooperative',
  'buyer',
  'supplier',
  'transporter',
];

function isNonGovRole(role: string): role is NonGovParticipantRole {
  return NON_GOV_ROLES.includes(role as NonGovParticipantRole);
}

function getListingVisualMeta(listing: Listing): {
  icon: string;
  typeLabel: string;
  actionLabel: string;
  accentBg: string;
  accentText: string;
} {
  const inferred = inferListingTargets(listing);
  switch (inferred.listingType) {
    case 'inputs':
      return {
        icon: 'science',
        typeLabel: 'Certified Input',
        actionLabel: 'Order Inputs',
        accentBg: 'bg-[#ECFDF5]',
        accentText: 'text-[#065F46]',
      };
    case 'service':
      return {
        icon: 'build',
        typeLabel: 'Agro-Service',
        actionLabel: 'Book Service',
        accentBg: 'bg-[#EFF6FF]',
        accentText: 'text-[#1D4ED8]',
      };
    case 'rfq':
      return {
        icon: 'request_quote',
        typeLabel: 'Buyer Off-Take RFQ',
        actionLabel: 'Commit Supply',
        accentBg: 'bg-[#FFFBEB]',
        accentText: 'text-[#B45309]',
      };
    case 'freight_slot':
      return {
        icon: 'local_shipping',
        typeLabel: 'Freight & Cold-Van Slot',
        actionLabel: 'Book Capacity',
        accentBg: 'bg-[#ECFEFF]',
        accentText: 'text-[#0E7490]',
      };
    default:
      return {
        icon: 'inventory_2',
        typeLabel: 'Commodity Lot',
        actionLabel: 'Buy Produce',
        accentBg: 'bg-[#F0F7F3]',
        accentText: 'text-[#012d1d]',
      };
  }
}

function getPriceComparisonText(listing: Listing): {
  summary: string;
  toneClass: string;
} {
  const dev = listing.nbsDeviationPercent ?? 0;
  const ref = listing.nbsReferenceNaira;
  if (!ref) {
    return { summary: 'Standard Market Rate', toneClass: 'text-[#5D6E65]' };
  }
  const signed = `${dev > 0 ? '+' : ''}${dev}%`;
  if (listing.priceIntegrityStatus === 'flagged') {
    return {
      summary: `NBS Ref ₦${ref.toLocaleString()} · ${signed} Alert`,
      toneClass: 'text-[#B91C1C] font-bold',
    };
  }
  if (listing.priceIntegrityStatus === 'watchlist') {
    return {
      summary: `NBS Ref ₦${ref.toLocaleString()} · ${signed} Watch`,
      toneClass: 'text-[#B45309] font-semibold',
    };
  }
  if (listing.priceIntegrityStatus === 'cleared') {
    return {
      summary: `NBS Ref ₦${ref.toLocaleString()} · Regulator Cleared`,
      toneClass: 'text-[#047857] font-semibold',
    };
  }
  return {
    summary: `NBS Ref ₦${ref.toLocaleString()} · ${signed} Fair Band`,
    toneClass: 'text-[#047857] font-medium',
  };
}

export const MarketplaceView: React.FC = () => {
  const { listings, nbsBenchmarks, refreshNbsBenchmarks, createOrder, setActiveView } = useApp();
  const { user } = useAuth();

  const participantRole: NonGovParticipantRole | null = isNonGovRole(user.role)
    ? user.role
    : null;

  // Regulators & Ministry Administrators see full Market Oversight & NBS Surveillance
  if (!participantRole) {
    return (
      <div className="space-y-6">
        <div className="bg-[#061811] text-white p-5 sm:p-6 rounded-2xl border border-white/10 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
            FMAFS · BOA · NITDA · NBS Market Integrity Oversight
          </div>
          <h1 className="font-heading font-bold text-2xl">
            National Agricultural Market &amp; Price Surveillance
          </h1>
          <p className="text-xs sm:text-sm text-[#C8D3CC] max-w-3xl">
            Monitor real-time commodity, input, agro-service, and logistics pricing against National Bureau of Statistics (NBS) corridors, track escrow liquidity, and resolve anomalies.
          </p>
        </div>

        <MarketSurveillancePanel
          agencyLabel="Regulatory Market Oversight"
          inspectorName={user.name}
        />
      </div>
    );
  }

  const profile = ROLE_MARKETPLACE_PROFILES[participantRole];

  const [activeTab, setActiveTab] = useState<'needs' | 'supply' | 'nbs' | 'all'>('needs');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState<string>('All States');
  const [typeFilter, setTypeFilter] = useState<'all' | ListingType>('all');
  const [nbsCategoryFilter, setNbsCategoryFilter] = useState<string>('All');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [orderQuantity, setOrderQuantity] = useState<number>(10);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // Role-matched top 4 NBS ticker items
  const roleNbsHighlights = useMemo(() => {
    const preferredIds: Record<NonGovParticipantRole, string[]> = {
      farmer: ['nbs_maize_bag', 'nbs_npk_bag', 'nbs_tractor_ha', 'nbs_soil_test'],
      cooperative: ['nbs_soybeans_mt', 'nbs_cassava_mt', 'nbs_cold_storage', 'nbs_freight_mt'],
      buyer: ['nbs_maize_bag', 'nbs_rice_bag', 'nbs_yam_bag', 'nbs_reefer_trip'],
      supplier: ['nbs_npk_bag', 'nbs_hybrid_seed', 'nbs_soil_test', 'nbs_freight_mt'],
      transporter: ['nbs_freight_mt', 'nbs_reefer_trip', 'nbs_maize_bag', 'nbs_tomato_crate'],
    };
    const ids = preferredIds[participantRole];
    return ids
      .map((id) => nbsBenchmarks.find((b) => b.id === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));
  }, [participantRole, nbsBenchmarks]);

  const activeCatalog = useMemo(
    () => listings.filter((l) => l.priceIntegrityStatus !== 'suspended'),
    [listings]
  );

  // 1. Demand items specifically relevant to this non-gov role
  const needsListings = useMemo(() => {
    return activeCatalog.filter((l) => {
      if (l.sellerId === user.id) return false;
      const inferred = inferListingTargets(l);
      const matchesRole = inferred.targetRoles.includes(participantRole);
      if (!matchesRole) return false;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.cropType.toLowerCase().includes(q) ||
        l.locationState.toLowerCase().includes(q) ||
        l.sellerName.toLowerCase().includes(q);
      const matchesState = selectedState === 'All States' || l.locationState === selectedState;
      const matchesType = typeFilter === 'all' || inferred.listingType === typeFilter;
      return matchesSearch && matchesState && matchesType;
    });
  }, [activeCatalog, user.id, participantRole, searchTerm, selectedState, typeFilter]);

  // 2. Supply items created by this user or matching this role's offerings
  const supplyListings = useMemo(() => {
    return listings.filter((l) => {
      const isMine = l.sellerId === user.id || l.sellerName === user.name;
      const isMyRoleOffer = l.sellerRole === participantRole;
      if (!isMine && !isMyRoleOffer) return false;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.cropType.toLowerCase().includes(q) ||
        l.locationState.toLowerCase().includes(q);
      return matchesSearch;
    });
  }, [listings, user.id, user.name, participantRole, searchTerm]);

  // 3. Full Browse All catalog
  const allListings = useMemo(() => {
    return activeCatalog.filter((l) => {
      const inferred = inferListingTargets(l);
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.cropType.toLowerCase().includes(q) ||
        l.locationState.toLowerCase().includes(q) ||
        l.sellerName.toLowerCase().includes(q);
      const matchesState = selectedState === 'All States' || l.locationState === selectedState;
      const matchesType = typeFilter === 'all' || inferred.listingType === typeFilter;
      return matchesSearch && matchesState && matchesType;
    });
  }, [activeCatalog, searchTerm, selectedState, typeFilter]);

  const filteredBenchmarks = useMemo(() => {
    return nbsBenchmarks.filter((b) => {
      const matchesCat = nbsCategoryFilter === 'All' || b.category === nbsCategoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        b.commodityOrService.toLowerCase().includes(q) ||
        b.referenceMarket.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [nbsBenchmarks, nbsCategoryFilter, searchTerm]);

  const displayedListings =
    activeTab === 'needs' ? needsListings : activeTab === 'supply' ? supplyListings : allListings;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;
    createOrder(selectedListing.id, orderQuantity, user);
    setIsSuccessModalOpen(true);
  };

  const renderListingCard = (item: Listing, isSupplyTab: boolean) => {
    const visual = getListingVisualMeta(item);
    const nbsInfo = getPriceComparisonText(item);
    const isOwn = item.sellerId === user.id || item.sellerName === user.name;
    const isSuspended = item.priceIntegrityStatus === 'suspended';

    return (
      <div
        key={item.id}
        className="bg-white border border-[#DCE3DE] rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[#012d1d] transition-colors"
      >
        <div className="space-y-3">
          {/* Card Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-lg ${visual.accentBg} ${visual.accentText} flex items-center justify-center shrink-0`}
              >
                <span className="material-symbols-outlined text-[20px]">{visual.icon}</span>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#5D6E65] truncate">
                  {visual.typeLabel} · {item.category}
                </div>
                <div className="text-[11px] font-medium text-[#1E2922] truncate">
                  {item.locationState}
                  {item.locationLga ? ` · ${item.locationLga}` : ''}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0 text-[11px] font-mono tabular-nums text-[#5D6E65]">
              ★ {item.rating.toFixed(1)}
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-1">
            <h3 className="font-heading font-bold text-sm text-[#061811] leading-snug">
              {item.title}
            </h3>
            <p className="text-xs text-[#44544C] line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Service specs or transport corridor */}
          {(item.serviceSpecs || item.corridor || item.grade) && (
            <div className="p-2.5 rounded-lg bg-[#F8FAF8] border border-[#E7ECE8] text-[11px] text-[#44544C] space-y-0.5">
              {item.serviceSpecs && (
                <div className="font-medium text-[#061811]">{item.serviceSpecs}</div>
              )}
              {item.corridor && (
                <div>
                  Corridor: <strong className="text-[#012d1d]">{item.corridor}</strong>
                </div>
              )}
              {item.grade && (
                <div className="text-[#5D6E65]">
                  Standard: <span className="text-[#1E2922] font-medium">{item.grade}</span>
                  {item.moistureContent ? ` · Moisture ${item.moistureContent}` : ''}
                </div>
              )}
            </div>
          )}

          {/* Seller & Quantity Metadata */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EEF2EF] text-[11px]">
            <div>
              <div className="text-[#687970]">Provider</div>
              <div className="font-semibold text-[#061811] truncate">
                {item.sellerName}
                {item.sellerVerified ? ' ✓' : ''}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[#687970]">Available</div>
              <div className="font-mono font-semibold text-[#061811] tabular-nums">
                {item.availableQuantity.toLocaleString()} {item.unit}
              </div>
            </div>
          </div>

          {/* Live NBS Benchmark Surveillance Indicator */}
          <div className={`text-[11px] font-mono tabular-nums ${nbsInfo.toneClass}`}>
            {nbsInfo.summary}
          </div>
          {isSuspended && item.regulatorNote && (
            <div className="text-[11px] text-[#B91C1C] bg-[#FEF2F2] p-2 rounded-lg border border-red-200">
              {item.regulatorNote}
            </div>
          )}
        </div>

        {/* Footer Price & Action */}
        <div className="pt-3 border-t border-[#E7ECE8] flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] text-[#687970] uppercase font-semibold">Rate / Unit</div>
            <div className="font-heading font-bold text-base text-[#012d1d] tabular-nums">
              ₦{item.price.toLocaleString()}
              <span className="text-[11px] font-normal text-[#5D6E65]"> / {item.unit}</span>
            </div>
          </div>

          {isSuspended ? (
            <span className="text-[11px] font-semibold text-[#B91C1C]">Suspended</span>
          ) : isSupplyTab && isOwn ? (
            <span className="text-[11px] font-semibold text-[#047857]">Active Listing</span>
          ) : isOwn ? (
            <span className="text-[11px] font-semibold text-[#5D6E65]">Your Listing</span>
          ) : (
            <button
              type="button"
              disabled={item.availableQuantity <= 0}
              onClick={() => {
                setSelectedListing(item);
                setOrderQuantity(Math.min(item.availableQuantity, item.minOrder || 1));
              }}
              className="h-9 px-3.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] disabled:bg-[#E2E8F0] disabled:text-[#64748B] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {item.availableQuantity <= 0 ? 'Fulfilled' : visual.actionLabel}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Role-Tailored Header & Live NBS Ticker */}
      <div className="bg-[#012d1d] text-white p-5 sm:p-6 rounded-2xl border border-[#1b4332] space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#86af99]">
              NBS Agro-Watch Live Pricing · BOA &amp; NITDA Escrow Surveillance
            </div>
            <h1 className="font-heading font-bold text-xl sm:text-2xl text-white">
              {profile.portalTitle}
            </h1>
            <p className="text-xs text-[#C8D3CC] max-w-3xl leading-relaxed">
              {profile.portalSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveView('create_listing')}
            className="h-10 px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#041710] text-xs font-heading font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>{profile.supplyCtaLabel}</span>
          </button>
        </div>

        {/* Real-Time NBS Price Corridor Bar */}
        <div className="p-3.5 rounded-xl bg-[#0A241A] border border-white/10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-heading font-bold text-[#c1ecd4] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[#10B981]">monitoring</span>
              <span>NBS Real-Time Benchmarks for Your Role</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('nbs')}
              className="text-[11px] font-semibold text-[#10B981] hover:underline cursor-pointer"
            >
              Open Full NBS Price Table →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {roleNbsHighlights.map((b) => (
              <div
                key={b.id}
                className="p-2.5 rounded-lg bg-[#041710]/80 border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-white truncate">
                    {b.commodityOrService}
                  </div>
                  <div className="text-[10px] text-[#9BB2A5] font-mono tabular-nums">
                    Band: ₦{b.minFairNaira.toLocaleString()}–₦{b.maxFairNaira.toLocaleString()}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-xs text-[#10B981] tabular-nums">
                    ₦{b.nbsBenchmarkNaira.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-[#9BB2A5] font-mono tabular-nums">
                    /{b.unit} ({b.changePercent30d > 0 ? `+${b.changePercent30d}%` : `${b.changePercent30d}%`})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Role-First Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('needs')}
            className={`h-9 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              activeTab === 'needs'
                ? 'bg-white text-[#012d1d]'
                : 'bg-[#1b4332] text-[#c1ecd4] hover:text-white'
            }`}
          >
            {profile.needsTabLabel} ({needsListings.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('supply')}
            className={`h-9 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              activeTab === 'supply'
                ? 'bg-white text-[#012d1d]'
                : 'bg-[#1b4332] text-[#c1ecd4] hover:text-white'
            }`}
          >
            {profile.supplyTabLabel} ({supplyListings.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('nbs')}
            className={`h-9 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              activeTab === 'nbs'
                ? 'bg-white text-[#012d1d]'
                : 'bg-[#1b4332] text-[#c1ecd4] hover:text-white'
            }`}
          >
            NBS Live Benchmarks ({nbsBenchmarks.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`h-9 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              activeTab === 'all'
                ? 'bg-white text-[#012d1d]'
                : 'bg-[#1b4332] text-[#c1ecd4] hover:text-white'
            }`}
          >
            Browse All ({activeCatalog.length})
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#DCE3DE] rounded-xl p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2 relative">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#687970] text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                activeTab === 'nbs'
                  ? 'Filter NBS benchmarks by commodity, input, or service...'
                  : 'Search maize, NPK fertilizer, tractor, cold room, Kano, Kaduna...'
              }
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#DCE3DE] text-xs text-[#061811] placeholder-[#687970] focus:outline-none focus:border-[#012d1d]"
            />
          </div>

          {activeTab === 'nbs' ? (
            <select
              value={nbsCategoryFilter}
              onChange={(e) => setNbsCategoryFilter(e.target.value)}
              className="h-10 px-3 rounded-lg border border-[#DCE3DE] bg-white text-xs font-semibold text-[#061811]"
            >
              {['All', 'Grains', 'Tubers', 'Vegetables', 'Inputs', 'Agro Services', 'Freight & Cold-Chain'].map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                )
              )}
            </select>
          ) : (
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="h-10 px-3 rounded-lg border border-[#DCE3DE] bg-white text-xs font-semibold text-[#061811]"
            >
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
        </div>

        {(activeTab === 'needs' || activeTab === 'all') && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'produce', label: 'Produce Lots' },
                { id: 'inputs', label: 'Certified Inputs' },
                { id: 'service', label: 'Agro-Services' },
                { id: 'rfq', label: 'Buyer RFQs' },
                { id: 'freight_slot', label: 'Freight & Cold-Van' },
              ] as { id: 'all' | ListingType; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  typeFilter === opt.id
                    ? 'bg-[#012d1d] text-white border-[#012d1d]'
                    : 'bg-[#F8FAF8] text-[#44544C] border-[#DCE3DE] hover:bg-[#EEF2EF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB CONTENT: Supply Banner when on Sell/Services tab */}
      {activeTab === 'supply' && (
        <div className="bg-white border border-[#DCE3DE] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-sm text-[#061811]">
              {profile.supplyTabLabel}
            </h2>
            <p className="text-xs text-[#5D6E65] mt-0.5">{profile.supplyDescription}</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('create_listing')}
            className="h-9 px-4 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
          >
            + {profile.supplyCtaLabel}
          </button>
        </div>
      )}

      {/* TAB CONTENT: NBS Live Benchmarks Table */}
      {activeTab === 'nbs' ? (
        <div className="bg-white border border-[#DCE3DE] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E7ECE8] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-heading font-bold text-sm text-[#061811]">
                National Bureau of Statistics (NBS) Live Reference Corridors
              </h2>
              <p className="text-xs text-[#5D6E65]">
                Every marketplace transaction is benchmarked against these farmgate floors and fair ceilings monitored by BOA and NITDA.
              </p>
            </div>
            <button
              type="button"
              onClick={() => refreshNbsBenchmarks(user.name)}
              className="h-9 px-3 rounded-lg border border-[#DCE3DE] bg-[#F8FAF8] hover:bg-[#EEF2EF] text-xs font-semibold text-[#061811] flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">sync</span>
              <span>Refresh NBS Feed</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8FAF8] text-[#55695E] font-bold border-b border-[#E0E6E1]">
                  <th className="p-3">Commodity / Agro-Service</th>
                  <th className="p-3">Category · Unit</th>
                  <th className="p-3 text-right">Fair Floor</th>
                  <th className="p-3 text-right">NBS Benchmark</th>
                  <th className="p-3 text-right">Fair Ceiling</th>
                  <th className="p-3 text-right">30d Change</th>
                  <th className="p-3">Reference Market</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E6E1]">
                {filteredBenchmarks.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F9FAF9]">
                    <td className="p-3 font-semibold text-[#061811]">{row.commodityOrService}</td>
                    <td className="p-3 text-[#5D6E65]">
                      {row.category} · {row.unit}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-[#44544C]">
                      ₦{row.minFairNaira.toLocaleString()}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-[#012d1d]">
                      ₦{row.nbsBenchmarkNaira.toLocaleString()}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-[#44544C]">
                      ₦{row.maxFairNaira.toLocaleString()}
                    </td>
                    <td
                      className={`p-3 text-right font-mono tabular-nums font-semibold ${
                        row.trend === 'up'
                          ? 'text-[#B45309]'
                          : row.trend === 'down'
                          ? 'text-[#047857]'
                          : 'text-[#5D6E65]'
                      }`}
                    >
                      {row.changePercent30d > 0 ? `+${row.changePercent30d}%` : `${row.changePercent30d}%`}
                    </td>
                    <td className="p-3 text-[11px] text-[#5D6E65]">{row.referenceMarket}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : displayedListings.length === 0 ? (
        <div className="bg-white border border-[#DCE3DE] rounded-xl p-8 text-center space-y-3">
          <div className="text-sm font-heading font-bold text-[#061811]">
            {activeTab === 'supply'
              ? 'No active products or services published under your profile yet'
              : profile.needsEmptyHint}
          </div>
          <p className="text-xs text-[#5D6E65] max-w-md mx-auto">
            {activeTab === 'supply'
              ? profile.supplyDescription
              : 'Reset your filters or switch to Browse All to inspect every verified commodity, input, and freight slot nationwide.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {activeTab === 'supply' ? (
              <button
                type="button"
                onClick={() => setActiveView('create_listing')}
                className="h-9 px-4 rounded-lg bg-[#012d1d] text-white text-xs font-bold cursor-pointer"
              >
                {profile.supplyCtaLabel}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedState('All States');
                    setTypeFilter('all');
                  }}
                  className="h-9 px-4 rounded-lg border border-[#DCE3DE] text-[#061811] text-xs font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className="h-9 px-4 rounded-lg bg-[#012d1d] text-white text-xs font-bold cursor-pointer"
                >
                  Browse All Listings
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedListings.map((item) => renderListingCard(item, activeTab === 'supply'))}
        </div>
      )}

      {/* Escrow Purchase / Service Booking / RFQ Commitment Modal */}
      {selectedListing && !isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedListing(null)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-[#e8e8e8] text-[#717973] cursor-pointer"
            >
              <span className="material-symbols-outlined">close</span>
            </button>

            <div className="flex items-start gap-3 pb-3 border-b border-[#e2e2e2] pr-8">
              <div
                className={`w-12 h-12 rounded-xl ${getListingVisualMeta(selectedListing).accentBg} ${getListingVisualMeta(selectedListing).accentText} flex items-center justify-center shrink-0`}
              >
                <span className="material-symbols-outlined text-[24px]">
                  {getListingVisualMeta(selectedListing).icon}
                </span>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#5D6E65]">
                  {getListingVisualMeta(selectedListing).typeLabel} · {selectedListing.locationState}
                </div>
                <h3 className="font-heading font-bold text-base text-[#012d1d]">
                  {selectedListing.title}
                </h3>
                <p className="text-xs text-[#414844]">Counterparty: {selectedListing.sellerName}</p>
              </div>
            </div>

            {selectedListing.nbsReferenceNaira && (
              <div className="p-3 rounded-xl bg-[#F8FAF8] border border-[#E0E6E1] text-xs flex items-center justify-between gap-2">
                <span className="text-[#44544C]">NBS Benchmark Surveillance</span>
                <span className={`font-mono tabular-nums ${getPriceComparisonText(selectedListing).toneClass}`}>
                  {getPriceComparisonText(selectedListing).summary}
                </span>
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1a1c1c] mb-1">
                  Quantity ({selectedListing.unit})
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setOrderQuantity(Math.max(selectedListing.minOrder, orderQuantity - 1))
                    }
                    className="w-10 h-10 rounded-lg bg-[#e8e8e8] font-bold text-lg hover:bg-[#c1c8c2] cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={selectedListing.minOrder}
                    max={selectedListing.availableQuantity}
                    value={orderQuantity}
                    onChange={(e) =>
                      setOrderQuantity(
                        Math.max(
                          selectedListing.minOrder,
                          Math.min(
                            selectedListing.availableQuantity,
                            parseInt(e.target.value, 10) || selectedListing.minOrder
                          )
                        )
                      )
                    }
                    className="flex-1 h-10 text-center font-mono font-bold text-sm rounded-lg border border-[#717973] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setOrderQuantity(
                        Math.min(selectedListing.availableQuantity, orderQuantity + 1)
                      )
                    }
                    className="w-10 h-10 rounded-lg bg-[#e8e8e8] font-bold text-lg hover:bg-[#c1c8c2] cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <p className="text-[11px] text-[#717973] mt-1 tabular-nums">
                  Min: {selectedListing.minOrder} {selectedListing.unit} · Max available:{' '}
                  {selectedListing.availableQuantity} {selectedListing.unit}
                </p>
              </div>

              <div className="p-3 bg-[#f3f3f3] rounded-xl border border-[#c1c8c2] space-y-1 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span>
                    Subtotal ({orderQuantity} {selectedListing.unit})
                  </span>
                  <span className="font-mono font-bold">
                    ₦{(selectedListing.price * orderQuantity).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-[#717973]">
                  <span>BOA Escrow &amp; Settlement Fee (0.5%)</span>
                  <span className="font-mono">
                    ₦{Math.round(selectedListing.price * orderQuantity * 0.005).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-heading font-bold text-sm text-[#012d1d] pt-2 border-t border-[#c1c8c2]">
                  <span>Total Escrow Hold</span>
                  <span className="font-mono">
                    ₦{Math.round(selectedListing.price * orderQuantity * 1.005).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="bg-[#1b4332] text-white p-3 rounded-xl text-xs flex items-start gap-2">
                <span className="material-symbols-outlined text-[#c1ecd4] text-[18px]">
                  verified_user
                </span>
                <p className="text-[11px] text-[#c1ecd4]">
                  Funds remain in regulated BOA escrow until delivery, service completion, or digital waybill sign-off.
                </p>
              </div>

              <button
                type="submit"
                className="w-full h-11 bg-[#012d1d] text-white font-heading font-bold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-[#1b4332] transition-colors cursor-pointer"
              >
                <span>{getListingVisualMeta(selectedListing).actionLabel} &amp; Lock Escrow</span>
                <span className="material-symbols-outlined text-[18px]">lock</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 bg-[#c1ecd4] text-[#002114] rounded-full flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[32px]">check_circle</span>
            </div>
            <h3 className="font-heading font-bold text-lg text-[#012d1d]">
              Transaction Recorded &amp; Escrow Locked
            </h3>
            <p className="text-xs text-[#414844]">
              Escrow telemetry and tracking waybill have been transmitted to BOA and NITDA trade monitoring desks.
            </p>
            <button
              type="button"
              onClick={() => {
                setIsSuccessModalOpen(false);
                setSelectedListing(null);
                setActiveView('orders');
              }}
              className="w-full py-3 bg-[#012d1d] text-white font-bold text-xs rounded-xl hover:bg-[#1b4332] cursor-pointer"
            >
              Track Contract &amp; Waybill →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
