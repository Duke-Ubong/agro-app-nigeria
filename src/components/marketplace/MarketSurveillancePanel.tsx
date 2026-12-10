import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Listing, PriceIntegrityStatus } from '../../types';

interface MarketSurveillancePanelProps {
  agencyLabel: string;
  inspectorName: string;
  compact?: boolean;
}

function integrityLabel(status?: PriceIntegrityStatus): {
  text: string;
  textColor: string;
  rowAccent: string;
} {
  switch (status) {
    case 'flagged':
      return {
        text: 'Price Alert (>20% NBS)',
        textColor: 'text-[#B91C1C] font-bold',
        rowAccent: 'bg-[#FEF2F2]/60',
      };
    case 'watchlist':
      return {
        text: 'Watchlist (10–20% Var)',
        textColor: 'text-[#B45309] font-semibold',
        rowAccent: 'bg-[#FFFBEB]/50',
      };
    case 'suspended':
      return {
        text: 'Suspended by Regulator',
        textColor: 'text-[#6B7280] font-semibold line-through',
        rowAccent: 'bg-[#F3F4F6]/80',
      };
    case 'cleared':
      return {
        text: 'Cleared Exception',
        textColor: 'text-[#047857] font-semibold',
        rowAccent: '',
      };
    default:
      return {
        text: 'Within NBS Band',
        textColor: 'text-[#047857] font-medium',
        rowAccent: '',
      };
  }
}

export const MarketSurveillancePanel: React.FC<MarketSurveillancePanelProps> = ({
  agencyLabel,
  inspectorName,
  compact = false,
}) => {
  const {
    listings,
    orders,
    nbsBenchmarks,
    refreshNbsBenchmarks,
    moderateListingPriceIntegrity,
  } = useApp();

  const [viewMode, setViewMode] = useState<'alerts' | 'all' | 'nbs_index'>('alerts');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const activeListings = listings.filter((l) => l.priceIntegrityStatus !== 'suspended');
    const flaggedCount = listings.filter((l) => l.priceIntegrityStatus === 'flagged').length;
    const watchlistCount = listings.filter((l) => l.priceIntegrityStatus === 'watchlist').length;
    const suspendedCount = listings.filter((l) => l.priceIntegrityStatus === 'suspended').length;
    const compliantCount = activeListings.filter(
      (l) => l.priceIntegrityStatus === 'within_band' || l.priceIntegrityStatus === 'cleared' || !l.priceIntegrityStatus
    ).length;
    const compliancePct =
      activeListings.length > 0 ? Math.round((compliantCount / activeListings.length) * 100) : 100;

    const totalOrderVolumeNaira = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    const settledVolumeNaira = orders
      .filter((o) => o.status === 'completed' || o.status === 'delivered')
      .reduce((sum, o) => sum + o.totalPrice, 0);
    const activeTransitCount = orders.filter(
      (o) => o.status === 'in_transit' || o.status === 'accepted' || o.status === 'pending'
    ).length;

    return {
      activeCount: activeListings.length,
      flaggedCount,
      watchlistCount,
      suspendedCount,
      compliancePct,
      totalOrderVolumeNaira,
      settledVolumeNaira,
      activeTransitCount,
    };
  }, [listings, orders]);

  const filteredListings: Listing[] = useMemo(() => {
    if (viewMode === 'alerts') {
      return listings.filter(
        (l) =>
          l.priceIntegrityStatus === 'flagged' ||
          l.priceIntegrityStatus === 'watchlist' ||
          l.priceIntegrityStatus === 'suspended'
      );
    }
    return listings;
  }, [listings, viewMode]);

  const handleSyncNbs = () => {
    refreshNbsBenchmarks(`${agencyLabel} · ${inspectorName}`);
    setStatusFeedback('Synchronized live NBS Agro-Watch commodity, input & freight benchmarks.');
    setTimeout(() => setStatusFeedback(null), 4000);
  };

  const handleModerate = (listing: Listing, action: 'suspend' | 'clear') => {
    moderateListingPriceIntegrity(listing.id, action, `${inspectorName} (${agencyLabel})`);
    setStatusFeedback(
      action === 'suspend'
        ? `Suspended "${listing.title}" from active marketplace trading and notified NITDA catalog registry.`
        : `Cleared "${listing.title}" as a verified regional market exception.`
    );
    setTimeout(() => setStatusFeedback(null), 4000);
  };

  const lastSyncedLabel = nbsBenchmarks[0]?.lastSyncedAt
    ? new Date(nbsBenchmarks[0].lastSyncedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Live';

  return (
    <div className="bg-white border border-[#DCE3DE] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7ECE8]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
            {agencyLabel} · Real-Time NBS Price &amp; Fairness Surveillance
          </div>
          <h3 className="font-heading font-bold text-base sm:text-lg text-[#061811] mt-0.5">
            Marketplace Price Corridor, Transaction Flow &amp; Participant Integrity
          </h3>
          <p className="text-xs text-[#5D6E65]">
            Live National Bureau of Statistics (NBS) reference bands cross-checked against every product, input, RFQ, and freight tariff.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-[#5D6E65] tabular-nums">
            NBS Sync: {lastSyncedLabel}
          </span>
          <button
            type="button"
            onClick={handleSyncNbs}
            className="h-9 px-3.5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">sync</span>
            <span>Sync NBS Feed</span>
          </button>
        </div>
      </div>

      {statusFeedback && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] font-medium flex items-center justify-between gap-2">
          <span>{statusFeedback}</span>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="text-[#065F46] hover:text-[#041710] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {/* Surveillance KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E0E6E1] space-y-1">
          <div className="text-[11px] text-[#5D6E65] font-medium">NBS Fair-Band Compliance</div>
          <div className="font-heading font-bold text-xl text-[#061811] tabular-nums">
            {metrics.compliancePct}%
          </div>
          <div className="text-[11px] text-[#059669]">
            {metrics.activeCount} active catalog listings
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E0E6E1] space-y-1">
          <div className="text-[11px] text-[#5D6E65] font-medium">Price Alerts &amp; Watchlist</div>
          <div
            className={`font-heading font-bold text-xl tabular-nums ${
              metrics.flaggedCount > 0 ? 'text-[#B91C1C]' : 'text-[#061811]'
            }`}
          >
            {metrics.flaggedCount} Alerts · {metrics.watchlistCount} Watch
          </div>
          <div className="text-[11px] text-[#5D6E65]">
            {metrics.suspendedCount} suspended by regulators
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E0E6E1] space-y-1">
          <div className="text-[11px] text-[#5D6E65] font-medium">Escrow Transaction Flow</div>
          <div className="font-heading font-bold text-xl text-[#061811] tabular-nums">
            ₦{(metrics.totalOrderVolumeNaira / 1_000_000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-[#059669] tabular-nums">
            {orders.length} active trade &amp; service contracts
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E0E6E1] space-y-1">
          <div className="text-[11px] text-[#5D6E65] font-medium">Settled vs In-Transit</div>
          <div className="font-heading font-bold text-xl text-[#061811] tabular-nums">
            ₦{(metrics.settledVolumeNaira / 1_000_000).toFixed(2)}M Settled
          </div>
          <div className="text-[11px] text-[#5D6E65] tabular-nums">
            {metrics.activeTransitCount} orders in escrow / transit
          </div>
        </div>
      </div>

      {/* Transaction Flow Pipeline Breakdown */}
      {!compact && (
        <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E0E6E1] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-heading font-bold text-[#061811]">
              Live Escrow &amp; Settlement Pipeline
            </span>
            <span className="text-[11px] font-mono text-[#5D6E65] tabular-nums">
              {orders.length} Total Contracts Tracked
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              {
                label: '1. Escrow Locked',
                count: orders.filter((o) => o.status === 'pending').length,
                amount: orders
                  .filter((o) => o.status === 'pending')
                  .reduce((s, o) => s + o.totalPrice, 0),
              },
              {
                label: '2. Accepted / Dispatch',
                count: orders.filter((o) => o.status === 'accepted').length,
                amount: orders
                  .filter((o) => o.status === 'accepted')
                  .reduce((s, o) => s + o.totalPrice, 0),
              },
              {
                label: '3. In Transit (GPS)',
                count: orders.filter((o) => o.status === 'in_transit').length,
                amount: orders
                  .filter((o) => o.status === 'in_transit')
                  .reduce((s, o) => s + o.totalPrice, 0),
              },
              {
                label: '4. Settled Payout',
                count: orders.filter((o) => o.status === 'delivered' || o.status === 'completed').length,
                amount: orders
                  .filter((o) => o.status === 'delivered' || o.status === 'completed')
                  .reduce((s, o) => s + o.totalPrice, 0),
              },
            ].map((stage) => (
              <div
                key={stage.label}
                className="p-2.5 rounded-lg bg-white border border-[#E0E6E1] space-y-0.5"
              >
                <div className="text-[11px] font-semibold text-[#5D6E65]">{stage.label}</div>
                <div className="font-heading font-bold text-sm text-[#061811] tabular-nums">
                  {stage.count} Trades · ₦{(stage.amount / 1_000_000).toFixed(2)}M
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('alerts')}
            className={`h-9 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
              viewMode === 'alerts'
                ? 'bg-[#061811] text-white border-[#061811]'
                : 'bg-white text-[#44544C] border-[#DCE3DE] hover:bg-[#F8FAF8]'
            }`}
          >
            Price Alerts &amp; Watchlist ({metrics.flaggedCount + metrics.watchlistCount + metrics.suspendedCount})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`h-9 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
              viewMode === 'all'
                ? 'bg-[#061811] text-white border-[#061811]'
                : 'bg-white text-[#44544C] border-[#DCE3DE] hover:bg-[#F8FAF8]'
            }`}
          >
            All Market Listings ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('nbs_index')}
            className={`h-9 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
              viewMode === 'nbs_index'
                ? 'bg-[#061811] text-white border-[#061811]'
                : 'bg-white text-[#44544C] border-[#DCE3DE] hover:bg-[#F8FAF8]'
            }`}
          >
            NBS Reference Index ({nbsBenchmarks.length})
          </button>
        </div>
      </div>

      {/* Table Views */}
      {viewMode === 'nbs_index' ? (
        <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAF8] text-[#55695E] font-bold border-b border-[#E0E6E1]">
                <th className="p-3">Commodity / Agro-Service</th>
                <th className="p-3">Category · Unit</th>
                <th className="p-3 text-right">Fair Floor</th>
                <th className="p-3 text-right">NBS Midpoint</th>
                <th className="p-3 text-right">Fair Ceiling</th>
                <th className="p-3 text-right">30d Trend</th>
                <th className="p-3">NBS Market Hub</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E6E1]">
              {nbsBenchmarks.map((row) => (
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
                  <td className="p-3 text-[#5D6E65] text-[11px]">{row.referenceMarket}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border border-[#E0E6E1] rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAF8] text-[#55695E] font-bold border-b border-[#E0E6E1]">
                <th className="p-3">Listing &amp; Seller</th>
                <th className="p-3">Role · Location</th>
                <th className="p-3 text-right">Listed Ask</th>
                <th className="p-3 text-right">NBS Ref</th>
                <th className="p-3 text-right">Variance</th>
                <th className="p-3">Integrity Status</th>
                <th className="p-3 text-right">Regulator Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E6E1]">
              {filteredListings.map((item) => {
                const meta = integrityLabel(item.priceIntegrityStatus);
                const deviation = item.nbsDeviationPercent ?? 0;
                return (
                  <tr key={item.id} className={`hover:bg-[#F9FAF9] ${meta.rowAccent}`}>
                    <td className="p-3">
                      <div className="font-semibold text-[#061811]">{item.title}</div>
                      <div className="text-[11px] text-[#5D6E65]">
                        {item.sellerName} · {item.availableQuantity} {item.unit} avail
                      </div>
                      {item.regulatorNote && (
                        <div className="text-[10px] text-[#6B7280] mt-0.5 max-w-xs">
                          {item.regulatorNote}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-[#44544C]">
                      <div className="capitalize font-medium">{item.sellerRole.replace('_', ' ')}</div>
                      <div className="text-[11px] text-[#6B7280]">{item.locationState}</div>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-[#061811]">
                      ₦{item.price.toLocaleString()}
                      <span className="block text-[10px] font-normal text-[#6B7280]">/{item.unit}</span>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-[#44544C]">
                      {item.nbsReferenceNaira ? `₦${item.nbsReferenceNaira.toLocaleString()}` : '—'}
                    </td>
                    <td
                      className={`p-3 text-right font-mono tabular-nums font-bold ${
                        Math.abs(deviation) > 20
                          ? 'text-[#B91C1C]'
                          : Math.abs(deviation) >= 10
                          ? 'text-[#B45309]'
                          : 'text-[#047857]'
                      }`}
                    >
                      {deviation > 0 ? `+${deviation}%` : `${deviation}%`}
                    </td>
                    <td className={`p-3 text-[11px] ${meta.textColor}`}>{meta.text}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.priceIntegrityStatus !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => handleModerate(item, 'suspend')}
                            className="h-8 px-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Suspend
                          </button>
                        )}
                        {(item.priceIntegrityStatus === 'flagged' ||
                          item.priceIntegrityStatus === 'watchlist' ||
                          item.priceIntegrityStatus === 'suspended') && (
                          <button
                            type="button"
                            onClick={() => handleModerate(item, 'clear')}
                            className="h-8 px-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Clear Exception
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredListings.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-xs text-[#5D6E65]">
                    All active marketplace listings are currently within NBS fair price corridors.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
