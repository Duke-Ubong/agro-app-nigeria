import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { evaluateVoucherEligibility } from '../../data/subsidyVoucherData';
import { NIGERIA_REGISTRY_LOCATIONS } from '../../data/farmerRegistryData';
import { FarmerVoucherRecord, SubsidyTranche } from '../../types';

interface SubsidyVouchersTabProps {
  onInspectFarmer: (farmerId: string) => void;
}

const VOUCHER_STATUS_META: Record<
  FarmerVoucherRecord['status'],
  { badgeClass: string; icon: string; label: string }
> = {
  Redeemed: {
    badgeClass: 'bg-[#c1ecd4] text-[#002114] border border-[#96d5b2]',
    icon: 'verified',
    label: 'Redeemed',
  },
  Issued: {
    badgeClass: 'bg-[#ffdeac] text-[#5c3700] border border-[#f2c67c]',
    icon: 'qr_code_2',
    label: 'Issued',
  },
  Blocked: {
    badgeClass: 'bg-[#ffdad6] text-[#93000a] border border-[#f5b4ad]',
    icon: 'gpp_bad',
    label: 'Blocked',
  },
};

export const SubsidyVouchersTab: React.FC<SubsidyVouchersTabProps> = ({ onInspectFarmer }) => {
  const {
    registryFarmers,
    subsidyTranches,
    farmerVouchers,
    createSubsidyTranche,
    issueFarmerVoucher,
    redeemFarmerVoucher,
  } = useApp();

  const [voucherStatusFilter, setVoucherStatusFilter] = useState<
    'All' | FarmerVoucherRecord['status']
  >('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('All States');

  // Issue Voucher Modal State
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [selectedFarmerId, setSelectedFarmerId] = useState<string>(
    registryFarmers[0]?.id || ''
  );
  const [selectedTrancheId, setSelectedTrancheId] = useState<string>(
    subsidyTranches[0]?.id || ''
  );
  const [requestedUnits, setRequestedUnits] = useState<string>('');
  const [issueFeedback, setIssueFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Create Tranche Modal State
  const [isTrancheModalOpen, setIsTrancheModalOpen] = useState(false);
  const [trancheForm, setTrancheForm] = useState({
    programmeName: 'NAGS-AP Dry Season Input Support',
    state: 'Kaduna',
    lgaHub: 'Zaria Central Agro-Depot',
    inputCategory: 'Fertilizer' as SubsidyTranche['inputCategory'],
    inputItem: 'NPK 15-15-15 Granular',
    unit: '50kg Bag',
    unitsPerHectareQuota: '2',
    subsidizedPriceNaira: '16500',
    retailPriceNaira: '42000',
    allocatedUnits: '1000',
    agroDealerName: 'Zaria Agro-Inputs & Silos Ltd',
    season: 'Dry Season 2026',
  });

  const stats = useMemo(() => {
    const totalAllocated = subsidyTranches.reduce((s, t) => s + t.allocatedUnits, 0);
    const totalRedeemedUnits = subsidyTranches.reduce((s, t) => s + t.redeemedUnits, 0);
    const redeemedVouchersCount = farmerVouchers.filter((v) => v.status === 'Redeemed').length;
    const blockedCount = farmerVouchers.filter((v) => v.status === 'Blocked').length;
    const totalSubsidyCost = farmerVouchers
      .filter((v) => v.status !== 'Blocked')
      .reduce((s, v) => s + v.subsidizedCostNaira, 0);
    return {
      totalAllocated,
      totalRedeemedUnits,
      redeemedVouchersCount,
      blockedCount,
      totalSubsidyCost,
    };
  }, [subsidyTranches, farmerVouchers]);

  const filteredTranches = useMemo(() => {
    if (stateFilter === 'All States') return subsidyTranches;
    return subsidyTranches.filter((t) => t.state === stateFilter);
  }, [subsidyTranches, stateFilter]);

  const filteredVouchers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return farmerVouchers.filter((v) => {
      if (voucherStatusFilter !== 'All' && v.status !== voucherStatusFilter) return false;
      if (stateFilter !== 'All States' && v.state !== stateFilter) return false;
      if (q) {
        const hay = `${v.voucherCode} ${v.farmerName} ${v.farmerCode} ${v.nin} ${v.trancheCode} ${v.inputItem} ${v.lga}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [farmerVouchers, voucherStatusFilter, stateFilter, searchTerm]);

  const selectedFarmer = useMemo(
    () => registryFarmers.find((f) => f.id === selectedFarmerId) || registryFarmers[0],
    [registryFarmers, selectedFarmerId]
  );

  const selectedTranche = useMemo(
    () => subsidyTranches.find((t) => t.id === selectedTrancheId) || subsidyTranches[0],
    [subsidyTranches, selectedTrancheId]
  );

  const liveEligibility = useMemo(() => {
    if (!selectedFarmer || !selectedTranche) return null;
    return evaluateVoucherEligibility(selectedFarmer, selectedTranche);
  }, [selectedFarmer, selectedTranche]);

  const handleOpenIssueModal = () => {
    const defaultFarmer = registryFarmers[0];
    const defaultTranche = subsidyTranches[0];
    if (defaultFarmer) setSelectedFarmerId(defaultFarmer.id);
    if (defaultTranche) setSelectedTrancheId(defaultTranche.id);
    setRequestedUnits('');
    setIssueFeedback(null);
    setIsIssueModalOpen(true);
  };

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer || !selectedTranche) return;
    const parsedUnits = requestedUnits ? parseInt(requestedUnits, 10) : undefined;
    const result = issueFarmerVoucher(
      selectedFarmer.id,
      selectedTranche.id,
      parsedUnits && !isNaN(parsedUnits) ? parsedUnits : undefined
    );
    setIssueFeedback({ ok: result.ok, message: result.message });
    if (result.ok) {
      setTimeout(() => {
        setIsIssueModalOpen(false);
        setIssueFeedback(null);
      }, 900);
    }
  };

  const handleCreateTrancheSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allocated = parseInt(trancheForm.allocatedUnits, 10) || 1000;
    const subPrice = parseInt(trancheForm.subsidizedPriceNaira, 10) || 16500;
    const retailPrice = parseInt(trancheForm.retailPriceNaira, 10) || 40000;
    const quotaPerHa = parseFloat(trancheForm.unitsPerHectareQuota) || 2;

    const created = createSubsidyTranche({
      programmeName: trancheForm.programmeName.trim(),
      state: trancheForm.state,
      lgaHub: trancheForm.lgaHub.trim(),
      inputCategory: trancheForm.inputCategory,
      inputItem: trancheForm.inputItem.trim(),
      unit: trancheForm.unit.trim(),
      unitsPerHectareQuota: quotaPerHa,
      subsidizedPriceNaira: subPrice,
      retailPriceNaira: retailPrice,
      allocatedUnits: allocated,
      agroDealerName: trancheForm.agroDealerName.trim(),
      season: trancheForm.season.trim(),
    });
    setSelectedTrancheId(created.id);
    setIsTrancheModalOpen(false);
  };

  const allStates = useMemo(() => {
    const s = new Set<string>(Object.keys(NIGERIA_REGISTRY_LOCATIONS));
    subsidyTranches.forEach((t) => s.add(t.state));
    return Array.from(s).sort();
  }, [subsidyTranches]);

  return (
    <div className="space-y-4">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Allocated Input Stock
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {stats.totalAllocated.toLocaleString()}
            </span>
            <span className="text-[11px] text-[#414844] tabular-nums">
              {subsidyTranches.length} active tranches
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Biometric Redemptions
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {stats.totalRedeemedUnits.toLocaleString()}
            </span>
            <span className="text-[11px] text-[#002114] bg-[#c1ecd4] px-2 py-0.5 rounded font-semibold tabular-nums">
              {stats.redeemedVouchersCount} farmer pickups
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Registry-Blocked Claims
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#93000a] tabular-nums">
              {stats.blockedCount}
            </span>
            <span className="text-[11px] text-[#717973]">Unverified holds prevented</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Subsidized Voucher Value
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              ₦{(stats.totalSubsidyCost / 1000).toFixed(0)}K
            </span>
            <span className="text-[11px] text-[#414844]">Hectare-indexed issuance</span>
          </div>
        </div>
      </div>

      {/* State Subsidy Tranches */}
      <div className="bg-white rounded-xl border border-[#c1c8c2] overflow-hidden">
        <div className="p-4 border-b border-[#e2e2e2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-base text-[#012d1d]">
              State Input Subsidy Tranches
            </h2>
            <p className="text-xs text-[#717973]">
              Registry-linked fertilizer and certified seed quotas administered through State ADP agro-depots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter tranches by State"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white text-xs font-semibold text-[#1a1c1c]"
            >
              <option value="All States">All States</option>
              {allStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setIsTrancheModalOpen(true)}
              className="h-9 px-3.5 rounded-lg border border-[#012d1d] text-[#012d1d] hover:bg-[#f0f7f3] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Open Tranche</span>
            </button>

            <button
              type="button"
              onClick={handleOpenIssueModal}
              className="h-9 px-4 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
              <span>Issue Beneficiary Voucher</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#f3f3f3] text-[#012d1d] font-bold border-b border-[#c1c8c2]">
                <th className="p-3">Tranche &amp; Programme</th>
                <th className="p-3">State / Depot Hub</th>
                <th className="p-3">Subsidized Input</th>
                <th className="p-3 text-right">Quota / Ha</th>
                <th className="p-3 text-right">Farmer Price</th>
                <th className="p-3 text-right">Redemption Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e2e2]">
              {filteredTranches.map((tranche) => {
                const pct = Math.min(
                  100,
                  Math.round((tranche.redeemedUnits / Math.max(1, tranche.allocatedUnits)) * 100)
                );
                return (
                  <tr key={tranche.id} className="hover:bg-[#f9f9f9]">
                    <td className="p-3">
                      <div className="font-bold text-[#012d1d]">{tranche.programmeName}</div>
                      <div className="text-[11px] text-[#717973] font-mono tabular-nums mt-0.5">
                        {tranche.trancheCode} · {tranche.season}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[#1a1c1c]">{tranche.state}</div>
                      <div className="text-[11px] text-[#717973] mt-0.5">{tranche.lgaHub}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[#1a1c1c]">{tranche.inputItem}</div>
                      <div className="text-[11px] text-[#717973] mt-0.5">
                        {tranche.inputCategory} · {tranche.agroDealerName}
                      </div>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {tranche.unitsPerHectareQuota} {tranche.unit}s/Ha
                    </td>
                    <td className="p-3 text-right tabular-nums">
                      <div className="font-bold text-[#012d1d]">
                        ₦{tranche.subsidizedPriceNaira.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-[#717973] line-through">
                        ₦{tranche.retailPriceNaira.toLocaleString()}
                      </div>
                    </td>
                    <td className="p-3 text-right tabular-nums min-w-[150px]">
                      <div className="flex items-center justify-end gap-2 font-mono text-[11px]">
                        <span className="font-semibold text-[#012d1d]">
                          {tranche.redeemedUnits.toLocaleString()} /{' '}
                          {tranche.allocatedUnits.toLocaleString()}
                        </span>
                        <span className="text-[#717973]">({pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#e8ece9] rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full bg-[#012d1d] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Beneficiary Voucher Ledger */}
      <div className="bg-white rounded-xl border border-[#c1c8c2] overflow-hidden">
        <div className="p-4 bg-[#f9f9f9] border-b border-[#e2e2e2] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-bold text-sm text-[#012d1d]">
              Registry-Gated Beneficiary Voucher Ledger
            </h3>
            <p className="text-[11px] text-[#717973]">
              Every voucher enforces live farmer verification standing (`Verified` = 100%, `Provisional` = 50% cap, `Unverified` = blocked).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <span className="material-symbols-outlined text-[16px] text-[#717973] absolute left-2.5 top-1/2 -translate-y-1/2">
                search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search voucher, NIN, or farmer..."
                className="h-9 pl-8 pr-3 rounded-lg border border-[#c1c8c2] bg-white text-xs w-56"
              />
            </div>

            <div className="flex items-center gap-1">
              {(['All', 'Issued', 'Redeemed', 'Blocked'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setVoucherStatusFilter(st)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    voucherStatusFilter === st
                      ? 'bg-[#012d1d] text-white'
                      : 'bg-white border border-[#c1c8c2] text-[#414844]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredVouchers.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#717973] space-y-2">
            <p className="font-semibold text-[#012d1d]">No voucher records match your filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setVoucherStatusFilter('All');
                setStateFilter('All States');
              }}
              className="h-8 px-3 rounded-lg border border-[#c1c8c2] bg-white text-[#012d1d] font-semibold cursor-pointer"
            >
              Reset Ledger Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#f3f3f3] text-[#012d1d] font-bold border-b border-[#c1c8c2]">
                  <th className="p-3">Voucher &amp; Input</th>
                  <th className="p-3">Beneficiary Farmer</th>
                  <th className="p-3">Registry Standing</th>
                  <th className="p-3 text-right">Quota &amp; Subsidy Value</th>
                  <th className="p-3">Status &amp; Gate Note</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e2e2]">
                {filteredVouchers.map((voucher) => {
                  const meta = VOUCHER_STATUS_META[voucher.status];
                  const liveFarmer = registryFarmers.find((f) => f.id === voucher.farmerId);
                  return (
                    <tr key={voucher.id} className="hover:bg-[#f9f9f9]">
                      <td className="p-3">
                        <div className="font-mono font-bold text-[#012d1d] tabular-nums">
                          {voucher.voucherCode}
                        </div>
                        <div className="text-[11px] text-[#414844] mt-0.5">{voucher.inputItem}</div>
                      </td>

                      <td className="p-3">
                        <div className="font-bold text-[#1a1c1c]">{voucher.farmerName}</div>
                        <div className="text-[11px] text-[#717973] font-mono tabular-nums mt-0.5">
                          {voucher.farmerCode} · {voucher.lga}, {voucher.state}
                        </div>
                      </td>

                      <td className="p-3 tabular-nums">
                        <div className="font-semibold text-[#1a1c1c]">
                          {liveFarmer ? liveFarmer.verificationStatus : voucher.verificationStatusSnapshot}
                        </div>
                        <div className="text-[11px] text-[#717973] mt-0.5">
                          {voucher.totalHectares.toFixed(1)} Ha · {voucher.farmName}
                        </div>
                      </td>

                      <td className="p-3 text-right tabular-nums">
                        <div className="font-bold text-[#012d1d]">
                          {voucher.allocatedUnits > 0
                            ? `${voucher.allocatedUnits} ${voucher.unit}s`
                            : '0 units'}
                        </div>
                        <div className="text-[11px] text-[#717973] font-mono mt-0.5">
                          ₦{voucher.subsidizedCostNaira.toLocaleString()}
                        </div>
                      </td>

                      <td className="p-3 max-w-[260px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          <span className="material-symbols-outlined text-[13px]">{meta.icon}</span>
                          <span>{meta.label}</span>
                        </span>
                        <p className="text-[11px] text-[#717973] mt-1 leading-snug">
                          {voucher.policyNote}
                        </p>
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {voucher.status === 'Issued' && (
                            <button
                              type="button"
                              onClick={() => redeemFarmerVoucher(voucher.id)}
                              className="h-8 px-2.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white font-semibold text-[11px] cursor-pointer"
                            >
                              Mark Redeemed
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onInspectFarmer(voucher.farmerId)}
                            className="h-8 px-2.5 rounded-lg border border-[#c1c8c2] bg-white hover:border-[#012d1d] text-[#012d1d] font-semibold text-[11px] cursor-pointer"
                          >
                            {voucher.status === 'Blocked' ? 'Verify in Registry' : 'Registry'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Issue Beneficiary Voucher Modal */}
      {isIssueModalOpen && selectedFarmer && selectedTranche && liveEligibility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#c1c8c2] w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b border-[#e2e2e2] flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Issue Registry-Verified Input Voucher
                </h3>
                <p className="text-xs text-[#717973]">
                  Quota and eligibility are enforced automatically from the Farmer &amp; Farm Registry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#f3f3f3] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleIssueSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#012d1d] mb-1">
                  Select Beneficiary from Registry
                </label>
                <select
                  value={selectedFarmer.id}
                  onChange={(e) => {
                    setSelectedFarmerId(e.target.value);
                    setRequestedUnits('');
                    setIssueFeedback(null);
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white font-semibold"
                >
                  {registryFarmers.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.fullName} ({f.state} · {f.totalFarmSizeHectares.toFixed(1)} Ha ·{' '}
                      {f.verificationStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#012d1d] mb-1">
                  Select Active Input Tranche
                </label>
                <select
                  value={selectedTranche.id}
                  onChange={(e) => {
                    setSelectedTrancheId(e.target.value);
                    setRequestedUnits('');
                    setIssueFeedback(null);
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white font-semibold"
                >
                  {subsidyTranches.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.state}: {t.inputItem} (₦{t.subsidizedPriceNaira.toLocaleString()}/{t.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Live Registry Gate Preview */}
              <div
                className={`p-3.5 rounded-xl border space-y-1.5 ${
                  liveEligibility.tier === 'Full Quota'
                    ? 'bg-[#f0f7f3] border-[#96d5b2] text-[#002114]'
                    : liveEligibility.tier === 'Provisional Cap (50%)'
                    ? 'bg-[#fff8ec] border-[#f2c67c] text-[#5c3700]'
                    : 'bg-[#fff4f3] border-[#f5b4ad] text-[#93000a]'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Registry Gate: {liveEligibility.tier}</span>
                  <span className="font-mono tabular-nums">
                    Max: {liveEligibility.maxUnits} {selectedTranche.unit}s
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed">{liveEligibility.policyReason}</p>
                {!liveEligibility.eligible && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsIssueModalOpen(false);
                      onInspectFarmer(selectedFarmer.id);
                    }}
                    className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#93000a] text-white font-bold text-[11px] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">verified_user</span>
                    <span>Inspect &amp; Verify Farmer in Registry</span>
                  </button>
                )}
              </div>

              {liveEligibility.eligible && (
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">
                    Units to Issue (1 – {liveEligibility.maxUnits} {selectedTranche.unit}s)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={liveEligibility.maxUnits}
                    value={requestedUnits || String(liveEligibility.maxUnits)}
                    onChange={(e) => setRequestedUnits(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] font-mono tabular-nums"
                  />
                </div>
              )}

              {issueFeedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold ${
                    issueFeedback.ok
                      ? 'bg-[#c1ecd4] text-[#002114]'
                      : 'bg-[#ffdad6] text-[#93000a]'
                  }`}
                >
                  {issueFeedback.message}
                </div>
              )}

              <div className="pt-2 border-t border-[#e2e2e2] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsIssueModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#c1c8c2] font-bold text-[#414844] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`h-10 px-5 rounded-xl font-bold text-white cursor-pointer ${
                    liveEligibility.eligible
                      ? 'bg-[#012d1d] hover:bg-[#1b4332]'
                      : 'bg-[#93000a] hover:bg-[#730007]'
                  }`}
                >
                  {liveEligibility.eligible
                    ? 'Issue Input Voucher'
                    : 'Log Blocked Audit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Open New Tranche Modal */}
      {isTrancheModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#c1c8c2] w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b border-[#e2e2e2] flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Open State Input Subsidy Tranche
                </h3>
                <p className="text-xs text-[#717973]">
                  Allocate seasonal fertilizer or seed inventory linked to farmer hectare quotas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTrancheModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#f3f3f3] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateTrancheSubmit} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#012d1d] mb-1">Programme Name</label>
                <input
                  type="text"
                  required
                  value={trancheForm.programmeName}
                  onChange={(e) =>
                    setTrancheForm({ ...trancheForm, programmeName: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">State</label>
                  <select
                    value={trancheForm.state}
                    onChange={(e) => setTrancheForm({ ...trancheForm, state: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                  >
                    {allStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">LGA Depot Hub</label>
                  <input
                    type="text"
                    required
                    value={trancheForm.lgaHub}
                    onChange={(e) => setTrancheForm({ ...trancheForm, lgaHub: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Input Item</label>
                  <input
                    type="text"
                    required
                    value={trancheForm.inputItem}
                    onChange={(e) => setTrancheForm({ ...trancheForm, inputItem: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Allocated Units</label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={trancheForm.allocatedUnits}
                    onChange={(e) =>
                      setTrancheForm({ ...trancheForm, allocatedUnits: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Quota / Ha</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={trancheForm.unitsPerHectareQuota}
                    onChange={(e) =>
                      setTrancheForm({ ...trancheForm, unitsPerHectareQuota: e.target.value })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#c1c8c2] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Subsidized (₦)</label>
                  <input
                    type="number"
                    min={500}
                    required
                    value={trancheForm.subsidizedPriceNaira}
                    onChange={(e) =>
                      setTrancheForm({ ...trancheForm, subsidizedPriceNaira: e.target.value })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#c1c8c2] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Retail (₦)</label>
                  <input
                    type="number"
                    min={1000}
                    required
                    value={trancheForm.retailPriceNaira}
                    onChange={(e) =>
                      setTrancheForm({ ...trancheForm, retailPriceNaira: e.target.value })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#c1c8c2] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#012d1d] mb-1">Agro-Dealer Partner</label>
                <input
                  type="text"
                  required
                  value={trancheForm.agroDealerName}
                  onChange={(e) =>
                    setTrancheForm({ ...trancheForm, agroDealerName: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2]"
                />
              </div>

              <div className="pt-2 border-t border-[#e2e2e2] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsTrancheModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#c1c8c2] font-bold text-[#414844] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold cursor-pointer"
                >
                  Activate Tranche
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
