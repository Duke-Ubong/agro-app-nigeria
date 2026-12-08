import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  ColdStorageBooking,
  ColdStorageFacility,
  WarehouseIntake,
} from '../../types';
import { PERISHABLE_CROP_PROFILES, getCropColdProfile } from '../../data/coldChainData';
import { SILO_DEPOTS } from '../../data/farmerData';

type ColdTab = 'solar_pods' | 'cold_warehouses' | 'active_lots';

export const ColdChainView: React.FC = () => {
  const { role } = useAuth();
  const {
    coldFacilities,
    coldBookings,
    bookSolarColdRoom,
    consolidateColdWarehouseIntake,
    bookColdVanFromStorage,
    toggleFacilitySensorAlert,
    warehouseIntakes,
    farmerDeliveryPasses,
    verifiedTransporters,
    registryFarmers,
    activeDemoFarmerId,
    setActiveView,
  } = useApp();

  const activeFarmer = useMemo(
    () => registryFarmers.find((f) => f.id === activeDemoFarmerId) || registryFarmers[0],
    [registryFarmers, activeDemoFarmerId]
  );

  const [activeTab, setActiveTab] = useState<ColdTab>('solar_pods');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Modal: Book Solar Cold Room
  const [bookingModalFacility, setBookingModalFacility] = useState<ColdStorageFacility | null>(null);
  const [bookingChamberId, setBookingChamberId] = useState<string>('');
  const [bookingFarmerId, setBookingFarmerId] = useState<string>(activeFarmer?.id || 'frm_000');
  const [bookingCrop, setBookingCrop] = useState<string>(PERISHABLE_CROP_PROFILES[0].cropName);
  const [bookingCrates, setBookingCrates] = useState<string>('40');
  const [bookingDays, setBookingDays] = useState<string>('5');

  // Modal: Consolidate & Issue Cold eWR
  const [isConsolidateModalOpen, setIsConsolidateModalOpen] = useState(false);
  const [consolidateSourceMode, setConsolidateSourceMode] = useState<'solar_batch' | 'gate_pass' | 'direct'>('solar_batch');
  const [selectedSourceBookingId, setSelectedSourceBookingId] = useState<string>('');
  const [selectedSourcePassId, setSelectedSourcePassId] = useState<string>('');
  const [targetWarehouseId, setTargetWarehouseId] = useState<string>('');
  const [targetChamberId, setTargetChamberId] = useState<string>('');
  const [directFarmerId, setDirectFarmerId] = useState<string>(activeFarmer?.id || 'frm_000');
  const [directCrop, setDirectCrop] = useState<string>(PERISHABLE_CROP_PROFILES[0].cropName);
  const [directCrates, setDirectCrates] = useState<string>('80');
  const [consolidateDays, setConsolidateDays] = useState<string>('10');

  // Modal: Dispatch Cold Van from Booking
  const [dispatchBooking, setDispatchBooking] = useState<ColdStorageBooking | null>(null);
  const [dispatchDestWarehouse, setDispatchDestWarehouse] = useState<string>(
    'Dawanau Regional Cold Terminal (250 MT)'
  );
  const [dispatchTransporterId, setDispatchTransporterId] = useState<string>('cold_van_1');

  // Modal: View Cold eWR Receipt
  const [selectedColdReceipt, setSelectedColdReceipt] = useState<WarehouseIntake | null>(null);

  const solarPods = useMemo(
    () => coldFacilities.filter((f) => f.scale === 'solar_pod'),
    [coldFacilities]
  );
  const largeWarehouses = useMemo(
    () => coldFacilities.filter((f) => f.scale === 'large_warehouse'),
    [coldFacilities]
  );
  const reeferTransporters = useMemo(
    () => verifiedTransporters.filter((t) => t.isRefrigerated),
    [verifiedTransporters]
  );

  const coldEwrIntakes = useMemo(
    () => warehouseIntakes.filter((w) => w.isColdStorage),
    [warehouseIntakes]
  );

  const arrivedColdPasses = useMemo(
    () =>
      farmerDeliveryPasses.filter(
        (p) =>
          (p.requiresColdChain || Boolean(getCropColdProfile(p.crop))) &&
          p.status !== 'settled' &&
          p.status !== 'weighed'
      ),
    [farmerDeliveryPasses]
  );

  const consolidatableSolarBatches = useMemo(
    () => coldBookings.filter((b) => b.facilityScale === 'solar_pod' && b.status !== 'consolidated'),
    [coldBookings]
  );

  // KPI Aggregates
  const solarCratesUsed = solarPods.reduce((s, f) => s + f.occupiedCrates, 0);
  const solarCratesTotal = solarPods.reduce((s, f) => s + f.totalCratesCapacity, 0);
  const whCapacityMT = largeWarehouses.reduce((s, f) => s + f.capacityMT, 0);
  const whCratesUsed = largeWarehouses.reduce((s, f) => s + f.occupiedCrates, 0);
  const whCratesTotal = largeWarehouses.reduce((s, f) => s + f.totalCratesCapacity, 0);
  const activePreservedMT = coldBookings
    .filter((b) => b.status !== 'released')
    .reduce((s, b) => s + b.weightMT, 0);
  const alertFacilitiesCount = coldFacilities.filter((f) => f.sensorStatus !== 'nominal').length;

  const openSolarBookingModal = (facility: ColdStorageFacility) => {
    setErrorNotice(null);
    setBookingModalFacility(facility);
    setBookingChamberId(facility.chambers[0]?.id || '');
    setBookingFarmerId(activeFarmer?.id || registryFarmers[0]?.id || 'frm_000');
    setBookingCrop(facility.supportedCrops[0] || PERISHABLE_CROP_PROFILES[0].cropName);
    setBookingCrates('30');
    setBookingDays('5');
  };

  const handleConfirmSolarBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingModalFacility) return;
    const farmer = registryFarmers.find((f) => f.id === bookingFarmerId) || activeFarmer;
    const originFarmName = farmer?.farms[0]?.name || `${farmer?.lga || 'Cluster'} Plot`;
    const crateCount = Math.max(1, parseInt(bookingCrates, 10) || 0);
    const plannedDays = Math.max(1, parseInt(bookingDays, 10) || 1);

    const res = bookSolarColdRoom({
      facilityId: bookingModalFacility.id,
      chamberId: bookingChamberId,
      farmerId: farmer?.id || 'frm_000',
      farmerName: farmer?.fullName || 'Abebe Usman',
      originFarmName,
      crop: bookingCrop,
      crateCount,
      plannedDays,
    });

    if (!res.ok) {
      setErrorNotice(res.error || 'Unable to complete Solar Cold Room reservation.');
      return;
    }

    setErrorNotice(null);
    setBookingModalFacility(null);
    setActiveTab('active_lots');
    setFeedbackNotice(
      `Reserved ${crateCount} crates at ${bookingModalFacility.name}. Batch ${res.booking?.bookingCode} is actively chilled (${res.booking?.targetTempRange}).`
    );
  };

  const openConsolidateModal = (warehouse?: ColdStorageFacility) => {
    setErrorNotice(null);
    const chosenWh = warehouse || largeWarehouses[0];
    setTargetWarehouseId(chosenWh?.id || '');
    setTargetChamberId(chosenWh?.chambers[0]?.id || '');
    if (consolidatableSolarBatches.length > 0) {
      setConsolidateSourceMode('solar_batch');
      setSelectedSourceBookingId(consolidatableSolarBatches[0].id);
    } else if (arrivedColdPasses.length > 0) {
      setConsolidateSourceMode('gate_pass');
      setSelectedSourcePassId(arrivedColdPasses[0].id);
    } else {
      setConsolidateSourceMode('direct');
    }
    setIsConsolidateModalOpen(true);
  };

  const handleConfirmConsolidate = (e: React.FormEvent) => {
    e.preventDefault();
    const warehouse = largeWarehouses.find((w) => w.id === targetWarehouseId);
    if (!warehouse) {
      setErrorNotice('Select a destination Cold Storage Warehouse.');
      return;
    }

    let payload: Parameters<typeof consolidateColdWarehouseIntake>[0];

    if (consolidateSourceMode === 'solar_batch') {
      const batch = coldBookings.find((b) => b.id === selectedSourceBookingId);
      if (!batch) {
        setErrorNotice('Select a Solar Cold Room batch to consolidate.');
        return;
      }
      payload = {
        warehouseId: warehouse.id,
        chamberId: targetChamberId,
        bookingId: batch.id,
        farmerId: batch.farmerId,
        farmerName: batch.farmerName,
        originFarmName: batch.originFarmName,
        crop: batch.crop,
        crateCount: batch.crateCount,
        weightMT: batch.weightMT,
        plannedDays: Math.max(1, parseInt(consolidateDays, 10) || 10),
      };
    } else if (consolidateSourceMode === 'gate_pass') {
      const pass = farmerDeliveryPasses.find((p) => p.id === selectedSourcePassId);
      if (!pass) {
        setErrorNotice('Select an incoming Cold Van pass.');
        return;
      }
      payload = {
        warehouseId: warehouse.id,
        chamberId: targetChamberId,
        deliveryPassId: pass.id,
        farmerId: pass.farmerId,
        farmerName: pass.farmerName,
        originFarmName: pass.originFarmName || 'Registered Farm',
        crop: pass.crop,
        crateCount: pass.estimatedBags,
        weightMT: pass.estimatedWeightMT,
        plannedDays: Math.max(1, parseInt(consolidateDays, 10) || 10),
      };
    } else {
      const farmer = registryFarmers.find((f) => f.id === directFarmerId) || activeFarmer;
      const crates = Math.max(1, parseInt(directCrates, 10) || 1);
      const profile = getCropColdProfile(directCrop);
      const weightMT = Number(((crates * (profile?.unitWeightKg ?? 25)) / 1000).toFixed(2));
      payload = {
        warehouseId: warehouse.id,
        chamberId: targetChamberId,
        farmerId: farmer?.id || 'frm_000',
        farmerName: farmer?.fullName || 'Abebe Usman',
        originFarmName: farmer?.farms[0]?.name || 'Registered Farm',
        crop: directCrop,
        crateCount: crates,
        weightMT,
        plannedDays: Math.max(1, parseInt(consolidateDays, 10) || 10),
      };
    }

    const res = consolidateColdWarehouseIntake(payload);
    if (!res.ok) {
      setErrorNotice(res.error || 'Could not consolidate pallet into Cold Warehouse.');
      return;
    }

    setErrorNotice(null);
    setIsConsolidateModalOpen(false);
    setActiveTab('cold_warehouses');
    if (res.intake) setSelectedColdReceipt(res.intake);
    setFeedbackNotice(
      `Pallet consolidated into ${warehouse.name}. Cold Electronic Warehouse Receipt ${res.coldEwrNumber} issued.`
    );
  };

  const handleOpenDispatchColdVan = (booking: ColdStorageBooking) => {
    setErrorNotice(null);
    setDispatchBooking(booking);
    const defaultWh =
      largeWarehouses.find((w) => w.id !== booking.facilityId)?.name ||
      'Dawanau Regional Cold Terminal (250 MT)';
    setDispatchDestWarehouse(defaultWh);
    const matchingVan =
      reeferTransporters.find((v) => v.maxCapacityMT >= booking.weightMT) || reeferTransporters[0];
    if (matchingVan) setDispatchTransporterId(matchingVan.id);
  };

  const handleConfirmDispatchColdVan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchBooking) return;
    const res = bookColdVanFromStorage(
      dispatchBooking.id,
      dispatchDestWarehouse,
      dispatchTransporterId
    );
    if (!res.ok) {
      setErrorNotice(res.error || 'Could not dispatch Cold Van.');
      return;
    }
    setDispatchBooking(null);
    setFeedbackNotice(
      `Cold Van Pass ${res.pass?.passCode} (${res.pass?.vehiclePlateNumber}) booked for ${dispatchBooking.bookingCode} → ${dispatchDestWarehouse}. Viewable in Delivery Passes & Transporter Fleet.`
    );
  };

  const bookingFacilityChamber = bookingModalFacility?.chambers.find(
    (c) => c.id === bookingChamberId
  );
  const selectedBookingProfile = getCropColdProfile(bookingCrop);
  const bookingCrateCountNum = Math.max(0, parseInt(bookingCrates, 10) || 0);
  const bookingDaysNum = Math.max(1, parseInt(bookingDays, 10) || 1);
  const bookingTotalNaira =
    bookingModalFacility ? bookingCrateCountNum * bookingDaysNum * bookingModalFacility.dailyRatePerCrateNaira : 0;

  const selectedWarehouseForModal = largeWarehouses.find((w) => w.id === targetWarehouseId);

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedbackNotice && (
        <div className="bg-[#f0f7f3] border border-[#a5d0b9] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#012d1d]">
          <div className="flex items-center gap-2 font-medium">
            <span className="material-symbols-outlined text-[18px] text-[#15803d]">check_circle</span>
            <span>{feedbackNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackNotice(null)}
            className="text-[#414844] hover:text-[#012d1d] shrink-0"
            aria-label="Dismiss notice"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border border-[#c1c8c2] rounded-2xl p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3f6653] mb-1">
            <span className="material-symbols-outlined text-[16px]">ac_unit</span>
            <span>Perishable Preservation & Thermal Telemetry</span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-[#012d1d]">
            Cold-Chain Hub: Solar Rooms, Cold Warehouses & Cold Vans
          </h1>
          <p className="text-xs text-[#414844] mt-1 max-w-2xl">
            Eliminate post-harvest spoilage on tomatoes, peppers, okra, leafy greens, fruits, and fish using off-grid solar cold rooms, regional pallet cold warehouses, and tracked refrigerated vans.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openSolarBookingModal(solarPods[0])}
            className="h-10 px-4 rounded-xl bg-[#012d1d] text-white hover:bg-[#1b4332] text-xs font-bold font-heading flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">wb_sunny</span>
            <span>Reserve Solar Cold Room</span>
          </button>

          <button
            type="button"
            onClick={() => openConsolidateModal()}
            className="h-10 px-4 rounded-xl border border-[#c1c8c2] bg-[#f9f9f9] text-[#012d1d] hover:bg-[#e8e8e8] text-xs font-bold font-heading flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            <span>Consolidate & Cold eWR</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveView(
                role === 'cooperative'
                  ? 'coop_aggregation'
                  : role === 'transporter'
                  ? 'orders'
                  : 'produce_sales'
              )
            }
            className="h-10 px-4 rounded-xl border border-[#c1c8c2] bg-white text-[#012d1d] hover:bg-[#f3f3f3] text-xs font-bold font-heading flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">local_shipping</span>
            <span>Book Cold Van Pass</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#c1c8c2] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#717973] font-medium">
            <span>Solar Cold Rooms (Pods)</span>
            <span className="material-symbols-outlined text-[18px] text-[#d97706]">wb_sunny</span>
          </div>
          <div className="font-heading font-bold text-xl text-[#012d1d] tabular-nums">
            {solarPods.length} Off-Grid Clusters
          </div>
          <div className="text-[11px] text-[#414844] tabular-nums">
            {solarCratesUsed.toLocaleString()} / {solarCratesTotal.toLocaleString()} crates active (
            {Math.round((solarCratesUsed / Math.max(1, solarCratesTotal)) * 100)}%)
          </div>
        </div>

        <div className="bg-white border border-[#c1c8c2] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#717973] font-medium">
            <span>Large Cold Warehouses</span>
            <span className="material-symbols-outlined text-[18px] text-[#012d1d]">warehouse</span>
          </div>
          <div className="font-heading font-bold text-xl text-[#012d1d] tabular-nums">
            {whCapacityMT.toLocaleString()} MT Capacity
          </div>
          <div className="text-[11px] text-[#414844] tabular-nums">
            {whCratesUsed.toLocaleString()} / {whCratesTotal.toLocaleString()} pallets stored
          </div>
        </div>

        <div className="bg-white border border-[#c1c8c2] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#717973] font-medium">
            <span>Perishables Preserved</span>
            <span className="material-symbols-outlined text-[18px] text-[#15803d]">eco</span>
          </div>
          <div className="font-heading font-bold text-xl text-[#012d1d] tabular-nums">
            {coldBookings.length} Batches · {activePreservedMT.toFixed(2)} MT
          </div>
          <div className="text-[11px] text-[#414844] tabular-nums">
            Up to +16 days shelf-life extension
          </div>
        </div>

        <div className="bg-white border border-[#c1c8c2] rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#717973] font-medium">
            <span>Live Thermal Watch</span>
            <span
              className={`material-symbols-outlined text-[18px] ${
                alertFacilitiesCount > 0 ? 'text-[#b45309]' : 'text-[#15803d]'
              }`}
            >
              thermostat
            </span>
          </div>
          <div className="font-heading font-bold text-xl text-[#012d1d] tabular-nums">
            {alertFacilitiesCount === 0
              ? 'All Zones Nominal'
              : `${alertFacilitiesCount} Temp Alert${alertFacilitiesCount > 1 ? 's' : ''}`}
          </div>
          <div className="text-[11px] text-[#414844]">
            {reeferTransporters.length} Refrigerated Cold Vans online
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#c1c8c2] pb-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('solar_pods')}
          className={`pb-2.5 px-3 text-xs font-bold font-heading flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'solar_pods'
              ? 'border-[#012d1d] text-[#012d1d]'
              : 'border-transparent text-[#717973] hover:text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">wb_sunny</span>
          <span>Solar Cold Rooms ({solarPods.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cold_warehouses')}
          className={`pb-2.5 px-3 text-xs font-bold font-heading flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'cold_warehouses'
              ? 'border-[#012d1d] text-[#012d1d]'
              : 'border-transparent text-[#717973] hover:text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">warehouse</span>
          <span>Cold Storage Warehouses & Cold eWR ({largeWarehouses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('active_lots')}
          className={`pb-2.5 px-3 text-xs font-bold font-heading flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'active_lots'
              ? 'border-[#012d1d] text-[#012d1d]'
              : 'border-transparent text-[#717973] hover:text-[#012d1d]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">timelapse</span>
          <span>Active Cold Lots & Cold Vans ({coldBookings.length})</span>
        </button>
      </div>

      {/* TAB 1: Solar Cold Rooms (Small Scale) */}
      {activeTab === 'solar_pods' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {solarPods.map((pod) => {
            const occPct = Math.round((pod.occupiedCrates / Math.max(1, pod.totalCratesCapacity)) * 100);
            const isAlert = pod.sensorStatus !== 'nominal';

            return (
              <div
                key={pod.id}
                className="bg-white border border-[#c1c8c2] rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Facility Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[#717973]">{pod.facilityCode}</div>
                      <h3 className="font-heading font-bold text-base text-[#012d1d] leading-snug">
                        {pod.name}
                      </h3>
                      <div className="text-xs text-[#414844]">
                        {pod.lga}, {pod.state} · {pod.operatorName}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-xs font-semibold">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          pod.sensorStatus === 'breach'
                            ? 'bg-[#dc2626]'
                            : pod.sensorStatus === 'warning'
                            ? 'bg-[#d97706]'
                            : 'bg-[#15803d]'
                        }`}
                      />
                      <span
                        className={
                          pod.sensorStatus === 'breach'
                            ? 'text-[#b91c1c]'
                            : pod.sensorStatus === 'warning'
                            ? 'text-[#b45309]'
                            : 'text-[#15803d]'
                        }
                      >
                        {pod.sensorStatus === 'breach'
                          ? 'Breach'
                          : pod.sensorStatus === 'warning'
                          ? 'Drift Alert'
                          : 'Nominal'}
                      </span>
                    </div>
                  </div>

                  {/* Excursion Alert Note */}
                  {isAlert && pod.alertNote && (
                    <div className="bg-[#fffbeb] border border-[#fcd34d] rounded-xl p-2.5 text-[11px] text-[#78350f] flex items-start gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#d97706] shrink-0 mt-0.5">
                        warning
                      </span>
                      <span>{pod.alertNote}</span>
                    </div>
                  )}

                  {/* Off-Grid Solar & Battery Strip */}
                  {pod.solarTelemetry && (
                    <div className="bg-[#f9f9f9] border border-[#e2e2e2] rounded-xl p-3 space-y-1.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-[#414844] font-medium flex items-center gap-1">
                          <span className="material-symbols-outlined text-[15px] text-[#d97706]">
                            solar_power
                          </span>
                          <span>PV: {pod.solarTelemetry.solarKwOutput} kW</span>
                        </span>
                        <span className="font-bold text-[#012d1d] tabular-nums">
                          Battery {pod.solarTelemetry.batteryChargePercent}% ({pod.solarTelemetry.autonomyHoursRemaining}h)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#e2e2e2] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#15803d] rounded-full"
                          style={{ width: `${pod.solarTelemetry.batteryChargePercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Chambers Temperature & Space */}
                  <div className="space-y-2">
                    {pod.chambers.map((ch) => {
                      const chOutOfRange =
                        ch.currentTempC < ch.targetMinTempC || ch.currentTempC > ch.targetMaxTempC;
                      const chFree = ch.capacityCrates - ch.occupiedCrates;
                      return (
                        <div
                          key={ch.id}
                          className="p-2.5 rounded-xl border border-[#e2e2e2] bg-white space-y-1 text-xs"
                        >
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-semibold text-[#1a1c1c] truncate">{ch.name}</span>
                            <span
                              className={`font-heading font-bold tabular-nums shrink-0 ${
                                chOutOfRange ? 'text-[#b91c1c]' : 'text-[#012d1d]'
                              }`}
                            >
                              {ch.currentTempC}°C
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] text-[#717973] tabular-nums">
                            <span>
                              Target {ch.targetMinTempC}–{ch.targetMaxTempC}°C · RH {ch.humidityPercent}%
                            </span>
                            <span>{chFree} crates free</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Overall Crate Occupancy */}
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-[#414844] tabular-nums">
                      <span>
                        Rate: <strong className="text-[#012d1d]">₦{pod.dailyRatePerCrateNaira}/crate/day</strong>
                      </span>
                      <span className="font-semibold">
                        {pod.occupiedCrates}/{pod.totalCratesCapacity} crates ({occPct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#e8e8e8] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#012d1d] rounded-full transition-all"
                        style={{ width: `${Math.min(100, occPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-[#e2e2e2] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFacilitySensorAlert(pod.id)}
                    className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-[11px] font-bold text-[#414844] whitespace-nowrap shrink-0"
                  >
                    {isAlert ? 'Restore Cooling' : 'Simulate Excursion'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openSolarBookingModal(pod)}
                    className="h-9 px-3.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold font-heading whitespace-nowrap shrink-0"
                  >
                    Reserve Crates
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Large-Scale Cold Warehouses & Cold eWR */}
      {activeTab === 'cold_warehouses' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {largeWarehouses.map((wh) => {
              const occPct = Math.round((wh.occupiedCrates / Math.max(1, wh.totalCratesCapacity)) * 100);
              const isAlert = wh.sensorStatus !== 'nominal';

              return (
                <div
                  key={wh.id}
                  className="bg-white border border-[#c1c8c2] rounded-2xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono text-[#717973]">
                          {wh.facilityCode} · GPS {wh.coordinatesLabel}
                        </div>
                        <h3 className="font-heading font-bold text-lg text-[#012d1d]">{wh.name}</h3>
                        <div className="text-xs text-[#414844]">
                          {wh.lga}, {wh.state} · {wh.operatorName}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          isAlert ? 'text-[#b91c1c]' : 'text-[#15803d]'
                        }`}
                      >
                        {isAlert ? 'Thermal Alert' : 'Nominal'}
                      </span>
                    </div>

                    {isAlert && wh.alertNote && (
                      <div className="bg-[#fffbeb] border border-[#fcd34d] rounded-xl p-2.5 text-[11px] text-[#78350f]">
                        {wh.alertNote}
                      </div>
                    )}

                    {/* Multi-Temp Cold Zones */}
                    <div className="space-y-2">
                      {wh.chambers.map((ch) => {
                        const outOfBand =
                          ch.currentTempC < ch.targetMinTempC || ch.currentTempC > ch.targetMaxTempC;
                        return (
                          <div
                            key={ch.id}
                            className="p-3 rounded-xl border border-[#e2e2e2] bg-[#f9f9f9] flex justify-between items-center gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#012d1d] truncate">{ch.name}</div>
                              <div className="text-[11px] text-[#717973]">
                                {ch.zoneType} · {ch.occupiedCrates.toLocaleString()}/
                                {ch.capacityCrates.toLocaleString()} pallets
                              </div>
                            </div>
                            <div className="text-right shrink-0 tabular-nums">
                              <div
                                className={`font-heading font-bold text-sm ${
                                  outOfBand ? 'text-[#b91c1c]' : 'text-[#012d1d]'
                                }`}
                              >
                                {ch.currentTempC}°C
                              </div>
                              <div className="text-[10px] text-[#717973]">RH {ch.humidityPercent}%</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between text-[#414844] tabular-nums">
                        <span>Industrial Rate: ₦{wh.dailyRatePerCrateNaira}/crate/day</span>
                        <span className="font-bold text-[#012d1d]">
                          {wh.occupiedCrates.toLocaleString()} / {wh.totalCratesCapacity.toLocaleString()} ({occPct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#e8e8e8] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#012d1d] rounded-full"
                          style={{ width: `${Math.min(100, occPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#e2e2e2] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFacilitySensorAlert(wh.id)}
                      className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-[11px] font-bold text-[#414844] whitespace-nowrap"
                    >
                      {isAlert ? 'Restore Zone Cooling' : 'Simulate Excursion'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openConsolidateModal(wh)}
                      className="h-9 px-4 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold font-heading whitespace-nowrap"
                    >
                      Consolidate & Issue Cold eWR
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cold Electronic Warehouse Receipts Ledger */}
          <div className="bg-white border border-[#c1c8c2] rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#e2e2e2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-sm text-[#012d1d]">
                  Issued Cold Electronic Warehouse Receipts (Cold eWR)
                </h3>
                <p className="text-xs text-[#717973]">
                  Bankable palletized receipts issued at Large Cold Warehouses from Solar Cold Pods or Cold Van passes.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#1b4332] tabular-nums shrink-0">
                {coldEwrIntakes.length} Cold Receipts
              </span>
            </div>

            {coldEwrIntakes.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#717973]">
                No Cold eWRs consolidated in this session yet. Click "Consolidate & Issue Cold eWR" above to settle a Solar Pod batch or incoming Cold Van delivery.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#f9f9f9] text-[#717973] uppercase font-bold text-[10px] border-b border-[#e2e2e2]">
                    <tr>
                      <th className="px-4 py-3">Receipt #</th>
                      <th className="px-4 py-3">Farmer & Crop</th>
                      <th className="px-4 py-3">Cold Zone & Temp</th>
                      <th className="px-4 py-3">Shelf-Life Uplift</th>
                      <th className="px-4 py-3">Net Valuation</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e2e2]">
                    {coldEwrIntakes.map((intake) => (
                      <tr key={intake.id} className="hover:bg-[#f9f9f9]">
                        <td className="px-4 py-3 font-heading font-bold text-[#012d1d] tabular-nums">
                          {intake.receiptNumber}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#1a1c1c]">{intake.farmerName}</div>
                          <div className="text-[11px] text-[#717973] tabular-nums">
                            {intake.crop} · {intake.bagCount} crates ({intake.netWeightMT} MT)
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#012d1d]">{intake.storageBin}</div>
                          <div className="text-[11px] text-[#717973]">{intake.warehouseLocation}</div>
                        </td>
                        <td className="px-4 py-3 text-[#15803d] font-bold tabular-nums">
                          +{intake.shelfLifeExtendedDays || 16} days preserved
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#012d1d] tabular-nums">
                          ₦{intake.netPayableToFarmerNaira.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedColdReceipt(intake)}
                            className="h-8 px-3 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-xs font-bold text-[#012d1d]"
                          >
                            View Cold eWR
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Active Cold Lots, Shelf-Life Countdowns & Cold Vans */}
      {activeTab === 'active_lots' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#c1c8c2] rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#e2e2e2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-sm text-[#012d1d]">
                  Active Chilled Produce Lots & Ambient Spoilage Prevention
                </h3>
                <p className="text-xs text-[#717973]">
                  Track live crate temperatures, compare ambient vs. chilled shelf-life remaining, and dispatch Refrigerated Cold Vans directly to buyers or regional warehouses.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#e2e2e2]">
              {coldBookings.map((booking) => {
                const profile = getCropColdProfile(booking.crop);
                const maxChilledDays = profile?.coldRoomShelfLifeDays || 18;
                const lifePct = Math.min(
                  100,
                  Math.round((booking.chilledDaysRemaining / Math.max(1, maxChilledDays)) * 100)
                );
                const isTempWarning =
                  profile &&
                  (booking.currentTempC < profile.optimalTempMinC ||
                    booking.currentTempC > profile.optimalTempMaxC);

                return (
                  <div
                    key={booking.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#fafafa]"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading font-bold text-sm text-[#012d1d] tabular-nums">
                          {booking.bookingCode}
                        </span>
                        <span className="text-xs font-bold text-[#1a1c1c]">{booking.crop}</span>
                        <span className="text-xs text-[#414844] tabular-nums">
                          · {booking.crateCount} {booking.unitLabel}s ({booking.weightMT} MT)
                        </span>
                        {booking.coldEwrNumber && (
                          <span className="text-[11px] font-mono font-bold text-[#15803d]">
                            {booking.coldEwrNumber}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-[#414844]">
                        Farmer: <strong className="text-[#1a1c1c]">{booking.farmerName}</strong> ({booking.originFarmName})
                        {' · '}
                        Stored at <strong className="text-[#012d1d]">{booking.facilityName}</strong> ({booking.chamberName})
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-[11px] tabular-nums pt-0.5">
                        <span className={isTempWarning ? 'text-[#b91c1c] font-bold' : 'text-[#15803d] font-semibold'}>
                          Live Chamber: {booking.currentTempC}°C (Target {booking.targetTempRange})
                        </span>
                        <span className="text-[#717973]">
                          Without cooling: {booking.ambientHoursLeft}h left
                        </span>
                        <span className="text-[#012d1d] font-bold">
                          Chilled Shelf-Life: {booking.chilledDaysRemaining} days remaining
                        </span>
                      </div>

                      <div className="w-full max-w-md h-1.5 bg-[#e8e8e8] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isTempWarning ? 'bg-[#d97706]' : 'bg-[#15803d]'}`}
                          style={{ width: `${lifePct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {booking.status === 'stored' && (
                        <button
                          type="button"
                          onClick={() => handleOpenDispatchColdVan(booking)}
                          className="h-9 px-3.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold font-heading flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[16px]">local_shipping</span>
                          <span>Dispatch Cold Van</span>
                        </button>
                      )}

                      {booking.status === 'dispatch_booked' && booking.linkedPassCode && (
                        <button
                          type="button"
                          onClick={() => setActiveView('produce_sales')}
                          className="h-9 px-3.5 rounded-lg border border-[#a5d0b9] bg-[#f0f7f3] text-[#012d1d] text-xs font-bold whitespace-nowrap"
                        >
                          Cold Van Pass: {booking.linkedPassCode} →
                        </button>
                      )}

                      {booking.facilityScale === 'solar_pod' && booking.status !== 'consolidated' && (
                        <button
                          type="button"
                          onClick={() => {
                            setConsolidateSourceMode('solar_batch');
                            setSelectedSourceBookingId(booking.id);
                            const defaultWh = largeWarehouses[0];
                            setTargetWarehouseId(defaultWh?.id || '');
                            setTargetChamberId(defaultWh?.chambers[0]?.id || '');
                            setIsConsolidateModalOpen(true);
                          }}
                          className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-xs font-bold text-[#012d1d] whitespace-nowrap"
                        >
                          Consolidate to Cold Hub
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crop Thermal Reference Guide */}
          <div className="bg-white border border-[#c1c8c2] rounded-2xl p-5 space-y-3">
            <div>
              <h3 className="font-heading font-bold text-sm text-[#012d1d]">
                Perishable Crop Cold-Chain Reference Matrix
              </h3>
              <p className="text-xs text-[#717973]">
                Standard Nigerian agronomy temperature bands enforced across Solar Cold Rooms, Cold Warehouses, and Refrigerated Vans.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {PERISHABLE_CROP_PROFILES.map((prof) => (
                <div key={prof.cropName} className="p-3 rounded-xl border border-[#e2e2e2] bg-[#f9f9f9] space-y-1 text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-heading font-bold text-[#012d1d]">{prof.cropName}</span>
                    <span className="font-bold text-[#15803d] tabular-nums">
                      {prof.optimalTempMinC}–{prof.optimalTempMaxC}°C
                    </span>
                  </div>
                  <div className="text-[11px] text-[#414844] tabular-nums">
                    Ambient: {prof.ambientShelfLifeHours}h → Cold Room: <strong>{prof.coldRoomShelfLifeDays} days</strong> · RH {prof.optimalHumidityPercent}%
                  </div>
                  <div className="text-[11px] text-[#717973] leading-snug">{prof.spoilageNote}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Reserve Solar Cold Room (Smallholder Pay-Per-Crate) */}
      {bookingModalFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-[#e2e2e2] pb-3">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Reserve Solar Cold Room Crates
                </h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  {bookingModalFacility.name} ({bookingModalFacility.lga}, {bookingModalFacility.state}) · ₦
                  {bookingModalFacility.dailyRatePerCrateNaira}/crate/day
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingModalFacility(null)}
                className="text-[#717973] hover:text-[#012d1d] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleConfirmSolarBooking} className="space-y-3 text-xs">
              {errorNotice && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-xl px-3 py-2">
                  {errorNotice}
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#414844] mb-1">Depositing Farmer *</label>
                <select
                  value={bookingFarmerId}
                  onChange={(e) => setBookingFarmerId(e.target.value)}
                  className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                >
                  {registryFarmers.map((fm) => (
                    <option key={fm.id} value={fm.id}>
                      {fm.fullName} ({fm.lga}, {fm.state})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#414844] mb-1">Cooling Chamber *</label>
                  <select
                    value={bookingChamberId}
                    onChange={(e) => setBookingChamberId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                  >
                    {bookingModalFacility.chambers.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name} ({ch.currentTempC}°C · {ch.capacityCrates - ch.occupiedCrates} free)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#414844] mb-1">Perishable Crop *</label>
                  <select
                    value={bookingCrop}
                    onChange={(e) => setBookingCrop(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                  >
                    {PERISHABLE_CROP_PROFILES.map((p) => (
                      <option key={p.cropName} value={p.cropName}>
                        {p.cropName} ({p.optimalTempMinC}–{p.optimalTempMaxC}°C)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#414844] mb-1">
                    Crates ({selectedBookingProfile?.unitLabel || '25kg Crate'}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={
                      bookingFacilityChamber
                        ? Math.max(1, bookingFacilityChamber.capacityCrates - bookingFacilityChamber.occupiedCrates)
                        : 200
                    }
                    value={bookingCrates}
                    onChange={(e) => setBookingCrates(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#414844] mb-1">Planned Cold Days *</label>
                  <input
                    type="number"
                    min="1"
                    max="21"
                    value={bookingDays}
                    onChange={(e) => setBookingDays(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="p-3 bg-[#f0f7f3] border border-[#a5d0b9] rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#414844]">Pay-Per-Crate Storage Total:</span>
                  <strong className="text-[#012d1d] tabular-nums">₦{bookingTotalNaira.toLocaleString()}</strong>
                </div>
                {selectedBookingProfile && (
                  <div className="text-[11px] text-[#3f6653] tabular-nums">
                    Extends freshness from {selectedBookingProfile.ambientShelfLifeHours}h ambient up to{' '}
                    <strong>{selectedBookingProfile.coldRoomShelfLifeDays} days chilled</strong>.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setBookingModalFacility(null)}
                  className="h-10 px-4 rounded-xl border border-[#c1c8c2] text-[#414844] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold"
                >
                  Confirm Crate Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Consolidate Pallet & Issue Cold eWR */}
      {isConsolidateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-[#e2e2e2] pb-3">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Consolidate Pallet & Issue Cold eWR
                </h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  Aggregate Solar Pod lots or Cold Van deliveries into regional Large Cold Warehouses and mint a verifiable Cold eWR.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsConsolidateModalOpen(false)}
                className="text-[#717973] hover:text-[#012d1d] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleConfirmConsolidate} className="space-y-3 text-xs">
              {errorNotice && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-xl px-3 py-2">
                  {errorNotice}
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#414844] mb-1">Intake Source</label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#f3f3f3] rounded-xl border border-[#e2e2e2]">
                  <button
                    type="button"
                    onClick={() => setConsolidateSourceMode('solar_batch')}
                    className={`py-2 rounded-lg font-bold transition-colors ${
                      consolidateSourceMode === 'solar_batch' ? 'bg-[#012d1d] text-white' : 'text-[#414844]'
                    }`}
                  >
                    Solar Pod Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => setConsolidateSourceMode('gate_pass')}
                    className={`py-2 rounded-lg font-bold transition-colors ${
                      consolidateSourceMode === 'gate_pass' ? 'bg-[#012d1d] text-white' : 'text-[#414844]'
                    }`}
                  >
                    Cold Van Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => setConsolidateSourceMode('direct')}
                    className={`py-2 rounded-lg font-bold transition-colors ${
                      consolidateSourceMode === 'direct' ? 'bg-[#012d1d] text-white' : 'text-[#414844]'
                    }`}
                  >
                    Direct Pallet
                  </button>
                </div>
              </div>

              {consolidateSourceMode === 'solar_batch' && (
                <div>
                  <label className="block font-semibold text-[#414844] mb-1">Select Solar Pod Lot</label>
                  <select
                    value={selectedSourceBookingId}
                    onChange={(e) => setSelectedSourceBookingId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                  >
                    {consolidatableSolarBatches.length === 0 ? (
                      <option value="">No Solar Pod batches pending consolidation</option>
                    ) : (
                      consolidatableSolarBatches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bookingCode} · {b.farmerName} — {b.crateCount} crates {b.crop} ({b.weightMT} MT)
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {consolidateSourceMode === 'gate_pass' && (
                <div>
                  <label className="block font-semibold text-[#414844] mb-1">Select Cold Van Delivery Pass</label>
                  <select
                    value={selectedSourcePassId}
                    onChange={(e) => setSelectedSourcePassId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                  >
                    {arrivedColdPasses.length === 0 ? (
                      <option value="">No active Cold Van passes queued</option>
                    ) : (
                      arrivedColdPasses.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.passCode} · {p.farmerName} — {p.estimatedBags} crates {p.crop} ({p.estimatedWeightMT} MT)
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {consolidateSourceMode === 'direct' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-[#414844] mb-1">Farmer</label>
                    <select
                      value={directFarmerId}
                      onChange={(e) => setDirectFarmerId(e.target.value)}
                      className="w-full h-10 px-2 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                    >
                      {registryFarmers.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#414844] mb-1">Crop</label>
                    <select
                      value={directCrop}
                      onChange={(e) => setDirectCrop(e.target.value)}
                      className="w-full h-10 px-2 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                    >
                      {PERISHABLE_CROP_PROFILES.map((p) => (
                        <option key={p.cropName} value={p.cropName}>
                          {p.cropName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#414844] mb-1">Crates</label>
                    <input
                      type="number"
                      min="10"
                      value={directCrates}
                      onChange={(e) => setDirectCrates(e.target.value)}
                      className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#414844] mb-1">
                    Destination Cold Warehouse *
                  </label>
                  <select
                    value={targetWarehouseId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setTargetWarehouseId(nextId);
                      const wh = largeWarehouses.find((w) => w.id === nextId);
                      setTargetChamberId(wh?.chambers[0]?.id || '');
                    }}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                  >
                    {largeWarehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#414844] mb-1">Pallet Chamber *</label>
                  <select
                    value={targetChamberId}
                    onChange={(e) => setTargetChamberId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                  >
                    {(selectedWarehouseForModal?.chambers || []).map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name} ({ch.currentTempC}°C)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#414844] mb-1">Storage Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={consolidateDays}
                  onChange={(e) => setConsolidateDays(e.target.value)}
                  className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg tabular-nums"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setIsConsolidateModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#c1c8c2] text-[#414844] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold"
                >
                  Consolidate & Issue Cold eWR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Dispatch Cold Van from Active Cold Lot */}
      {dispatchBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl">
            <div className="flex justify-between items-start border-b border-[#e2e2e2] pb-3">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">Dispatch Refrigerated Cold Van</h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  {dispatchBooking.bookingCode} · {dispatchBooking.crateCount} crates {dispatchBooking.crop} ({dispatchBooking.weightMT} MT)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchBooking(null)}
                className="text-[#717973] hover:text-[#012d1d] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleConfirmDispatchColdVan} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#414844] mb-1">Destination Cold Hub / Terminal</label>
                <select
                  value={dispatchDestWarehouse}
                  onChange={(e) => setDispatchDestWarehouse(e.target.value)}
                  className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                >
                  {SILO_DEPOTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} ({d.state})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#414844] mb-1">Select Verified Cold Van</label>
                <select
                  value={dispatchTransporterId}
                  onChange={(e) => setDispatchTransporterId(e.target.value)}
                  className="w-full h-10 px-3 bg-[#f9f9f9] border border-[#c1c8c2] rounded-lg"
                >
                  {reeferTransporters.map((van) => (
                    <option key={van.id} value={van.id}>
                      {van.companyName} · {van.vehicleType} ({van.licensePlate}, {van.reeferMinTempC}–{van.reeferMaxTempC}°C)
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-xl bg-[#f0f7f3] border border-[#a5d0b9] text-[11px] text-[#012d1d]">
                Maintains target thermal band <strong>{dispatchBooking.targetTempRange}</strong> from solar pod handover through weighbridge intake.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setDispatchBooking(null)}
                  className="h-10 px-4 rounded-xl border border-[#c1c8c2] text-[#414844] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold"
                >
                  Generate Cold Van Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Inspect Cold eWR */}
      {selectedColdReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#c1c8c2] shadow-xl">
            <div className="flex justify-between items-start border-b border-[#e2e2e2] pb-3">
              <div>
                <div className="text-[11px] font-semibold text-[#15803d]">Verified Cold Electronic Warehouse Receipt</div>
                <h3 className="font-heading font-bold text-xl text-[#012d1d] tabular-nums">
                  {selectedColdReceipt.receiptNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedColdReceipt(null)}
                className="text-[#717973] hover:text-[#012d1d] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-4 bg-[#f9f9f9] border border-[#e2e2e2] rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#717973]">Farmer:</span>
                <strong className="text-[#012d1d]">{selectedColdReceipt.farmerName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#717973]">Crop & Pallet Tally:</span>
                <strong className="tabular-nums">
                  {selectedColdReceipt.crop} · {selectedColdReceipt.bagCount} crates ({selectedColdReceipt.netWeightMT} MT)
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#717973]">Cold Hub & Chamber:</span>
                <strong className="text-right">{selectedColdReceipt.storageBin}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#717973]">Chilled Temperature:</span>
                <strong className="text-[#15803d] tabular-nums">{selectedColdReceipt.storageTempC}°C Verified</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#717973]">Preserved Shelf Life:</span>
                <strong className="tabular-nums">+{selectedColdReceipt.shelfLifeExtendedDays || 16} Days</strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#e2e2e2]">
                <span className="text-[#717973]">Gross Commodity Value:</span>
                <strong className="tabular-nums">₦{selectedColdReceipt.totalValuationNaira.toLocaleString()}</strong>
              </div>
              {(selectedColdReceipt.coldStorageFeeNaira || 0) > 0 && (
                <div className="flex justify-between text-[#b45309]">
                  <span>Cold Storage Fee ({selectedColdReceipt.coldStorageDays}d):</span>
                  <strong className="tabular-nums">
                    -₦{(selectedColdReceipt.coldStorageFeeNaira || 0).toLocaleString()}
                  </strong>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#012d1d] pt-1 border-t border-[#e2e2e2]">
                <span>Net Value Secured:</span>
                <span className="tabular-nums">₦{selectedColdReceipt.netPayableToFarmerNaira.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-[#012d1d] text-white text-xs font-bold"
              >
                Print Cold eWR
              </button>
              <button
                type="button"
                onClick={() => setSelectedColdReceipt(null)}
                className="h-9 px-4 rounded-xl border border-[#c1c8c2] text-xs font-bold text-[#414844]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
