import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  DeliveryAssignmentMode,
  DeliveryPassStatus,
  FarmerDeliveryPass,
  WarehouseIntake,
} from '../../types';
import { estimateHaulageFreight, SILO_DEPOTS } from '../../data/farmerData';
import { PERISHABLE_CROP_PROFILES, getCropColdProfile } from '../../data/coldChainData';

const CHAIN_STEPS: { key: string; label: string }[] = [
  { key: 'dispatch', label: 'Booked / Pool' },
  { key: 'assigned', label: 'Driver Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'arrived_at_gate', label: 'At Silo Gate' },
  { key: 'settled', label: 'eWR Settled' },
];

function getPassStepIndex(status: DeliveryPassStatus): number {
  switch (status) {
    case 'open_for_dispatch':
      return 0;
    case 'assigned':
    case 'en_route_to_farm':
    case 'scheduled':
      return 1;
    case 'picked_up':
      return 2;
    case 'arrived_at_gate':
      return 3;
    case 'weighed':
    case 'settled':
      return 4;
    default:
      return 0;
  }
}

function formatPassStatusLabel(status: DeliveryPassStatus): string {
  switch (status) {
    case 'open_for_dispatch':
      return 'Open in Load Pool';
    case 'assigned':
      return 'Fleet Assigned';
    case 'en_route_to_farm':
      return 'Driver En Route';
    case 'picked_up':
      return 'In Transit to Silo';
    case 'scheduled':
      return 'Self-Haul Scheduled';
    case 'arrived_at_gate':
      return 'At Weighbridge Gate';
    case 'weighed':
      return 'Weighed at Silo';
    case 'settled':
      return 'eWR Issued & Settled';
    default:
      return status;
  }
}

export const ProduceSalesView: React.FC = () => {
  const { user } = useAuth();
  const {
    farmerDeliveryPasses,
    verifiedTransporters,
    createDeliveryPass,
    advanceDeliveryPassStage,
    warehouseIntakes,
    listings,
    addListing,
    marketPrices,
    registryFarmers,
    activeDemoFarmerId,
    setActiveView,
  } = useApp();

  const activeFarmer = useMemo(
    () => registryFarmers.find((f) => f.id === activeDemoFarmerId) || registryFarmers[0],
    [registryFarmers, activeDemoFarmerId]
  );

  const farmerFarms = activeFarmer?.farms || [];

  const [activeTab, setActiveTab] = useState<'delivery_passes' | 'warehouse_receipts' | 'market_listings'>('delivery_passes');
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<WarehouseIntake | null>(null);
  const [selectedPassSlip, setSelectedPassSlip] = useState<FarmerDeliveryPass | null>(null);
  const [isListingModalOpen, setIsListingModalOpen] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [revealedPins, setRevealedPins] = useState<Record<string, boolean>>({});

  // New Pass Form State (Connected to Registered Farm + Verified Haulage)
  const [selectedFarmId, setSelectedFarmId] = useState<string>(farmerFarms[0]?.id || '');
  const [crop, setCrop] = useState<string>(farmerFarms[0]?.primaryCrops[0] || 'Yellow Maize');
  const [estimatedBags, setEstimatedBags] = useState<string>('100');
  const [deliveryDate, setDeliveryDate] = useState<string>('2026-10-18');
  const [warehouseLocation, setWarehouseLocation] = useState<string>(SILO_DEPOTS[1].name);
  const [assignmentMode, setAssignmentMode] = useState<DeliveryAssignmentMode>('verified_fleet');
  const [selectedTransporterId, setSelectedTransporterId] = useState<string>(verifiedTransporters[0]?.id || '');
  const [selfVehicleType, setSelfVehicleType] = useState<string>('Farm Tractor & 5-Ton Trailer');
  const [selfVehicleCapacity, setSelfVehicleCapacity] = useState<string>('5');
  const [selfVehiclePlate, setSelfVehiclePlate] = useState<string>('KD-441-XA');
  const [passFormError, setPassFormError] = useState<string | null>(null);

  // New Marketplace Listing Form State
  const [listTitle, setListTitle] = useState('Dry White Maize (Grade A Cleaned)');
  const [listCrop, setListCrop] = useState('White Maize');
  const [listQuantity, setListQuantity] = useState('50');
  const [listPrice, setListPrice] = useState('36000');
  const [listDescription, setListDescription] = useState(
    'Cleaned and sun-dried grain, moisture under 12.5%, bagged in new 50kg polypropylene bags.'
  );

  // Keep origin farm synced when active farmer changes
  useEffect(() => {
    if (farmerFarms.length > 0 && !farmerFarms.some((fm) => fm.id === selectedFarmId)) {
      const firstFarm = farmerFarms[0];
      setSelectedFarmId(firstFarm.id);
      if (firstFarm.primaryCrops[0]) setCrop(firstFarm.primaryCrops[0]);
      const matchingDepot = SILO_DEPOTS.find((d) =>
        d.state.toLowerCase().includes(firstFarm.state.toLowerCase())
      );
      if (matchingDepot) setWarehouseLocation(matchingDepot.name);
    }
  }, [farmerFarms, selectedFarmId]);

  const selectedFarm = useMemo(
    () => farmerFarms.find((fm) => fm.id === selectedFarmId) || farmerFarms[0],
    [farmerFarms, selectedFarmId]
  );

  const activeCropColdProfile = useMemo(() => getCropColdProfile(crop), [crop]);
  const isPerishableCrop = Boolean(activeCropColdProfile);

  const sortedTransporters = useMemo(() => {
    if (!isPerishableCrop) return verifiedTransporters;
    return [...verifiedTransporters].sort(
      (a, b) => Number(Boolean(b.isRefrigerated)) - Number(Boolean(a.isRefrigerated))
    );
  }, [verifiedTransporters, isPerishableCrop]);

  const selectedTransporter = useMemo(
    () => sortedTransporters.find((t) => t.id === selectedTransporterId) || sortedTransporters[0],
    [sortedTransporters, selectedTransporterId]
  );

  const bagsCount = Math.max(0, parseInt(estimatedBags, 10) || 0);
  const unitWeightKg = activeCropColdProfile ? activeCropColdProfile.unitWeightKg : 50;
  const estimatedWeightMT = Number(((bagsCount * unitWeightKg) / 1000).toFixed(2));

  const effectiveOriginState = selectedFarm?.state || activeFarmer?.state || user.state || 'Kaduna';

  const calculatedFreightFee = useMemo(() => {
    if (assignmentMode === 'self_haul') return 0;
    return estimateHaulageFreight(
      effectiveOriginState,
      warehouseLocation,
      estimatedWeightMT,
      assignmentMode === 'verified_fleet' ? selectedTransporter : undefined
    );
  }, [assignmentMode, effectiveOriginState, warehouseLocation, estimatedWeightMT, selectedTransporter]);

  const capacityCheck = useMemo(() => {
    if (bagsCount < 10) {
      return {
        valid: false,
        message: `Minimum delivery pass slot is 10 ${activeCropColdProfile ? 'crates' : 'bags'} (${((10 * unitWeightKg) / 1000).toFixed(2)} MT).`,
      };
    }
    if (assignmentMode === 'verified_fleet' && selectedTransporter) {
      if (estimatedWeightMT > selectedTransporter.maxCapacityMT) {
        return {
          valid: false,
          message: `Load (${estimatedWeightMT} MT) exceeds ${selectedTransporter.companyName}'s ${selectedTransporter.maxCapacityMT} MT truck limit. Select a larger truck or reduce quantity.`,
        };
      }
    }
    if (assignmentMode === 'self_haul') {
      const cap = parseFloat(selfVehicleCapacity) || 0;
      if (!selfVehiclePlate.trim() || selfVehiclePlate.trim().length < 5) {
        return { valid: false, message: 'Enter a valid vehicle plate number for gate clearance.' };
      }
      if (cap <= 0 || estimatedWeightMT > cap) {
        return {
          valid: false,
          message: `Load (${estimatedWeightMT} MT) exceeds self-haul vehicle rating (${cap || 0} MT).`,
        };
      }
    }
    return { valid: true, message: null };
  }, [
    bagsCount,
    unitWeightKg,
    activeCropColdProfile,
    assignmentMode,
    selectedTransporter,
    estimatedWeightMT,
    selfVehicleCapacity,
    selfVehiclePlate,
  ]);

  const handleSelectFarm = (farmId: string) => {
    setSelectedFarmId(farmId);
    const fm = farmerFarms.find((item) => item.id === farmId);
    if (fm) {
      if (fm.primaryCrops.length > 0 && !fm.primaryCrops.includes(crop)) {
        setCrop(fm.primaryCrops[0]);
      }
      const matchingDepot = SILO_DEPOTS.find((d) =>
        d.state.toLowerCase().includes(fm.state.toLowerCase())
      );
      if (matchingDepot) setWarehouseLocation(matchingDepot.name);
    }
  };

  const handleCreatePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capacityCheck.valid) {
      setPassFormError(capacityCheck.message);
      return;
    }
    setPassFormError(null);

    const created = createDeliveryPass({
      farmerId: activeFarmer?.id || user.id || 'frm_000',
      farmerName: activeFarmer?.fullName || user.name || 'Abebe Usman',
      cooperativeName: activeFarmer?.cooperativeName || 'Zaria Agricultural Cooperative Society',
      originFarmId: selectedFarm?.id,
      originFarmName: selectedFarm?.name || 'Primary Registered Farm',
      originFarmCode: selectedFarm?.farmCode,
      originState: effectiveOriginState,
      originLga: selectedFarm?.lga || activeFarmer?.lga,
      originCoordinates: selectedFarm?.coordinatesLabel,
      warehouseLocation,
      crop,
      estimatedBags: bagsCount,
      estimatedWeightMT,
      unitLabel: activeCropColdProfile?.unitLabel,
      deliveryDate,
      assignmentMode,
      transporterId: assignmentMode === 'verified_fleet' ? selectedTransporter?.id : undefined,
      transporterName:
        assignmentMode === 'verified_fleet'
          ? selectedTransporter?.companyName
          : assignmentMode === 'open_pool'
          ? 'Open Dispatch Pool (Awaiting Driver)'
          : `Self-Haul (${activeFarmer?.fullName || user.name})`,
      transporterPhone:
        assignmentMode === 'verified_fleet' ? selectedTransporter?.phone : activeFarmer?.phone,
      vehicleType:
        assignmentMode === 'verified_fleet'
          ? selectedTransporter?.vehicleType
          : assignmentMode === 'self_haul'
          ? selfVehicleType.trim()
          : 'Open Pool — Any Verified Truck >= ' + estimatedWeightMT + ' MT',
      vehicleCapacityMT:
        assignmentMode === 'verified_fleet'
          ? selectedTransporter?.maxCapacityMT
          : assignmentMode === 'self_haul'
          ? parseFloat(selfVehicleCapacity) || 5
          : undefined,
      vehiclePlateNumber:
        assignmentMode === 'verified_fleet'
          ? selectedTransporter?.licensePlate
          : assignmentMode === 'self_haul'
          ? selfVehiclePlate.trim().toUpperCase()
          : 'Pending Driver Claim',
      estimatedFreightFeeNaira: calculatedFreightFee,
      requiresColdChain: isPerishableCrop,
      targetTempRange: activeCropColdProfile
        ? `${activeCropColdProfile.optimalTempMinC}–${activeCropColdProfile.optimalTempMaxC}°C`
        : undefined,
      cargoTempC: activeCropColdProfile
        ? Number(
            (
              (activeCropColdProfile.optimalTempMinC + activeCropColdProfile.optimalTempMaxC) /
              2
            ).toFixed(1)
          )
        : undefined,
    });

    setIsPassModalOpen(false);
    setFeedbackNotice(
      assignmentMode === 'open_pool'
        ? `Pass ${created.passCode} broadcast to Transporter Load Pool. Handover PIN: ${created.handoverPin}.`
        : assignmentMode === 'verified_fleet'
        ? `Pass ${created.passCode} dispatched to ${created.transporterName} (${created.vehiclePlateNumber}). Share PIN ${created.handoverPin} only at loading.`
        : `Self-haul gate pass ${created.passCode} confirmed for ${created.warehouseLocation}.`
    );
  };

  const handleSelfHaulGateArrival = (pass: FarmerDeliveryPass) => {
    const res = advanceDeliveryPassStage(pass.id, 'arrived_at_gate');
    if (res.ok) {
      setFeedbackNotice(
        `Pass ${pass.passCode} checked in at ${pass.warehouseLocation} weighbridge queue.`
      );
    }
  };

  const handleOpenLinkedReceipt = (receiptCode: string) => {
    const found = warehouseIntakes.find((w) => w.receiptNumber === receiptCode);
    if (found) {
      setSelectedReceipt(found);
      setIsReceiptModalOpen(true);
    } else {
      setActiveTab('warehouse_receipts');
    }
  };

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(listQuantity, 10) || 20;
    const price = parseInt(listPrice, 10) || 35000;

    addListing({
      title: listTitle,
      crop: listCrop,
      category: 'Grains & Cereals',
      price,
      unit: '50kg Bag',
      availableQuantity: qty,
      minOrderQuantity: 5,
      locationState: activeFarmer?.state || user.state || 'Kaduna',
      sellerId: user.id || 'usr_farmer_1',
      sellerName: activeFarmer?.fullName || user.name || 'Abebe Usman',
      sellerRole: 'farmer',
      description: listDescription,
      grade: 'Grade A',
      status: 'active',
      isCertified: true,
    });

    setIsListingModalOpen(false);
    setFeedbackNotice(`Published "${listTitle}" (${qty} bags) to the Agro Marketplace.`);
  };

  const myListings = listings.filter((l) => l.sellerId === user.id || l.sellerName === activeFarmer?.fullName);

  return (
    <div className="space-y-6">
      {/* Inline Operational Confirmation Banner */}
      {feedbackNotice && (
        <div className="bg-[#f0f7f3] border border-[#a5d0b9] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#012d1d]">
          <div className="flex items-center gap-2 font-medium">
            <span className="material-symbols-outlined text-[18px] text-[#15803d]">check_circle</span>
            <span>{feedbackNotice}</span>
          </div>
          <button
            onClick={() => setFeedbackNotice(null)}
            className="text-[#414844] hover:text-[#012d1d] shrink-0"
            aria-label="Dismiss message"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* View Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border border-[#c1c8c2]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3f6653] mb-1">
            <span>Produce Sales & Connected Haulage</span>
            <span aria-hidden="true">·</span>
            <span>Farm Gate to Silo eWR</span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-[#012d1d]">
            Produce Sales & Warehouse Delivery Passes
          </h1>
          <p className="text-xs text-[#414844] mt-1">
            Book verified hauliers from your registered farms, track live truck milestones to cooperative silos, and receive electronic warehouse receipts (eWR).
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => {
              setPassFormError(null);
              setIsPassModalOpen(true);
            }}
            className="h-10 px-4 rounded-xl bg-[#012d1d] text-white hover:bg-[#1b4332] text-xs font-bold font-heading flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">local_shipping</span>
            <span>Book Haulage & Pass</span>
          </button>

          <button
            onClick={() => setIsListingModalOpen(true)}
            className="h-10 px-4 rounded-xl border border-[#c1c8c2] bg-[#f9f9f9] text-[#012d1d] hover:bg-[#e8e8e8] text-xs font-bold font-heading flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">storefront</span>
            <span>List on Marketplace</span>
          </button>
        </div>
      </div>

      {/* Benchmark Grain Price Ticker */}
      <div className="bg-[#f0f7f3] border border-[#a5d0b9] rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[22px] text-[#012d1d]">trending_up</span>
          <div>
            <div className="font-heading font-bold text-xs text-[#012d1d]">Today's Cooperative Floor Prices</div>
            <div className="text-[11px] text-[#414844]">Guaranteed minimum price at certified aggregation silos</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {marketPrices.slice(0, 3).map((mp) => (
            <div key={mp.id} className="bg-white px-3 py-1.5 rounded-lg border border-[#c1c8c2] text-xs whitespace-nowrap">
              <span className="text-[#717973] font-medium">{mp.crop}:</span>{' '}
              <strong className="text-[#012d1d] tabular-nums">₦{mp.priceNaira.toLocaleString()}</strong>
              <span className="text-[10px] text-[#717973]">/{mp.unit}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#c1c8c2] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('delivery_passes')}
          className={`pb-2.5 px-3 text-xs font-bold font-heading flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'delivery_passes'
              ? 'border-[#012d1d] text-[#012d1d]'
              : 'border-transparent text-[#717973] hover:text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">local_shipping</span>
          <span>Connected Delivery Passes ({farmerDeliveryPasses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('warehouse_receipts')}
          className={`pb-2.5 px-3 text-xs font-bold font-heading flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'warehouse_receipts'
              ? 'border-[#012d1d] text-[#012d1d]'
              : 'border-transparent text-[#717973] hover:text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">receipt_long</span>
          <span>Digital Warehouse Receipts ({warehouseIntakes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('market_listings')}
          className={`pb-2.5 px-3 text-xs font-bold font-heading flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'market_listings'
              ? 'border-[#012d1d] text-[#012d1d]'
              : 'border-transparent text-[#717973] hover:text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">store</span>
          <span>Marketplace Listings ({myListings.length})</span>
        </button>
      </div>

      {/* TAB 1: Connected Delivery Passes */}
      {activeTab === 'delivery_passes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {farmerDeliveryPasses.map((pass) => {
              const stepIdx = getPassStepIndex(pass.status);
              const pinVisible = Boolean(revealedPins[pass.id]);

              return (
                <div
                  key={pass.id}
                  className="bg-white border border-[#c1c8c2] rounded-2xl p-5 space-y-4 hover:border-[#012d1d] transition-colors flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header Row */}
                    <div className="flex justify-between items-start gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading font-bold text-lg text-[#012d1d] tabular-nums">
                            {pass.passCode}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded inline-flex items-center gap-1 ${
                              pass.status === 'settled' || pass.status === 'weighed'
                                ? 'bg-[#c1ecd4] text-[#002114]'
                                : pass.status === 'arrived_at_gate' || pass.status === 'picked_up'
                                ? 'bg-[#d8e2ff] text-[#001b3e]'
                                : pass.status === 'open_for_dispatch'
                                ? 'bg-[#ffdeac] text-[#523700]'
                                : 'bg-[#f3f3f3] text-[#414844]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[13px]">
                              {pass.status === 'settled'
                                ? 'verified'
                                : pass.status === 'open_for_dispatch'
                                ? 'campaign'
                                : 'local_shipping'}
                            </span>
                            <span>{formatPassStatusLabel(pass.status)}</span>
                          </span>
                        </div>
                        <div className="text-xs text-[#414844] mt-1 truncate">
                          {pass.originFarmName || 'Registered Farm'}
                          {pass.originState ? ` (${pass.originLga ? `${pass.originLga}, ` : ''}${pass.originState})` : ''}
                          {' → '}
                          <strong className="text-[#012d1d]">{pass.warehouseLocation}</strong>
                        </div>
                        {pass.originCoordinates && (
                          <div className="text-[11px] font-mono text-[#717973] mt-0.5">
                            Pickup GPS: {pass.originCoordinates}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => setSelectedPassSlip(pass)}
                        className="p-2 bg-[#f3f3f3] hover:bg-[#e8e8e8] rounded-xl border border-[#e2e2e2] text-center shrink-0 transition-colors"
                        title="Open verifiable gate pass slip"
                      >
                        <span className="material-symbols-outlined text-[24px] text-[#012d1d]">qr_code_2</span>
                        <div className="text-[9px] font-bold text-[#414844]">Gate Slip</div>
                      </button>
                    </div>

                    {/* 5-Stage Chain-of-Custody Stepper */}
                    <div className="pt-1">
                      <div className="grid grid-cols-5 gap-1">
                        {CHAIN_STEPS.map((step, idx) => {
                          const completed = idx <= stepIdx;
                          return (
                            <div key={step.key} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full transition-colors ${
                                  completed ? 'bg-[#012d1d]' : 'bg-[#e2e2e2]'
                                }`}
                              />
                              <div
                                className={`text-[10px] leading-tight truncate ${
                                  completed ? 'font-bold text-[#012d1d]' : 'text-[#717973]'
                                }`}
                              >
                                {step.label}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Cargo & Schedule Metrics */}
                    <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#e2e2e2] text-xs">
                      <div>
                        <span className="text-[11px] text-[#717973] font-medium block">Crop</span>
                        <div className="font-heading font-bold text-[#1a1c1c]">{pass.crop}</div>
                        {pass.requiresColdChain && pass.targetTempRange && (
                          <div className="text-[11px] font-semibold text-[#15803d] tabular-nums">
                            Cold Van · {pass.targetTempRange}
                            {pass.cargoTempC !== undefined ? ` (${pass.cargoTempC}°C)` : ''}
                          </div>
                        )}
                      </div>
                      <div>
                        <span className="text-[11px] text-[#717973] font-medium block">Load Weight</span>
                        <div className="font-heading font-bold text-[#012d1d] tabular-nums">
                          {pass.estimatedBags} {pass.unitLabel ? `${pass.unitLabel}s` : 'Bags'} ({pass.estimatedWeightMT} MT)
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#717973] font-medium block">Slot Date</span>
                        <div className="font-semibold text-[#1a1c1c] tabular-nums">{pass.deliveryDate}</div>
                      </div>
                    </div>

                    {/* Assigned Transporter & Handover PIN */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-[#f9f9f9] px-3 py-2.5 rounded-xl border border-[#e2e2e2] space-y-0.5">
                        <div className="text-[11px] text-[#717973] font-medium">Assigned Haulier</div>
                        <div className="font-bold text-[#1a1c1c] truncate">
                          {pass.transporterName || 'Open Dispatch Pool'}
                        </div>
                        <div className="text-[11px] text-[#414844] tabular-nums">
                          {pass.vehiclePlateNumber || 'Plate pending'}
                          {pass.vehicleCapacityMT ? ` · Max ${pass.vehicleCapacityMT} MT` : ''}
                        </div>
                      </div>

                      <div className="bg-[#f9f9f9] px-3 py-2.5 rounded-xl border border-[#e2e2e2] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#717973] font-medium">
                            {pass.assignmentMode === 'self_haul' ? 'Est. Freight' : 'Driver Handover PIN'}
                          </div>
                          {pass.assignmentMode === 'self_haul' ? (
                            <div className="font-heading font-bold text-[#012d1d] tabular-nums">
                              ₦0 (Self-Haul)
                            </div>
                          ) : (
                            <div className="font-mono font-bold text-sm text-[#012d1d] tabular-nums">
                              {pinVisible ? pass.handoverPin || '4829' : '••••'}
                            </div>
                          )}
                          <div className="text-[10px] text-[#717973] tabular-nums">
                            {pass.estimatedFreightFeeNaira
                              ? `Freight: ₦${pass.estimatedFreightFeeNaira.toLocaleString()}${
                                  pass.freightSettled ? ' (Paid)' : ''
                                }`
                              : 'Direct delivery'}
                          </div>
                        </div>
                        {pass.assignmentMode !== 'self_haul' && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedPins((prev) => ({ ...prev, [pass.id]: !prev[pass.id] }))
                            }
                            className="px-2.5 py-1 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-[11px] font-bold text-[#012d1d] whitespace-nowrap shrink-0"
                          >
                            {pinVisible ? 'Hide PIN' : 'Show PIN'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="pt-2 flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div className="text-[11px] text-[#414844]">
                      {pass.status === 'open_for_dispatch'
                        ? 'Visible on Transporter Load Board for driver claim.'
                        : pass.status === 'settled' && pass.receiptId
                        ? `Weighed & settled under ${pass.receiptId}`
                        : pass.handoverVerified
                        ? 'Handover PIN verified · En route / at silo.'
                        : 'Give Handover PIN only when driver loads bags.'}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {pass.assignmentMode === 'self_haul' && pass.status === 'scheduled' && (
                        <button
                          onClick={() => handleSelfHaulGateArrival(pass)}
                          className="px-3 py-1.5 rounded-lg bg-[#1b4332] text-white text-xs font-bold font-heading hover:bg-[#012d1d] whitespace-nowrap shrink-0"
                        >
                          Check In at Silo Gate
                        </button>
                      )}

                      {pass.receiptId ? (
                        <button
                          onClick={() => handleOpenLinkedReceipt(pass.receiptId!)}
                          className="px-3 py-1.5 rounded-lg bg-[#012d1d] text-white text-xs font-bold font-heading hover:bg-[#1b4332] whitespace-nowrap shrink-0"
                        >
                          View eWR ({pass.receiptId})
                        </button>
                      ) : (
                        <button
                          onClick={() => setSelectedPassSlip(pass)}
                          className="px-3 py-1.5 rounded-lg bg-[#012d1d] text-white text-xs font-bold font-heading hover:bg-[#1b4332] whitespace-nowrap shrink-0"
                        >
                          View Gate Slip
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {farmerDeliveryPasses.length === 0 && (
            <div className="bg-white p-8 rounded-2xl border border-[#c1c8c2] text-center space-y-2">
              <span className="material-symbols-outlined text-[36px] text-[#717973]">local_shipping</span>
              <h3 className="font-heading font-bold text-base text-[#1a1c1c]">No Active Delivery Passes</h3>
              <p className="text-xs text-[#717973]">
                Book a verified haulier or self-haul slot to deliver harvested grains from your registered farms to a cooperative silo.
              </p>
              <button
                onClick={() => setIsPassModalOpen(true)}
                className="mt-2 h-9 px-4 rounded-xl bg-[#012d1d] text-white text-xs font-bold"
              >
                Book Haulage & Pass
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Digital Warehouse Receipts (eWR) */}
      {activeTab === 'warehouse_receipts' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#c1c8c2] overflow-hidden">
            <div className="p-4 border-b border-[#e2e2e2] flex justify-between items-center gap-3">
              <div>
                <h3 className="font-heading font-bold text-sm text-[#012d1d]">
                  Electronic Warehouse Receipts (eWR) Ledger
                </h3>
                <p className="text-xs text-[#717973]">
                  Legally recognized digital receipts issued upon moisture testing, weighbridge intake, and haulage settlement.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#1b4332] whitespace-nowrap shrink-0 tabular-nums">
                Total {warehouseIntakes.length} Verified Intakes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#f9f9f9] text-[#717973] uppercase font-bold text-[10px] border-b border-[#e2e2e2]">
                  <tr>
                    <th className="px-4 py-3">Receipt #</th>
                    <th className="px-4 py-3">Crop & Volume</th>
                    <th className="px-4 py-3">Moisture & Grade</th>
                    <th className="px-4 py-3">Gross Valuation</th>
                    <th className="px-4 py-3">Loan & Freight Ded.</th>
                    <th className="px-4 py-3">Net Payout</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e2e2]">
                  {warehouseIntakes.map((intake) => {
                    const totalDeductions =
                      intake.harvestDeductionNaira + (intake.freightFeeDeductedNaira || 0);
                    return (
                      <tr key={intake.id} className="hover:bg-[#f9f9f9] transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-heading font-bold text-[#012d1d] tabular-nums">
                            {intake.receiptNumber}
                          </div>
                          <div className="text-[10px] text-[#717973]">
                            {new Date(intake.timestamp).toLocaleDateString()}
                            {intake.passCode ? ` · ${intake.passCode}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#1a1c1c]">{intake.crop}</div>
                          <div className="text-[10px] text-[#717973] tabular-nums">
                            {intake.netWeightMT} MT ({intake.bagCount} bags)
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-heading font-bold text-[#012d1d]">
                              {intake.qualityGrade.split(' ')[0]} {intake.qualityGrade.split(' ')[1]}
                            </span>
                            <span className="text-[10px] text-[#717973] tabular-nums">
                              ({intake.moistureContent}%)
                            </span>
                          </div>
                          <div className="text-[10px] text-[#414844]">{intake.storageBin}</div>
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#1a1c1c] tabular-nums">
                          ₦{intake.totalValuationNaira.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#ba1a1a] tabular-nums">
                          {totalDeductions > 0 ? `-₦${totalDeductions.toLocaleString()}` : '₦0'}
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#012d1d] tabular-nums">
                          ₦{intake.netPayableToFarmerNaira.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedReceipt(intake);
                              setIsReceiptModalOpen(true);
                            }}
                            className="h-8 px-3 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-xs font-bold text-[#012d1d] transition-colors whitespace-nowrap"
                          >
                            View Receipt
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Marketplace Listings */}
      {activeTab === 'market_listings' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-heading font-bold text-sm text-[#012d1d]">
              Direct Marketplace Offers ({myListings.length})
            </h3>
            <button
              onClick={() => setIsListingModalOpen(true)}
              className="h-8 px-3 rounded-lg bg-[#012d1d] text-white hover:bg-[#1b4332] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Create New Listing</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {myListings.map((listing) => (
              <div
                key={listing.id}
                className="bg-white border border-[#c1c8c2] rounded-2xl overflow-hidden hover:border-[#012d1d] transition-all flex flex-col justify-between"
              >
                <div className="p-4 space-y-2">
                  <div className="flex justify-between items-start text-xs text-[#414844]">
                    <span className="font-bold text-[#3f6653]">{listing.grade || 'Standard'}</span>
                    <span className="text-[#717973]">{listing.locationState}</span>
                  </div>

                  <h4 className="font-heading font-bold text-sm text-[#012d1d] leading-snug">
                    {listing.title}
                  </h4>

                  <p className="text-xs text-[#414844] line-clamp-2">{listing.description}</p>

                  <div className="pt-2 border-t border-[#e2e2e2] flex justify-between items-baseline">
                    <span className="text-xs text-[#717973]">Price per {listing.unit}</span>
                    <div className="font-heading font-bold text-base text-[#012d1d] tabular-nums">
                      ₦{listing.price.toLocaleString()}
                    </div>
                  </div>

                  <div className="text-xs text-[#414844]">
                    Available Stock:{' '}
                    <strong className="text-[#1a1c1c] tabular-nums">
                      {listing.availableQuantity} {listing.unit}s
                    </strong>
                  </div>
                </div>

                <div className="bg-[#f9f9f9] p-3 border-t border-[#e2e2e2] flex justify-between items-center text-xs">
                  <span className="text-[#3f6653] font-semibold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    <span>Live in Agro Market</span>
                  </span>
                  <button
                    onClick={() => setActiveView('marketplace')}
                    className="text-[#012d1d] font-bold hover:underline"
                  >
                    View in Market →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Generate Connected Delivery Pass */}
      {isPassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-start pb-3 border-b border-[#e2e2e2]">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Generate Connected Warehouse Delivery Pass
                </h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  Link pickup farm GPS, book verified haulage or broadcast to the Transporter Load Pool, and reserve your silo weighbridge slot.
                </p>
              </div>
              <button
                onClick={() => setIsPassModalOpen(false)}
                className="text-[#717973] hover:text-[#012d1d] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreatePass} className="space-y-4">
              {/* Step 1: Origin Registered Farm + Target Silo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">
                    Origin Registered Farm *
                  </label>
                  <select
                    value={selectedFarm?.id || ''}
                    onChange={(e) => handleSelectFarm(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                  >
                    {farmerFarms.map((fm) => (
                      <option key={fm.id} value={fm.id}>
                        {fm.name} ({fm.lga}, {fm.state})
                      </option>
                    ))}
                  </select>
                  {selectedFarm && (
                    <div className="text-[11px] text-[#414844] mt-1 font-mono">
                      {selectedFarm.farmCode} ·{' '}
                      {selectedFarm.coordinatesLabel
                        ? `GPS: ${selectedFarm.coordinatesLabel}`
                        : 'GPS not yet pinned'}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">
                    Target Silo Depot *
                  </label>
                  <select
                    value={warehouseLocation}
                    onChange={(e) => setWarehouseLocation(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                  >
                    {SILO_DEPOTS.map((depot) => (
                      <option key={depot.name} value={depot.name}>
                        {depot.name} ({depot.state})
                      </option>
                    ))}
                  </select>
                  <div className="text-[11px] text-[#717973] mt-1">
                    Auto-queued on cooperative weighbridge intake board
                  </div>
                </div>
              </div>

              {/* Cargo & Delivery Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">Crop Type *</label>
                  <select
                    value={crop}
                    onChange={(e) => {
                      const nextCrop = e.target.value;
                      setCrop(nextCrop);
                      const nextProf = getCropColdProfile(nextCrop);
                      if (nextProf) {
                        const firstColdVan = verifiedTransporters.find((t) => t.isRefrigerated);
                        if (firstColdVan) setSelectedTransporterId(firstColdVan.id);
                        const firstColdHub = SILO_DEPOTS.find((d) =>
                          d.acceptsCrops.includes(nextProf.cropName)
                        );
                        if (firstColdHub) setWarehouseLocation(firstColdHub.name);
                      }
                    }}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                  >
                    <optgroup label="Grains & Cereals (Silo Depots)">
                      <option value="Yellow Maize">Yellow Maize</option>
                      <option value="White Maize">White Maize</option>
                      <option value="Soybeans">Soybeans</option>
                      <option value="Sorghum">Sorghum</option>
                      <option value="Paddy Rice">Paddy Rice</option>
                    </optgroup>
                    <optgroup label="Perishable Crops (Cold-Chain)">
                      {PERISHABLE_CROP_PROFILES.map((p) => (
                        <option key={p.cropName} value={p.cropName}>
                          {p.cropName} ({p.optimalTempMinC}–{p.optimalTempMaxC}°C)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">
                    {activeCropColdProfile
                      ? `Estimated Crates (${activeCropColdProfile.unitLabel}) *`
                      : 'Estimated Bags (50kg) *'}
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="1000"
                    required
                    value={estimatedBags}
                    onChange={(e) => setEstimatedBags(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d] tabular-nums"
                  />
                  <div className="text-[11px] text-[#012d1d] font-semibold mt-1 tabular-nums">
                    Estimated Load: {estimatedWeightMT} MT
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">
                    Target Delivery Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                  />
                </div>
              </div>

              {activeCropColdProfile && (
                <div className="p-3 rounded-xl bg-[#f0f7f3] border border-[#a5d0b9] text-xs text-[#012d1d] space-y-1">
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-[#15803d]">ac_unit</span>
                      <span>Cold-Chain Protection Active: {activeCropColdProfile.cropName}</span>
                    </span>
                    <span className="tabular-nums text-[#15803d]">
                      Target {activeCropColdProfile.optimalTempMinC}–{activeCropColdProfile.optimalTempMaxC}°C
                    </span>
                  </div>
                  <div className="text-[11px] text-[#414844]">
                    Spoils in {activeCropColdProfile.ambientShelfLifeHours}h without cooling (extends to{' '}
                    <strong>{activeCropColdProfile.coldRoomShelfLifeDays} days chilled</strong>). Use a Refrigerated Cold Van below or deliver to a Solar Cold Room / Cold Hub.
                  </div>
                </div>
              )}

              {/* Haulage Mode Selector */}
              <div className="space-y-3 pt-1">
                <label className="block text-xs font-semibold text-[#414844]">
                  Haulage & Transporter Connection Mode *
                </label>

                <div className="grid grid-cols-3 gap-1 p-1 bg-[#f3f3f3] rounded-xl border border-[#e2e2e2]">
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentMode('verified_fleet');
                      setPassFormError(null);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      assignmentMode === 'verified_fleet'
                        ? 'bg-[#012d1d] text-white'
                        : 'text-[#414844] hover:text-[#012d1d]'
                    }`}
                  >
                    Verified Fleet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentMode('open_pool');
                      setPassFormError(null);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      assignmentMode === 'open_pool'
                        ? 'bg-[#012d1d] text-white'
                        : 'text-[#414844] hover:text-[#012d1d]'
                    }`}
                  >
                    Open Load Pool
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentMode('self_haul');
                      setPassFormError(null);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      assignmentMode === 'self_haul'
                        ? 'bg-[#012d1d] text-white'
                        : 'text-[#414844] hover:text-[#012d1d]'
                    }`}
                  >
                    Self-Haul
                  </button>
                </div>

                {/* Mode A: Verified Fleet Picker */}
                {assignmentMode === 'verified_fleet' && (
                  <div className="space-y-2">
                    {isPerishableCrop && selectedTransporter && !selectedTransporter.isRefrigerated && (
                      <div className="bg-[#fffbeb] border border-[#fcd34d] rounded-xl px-3 py-2 text-[11px] text-[#78350f]">
                        Advisory: <strong>{selectedTransporter.companyName}</strong> operates an ambient truck. Pick a Refrigerated Cold Van above to prevent heat spoilage.
                      </div>
                    )}
                    {sortedTransporters.map((trn) => {
                      const isSelected = trn.id === selectedTransporter?.id;
                      const overloaded = estimatedWeightMT > trn.maxCapacityMT;
                      const corridorMatch = trn.corridors.some((c) =>
                        effectiveOriginState.toLowerCase().includes(c.toLowerCase())
                      );
                      const quoteNaira = estimateHaulageFreight(
                        effectiveOriginState,
                        warehouseLocation,
                        estimatedWeightMT,
                        trn
                      );

                      return (
                        <button
                          key={trn.id}
                          type="button"
                          onClick={() => {
                            setSelectedTransporterId(trn.id);
                            setPassFormError(null);
                          }}
                          className={`w-full text-left p-3 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            isSelected
                              ? 'border-[#012d1d] bg-[#f0f7f3]'
                              : 'border-[#c1c8c2] bg-[#f9f9f9] hover:border-[#012d1d]'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#012d1d]">
                              <span>{trn.companyName}</span>
                              {trn.isRefrigerated && (
                                <span className="text-[10px] font-bold text-[#0c4a6e] bg-[#e0f2fe] px-1.5 py-0.5 rounded tabular-nums">
                                  COLD VAN ({trn.reeferMinTempC}–{trn.reeferMaxTempC}°C)
                                </span>
                              )}
                              <span className="text-[10px] font-semibold text-[#15803d]">
                                ★ {trn.rating} ({trn.completedTrips} trips)
                              </span>
                            </div>
                            <div className="text-[11px] text-[#414844]">
                              {trn.vehicleType} · Plate:{' '}
                              <span className="font-mono font-semibold">{trn.licensePlate}</span> · Max:{' '}
                              <span className="tabular-nums font-semibold">{trn.maxCapacityMT} MT</span>
                            </div>
                            <div className="text-[10px] text-[#717973]">
                              Driver: {trn.driverName} ({trn.phone}) ·{' '}
                              {corridorMatch ? `Active in ${effectiveOriginState} corridor` : `Home: ${trn.homeState}`}
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <div className="font-heading font-bold text-xs text-[#012d1d] tabular-nums">
                              Est. ₦{quoteNaira.toLocaleString()}
                            </div>
                            <div
                              className={`text-[10px] font-bold ${
                                overloaded ? 'text-[#ba1a1a]' : 'text-[#3f6653]'
                              }`}
                            >
                              {overloaded ? 'Exceeds Truck Limit' : 'Capacity Fit OK'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Mode B: Open Dispatch Load Pool */}
                {assignmentMode === 'open_pool' && (
                  <div className="p-3.5 rounded-xl bg-[#f9f9f9] border border-[#c1c8c2] space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-heading font-bold text-[#012d1d]">
                        Broadcast to Verified Transporter Load Board
                      </span>
                      <span className="font-heading font-bold text-[#012d1d] tabular-nums">
                        Offered Freight: ₦{calculatedFreightFee.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[#414844] text-[11px] leading-relaxed">
                      Any verified haulier covering{' '}
                      <strong>
                        {effectiveOriginState} → {warehouseLocation}
                      </strong>{' '}
                      with truck capacity of at least <strong>{estimatedWeightMT} MT</strong> can claim this job. Your 4-digit Handover PIN protects pickup custody.
                    </p>
                  </div>
                )}

                {/* Mode C: Self-Haul */}
                {assignmentMode === 'self_haul' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#f9f9f9] border border-[#c1c8c2]">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#414844] mb-1">
                        Vehicle Type *
                      </label>
                      <input
                        type="text"
                        required
                        value={selfVehicleType}
                        onChange={(e) => setSelfVehicleType(e.target.value)}
                        className="w-full h-9 px-2.5 text-xs bg-white border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#414844] mb-1">
                        Max Rating (MT) *
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="40"
                        required
                        value={selfVehicleCapacity}
                        onChange={(e) => setSelfVehicleCapacity(e.target.value)}
                        className="w-full h-9 px-2.5 text-xs bg-white border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#414844] mb-1">
                        Vehicle Plate *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. KD-441-XA"
                        value={selfVehiclePlate}
                        onChange={(e) => setSelfVehiclePlate(e.target.value)}
                        className="w-full h-9 px-2.5 text-xs bg-white border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d] font-mono uppercase"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Validation Error or Assurance Banner */}
              {(!capacityCheck.valid || passFormError) && (
                <div className="bg-[#fdf5f5] p-3 rounded-xl border border-[#ffd8d8] text-xs text-[#ba1a1a] flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                  <span>{passFormError || capacityCheck.message}</span>
                </div>
              )}

              <div className="bg-[#f0f7f3] p-3 rounded-xl border border-[#a5d0b9] text-xs text-[#012d1d] space-y-1">
                <strong className="block font-heading">Value-Chain Weighbridge & Freight Protection</strong>
                <span>
                  Grains tested with moisture ≤ 13.0% qualify for Grade A pricing. Agreed freight fees settle automatically at weighbridge intake alongside your eWR net payout.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setIsPassModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#414844] hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!capacityCheck.valid}
                  className={`px-5 py-2 text-xs font-bold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    capacityCheck.valid
                      ? 'bg-[#012d1d] hover:bg-[#1b4332]'
                      : 'bg-[#717973] cursor-not-allowed'
                  }`}
                >
                  {assignmentMode === 'open_pool' ? 'Broadcast Pass to Load Pool' : 'Generate Connected Pass'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gate Verification Slip (replaces window.alert) */}
      {selectedPassSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl">
            <div className="flex justify-between items-start pb-3 border-b border-[#e2e2e2]">
              <div>
                <div className="text-[11px] font-semibold text-[#3f6653]">
                  Farm-to-Silo Gate Verification Slip
                </div>
                <h3 className="font-heading font-bold text-xl text-[#012d1d] tabular-nums">
                  {selectedPassSlip.passCode}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPassSlip(null)}
                className="text-[#717973] hover:text-[#012d1d]"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="bg-[#f9f9f9] border border-[#e2e2e2] rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#717973]">Farmer & Origin Farm:</span>
                <strong className="text-[#012d1d] text-right">
                  {selectedPassSlip.farmerName} · {selectedPassSlip.originFarmName || 'Registered Farm'}
                </strong>
              </div>
              {selectedPassSlip.originCoordinates && (
                <div className="flex justify-between">
                  <span className="text-[#717973]">Origin GPS Coordinates:</span>
                  <span className="font-mono text-[#1a1c1c]">{selectedPassSlip.originCoordinates}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#717973]">Destination Silo:</span>
                <strong className="text-[#1a1c1c] text-right">{selectedPassSlip.warehouseLocation}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#717973]">Cargo Estimate:</span>
                <strong className="text-[#012d1d] tabular-nums">
                  {selectedPassSlip.crop} · {selectedPassSlip.estimatedBags} Bags ({selectedPassSlip.estimatedWeightMT} MT)
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#717973]">Haulier & Plate:</span>
                <span className="text-[#1a1c1c] font-semibold text-right">
                  {selectedPassSlip.transporterName} ({selectedPassSlip.vehiclePlateNumber})
                </span>
              </div>
              {selectedPassSlip.handoverPin && (
                <div className="flex justify-between pt-2 border-t border-dashed border-[#c1c8c2]">
                  <span className="text-[#717973]">Farmer Handover PIN:</span>
                  <strong className="font-mono text-sm text-[#012d1d] tabular-nums">
                    {selectedPassSlip.handoverPin}
                  </strong>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-bold border border-[#c1c8c2] rounded-lg text-[#012d1d] hover:bg-[#f3f3f3] flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                <span>Print Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedPassSlip(null)}
                className="px-4 py-2 text-xs font-bold bg-[#012d1d] text-white rounded-lg hover:bg-[#1b4332]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: View Digital Warehouse Receipt */}
      {isReceiptModalOpen && selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl">
            <div className="flex justify-between items-start pb-3 border-b border-[#e2e2e2]">
              <div>
                <span className="text-[10px] font-bold text-[#3f6653] uppercase tracking-wider">
                  Verifiable Digital Warehouse Receipt
                </span>
                <h3 className="font-heading font-bold text-xl text-[#012d1d] mt-0.5 tabular-nums">
                  {selectedReceipt.receiptNumber}
                </h3>
              </div>
              <button
                onClick={() => setIsReceiptModalOpen(false)}
                className="text-[#717973] hover:text-[#012d1d]"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="bg-[#f9f9f9] p-4 rounded-xl border border-[#e2e2e2] space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-[#717973]">Farmer Depositor:</span>
                <strong className="text-[#1a1c1c]">{selectedReceipt.farmerName}</strong>
              </div>
              {selectedReceipt.originFarmName && (
                <div className="flex justify-between text-xs">
                  <span className="text-[#717973]">Origin Farm:</span>
                  <span className="text-[#1a1c1c]">{selectedReceipt.originFarmName}</span>
                </div>
              )}
              {selectedReceipt.transporterName && (
                <div className="flex justify-between text-xs">
                  <span className="text-[#717973]">Delivered By:</span>
                  <span className="text-[#1a1c1c]">
                    {selectedReceipt.transporterName}
                    {selectedReceipt.vehiclePlateNumber ? ` (${selectedReceipt.vehiclePlateNumber})` : ''}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="text-[#717973]">Commodity:</span>
                <strong className="text-[#012d1d]">{selectedReceipt.crop}</strong>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#717973]">Net Weight / Bags:</span>
                <strong className="text-[#1a1c1c] tabular-nums">
                  {selectedReceipt.netWeightMT} MT ({selectedReceipt.bagCount} Bags)
                </strong>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#717973]">Quality Assessment:</span>
                <span className="font-bold text-[#012d1d]">
                  {selectedReceipt.qualityGrade} (Moisture: {selectedReceipt.moistureContent}%)
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#717973]">Storage Silo Bin:</span>
                <span className="text-[#1a1c1c]">
                  {selectedReceipt.storageBin} ({selectedReceipt.warehouseLocation})
                </span>
              </div>
            </div>

            <div className="border-t border-[#e2e2e2] pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#717973]">Gross Commodity Valuation:</span>
                <span className="font-heading font-bold text-[#1a1c1c] tabular-nums">
                  ₦{selectedReceipt.totalValuationNaira.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-[#ba1a1a]">
                <span>Crop Lien (Input Deductions):</span>
                <span className="font-heading font-bold tabular-nums">
                  -₦{selectedReceipt.harvestDeductionNaira.toLocaleString()}
                </span>
              </div>
              {(selectedReceipt.freightFeeDeductedNaira || 0) > 0 && (
                <div className="flex justify-between text-[#ba1a1a]">
                  <span>Verified Haulage Settlement:</span>
                  <span className="font-heading font-bold tabular-nums">
                    -₦{(selectedReceipt.freightFeeDeductedNaira || 0).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm pt-2 border-t border-[#e2e2e2]">
                <strong className="text-[#012d1d]">Net Settlement to Farmer:</strong>
                <strong className="font-heading font-bold text-base text-[#012d1d] tabular-nums">
                  ₦{selectedReceipt.netPayableToFarmerNaira.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e2e2]">
              <button
                type="button"
                onClick={() => setIsReceiptModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-[#414844] hover:bg-slate-100 rounded-lg transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 text-xs font-bold text-white bg-[#012d1d] hover:bg-[#1b4332] rounded-lg transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                <span>Print Verified eWR</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Marketplace Listing */}
      {isListingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl">
            <div className="flex justify-between items-start pb-3 border-b border-[#e2e2e2]">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  List Produce on Agro Marketplace
                </h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  Sell directly to corporate processors, wholesale aggregators, and buyers nationwide.
                </p>
              </div>
              <button
                onClick={() => setIsListingModalOpen(false)}
                className="text-[#717973] hover:text-[#012d1d]"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateListing} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#414844] mb-1">Listing Headline *</label>
                <input
                  type="text"
                  required
                  value={listTitle}
                  onChange={(e) => setListTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">Crop Type *</label>
                  <select
                    value={listCrop}
                    onChange={(e) => setListCrop(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                  >
                    <option value="White Maize">White Maize</option>
                    <option value="Yellow Maize">Yellow Maize</option>
                    <option value="Soybeans">Soybeans</option>
                    <option value="Sorghum">Sorghum</option>
                    <option value="Paddy Rice">Paddy Rice</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#414844] mb-1">
                    Available Bags (50kg) *
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="5000"
                    required
                    value={listQuantity}
                    onChange={(e) => setListQuantity(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#414844] mb-1">
                  Asking Price per Bag (₦) *
                </label>
                <input
                  type="number"
                  min="5000"
                  step="500"
                  required
                  value={listPrice}
                  onChange={(e) => setListPrice(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#414844] mb-1">
                  Quality & Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={listDescription}
                  onChange={(e) => setListDescription(e.target.value)}
                  className="w-full p-2.5 text-xs bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg focus:outline-none focus:border-[#012d1d]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setIsListingModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#414844] hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#012d1d] hover:bg-[#1b4332] rounded-lg transition-colors"
                >
                  Publish Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
