import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { DeliveryPassStatus, FarmerDeliveryPass } from '../../types';

function statusBadgeMeta(status: DeliveryPassStatus): { label: string; classes: string; icon: string } {
  switch (status) {
    case 'open_for_dispatch':
      return { label: 'Open in Load Pool', classes: 'bg-[#ffdeac] text-[#523700]', icon: 'campaign' };
    case 'assigned':
      return { label: 'Assigned to Fleet', classes: 'bg-[#d8e2ff] text-[#001b3e]', icon: 'assignment_turned_in' };
    case 'en_route_to_farm':
      return { label: 'En Route to Farm', classes: 'bg-[#d8e2ff] text-[#001b3e]', icon: 'near_me' };
    case 'picked_up':
      return { label: 'Grain Loaded (In Transit)', classes: 'bg-[#c1ecd4] text-[#002114]', icon: 'local_shipping' };
    case 'arrived_at_gate':
      return { label: 'At Silo Weighbridge Gate', classes: 'bg-[#c1ecd4] text-[#002114]', icon: 'warehouse' };
    case 'weighed':
    case 'settled':
      return { label: 'Weighed & Freight Settled', classes: 'bg-[#012d1d] text-white', icon: 'verified' };
    default:
      return { label: status.replace(/_/g, ' '), classes: 'bg-[#f3f3f3] text-[#414844]', icon: 'schedule' };
  }
}

export const TransporterDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    orders,
    farmerDeliveryPasses,
    verifiedTransporters,
    claimDeliveryPass,
    advanceDeliveryPassStage,
    transactions,
    setActiveView,
  } = useApp();

  const [selectedFleetId, setSelectedFleetId] = useState<string>(
    verifiedTransporters.find((t) => t.id === user.id)?.id || verifiedTransporters[0]?.id || 'usr_transporter_1'
  );
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const activeFleet = useMemo(
    () => verifiedTransporters.find((t) => t.id === selectedFleetId) || verifiedTransporters[0],
    [verifiedTransporters, selectedFleetId]
  );

  const openPoolPasses = useMemo(
    () => farmerDeliveryPasses.filter((p) => p.status === 'open_for_dispatch'),
    [farmerDeliveryPasses]
  );

  const myAssignedPasses = useMemo(
    () =>
      farmerDeliveryPasses.filter(
        (p) =>
          p.status !== 'open_for_dispatch' &&
          (p.transporterId === activeFleet?.id ||
            (!p.transporterId && p.transporterName === activeFleet?.companyName))
      ),
    [farmerDeliveryPasses, activeFleet]
  );

  const activeDeliveries = orders.filter((o) => o.status === 'in_transit' || o.status === 'accepted');

  const settledFreightEarnings = useMemo(() => {
    const passSettled = farmerDeliveryPasses
      .filter((p) => p.freightSettled && p.transporterId === activeFleet?.id)
      .reduce((sum, p) => sum + (p.estimatedFreightFeeNaira || 0), 0);
    const txSettled = transactions
      .filter((tx) => tx.category === 'Freight Fee' && tx.userId === activeFleet?.id)
      .reduce((sum, tx) => sum + tx.amount, 0);
    return Math.max(passSettled, txSettled) + 1850000;
  }, [farmerDeliveryPasses, transactions, activeFleet]);

  const handleClaimJob = (pass: FarmerDeliveryPass) => {
    if (!activeFleet) return;
    const res = claimDeliveryPass(pass.id, activeFleet);
    if (!res.ok) {
      setActionErrors((prev) => ({ ...prev, [pass.id]: res.error || 'Unable to claim job.' }));
      return;
    }
    setActionErrors((prev) => {
      const next = { ...prev };
      delete next[pass.id];
      return next;
    });
    setBannerMessage(
      `Claimed Pass ${pass.passCode} (${pass.estimatedWeightMT} MT ${pass.crop}) for ${activeFleet.companyName} (${activeFleet.licensePlate}).`
    );
  };

  const handleAdvanceStage = (pass: FarmerDeliveryPass, nextStatus: DeliveryPassStatus) => {
    const pin = pinInputs[pass.id];
    const res = advanceDeliveryPassStage(pass.id, nextStatus, pin);
    if (!res.ok) {
      setActionErrors((prev) => ({
        ...prev,
        [pass.id]: res.error || 'Could not update pass milestone.',
      }));
      return;
    }
    setActionErrors((prev) => {
      const next = { ...prev };
      delete next[pass.id];
      return next;
    });
    setBannerMessage(
      `Pass ${pass.passCode} updated to "${statusBadgeMeta(nextStatus).label}".`
    );
  };

  return (
    <div className="space-y-6">
      {bannerMessage && (
        <div className="bg-[#f0f7f3] border border-[#a5d0b9] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#012d1d]">
          <div className="flex items-center gap-2 font-medium">
            <span className="material-symbols-outlined text-[18px] text-[#15803d]">check_circle</span>
            <span>{bannerMessage}</span>
          </div>
          <button
            onClick={() => setBannerMessage(null)}
            className="text-[#414844] hover:text-[#012d1d] shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* Header + Active Fleet Vehicle Selector */}
      <div className="bg-white border border-[#c1c8c2] rounded-2xl p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="text-xs font-semibold text-[#3f6653] mb-1">
            Logistics & Value-Chain Freight Dispatch
          </div>
          <h1 className="font-heading font-bold text-2xl text-[#012d1d]">
            {activeFleet?.companyName || user.companyName || user.name}
          </h1>
          <p className="text-xs text-[#414844] mt-0.5 tabular-nums">
            {activeFleet?.homeState || user.state} · {activeFleet?.vehicleType} · Plate:{' '}
            <span className="font-mono font-bold text-[#012d1d]">{activeFleet?.licensePlate}</span> · Max Payload:{' '}
            <strong>{activeFleet?.maxCapacityMT} MT</strong>
            {activeFleet?.isRefrigerated && (
              <span className="ml-2 text-[#0c4a6e] font-bold">
                · REEFER COLD VAN ({activeFleet.reeferMinTempC}–{activeFleet.reeferMaxTempC}°C)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex-1 sm:flex-initial">
            <label className="block text-[10px] font-bold text-[#717973] uppercase mb-1">
              Active Fleet Unit
            </label>
            <select
              value={selectedFleetId}
              onChange={(e) => setSelectedFleetId(e.target.value)}
              className="w-full sm:w-64 h-10 px-3 text-xs font-medium bg-[#f9f9f9] border border-[#c1c8c2] rounded-xl focus:outline-none focus:border-[#012d1d]"
            >
              {verifiedTransporters.map((trn) => (
                <option key={trn.id} value={trn.id}>
                  {trn.isRefrigerated ? '[COLD VAN] ' : ''}
                  {trn.companyName} ({trn.maxCapacityMT} MT · {trn.licensePlate})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setActiveView('cold_chain')}
            className="h-10 px-4 mt-4 sm:mt-0 border border-[#c1c8c2] bg-[#f9f9f9] text-[#012d1d] font-heading font-bold text-xs rounded-xl flex items-center gap-1.5 hover:bg-[#e8e8e8] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">ac_unit</span>
            <span>Cold-Chain Hub</span>
          </button>

          <button
            onClick={() => setActiveView('orders')}
            className="h-10 px-4 mt-4 sm:mt-0 bg-[#012d1d] text-white font-heading font-bold text-xs rounded-xl flex items-center gap-2 hover:bg-[#1b4332] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">satellite_alt</span>
            <span>GPS Corridor Contracts</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#c1c8c2] p-4 rounded-xl space-y-1.5">
          <div className="flex justify-between items-center text-[#717973]">
            <span className="text-xs font-bold uppercase">Open Farm Load Pool</span>
            <span className="material-symbols-outlined text-[#012d1d]">campaign</span>
          </div>
          <div className="font-heading font-bold text-3xl text-[#012d1d] tabular-nums">
            {openPoolPasses.length} Loads
          </div>
          <p className="text-[11px] text-[#414844]">
            Broadcast by verified smallholders awaiting truck claim
          </p>
        </div>

        <div className="bg-white border border-[#c1c8c2] p-4 rounded-xl space-y-1.5">
          <div className="flex justify-between items-center text-[#717973]">
            <span className="text-xs font-bold uppercase">Active Fleet Dispatches</span>
            <span className="material-symbols-outlined text-[#012d1d]">route</span>
          </div>
          <div className="font-heading font-bold text-3xl text-[#012d1d] tabular-nums">
            {myAssignedPasses.filter((p) => p.status !== 'settled').length + activeDeliveries.length} Trips
          </div>
          <p className="text-[11px] text-[#414844]">
            Farm-to-silo pickups & inter-state off-taker corridors
          </p>
        </div>

        <div className="bg-[#1b4332] text-white p-4 rounded-xl space-y-1.5 border border-[#274e3d]">
          <div className="flex justify-between items-center text-[#86af99]">
            <span className="text-xs font-bold uppercase">Settled Freight Earnings</span>
            <span className="material-symbols-outlined text-[#c1ecd4]">account_balance_wallet</span>
          </div>
          <div className="font-heading font-bold text-3xl text-[#c1ecd4] tabular-nums">
            ₦{settledFreightEarnings.toLocaleString()}
          </div>
          <p className="text-[11px] text-[#86af99]">
            Auto-released upon Silo Weighbridge eWR issuance
          </p>
        </div>
      </div>

      {/* SECTION 1: Open Farm-to-Silo Load Pool */}
      <div className="bg-white rounded-2xl border border-[#c1c8c2] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#e2e2e2]">
          <div>
            <h2 className="font-heading font-bold text-base text-[#012d1d] flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">campaign</span>
              <span>Open Farm-to-Silo Haulage Pool ({openPoolPasses.length})</span>
            </h2>
            <p className="text-xs text-[#717973]">
              Verified farm pickups matched against {activeFleet?.companyName} ({activeFleet?.maxCapacityMT} MT limit).
            </p>
          </div>
        </div>

        {openPoolPasses.length === 0 ? (
          <div className="p-6 text-center bg-[#f9f9f9] rounded-xl border border-[#e2e2e2] text-xs text-[#717973]">
            All pooled farm-to-silo loads have been claimed. Check back or switch to Farmer Produce Sales to broadcast a new load.
          </div>
        ) : (
          <div className="space-y-3">
            {openPoolPasses.map((pass) => {
              const capacityFits = (activeFleet?.maxCapacityMT || 0) >= pass.estimatedWeightMT;
              const errorMsg = actionErrors[pass.id];
              return (
                <div
                  key={pass.id}
                  className="p-4 bg-[#f9f9f9] border border-[#e2e2e2] rounded-xl space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading font-bold text-sm text-[#012d1d] tabular-nums">
                          {pass.passCode}
                        </span>
                        <span className="text-xs font-bold text-[#1a1c1c]">
                          {pass.crop} · {pass.estimatedBags} {pass.unitLabel ? `${pass.unitLabel}s` : 'Bags'} ({pass.estimatedWeightMT} MT)
                        </span>
                        {pass.requiresColdChain && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#e0f2fe] text-[#0c4a6e] tabular-nums">
                            Cold Van {pass.targetTempRange || ''}
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            capacityFits ? 'bg-[#c1ecd4] text-[#002114]' : 'bg-[#ffd8d8] text-[#ba1a1a]'
                          }`}
                        >
                          {capacityFits ? 'Capacity Fit OK' : `Exceeds ${activeFleet?.maxCapacityMT} MT Limit`}
                        </span>
                      </div>
                      {pass.requiresColdChain && !activeFleet?.isRefrigerated && (
                        <div className="text-[11px] text-[#b45309] font-medium">
                          Requires Refrigerated Cold Van — switch Active Fleet Unit above to a Cold Van to haul chilled cargo safely.
                        </div>
                      )}
                      <div className="text-xs text-[#414844]">
                        Origin: <strong>{pass.originFarmName || 'Registered Farm'}</strong> (
                        {pass.originLga ? `${pass.originLga}, ` : ''}
                        {pass.originState || 'Nigeria'}) → Destination:{' '}
                        <strong>{pass.warehouseLocation}</strong>
                      </div>
                      <div className="text-[11px] font-mono text-[#717973]">
                        Farmer: {pass.farmerName} · GPS: {pass.originCoordinates || 'LGA Corridor'} · Target Date: {pass.deliveryDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[10px] text-[#717973] uppercase font-bold">Offered Freight</div>
                        <div className="font-heading font-bold text-base text-[#012d1d] tabular-nums">
                          ₦{(pass.estimatedFreightFeeNaira || 0).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!capacityFits}
                        onClick={() => handleClaimJob(pass)}
                        className={`h-9 px-4 rounded-xl text-xs font-bold font-heading whitespace-nowrap shrink-0 transition-colors ${
                          capacityFits
                            ? 'bg-[#012d1d] text-white hover:bg-[#1b4332]'
                            : 'bg-[#e2e2e2] text-[#717973] cursor-not-allowed'
                        }`}
                      >
                        Accept Haulage Job
                      </button>
                    </div>
                  </div>
                  {errorMsg && (
                    <div className="text-xs text-[#ba1a1a] font-medium">{errorMsg}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: Assigned Farm Pickups & Chain Milestones */}
      <div className="bg-white rounded-2xl border border-[#c1c8c2] p-5 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-[#e2e2e2]">
          <div>
            <h2 className="font-heading font-bold text-base text-[#012d1d] flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">local_shipping</span>
              <span>Assigned Farm-to-Silo Pickups ({myAssignedPasses.length})</span>
            </h2>
            <p className="text-xs text-[#717973]">
              Verify the farmer's 4-digit Handover PIN at farm loading, then check in at the Cooperative Silo Weighbridge Gate.
            </p>
          </div>
        </div>

        {myAssignedPasses.length === 0 ? (
          <div className="p-6 text-center bg-[#f9f9f9] rounded-xl border border-[#e2e2e2] text-xs text-[#717973]">
            No farm pickups assigned to {activeFleet?.companyName} yet. Accept a load from the Open Pool above.
          </div>
        ) : (
          <div className="space-y-3">
            {myAssignedPasses.map((pass) => {
              const meta = statusBadgeMeta(pass.status);
              const err = actionErrors[pass.id];
              return (
                <div
                  key={pass.id}
                  className="p-4 bg-[#f9f9f9] border border-[#e2e2e2] rounded-xl space-y-3"
                >
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading font-bold text-sm text-[#012d1d] tabular-nums">
                          {pass.passCode}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded inline-flex items-center gap-1 ${meta.classes}`}
                        >
                          <span className="material-symbols-outlined text-[13px]">{meta.icon}</span>
                          <span>{meta.label}</span>
                        </span>
                        <span className="text-xs font-bold text-[#1a1c1c] tabular-nums">
                          {pass.crop} · {pass.estimatedWeightMT} MT ({pass.estimatedBags}{' '}
                          {pass.unitLabel ? `${pass.unitLabel}s` : 'Bags'})
                        </span>
                        {pass.requiresColdChain && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#e0f2fe] text-[#0c4a6e] tabular-nums">
                            Chilled {pass.cargoTempC !== undefined ? `${pass.cargoTempC}°C` : ''} (Target {pass.targetTempRange})
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-[#414844]">
                        {pass.originFarmName || 'Registered Farm'} ({pass.originLga ? `${pass.originLga}, ` : ''}
                        {pass.originState || 'Nigeria'}) → <strong>{pass.warehouseLocation}</strong>
                      </div>

                      <div className="text-[11px] font-mono text-[#717973]">
                        Farmer: {pass.farmerName} · GPS: {pass.originCoordinates || 'Corridor'} · Freight:{' '}
                        ₦{(pass.estimatedFreightFeeNaira || 0).toLocaleString()}
                        {pass.receiptId ? ` · eWR: ${pass.receiptId}` : ''}
                      </div>
                    </div>

                    {/* Stage Execution Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(pass.status === 'assigned' || pass.status === 'scheduled') && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceStage(pass, 'en_route_to_farm')}
                          className="h-9 px-3.5 rounded-lg bg-[#012d1d] text-white text-xs font-bold hover:bg-[#1b4332] whitespace-nowrap"
                        >
                          Start Pickup Run
                        </button>
                      )}

                      {pass.status === 'en_route_to_farm' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            maxLength={4}
                            placeholder={`PIN (e.g. ${pass.handoverPin || '4829'})`}
                            value={pinInputs[pass.id] || ''}
                            onChange={(e) =>
                              setPinInputs((prev) => ({ ...prev, [pass.id]: e.target.value }))
                            }
                            className="w-32 h-9 px-2.5 text-xs bg-white border border-[#c1c8c2] rounded-lg font-mono text-center focus:outline-none focus:border-[#012d1d]"
                          />
                          <button
                            type="button"
                            onClick={() => handleAdvanceStage(pass, 'picked_up')}
                            className="h-9 px-3.5 rounded-lg bg-[#012d1d] text-white text-xs font-bold hover:bg-[#1b4332] whitespace-nowrap"
                          >
                            Verify PIN & Load Grain
                          </button>
                        </div>
                      )}

                      {pass.status === 'picked_up' && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceStage(pass, 'arrived_at_gate')}
                          className="h-9 px-3.5 rounded-lg bg-[#1b4332] text-white text-xs font-bold hover:bg-[#012d1d] whitespace-nowrap"
                        >
                          Arrive at Silo Weighbridge Gate
                        </button>
                      )}

                      {pass.status === 'arrived_at_gate' && (
                        <span className="text-xs font-semibold text-[#3f6653]">
                          Awaiting Co-op Weighbridge Grading & eWR
                        </span>
                      )}

                      {pass.status === 'settled' && (
                        <span className="text-xs font-bold text-[#012d1d] flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px] text-[#15803d]">paid</span>
                          <span>Freight Settled ({pass.receiptId})</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {err && (
                    <div className="bg-[#fdf5f5] border border-[#ffd8d8] text-[#ba1a1a] px-3 py-2 rounded-lg text-xs font-medium">
                      {err}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 3: Active Inter-State Trade Contracts */}
      <div className="bg-white rounded-2xl border border-[#c1c8c2] p-5 space-y-3">
        <div className="flex justify-between items-center pb-2 border-b border-[#e2e2e2]">
          <h3 className="font-heading font-bold text-sm text-[#012d1d] flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">inventory_2</span>
            <span>Marketplace Contract Freights ({activeDeliveries.length})</span>
          </h3>
          <button
            onClick={() => setActiveView('orders')}
            className="text-xs font-bold text-[#012d1d] hover:underline whitespace-nowrap"
          >
            Track All →
          </button>
        </div>

        <div className="space-y-2">
          {activeDeliveries.map((del) => (
            <div
              key={del.id}
              className="p-3 bg-[#f9f9f9] border border-[#e2e2e2] rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2"
            >
              <div>
                <div className="font-bold text-xs text-[#1a1c1c]">{del.cropTitle}</div>
                <div className="text-[11px] text-[#717973]">
                  Route: {del.originState} → {del.destinationState} · Code: {del.trackingCode}
                </div>
              </div>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <span className="text-xs font-bold text-[#012d1d] tabular-nums">
                  ₦{del.totalPrice.toLocaleString()}
                </span>
                <button
                  onClick={() => setActiveView('orders')}
                  className="px-3 py-1 bg-[#012d1d] text-white text-[11px] font-bold rounded-lg hover:bg-[#1b4332] whitespace-nowrap"
                >
                  Live GPS Track
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
