import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { Order, Farmer, Farm, VerificationStatus } from '../../types';
import { evaluateVoucherEligibility } from '../../data/subsidyVoucherData';
import { NIGERIA_REGISTRY_LOCATIONS } from '../../data/farmerRegistryData';
import { formatCoordinatePair, parseCoordinatePair as parseCoordinatePairUtil } from '../../utils/geo';

const FARM_CROP_OPTIONS = [
  'White Maize',
  'Yellow Maize',
  'Soybeans',
  'Paddy Rice',
  'Sorghum',
  'Cassava',
  'Cowpea',
  'Tomatoes',
  'White Yam',
  'Irish Potato',
];

const TENURE_OPTIONS: Farm['tenureType'][] = [
  'Customary Freehold',
  'State Certificate of Occupancy',
  'Cooperative Lease',
  'Family Inheritance',
];

const IRRIGATION_OPTIONS: Farm['irrigationType'][] = [
  'Rain-fed',
  'Fadama Floodplain',
  'Drip Irrigation',
  'Solar Borehole',
];

function parseCoordinatePair(label?: string): { lat: string; lng: string } {
  const parsed = parseCoordinatePairUtil(label);
  if (!parsed) return { lat: '', lng: '' };
  return { lat: parsed.latStr, lng: parsed.lngStr };
}

function maskNin(nin?: string): string {
  const digits = (nin || '').replace(/\s+/g, '');
  if (digits.length < 7) return digits || 'Not Provided';
  return `${digits.slice(0, 3)}••••${digits.slice(-4)}`;
}

function getFarmerInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface HarvestBatch {
  id: string;
  cropName: string;
  category: 'Grains' | 'Tubers' | 'Vegetables';
  cropType: string;
  availableBags: number;
  bagWeightKg: number;
  totalTonnes: number;
  moisturePercent: number;
  storageType: string;
  warehouseLocation: string;
  benchmarkPricePerBag: number;
  middlemanPricePerBag: number;
  harvestDate: string;
  imageUrl: string;
}

const INITIAL_BATCHES: HarvestBatch[] = [
  {
    id: 'batch_zm_1',
    cropName: 'Dry Yellow Maize (Certified Grain)',
    category: 'Grains',
    cropType: 'Maize',
    availableBags: 85,
    bagWeightKg: 100,
    totalTonnes: 8.5,
    moisturePercent: 12.6,
    storageType: 'PICS Hermetic Triple-Layer Bags',
    warehouseLocation: 'Zaria Farmers Co-op Silo Bay 4, Kaduna',
    benchmarkPricePerBag: 37000,
    middlemanPricePerBag: 28500,
    harvestDate: 'Jan 2025',
    imageUrl: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'batch_sy_2',
    cropName: 'Grade-A Clean Soybeans (TGX Variety)',
    category: 'Grains',
    cropType: 'Soybeans',
    availableBags: 30,
    bagWeightKg: 100,
    totalTonnes: 3.0,
    moisturePercent: 11.2,
    storageType: 'Moisture-Proof Poly Sacks',
    warehouseLocation: 'Zaria Seed Depot, Kaduna',
    benchmarkPricePerBag: 42000,
    middlemanPricePerBag: 33000,
    harvestDate: 'Feb 2025',
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'batch_cs_3',
    cropName: 'High-Starch TME 419 Cassava Tubers',
    category: 'Tubers',
    cropType: 'Cassava',
    availableBags: 40,
    bagWeightKg: 1000,
    totalTonnes: 40.0,
    moisturePercent: 13.8,
    storageType: 'Farm Storage Heap (Fresh)',
    warehouseLocation: 'Farm Gate Depot, Zaria',
    benchmarkPricePerBag: 85000,
    middlemanPricePerBag: 65000,
    harvestDate: 'Fresh Harvest Ready',
    imageUrl: 'https://images.unsplash.com/photo-1590779033100-9f60a05a013d?w=600&auto=format&fit=crop&q=80',
  },
];

export const FarmerDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    marketPrices,
    weatherData,
    setActiveView,
    orders,
    addOrder,
    addListing,
    addTransaction,
    addAuditLog,
    registryFarmers,
    activeDemoFarmerId,
    addFarmToFarmer,
    updateFarmCoordinates,
    emitLiveFarmGpsCapture,
    farmerVouchers,
    subsidyTranches,
  } = useApp();

  // Resolve active farmer from National Registry (falls back cleanly to user match or first farmer)
  const activeFarmer: Farmer | undefined =
    registryFarmers.find((f) => f.id === activeDemoFarmerId) ||
    registryFarmers.find(
      (f) =>
        (user.nin && f.nin === user.nin) ||
        f.fullName.toLowerCase() === user.name.toLowerCase()
    ) ||
    registryFarmers[0];

  const displayName = activeFarmer?.fullName || user.name;
  const displayNin = activeFarmer?.nin || user.nin || '12345678901';
  const displayState = activeFarmer?.state || user.state.replace(/ State$/i, '') || 'Kaduna';
  const displayLga = activeFarmer?.lga || user.lga || 'Zaria';
  const displayTotalHa = activeFarmer ? activeFarmer.totalFarmSizeHectares : user.farmSizeHectares || 4.5;
  const displayFarmCount = activeFarmer ? activeFarmer.farms.length : 1;
  const displayCrops =
    activeFarmer?.primaryCrops && activeFarmer.primaryCrops.length > 0
      ? activeFarmer.primaryCrops
      : user.cropTypes || ['Yellow Maize'];
  const displayCoopName = activeFarmer?.cooperativeName || 'Zaria Agricultural Cooperative Society';
  const verificationStatus: VerificationStatus =
    activeFarmer?.verificationStatus ||
    (user.verificationStatus === 'verified'
      ? 'Verified'
      : user.verificationStatus === 'pending'
      ? 'Provisional'
      : 'Unverified');

  const userWeather =
    weatherData.find((w) => w.state.toLowerCase().includes(displayState.toLowerCase())) ||
    weatherData[0];

  // Live Registry-gated Subsidy Vouchers & Eligibility
  const myActiveVouchers = activeFarmer
    ? farmerVouchers.filter((v) => v.farmerId === activeFarmer.id && v.status !== 'Blocked')
    : [];
  const matchingTranche =
    subsidyTranches.find((t) => t.state.toLowerCase() === displayState.toLowerCase()) ||
    subsidyTranches[0];
  const liveEligibility =
    activeFarmer && matchingTranche
      ? evaluateVoucherEligibility(activeFarmer, matchingTranche)
      : null;
  const totalVoucherUnits = myActiveVouchers.reduce((sum, v) => sum + v.allocatedUnits, 0);

  // Derived farm & cross-state metrics
  const farmerFarms = activeFarmer?.farms || [];
  const distinctStates = Array.from(new Set(farmerFarms.map((f) => f.state)));
  const distinctStateCount = distinctStates.length || 1;
  const verifiedFarmsCount = farmerFarms.filter((f) => f.verificationStatus === 'Verified').length;
  const pendingFarmsCount = farmerFarms.length - verifiedFarmsCount;

  // Dynamic farmer state
  const [batches, setBatches] = useState<HarvestBatch[]>(INITIAL_BATCHES);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('batch_zm_1');
  const [activeStage, setActiveStage] = useState<number>(3);
  const [activeOpsTab, setActiveOpsTab] = useState<'delivery' | 'market' | 'journey'>('delivery');
  const [showAudioSummary, setShowAudioSummary] = useState<boolean>(false);
  const [audioLang, setAudioLang] = useState<'Hausa' | 'English' | 'Yoruba' | 'Igbo'>('Hausa');
  const [withdrawSuccess, setWithdrawSuccess] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showFullNin, setShowFullNin] = useState<boolean>(false);
  const [failedMediaIds, setFailedMediaIds] = useState<Record<string, boolean>>({});

  // Add New Farm & Physical Geo-Coordinates Modal State
  const [showAddFarmModal, setShowAddFarmModal] = useState<boolean>(false);
  const [newFarmForm, setNewFarmForm] = useState<{
    name: string;
    state: string;
    lga: string;
    community: string;
    sizeHectares: string;
    primaryCrops: string[];
    tenureType: Farm['tenureType'];
    irrigationType: Farm['irrigationType'];
    latitude: string;
    longitude: string;
  }>({
    name: '',
    state: 'FCT Abuja',
    lga: NIGERIA_REGISTRY_LOCATIONS['FCT Abuja'][0],
    community: '',
    sizeHectares: '2.5',
    primaryCrops: ['White Maize'],
    tenureType: 'Cooperative Lease',
    irrigationType: 'Rain-fed',
    latitude: '',
    longitude: '',
  });
  const [addFarmError, setAddFarmError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [gpsStatusMessage, setGpsStatusMessage] = useState<string | null>(null);
  const [newGpsMeta, setNewGpsMeta] = useState<{
    lat: number;
    lng: number;
    accuracyMeters: number;
    capturedAt: string;
    source: 'device_gps' | 'manual_entry';
  } | null>(null);

  // Edit Existing Farm GPS Coordinates Modal State
  const [editingGpsFarm, setEditingGpsFarm] = useState<Farm | null>(null);
  const [editLat, setEditLat] = useState<string>('');
  const [editLng, setEditLng] = useState<string>('');
  const [editGpsLoading, setEditGpsLoading] = useState<boolean>(false);
  const [editGpsNote, setEditGpsNote] = useState<string | null>(null);
  const [editGpsMeta, setEditGpsMeta] = useState<{
    lat: number;
    lng: number;
    accuracyMeters: number;
    capturedAt: string;
    source: 'device_gps' | 'manual_entry';
  } | null>(null);

  // Multi-step Quick-Sell Harvest Wizard State
  const [showQuickSellModal, setShowQuickSellModal] = useState<boolean>(false);
  const [sellStep, setSellStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [sellQuantityBags, setSellQuantityBags] = useState<number>(50);
  const [askingPricePerBag, setAskingPricePerBag] = useState<number>(37000);
  const [selectedBuyer, setSelectedBuyer] = useState<string>('Grand Cereals & Animal Feed Ltd');
  const [pickupOption, setPickupOption] = useState<'farm_gate' | 'coop_silo'>('coop_silo');
  const [moistureVerified, setMoistureVerified] = useState<boolean>(true);
  const [moistureProbeScanning, setMoistureProbeScanning] = useState<boolean>(false);
  const [showPrintReceipt, setShowPrintReceipt] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [createdReceipt, setCreatedReceipt] = useState<{
    receiptNumber: string;
    orderId: string;
    trackingCode: string;
    totalAmount: number;
    quantityBags: number;
    cropTitle: string;
    buyerName: string;
    escrowHash: string;
    pickupLocation: string;
    issueDate: string;
  } | null>(null);

  // Filter current active batch
  const currentBatch = batches.find((b) => b.id === selectedBatchId) || batches[0];

  // Derived statistics
  const totalStoredTonnes = batches.reduce((acc, b) => acc + (b.availableBags * b.bagWeightKg) / 1000, 0);
  const myOrders = orders.filter((o) => o.sellerId === user.id || o.sellerName === user.name);
  const activeOrder = myOrders.find((o) => o.status === 'in_transit') || myOrders[0];

  const stage1Badge =
    verificationStatus === 'Unverified'
      ? 'Action Needed'
      : myActiveVouchers.length > 0
      ? myActiveVouchers[0].status
      : 'Eligible';
  const stage1Summary =
    verificationStatus === 'Unverified'
      ? 'Complete NIN & farm verification to unlock subsidized inputs'
      : myActiveVouchers.length > 0
      ? `${totalVoucherUnits} ${myActiveVouchers[0].unit}s (${myActiveVouchers[0].inputItem})`
      : `Eligible for up to ${liveEligibility?.maxUnits || 0} ${matchingTranche?.unit || 'Bag'}s`;

  // Pipeline stages
  const valueChainStages = [
    {
      step: 1,
      title: '1. Inputs & Subsidies',
      badge: stage1Badge,
      badgeColor:
        verificationStatus === 'Verified'
          ? 'bg-[#c1ecd4] text-[#002114]'
          : verificationStatus === 'Provisional'
          ? 'bg-[#ffdeac] text-[#5c3700]'
          : 'bg-[#ffdad6] text-[#93000a]',
      summary: stage1Summary,
      actionLabel: verificationStatus === 'Unverified' ? 'Complete Verification' : 'Manage Inputs',
      actionView: verificationStatus === 'Unverified' ? 'verify_identity' : 'farmer_inputs',
    },
    {
      step: 2,
      title: '2. Cultivation & Field Care',
      badge: 'Optimal',
      badgeColor: 'bg-[#c1ecd4] text-[#002114]',
      summary: `${displayTotalHa.toFixed(1)} Ha across ${displayFarmCount} ${displayFarmCount === 1 ? 'farm' : 'farms'} · Soil Moisture 58%`,
      actionLabel: 'View Farm Records',
      actionView: 'farm_records',
    },
    {
      step: 3,
      title: '3. Harvest & Quality Storage',
      badge: `${totalStoredTonnes.toFixed(1)} MT Ready`,
      badgeColor: 'bg-[#10b981] text-[#022c1b]',
      summary: `${batches[0].availableBags} Bags Maize in PICS Hermetic Sacks (12.6% Moisture)`,
      actionLabel: 'Sell Harvest Now',
      actionView: 'quick_sell',
    },
    {
      step: 4,
      title: '4. Market Contract & Freight',
      badge: `${myOrders.length} Contracts`,
      badgeColor: 'bg-[#ffdeac] text-[#281900]',
      summary: activeOrder ? `${activeOrder.quantity} Bags En Route • Waybill #${activeOrder.trackingCode}` : 'Ready for offtake',
      actionLabel: 'Track Satellite GPS',
      actionView: 'orders',
    },
    {
      step: 5,
      title: '5. Guaranteed Escrow Payout',
      badge: 'CBN Secured',
      badgeColor: 'bg-[#c1ecd4] text-[#002114]',
      summary: 'Central Bank Escrow releases automatically upon terminal scan',
      actionLabel: 'View Digital Wallet',
      actionView: 'wallet',
    },
  ];

  const handleOpenSellModal = (batchId?: string) => {
    const targetBatch = batches.find((b) => b.id === (batchId || selectedBatchId)) || batches[0];
    setSelectedBatchId(targetBatch.id);
    setSellQuantityBags(Math.min(50, targetBatch.availableBags > 0 ? targetBatch.availableBags : 10));
    setAskingPricePerBag(targetBatch.benchmarkPricePerBag);
    setSellStep(1);
    setCreatedReceipt(null);
    setShowQuickSellModal(true);
  };

  const handleExecuteContract = () => {
    setIsSubmitting(true);
    const totalAmount = sellQuantityBags * askingPricePerBag;
    const trackingCode = `TRK-NG-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderId = `ord_${Date.now().toString().slice(-4)}`;
    const receiptNumber = `E-WHR-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const escrowHash = `NG-BOA-ESCROW-${Date.now().toString().slice(-6)}-VERIFIED-OK`;
    const destinationState = selectedBuyer.includes('Lagos')
      ? 'Lagos State'
      : selectedBuyer.includes('Jos')
      ? 'Plateau State'
      : selectedBuyer.includes('Kano')
      ? 'Kano State'
      : 'Lagos State';
    const pickupLocation = pickupOption === 'coop_silo'
      ? `${displayLga} Co-op Silo Bay 4, ${displayState}`
      : `${displayLga} Farm Gate Depot, ${displayState}`;
    const issueDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    setTimeout(() => {
      // 1. Add real Order to AppContext
      const newOrder: Order = {
        id: orderId,
        listingId: `lst_${Date.now()}`,
        cropTitle: `${currentBatch.cropName} (${sellQuantityBags} Bags)`,
        imageUrl: currentBatch.imageUrl,
        buyerId: 'usr_buyer_corp_1',
        buyerName: selectedBuyer,
        sellerId: user.id,
        sellerName: displayName,
        transporterId: 'usr_transporter_1',
        quantity: sellQuantityBags,
        unit: `${currentBatch.bagWeightKg}kg bag`,
        unitPrice: askingPricePerBag,
        totalPrice: totalAmount,
        status: 'in_transit',
        trackingCode: trackingCode,
        originState: `${displayState} State`,
        destinationState: destinationState,
        createdAt: new Date().toISOString(),
        estimatedDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      };
      addOrder(newOrder);

      // 2. Add to Marketplace listings (as fulfilled contract record)
      addListing({
        title: `${currentBatch.cropName} (${sellQuantityBags} Bags)`,
        cropType: currentBatch.cropType,
        category: currentBatch.category,
        price: askingPricePerBag,
        unit: '100kg bag',
        quantity: sellQuantityBags,
        availableQuantity: 0, // Immediately locked into contract
        minOrder: 5,
        locationState: `${displayState} State`,
        locationLga: displayLga,
        sellerId: user.id,
        sellerName: displayName,
        sellerRole: user.role,
        sellerVerified: verificationStatus === 'Verified',
        imageUrl: currentBatch.imageUrl,
        description: `Verified Grade-A produce. Moisture: ${currentBatch.moisturePercent}%. Storage: ${currentBatch.storageType}. Location: ${pickupLocation}`,
        moistureContent: `${currentBatch.moisturePercent}%`,
        grade: 'Grade A Export Quality',
      });

      // 3. Add Escrow Hold Transaction in Central Bank / BOA Escrow
      addTransaction({
        userId: user.id,
        type: 'escrow_hold',
        amount: totalAmount,
        description: `Guaranteed Escrow for Order #${orderId} - ${currentBatch.cropName}`,
        category: 'Produce Sale',
        status: 'pending',
      });

      // 4. Add Audit Log
      addAuditLog(
        displayName,
        'farmer',
        'BIND_OFFTAKE_CONTRACT',
        `Sold ${sellQuantityBags} bags of ${currentBatch.cropName} to ${selectedBuyer} for ₦${totalAmount.toLocaleString()} under CBN Escrow.`
      );

      // 5. Update farmer local stored batch inventory
      setBatches((prev) =>
        prev.map((b) =>
          b.id === currentBatch.id
            ? {
                ...b,
                availableBags: Math.max(0, b.availableBags - sellQuantityBags),
                totalTonnes: Math.max(0, parseFloat((((b.availableBags - sellQuantityBags) * b.bagWeightKg) / 1000).toFixed(1))),
              }
            : b
        )
      );

      // 6. Store created receipt
      setCreatedReceipt({
        receiptNumber,
        orderId,
        trackingCode,
        totalAmount,
        quantityBags: sellQuantityBags,
        cropTitle: currentBatch.cropName,
        buyerName: selectedBuyer,
        escrowHash,
        pickupLocation,
        issueDate,
      });

      setIsSubmitting(false);
      setSellStep(5); // Receipt confirmation step

      setToastMessage(
        `✓ Offtake Contract #${orderId} Executed! ₦${totalAmount.toLocaleString()} secured in Bank of Agriculture Escrow.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    }, 1200);
  };

  const handleWithdraw = () => {
    setWithdrawSuccess(true);
    setTimeout(() => setWithdrawSuccess(false), 3000);
  };

  const handleOpenAddFarmModal = () => {
    setAddFarmError(null);
    setGpsStatusMessage(null);
    setNewGpsMeta(null);
    setNewFarmForm({
      name: '',
      state: 'FCT Abuja',
      lga: NIGERIA_REGISTRY_LOCATIONS['FCT Abuja'][0],
      community: '',
      sizeHectares: '2.5',
      primaryCrops: ['White Maize'],
      tenureType: 'Cooperative Lease',
      irrigationType: 'Rain-fed',
      latitude: '',
      longitude: '',
    });
    setShowAddFarmModal(true);
  };

  const handleCaptureBrowserGps = (target: 'new' | 'edit') => {
    const setLoading = target === 'new' ? setGpsLoading : setEditGpsLoading;
    const setNote = target === 'new' ? setGpsStatusMessage : setEditGpsNote;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setNote('Real-time device GPS is unavailable in this browser. Enter Latitude and Longitude manually.');
      return;
    }

    setLoading(true);
    setNote('Acquiring real-time GPS lock from device sensors...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latNum = Number(pos.coords.latitude.toFixed(6));
        const lngNum = Number(pos.coords.longitude.toFixed(6));
        const latStr = latNum.toFixed(6);
        const lngStr = lngNum.toFixed(6);
        const accuracyMeters = Math.round(pos.coords.accuracy || 10);
        const capturedAt = new Date().toISOString();
        const formattedLabel = formatCoordinatePair(latNum, lngNum) || `${latStr}, ${lngStr}`;

        if (target === 'new') {
          setNewFarmForm((prev) => ({ ...prev, latitude: latStr, longitude: lngStr }));
          setNewGpsMeta({
            lat: latNum,
            lng: lngNum,
            accuracyMeters,
            capturedAt,
            source: 'device_gps',
          });

          const targetFarmName =
            newFarmForm.name.trim() || `${displayName}'s Field (${newFarmForm.lga})`;
          emitLiveFarmGpsCapture({
            farmerId: activeFarmer?.id,
            farmerName: displayName,
            farmName: targetFarmName,
            state: newFarmForm.state,
            lga: newFarmForm.lga,
            lat: latNum,
            lng: lngNum,
            accuracyMeters,
            coordinatesLabel: formattedLabel,
            capturedAt,
          });
        } else {
          setEditLat(latStr);
          setEditLng(lngStr);
          setEditGpsMeta({
            lat: latNum,
            lng: lngNum,
            accuracyMeters,
            capturedAt,
            source: 'device_gps',
          });

          if (activeFarmer && editingGpsFarm) {
            updateFarmCoordinates(activeFarmer.id, editingGpsFarm.id, formattedLabel, {
              lat: latNum,
              lng: lngNum,
              accuracyMeters,
              capturedAt,
              source: 'device_gps',
            });
            emitLiveFarmGpsCapture({
              farmerId: activeFarmer.id,
              farmerName: displayName,
              farmId: editingGpsFarm.id,
              farmCode: editingGpsFarm.farmCode,
              farmName: editingGpsFarm.name,
              state: editingGpsFarm.state,
              lga: editingGpsFarm.lga,
              lat: latNum,
              lng: lngNum,
              accuracyMeters,
              coordinatesLabel: formattedLabel,
              capturedAt,
            });
          }
        }

        setLoading(false);
        setNote(
          `Live GPS lock captured (${formattedLabel} · ±${accuracyMeters}m) and transmitted directly to NASRDA Geospatial Registry.`
        );
        setToastMessage(
          `✓ Live GPS fix (${latStr}, ${lngStr} · ±${accuracyMeters}m) transmitted to NASRDA.`
        );
        setTimeout(() => setToastMessage(null), 5000);
      },
      (err) => {
        setLoading(false);
        if (err.code === 1) {
          setNote(
            'Location permission was blocked by the browser. Allow location access for this page and try again, or enter coordinates manually.'
          );
        } else if (err.code === 3) {
          setNote(
            'GPS fix timed out waiting for device hardware. Move closer to an open window/sky or retry.'
          );
        } else {
          setNote(
            'Device location hardware could not determine a position. Retry or enter Latitude & Longitude manually.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleToggleFarmCrop = (crop: string) => {
    setNewFarmForm((prev) => {
      const exists = prev.primaryCrops.includes(crop);
      if (exists && prev.primaryCrops.length === 1) return prev;
      return {
        ...prev,
        primaryCrops: exists
          ? prev.primaryCrops.filter((c) => c !== crop)
          : [...prev.primaryCrops, crop],
      };
    });
  };

  const handleSubmitNewFarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarmer) return;
    const size = parseFloat(newFarmForm.sizeHectares);
    if (!newFarmForm.name.trim()) {
      setAddFarmError('Please enter a farm holding name.');
      return;
    }
    if (Number.isNaN(size) || size <= 0) {
      setAddFarmError('Please enter a valid farm size in hectares (> 0).');
      return;
    }
    if (newFarmForm.latitude.trim() || newFarmForm.longitude.trim()) {
      const parsedCoords = formatCoordinatePair(newFarmForm.latitude, newFarmForm.longitude);
      if (!parsedCoords) {
        setAddFarmError('Please provide both valid numeric Latitude and Longitude values (or clear both).');
        return;
      }
    }

    const latNum = parseFloat(newFarmForm.latitude);
    const lngNum = parseFloat(newFarmForm.longitude);
    const hasValidNums = !Number.isNaN(latNum) && !Number.isNaN(lngNum);
    const coordinatesLabel = formatCoordinatePair(newFarmForm.latitude, newFarmForm.longitude);
    const created = addFarmToFarmer(activeFarmer.id, {
      name: newFarmForm.name,
      state: newFarmForm.state,
      lga: newFarmForm.lga,
      community: newFarmForm.community || `${newFarmForm.lga} Ward`,
      sizeHectares: size,
      primaryCrops: newFarmForm.primaryCrops,
      tenureType: newFarmForm.tenureType,
      irrigationType: newFarmForm.irrigationType,
      coordinatesLabel,
      gpsLat: hasValidNums ? latNum : newGpsMeta?.lat,
      gpsLng: hasValidNums ? lngNum : newGpsMeta?.lng,
      gpsAccuracyMeters: newGpsMeta?.accuracyMeters,
      gpsCapturedAt: newGpsMeta?.capturedAt || (hasValidNums ? new Date().toISOString() : undefined),
      gpsSource: newGpsMeta?.source || (hasValidNums ? 'manual_entry' : undefined),
      submittedByFarmer: true,
    });

    setShowAddFarmModal(false);
    if (created) {
      setToastMessage(
        `✓ Added "${created.name}" (${created.sizeHectares.toFixed(1)} Ha in ${created.state}) and synced with NASRDA Geospatial Registry.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  const handleOpenEditGps = (farm: Farm) => {
    const parsed = parseCoordinatePair(farm.coordinatesLabel);
    setEditLat(parsed.lat);
    setEditLng(parsed.lng);
    setEditGpsNote(null);
    setEditGpsMeta(null);
    setEditingGpsFarm(farm);
  };

  const handleSaveEditedGps = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFarmer || !editingGpsFarm) return;
    const formatted = formatCoordinatePair(editLat, editLng);
    const latNum = parseFloat(editLat);
    const lngNum = parseFloat(editLng);
    if (!formatted || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setEditGpsNote('Enter valid numeric Latitude and Longitude values (e.g. 9.0765 and 7.3986).');
      return;
    }
    updateFarmCoordinates(activeFarmer.id, editingGpsFarm.id, formatted, {
      lat: latNum,
      lng: lngNum,
      accuracyMeters: editGpsMeta?.accuracyMeters,
      capturedAt: editGpsMeta?.capturedAt || new Date().toISOString(),
      source: editGpsMeta?.source || 'manual_entry',
    });
    setToastMessage(`✓ Saved GPS coordinates (${formatted}) on ${editingGpsFarm.name} and synced with NASRDA.`);
    setTimeout(() => setToastMessage(null), 4500);
    setEditingGpsFarm(null);
  };

  const statusBadgeConfig: Record<
    VerificationStatus,
    { label: string; icon: string; badgeClass: string; message: string; actionText: string | null }
  > = {
    Verified: {
      label: 'Verified',
      icon: 'verified',
      badgeClass: 'bg-[#e7f5e8] text-[#012d1d] border-[#10b981]/50',
      message: activeFarmer?.lastVerifiedDate
        ? `Identity verified via NIN · Audited ${activeFarmer.lastVerifiedDate}`
        : 'Identity verified via NIN',
      actionText: null,
    },
    Provisional: {
      label: 'Provisional',
      icon: 'pending_actions',
      badgeClass: 'bg-[#fff7ed] text-[#9a3412] border-[#f59e0b]/50',
      message: 'Provisional registration – complete verification',
      actionText: 'Complete Verification',
    },
    Unverified: {
      label: 'Unverified',
      icon: 'gpp_maybe',
      badgeClass: 'bg-[#fef2f2] text-[#991b1b] border-[#ef4444]/40',
      message: 'Unverified registration – submit NIN and farm walk to unlock subsidies',
      actionText: 'Verify Identity',
    },
  };

  const activeBadge = statusBadgeConfig[verificationStatus];

  return (
    <div className="space-y-6">
      {/* SECTION A: Top Identity & Trust Bar + Unified Command Strip (ToR 2) */}
      <section
        aria-label="Farmer Identity and Trust Bar"
        className="bg-white border border-[#c1c8c2] rounded-2xl overflow-hidden shadow-xs"
      >
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Identity & Trust Details */}
          <div className="flex items-start gap-4 min-w-0">
            {/* User Name Initials Avatar */}
            <div
              aria-label={`${displayName} initials`}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#c1c8c2] bg-[#f0f7f3] text-[#012d1d] shrink-0 overflow-hidden flex items-center justify-center"
            >
              <span className="font-heading font-bold text-lg sm:text-xl leading-none tracking-tight">
                {getFarmerInitials(displayName)}
              </span>
            </div>

            <div className="min-w-0 space-y-1.5">
              {/* Name + Verification Status Badge */}
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading font-bold text-xl sm:text-2xl text-[#012d1d] tracking-tight">
                  {displayName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-xs font-bold whitespace-nowrap shrink-0 ${activeBadge.badgeClass}`}
                >
                  <span className="material-symbols-outlined text-[15px]">{activeBadge.icon}</span>
                  <span>{activeBadge.label}</span>
                </span>
              </div>

              {/* Clean Typographic Registry & Land Metadata (Zero Pill Clutter) */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#414844]">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#012d1d] font-semibold">
                  <span>NIN: {showFullNin ? displayNin : maskNin(displayNin)}</span>
                  <button
                    type="button"
                    onClick={() => setShowFullNin((prev) => !prev)}
                    className="text-[11px] font-sans font-semibold text-[#3f6653] hover:text-[#012d1d] underline cursor-pointer"
                  >
                    {showFullNin ? 'Mask' : 'Show'}
                  </button>
                </span>
                <span aria-hidden="true" className="text-[#c1c8c2]">·</span>
                <span className="font-medium text-[#1a1c1c]">
                  {displayState} State, {displayLga} LGA
                </span>
                <span aria-hidden="true" className="text-[#c1c8c2]">·</span>
                <span className="font-semibold text-[#012d1d] tabular-nums">
                  {displayTotalHa.toFixed(1)} Ha Total Land
                </span>
                <span aria-hidden="true" className="text-[#c1c8c2]">·</span>
                <span className="font-semibold text-[#012d1d] tabular-nums">
                  {displayFarmCount} {displayFarmCount === 1 ? 'Farm' : 'Farms'}
                </span>
                {activeFarmer?.farmerCode && (
                  <>
                    <span aria-hidden="true" className="text-[#c1c8c2]">·</span>
                    <span className="font-mono text-[#717973] tabular-nums">{activeFarmer.farmerCode}</span>
                  </>
                )}
              </div>

              {/* Contextual Verification Message + Remediation Link */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={
                    verificationStatus === 'Verified'
                      ? 'text-[#1b4332] font-medium'
                      : verificationStatus === 'Provisional'
                      ? 'text-[#9a3412] font-medium'
                      : 'text-[#991b1b] font-medium'
                  }
                >
                  {activeBadge.message}
                </span>
                {activeBadge.actionText && (
                  <button
                    type="button"
                    onClick={() => setActiveView('verify_identity')}
                    className="font-bold text-[#012d1d] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {activeBadge.actionText} →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Unified Command Strip */}
        <div className="bg-[#012d1d] text-white px-5 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-xs text-[#c1ecd4] truncate">
            <span className="font-semibold text-white">{displayCoopName}</span>
            <span aria-hidden="true" className="mx-2 text-[#86af99]">·</span>
            <span>Primary Crops: {displayCrops.join(', ')}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenSellModal()}
              className="h-10 px-5 bg-[#10b981] hover:bg-[#059669] text-[#022c1b] font-heading font-bold text-xs sm:text-sm rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Sell Harvest (0% Fee)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAudioSummary(!showAudioSummary)}
              className="h-10 px-3.5 bg-[#1b4332] hover:bg-[#274e3d] text-[#c1ecd4] font-bold text-xs rounded-xl border border-[#86af99]/30 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Audio Farm Summary"
            >
              <span className="material-symbols-outlined text-[18px]">volume_up</span>
              <span>Voice Brief</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('advisory')}
              className="h-10 px-3.5 bg-[#1b4332] hover:bg-[#274e3d] text-white font-bold text-xs rounded-xl border border-[#86af99]/30 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <span className="material-symbols-outlined text-[18px] text-[#38bdf8]">partly_cloudy_day</span>
              <span>{userWeather.tempCelsius}°C</span>
            </button>
          </div>
        </div>
      </section>

      {/* Voice Farm Summary Bar (Multilingual Audio Dropdown) */}
      {showAudioSummary && (
        <div className="p-4 bg-[#051a11] text-white rounded-2xl border border-[#10b981]/50 space-y-2 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#34d399]">
              <span className="material-symbols-outlined text-[20px]">podcasts</span>
              <span>Daily Value Chain Voice Briefing ({displayName}):</span>
            </div>

            <div className="flex gap-1">
              {(['Hausa', 'English', 'Yoruba', 'Igbo'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setAudioLang(lang)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    audioLang === lang ? 'bg-[#10b981] text-[#022c1b]' : 'bg-[#1b4332] text-[#86af99] hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#c1ecd4] leading-relaxed italic bg-[#012d1d] p-3 rounded-xl border border-[#1b4332]">
            {audioLang === 'Hausa' &&
              `"Barka da rana ${displayName} (${displayLga}, ${displayState}). Gonakinka guda ${displayFarmCount} (${displayTotalHa.toFixed(1)} Ha) suna da matsayin ${verificationStatus}. Danna 'Sell Harvest' don siyarwa kai tsaye ga manyan masana'antu."`}
            {audioLang === 'English' &&
              `"Good day ${displayName}. Your registry profile in ${displayLga}, ${displayState} covers ${displayFarmCount} ${displayFarmCount === 1 ? 'farm' : 'farms'} (${displayTotalHa.toFixed(1)} Ha) with status: ${verificationStatus}. Click 'Sell Harvest' for direct offtake at ₦37,000/bag with zero middleman fees."`}
            {audioLang === 'Yoruba' &&
              `"Ẹ kú àbọ̀ ${displayName}. Àkọsílẹ̀ rẹ ní ${displayLga}, ${displayState} ní oko ${displayFarmCount} (${displayTotalHa.toFixed(1)} Ha) — ${verificationStatus}. Tẹ 'Sell Harvest' láti ta tààrà fún àwọn ilé-iṣẹ́ oúnjẹ."`}
            {audioLang === 'Igbo' &&
              `"Nnọọ ${displayName}. Ndebanye aha gị na ${displayLga}, ${displayState} nwere ugbo ${displayFarmCount} (${displayTotalHa.toFixed(1)} Ha) — ${verificationStatus}. Pịa 'Sell Harvest' iji ree ihe ubi gị ozugbo."`}
          </p>
        </div>
      )}

      {/* 2. ESSENTIALS AT A GLANCE: Money, Ready Harvest, Input Subsidy */}
      <section
        aria-label="Key Farm Numbers"
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        {/* Escrow & Wallet */}
        <div className="bg-white p-5 rounded-2xl border border-[#c1c8c2] flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#717973]">Escrow &amp; Wallet</div>
            <div className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              ₦3,700,000
            </div>
            <p className="text-xs text-[#414844] tabular-nums">
              ₦1,500,000 ready to withdraw · Waybill #{activeOrder?.trackingCode || 'TRK-NG-8892'}
            </p>
          </div>
          <div className="pt-3 border-t border-[#e2e2e2] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleWithdraw}
              className="font-bold text-[#012d1d] hover:underline cursor-pointer whitespace-nowrap"
            >
              {withdrawSuccess ? 'Payout Sent ✓' : 'Withdraw Funds →'}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('wallet')}
              className="text-[#414844] hover:text-[#012d1d] font-medium cursor-pointer whitespace-nowrap"
            >
              Open Wallet
            </button>
          </div>
        </div>

        {/* Ready Harvest in Storage */}
        <div className="bg-white p-5 rounded-2xl border border-[#c1c8c2] flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#717973]">Harvest Ready to Sell</div>
            <div className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {batches[0].availableBags} Bags{' '}
              <span className="text-sm font-normal text-[#717973]">({batches[0].totalTonnes} MT)</span>
            </div>
            <p className="text-xs text-[#414844] tabular-nums">
              Yellow Maize · ₦{batches[0].benchmarkPricePerBag.toLocaleString()}/bag (+₦850,000 over broker)
            </p>
          </div>
          <div className="pt-3 border-t border-[#e2e2e2] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => handleOpenSellModal()}
              className="font-bold text-[#012d1d] hover:underline cursor-pointer whitespace-nowrap"
            >
              Sell Harvest Now →
            </button>
            <span className="text-[#3f6653] font-medium tabular-nums">
              {batches[0].moisturePercent}% moisture
            </span>
          </div>
        </div>

        {/* Federal Input Subsidy (Registry-Gated) */}
        <div className="bg-white p-5 rounded-2xl border border-[#c1c8c2] flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#717973]">Input Subsidy Quota</div>
            <div
              className={`font-heading font-bold text-2xl tabular-nums ${
                verificationStatus === 'Verified'
                  ? 'text-[#012d1d]'
                  : verificationStatus === 'Provisional'
                  ? 'text-[#9a3412]'
                  : 'text-[#991b1b]'
              }`}
            >
              {verificationStatus === 'Unverified'
                ? 'Locked (0 Units)'
                : myActiveVouchers.length > 0
                ? `${totalVoucherUnits} ${myActiveVouchers[0].unit}s`
                : `${liveEligibility?.maxUnits || 0} Units`}
            </div>
            <p className="text-xs text-[#414844]">
              {verificationStatus === 'Unverified'
                ? 'Verify NIN & farm to unlock subsidized inputs'
                : myActiveVouchers.length > 0
                ? `${myActiveVouchers[0].inputItem} · ${
                    verificationStatus === 'Provisional' ? '50% Provisional Cap' : 'Full Quota Unlocked'
                  }`
                : `${matchingTranche?.inputItem || 'NAGS-AP Support'} (${verificationStatus})`}
            </p>
          </div>
          <div className="pt-3 border-t border-[#e2e2e2] flex items-center justify-between text-xs gap-2">
            <span className="text-[#717973] truncate">
              {myActiveVouchers[0]?.agroDealerName || matchingTranche?.agroDealerName || 'State Agro-Hub'}
            </span>
            <button
              type="button"
              onClick={() =>
                setActiveView(verificationStatus === 'Unverified' ? 'verify_identity' : 'farmer_inputs')
              }
              className="font-bold text-[#012d1d] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {verificationStatus === 'Unverified' ? 'Verify Now →' : 'View Inputs →'}
            </button>
          </div>
        </div>
      </section>

      {/* 3. MY FARMS (Structured Multi-Farm & GPS Registry) */}
      <section
        aria-label="My Registered Farms"
        className="bg-white rounded-2xl border border-[#c1c8c2] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e2e2e2]">
          <div>
            <h2 className="font-heading font-bold text-lg text-[#012d1d]">My Farms</h2>
            <p className="text-xs text-[#414844] mt-0.5 tabular-nums">
              <strong className="text-[#012d1d]">
                You have {displayFarmCount} {displayFarmCount === 1 ? 'farm' : 'farms'} across{' '}
                {distinctStateCount} {distinctStateCount === 1 ? 'state' : 'states'}
              </strong>
              <span aria-hidden="true" className="mx-2 text-[#c1c8c2]">·</span>
              <span>{displayTotalHa.toFixed(1)} Ha total</span>
              <span aria-hidden="true" className="mx-2 text-[#c1c8c2]">·</span>
              <span>
                {verifiedFarmsCount} verified
                {pendingFarmsCount > 0 ? `, ${pendingFarmsCount} awaiting review` : ''}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddFarmModal}
            className="h-10 px-4 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_location_alt</span>
            <span>Add New Farm</span>
          </button>
        </div>

        {farmerFarms.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#f9f9f9] border border-dashed border-[#c1c8c2] text-center space-y-2">
            <p className="text-sm font-semibold text-[#012d1d]">No farm holdings registered yet</p>
            <p className="text-xs text-[#717973]">
              Add your first farm with its location and GPS coordinates for field verification.
            </p>
            <button
              type="button"
              onClick={handleOpenAddFarmModal}
              className="mt-1 h-9 px-4 rounded-lg bg-[#012d1d] text-white text-xs font-bold cursor-pointer"
            >
              Add New Farm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {farmerFarms.map((farm) => {
              const farmBadge = statusBadgeConfig[farm.verificationStatus];
              const plotCount = farm.plots?.length || 0;
              return (
                <article
                  key={farm.id}
                  className="rounded-xl border border-[#c1c8c2] bg-white p-4 flex flex-col justify-between gap-3 hover:border-[#012d1d] transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-sm text-[#012d1d] leading-snug">
                          {farm.name}
                        </h3>
                        <div className="text-[11px] text-[#717973] mt-0.5 tabular-nums">
                          {farm.state} State, {farm.lga} LGA
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${farmBadge.badgeClass}`}
                      >
                        <span className="material-symbols-outlined text-[13px]">{farmBadge.icon}</span>
                        <span>{farmBadge.label}</span>
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-[#f0f0f0] text-xs">
                      <span className="font-semibold text-[#012d1d] truncate">
                        {farm.primaryCrops.join(', ')}
                      </span>
                      <span className="font-heading font-bold text-sm text-[#012d1d] tabular-nums shrink-0">
                        {farm.sizeHectares.toFixed(1)} Ha
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1 min-w-0 text-[#414844]">
                        <span className="material-symbols-outlined text-[14px] text-[#3f6653] shrink-0">
                          my_location
                        </span>
                        {farm.coordinatesLabel ? (
                          <span className="font-mono tabular-nums truncate text-[#012d1d]">
                            {farm.coordinatesLabel}
                          </span>
                        ) : (
                          <span className="text-[#9a3412] font-medium truncate">
                            Add GPS for vetting
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenEditGps(farm)}
                        className="font-semibold text-[#012d1d] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {farm.coordinatesLabel ? 'Update GPS' : 'Add GPS'}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#e2e2e2] flex items-center justify-between text-[11px]">
                    <span className="text-[#717973] tabular-nums">
                      {plotCount} mapped {plotCount === 1 ? 'plot' : 'plots'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveView('farm_records')}
                      className="font-bold text-[#012d1d] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Crop Cycles →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. OPERATIONS WORKSPACE (Minimalist Tabbed View for Deliveries, Prices & Season Guide) */}
      <section
        aria-label="Farm Operations and Market Activity"
        className="bg-white rounded-2xl border border-[#c1c8c2] overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#e2e2e2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-heading font-bold text-base text-[#012d1d]">
            Sales, Prices &amp; Season Progress
          </h2>

          <div className="flex items-center gap-1 p-1 bg-[#f3f3f3] rounded-xl text-xs w-fit">
            {(
              [
                { id: 'delivery', label: 'Deliveries & Bids' },
                { id: 'market', label: 'Prices & Storage' },
                { id: 'journey', label: '5-Step Season Guide' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveOpsTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeOpsTab === tab.id
                    ? 'bg-white text-[#012d1d] shadow-xs'
                    : 'text-[#414844] hover:text-[#012d1d]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Active Delivery & Direct Buyer Bids */}
        {activeOpsTab === 'delivery' && (
          <div className="divide-y divide-[#e2e2e2]">
            {activeOrder && (
              <div className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {!failedMediaIds[activeOrder.id] && activeOrder.imageUrl ? (
                      <img
                        src={activeOrder.imageUrl}
                        alt={activeOrder.cropTitle}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedMediaIds((prev) => ({ ...prev, [activeOrder.id]: true }))
                        }
                        className="w-12 h-12 rounded-xl object-cover border border-[#c1c8c2] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#f0f7f3] border border-[#c1c8c2] text-[#012d1d] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[22px]">local_shipping</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-sm text-[#012d1d] truncate">
                        {activeOrder.cropTitle}
                      </div>
                      <div className="text-xs text-[#414844]">
                        Buyer: <strong className="text-[#012d1d]">{activeOrder.buyerName}</strong> ·{' '}
                        <span className="font-mono tabular-nums">Waybill #{activeOrder.trackingCode}</span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="font-heading font-bold text-lg text-[#012d1d] tabular-nums">
                      ₦{activeOrder.totalPrice.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-semibold text-[#1b4332]">
                      In Transit · 100% Escrow Protected
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#717973] tabular-nums">
                    <span>From: {activeOrder.originState}</span>
                    <span className="font-semibold text-[#012d1d]">Passing Ore Corridor</span>
                    <span>To: {activeOrder.destinationState}</span>
                  </div>
                  <div className="w-full bg-[#e8e8e8] h-2 rounded-full overflow-hidden">
                    <div className="bg-[#012d1d] h-full rounded-full" style={{ width: '68%' }} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveView('orders')}
                    className="h-9 px-3.5 rounded-lg border border-[#c1c8c2] bg-white hover:bg-[#f3f3f3] text-[#012d1d] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Waybill Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('orders')}
                    className="h-9 px-4 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]">satellite_alt</span>
                    <span>Track Delivery</span>
                  </button>
                </div>
              </div>
            )}

            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-xs text-[#012d1d]">
                  Ready Buyer Offers (Sell Immediately)
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveView('marketplace')}
                  className="text-xs font-bold text-[#012d1d] hover:underline cursor-pointer"
                >
                  All Buyers →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#f9f9f9] border border-[#e2e2e2] flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[#012d1d]">Grand Cereals / Animal Feed Ltd</div>
                    <div className="text-[11px] text-[#717973]">50 MT Soybeans · Jos Hub</div>
                    <div className="font-mono font-bold text-[#012d1d] mt-1 tabular-nums">
                      ₦420,000 / Tonne
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenSellModal()}
                    className="h-9 px-3.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold text-xs shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    Sell Now
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f9f9f9] border border-[#e2e2e2] flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[#012d1d]">Premium Food Flour Mills</div>
                    <div className="text-[11px] text-[#717973]">100 MT Yellow Maize · Kaduna</div>
                    <div className="font-mono font-bold text-[#012d1d] mt-1 tabular-nums">
                      ₦375,000 / Tonne
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenSellModal()}
                    className="h-9 px-3.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold text-xs shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    Sell Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Today's Prices & Storage Quality */}
        {activeOpsTab === 'market' && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-xs text-[#012d1d]">
                  Today&apos;s Grain Spot Prices
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveView('marketplace')}
                  className="text-xs font-bold text-[#012d1d] hover:underline cursor-pointer"
                >
                  Open Marketplace →
                </button>
              </div>
              <div className="divide-y divide-[#e2e2e2] border border-[#e2e2e2] rounded-xl overflow-hidden">
                {marketPrices.slice(0, 3).map((mp) => (
                  <div
                    key={mp.id}
                    className="px-4 py-3 bg-[#f9f9f9] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#012d1d]">{mp.crop}</div>
                      <div className="text-[11px] text-[#717973]">
                        {mp.unit} · {mp.topState}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-mono font-bold text-sm text-[#012d1d]">
                        ₦{mp.priceNaira.toLocaleString()}
                      </div>
                      <div className="text-[11px] font-semibold text-[#1b4332]">
                        +{mp.changePercent}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t lg:border-t-0 lg:border-l border-[#e2e2e2] pt-4 lg:pt-0 lg:pl-6 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-xs text-[#012d1d]">
                  Stored Harvest Quality
                </h3>
                <span className="font-bold text-[#002114]">Grade A</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between tabular-nums">
                  <span className="text-[#717973]">Grain Moisture:</span>
                  <span className="font-mono font-bold text-[#1b4332]">12.6% (Safe &lt;13.5%)</span>
                </div>
                <div className="w-full bg-[#e8e8e8] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#10b981] h-full w-[45%]" />
                </div>
                <p className="text-[11px] text-[#414844]">
                  Stored in PICS hermetic bags at Zaria Co-op Silo Bay 4 (Receipt WHR-KD-8891).
                </p>
                <div className="pt-2 border-t border-[#e2e2e2] flex items-center justify-between">
                  <span className="text-[#717973]">Perishable Produce?</span>
                  <button
                    type="button"
                    onClick={() => setActiveView('cold_chain')}
                    className="font-bold text-[#012d1d] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Solar Cold Pods →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Clean 5-Step Season Guide */}
        {activeOpsTab === 'journey' && (
          <div className="divide-y divide-[#e2e2e2]">
            {valueChainStages.map((stage) => {
              const isSelected = activeStage === stage.step;
              return (
                <div
                  key={stage.step}
                  className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                    isSelected ? 'bg-[#f0f7f3]' : 'hover:bg-[#f9f9f9]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-heading font-bold text-[#012d1d]">{stage.title}</span>
                      <span className="text-[#717973]">·</span>
                      <span className="font-semibold text-[#1b4332]">{stage.badge}</span>
                    </div>
                    <p className="text-xs text-[#414844]">{stage.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveStage(stage.step);
                      if (stage.actionView === 'quick_sell') {
                        handleOpenSellModal();
                      } else {
                        setActiveView(stage.actionView);
                      }
                    }}
                    className="h-8 px-3.5 rounded-lg border border-[#c1c8c2] bg-white hover:border-[#012d1d] text-[#012d1d] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {stage.actionLabel} →
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Realistic Multi-Step Harvest Selling & Escrow Execution Modal */}
      {showQuickSellModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl relative my-auto">
            <button
              onClick={() => setShowQuickSellModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-[#e8e8e8] text-[#717973] transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 pb-3 border-b border-[#e2e2e2]">
              <div className="p-2.5 bg-[#e7f5e8] text-[#012d1d] rounded-2xl border border-[#10b981]/30">
                <span className="material-symbols-outlined text-[26px]">storefront</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#10b981] font-mono">
                  DIRECT FARM GATE / SILO OFFTAKE ENGINE
                </span>
                <h3 className="font-heading font-black text-lg text-[#012d1d]">
                  Sell Verified Produce to Industrial Offtakers
                </h3>
                <p className="text-xs text-[#717973]">
                  0% broker commission. 100% payment guaranteed via Central Bank / Bank of Agriculture Escrow.
                </p>
              </div>
            </div>

            {/* Wizard Stepper Bar (Steps 1 to 4) */}
            {sellStep < 5 && (
              <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-bold">
                <div
                  onClick={() => setSellStep(1)}
                  className={`py-2 px-1 rounded-xl border cursor-pointer transition-all ${
                    sellStep === 1
                      ? 'bg-[#012d1d] text-white border-[#012d1d] shadow-sm'
                      : 'bg-[#f3f3f3] text-[#717973] border-transparent'
                  }`}
                >
                  1. Crop Batch
                </div>
                <div
                  onClick={() => setSellStep(2)}
                  className={`py-2 px-1 rounded-xl border cursor-pointer transition-all ${
                    sellStep === 2
                      ? 'bg-[#012d1d] text-white border-[#012d1d] shadow-sm'
                      : 'bg-[#f3f3f3] text-[#717973] border-transparent'
                  }`}
                >
                  2. Pricing & Value
                </div>
                <div
                  onClick={() => setSellStep(3)}
                  className={`py-2 px-1 rounded-xl border cursor-pointer transition-all ${
                    sellStep === 3
                      ? 'bg-[#012d1d] text-white border-[#012d1d] shadow-sm'
                      : 'bg-[#f3f3f3] text-[#717973] border-transparent'
                  }`}
                >
                  3. Quality Check
                </div>
                <div
                  onClick={() => setSellStep(4)}
                  className={`py-2 px-1 rounded-xl border cursor-pointer transition-all ${
                    sellStep === 4
                      ? 'bg-[#012d1d] text-white border-[#012d1d] shadow-sm'
                      : 'bg-[#f3f3f3] text-[#717973] border-transparent'
                  }`}
                >
                  4. Offtaker Match
                </div>
              </div>
            )}

            {/* Step 1: Select Verified Stored Batch & Quantity */}
            {sellStep === 1 && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1.5">
                    Select Produce from Your Stored Harvest Inventory:
                  </label>
                  <div className="space-y-2">
                    {batches.map((batch) => {
                      const isSel = batch.id === selectedBatchId;
                      return (
                        <div
                          key={batch.id}
                          onClick={() => {
                            setSelectedBatchId(batch.id);
                            setSellQuantityBags(Math.min(50, batch.availableBags));
                            setAskingPricePerBag(batch.benchmarkPricePerBag);
                          }}
                          className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                            isSel
                              ? 'bg-[#e7f5e8] border-[#10b981] ring-1 ring-[#10b981]'
                              : 'bg-[#f9f9f9] border-[#e2e2e2] hover:bg-[#f3f3f3]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {!failedMediaIds[batch.id] && batch.imageUrl ? (
                              <img
                                src={batch.imageUrl}
                                alt={batch.cropName}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedMediaIds((prev) => ({ ...prev, [batch.id]: true }))
                                }
                                className="w-12 h-12 rounded-xl object-cover border border-[#c1c8c2] shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-[#e7f5e8] border border-[#c1c8c2] text-[#012d1d] flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-[20px]">inventory_2</span>
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-sm text-[#1a1c1c]">{batch.cropName}</div>
                              <div className="text-[#717973] text-[11px]">
                                {batch.warehouseLocation} • Moisture: {batch.moisturePercent}%
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="font-mono font-black text-sm text-[#012d1d]">
                              {batch.availableBags} Bags In Stock
                            </div>
                            <span className="text-[10px] text-[#10b981] font-bold">
                              Benchmark: ₦{batch.benchmarkPricePerBag.toLocaleString()}/bag
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 bg-[#f9f9f9] rounded-2xl border border-[#e2e2e2] space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="font-bold text-[#1a1c1c]">
                      Quantity to Sell ({currentBatch.cropType}):
                    </label>
                    <span className="font-mono font-bold text-[#012d1d]">
                      {sellQuantityBags} Bags ({(sellQuantityBags * 0.1).toFixed(1)} MT)
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="5"
                      max={Math.max(5, currentBatch.availableBags)}
                      step="5"
                      value={sellQuantityBags}
                      onChange={(e) => setSellQuantityBags(parseInt(e.target.value, 10))}
                      className="flex-1 h-2 bg-[#e2e8e4] rounded-lg appearance-none cursor-pointer accent-[#012d1d]"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        min="1"
                        max={currentBatch.availableBags}
                        value={sellQuantityBags}
                        onChange={(e) => setSellQuantityBags(Math.min(currentBatch.availableBags, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                        className="w-16 h-8 px-2 text-center rounded-lg border border-[#717973] font-mono font-bold text-xs bg-white text-[#012d1d]"
                      />
                      <span className="text-[11px] text-[#717973] font-bold">Bags</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {[10, 25, 50, currentBatch.availableBags].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setSellQuantityBags(qty)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                          sellQuantityBags === qty
                            ? 'bg-[#012d1d] text-white border-[#012d1d]'
                            : 'bg-white border-[#c1c8c2] text-[#414844] hover:bg-[#f3f3f3]'
                        }`}
                      >
                        {qty === currentBatch.availableBags ? 'All Stock' : `${qty} Bags`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSellStep(2)}
                    className="h-11 px-6 bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Proceed to Pricing & Market Intel</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Pricing & Middleman Comparison */}
            {sellStep === 2 && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#1a1c1c] mb-1">
                      Your Target Price per 100kg Bag (₦ Naira)
                    </label>
                    <input
                      type="number"
                      value={askingPricePerBag}
                      onChange={(e) => setAskingPricePerBag(parseInt(e.target.value, 10) || 1000)}
                      className="w-full h-11 px-3 rounded-xl border border-[#717973] font-mono font-bold text-base text-[#012d1d]"
                    />
                    
                    {/* Quick Pricing Chips based on BOA Benchmarks */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => setAskingPricePerBag(currentBatch.benchmarkPricePerBag)}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#e7f5e8] text-[#012d1d] hover:bg-[#c1ecd4] transition-colors"
                      >
                        BOA Spot: ₦{currentBatch.benchmarkPricePerBag.toLocaleString()}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskingPricePerBag(Math.max(1000, currentBatch.benchmarkPricePerBag - 1000))}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#f3f3f3] text-[#414844] hover:bg-[#e2e2e2] transition-colors"
                      >
                        Fast Offtake: ₦{(currentBatch.benchmarkPricePerBag - 1000).toLocaleString()}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskingPricePerBag(currentBatch.benchmarkPricePerBag + 1500)}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#f3f3f3] text-[#414844] hover:bg-[#e2e2e2] transition-colors"
                      >
                        Grade-A Premium: ₦{(currentBatch.benchmarkPricePerBag + 1500).toLocaleString()}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[#1a1c1c] mb-1">
                      Total Guaranteed Gross Payout
                    </label>
                    <div className="h-11 px-4 bg-[#e7f5e8] rounded-xl border border-[#10b981] flex items-center justify-between font-mono font-black text-lg text-[#012d1d]">
                      <span>₦{(sellQuantityBags * askingPricePerBag).toLocaleString()}</span>
                      <span className="text-[10px] font-sans font-bold bg-[#10b981] text-[#022c1b] px-2 py-0.5 rounded">
                        100% CBN ESCROW
                      </span>
                    </div>
                    <span className="text-[10px] text-[#717973] mt-1 block">
                      Platform fee: ₦0 (Federal Agricultural Offtake Subsidy Waiver)
                    </span>
                  </div>
                </div>

                {/* Direct Farmer Margin Comparison Card */}
                <div className="p-4 bg-[#f9faf9] rounded-2xl border border-[#c1c8c2] space-y-3">
                  <h4 className="font-heading font-black text-xs text-[#012d1d] uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#10b981] text-[18px]">verified</span>
                    <span>Value Chain Farmer Profit Guarantee vs Local Middlemen</span>
                  </h4>

                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="p-3 bg-white rounded-xl border border-[#ffdad6] space-y-1">
                      <span className="text-[10px] text-[#717973] uppercase font-bold">Local Predatory Broker</span>
                      <div className="font-mono text-sm font-bold text-[#ba1a1a]">
                        ₦{(currentBatch.middlemanPricePerBag * sellQuantityBags).toLocaleString()}
                      </div>
                      <span className="text-[9px] text-[#ba1a1a] block">₦{currentBatch.middlemanPricePerBag.toLocaleString()} / bag</span>
                    </div>

                    <div className="p-3 bg-[#e7f5e8] rounded-xl border border-[#10b981] space-y-1">
                      <span className="text-[10px] text-[#012d1d] uppercase font-bold">AgroApp Direct Offtake</span>
                      <div className="font-mono text-sm font-bold text-[#012d1d]">
                        ₦{(askingPricePerBag * sellQuantityBags).toLocaleString()}
                      </div>
                      <span className="text-[9px] text-[#10b981] font-bold block">
                        +₦{((askingPricePerBag - currentBatch.middlemanPricePerBag) * sellQuantityBags).toLocaleString()} EXTRA PROFIT
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setSellStep(1)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#717973] hover:text-[#1a1c1c] cursor-pointer"
                  >
                    ← Back to Batch
                  </button>

                  <button
                    type="button"
                    onClick={() => setSellStep(3)}
                    className="h-11 px-6 bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Proceed to Quality Check</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Quality Check, Moisture & Packaging */}
            {sellStep === 3 && (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-[#f9f9f9] rounded-2xl border border-[#e2e2e2] space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#1a1c1c]">Grain Moisture Certification:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#10b981] text-sm">
                        {currentBatch.moisturePercent}% (Optimal &lt;13.5%)
                      </span>
                      <button
                        type="button"
                        disabled={moistureProbeScanning}
                        onClick={() => {
                          setMoistureProbeScanning(true);
                          setTimeout(() => {
                            setMoistureProbeScanning(false);
                            setToastMessage(`✓ Moisture Sensor Verified: ${currentBatch.moisturePercent}% (Optimal Grain Moisture Level)`);
                            setTimeout(() => setToastMessage(null), 3000);
                          }, 500);
                        }}
                        className="px-2.5 py-1 bg-[#012d1d] hover:bg-[#1b4332] text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span className={`material-symbols-outlined text-[13px] ${moistureProbeScanning ? 'animate-spin' : ''}`}>
                          {moistureProbeScanning ? 'sync' : 'sensors'}
                        </span>
                        <span>{moistureProbeScanning ? 'Calibrating...' : 'Re-probe Sensor'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="w-full bg-[#e8e8e8] h-2.5 rounded-full overflow-hidden">
                    <div className="bg-[#10b981] h-full" style={{ width: '45%' }} />
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-[#012d1d] bg-[#e7f5e8] p-2.5 rounded-xl border border-[#10b981]/30">
                    <span className="material-symbols-outlined text-[#10b981] text-[18px]">verified</span>
                    <span>
                      Moisture certified safe against aflatoxin contamination by Zaria Agricultural Development Inspector.
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-[#f9f9f9] rounded-xl border border-[#e2e2e2] space-y-1">
                    <span className="text-[10px] text-[#717973] uppercase font-bold">Storage Standard</span>
                    <div className="font-bold text-xs text-[#012d1d]">{currentBatch.storageType}</div>
                    <span className="text-[10px] text-[#717973]">Chemical-free insect barrier</span>
                  </div>

                  <div className="p-3 bg-[#f9f9f9] rounded-xl border border-[#e2e2e2] space-y-1">
                    <span className="text-[10px] text-[#717973] uppercase font-bold">Grading Specification</span>
                    <div className="font-bold text-xs text-[#012d1d]">Grade-A Food Processing Spec</div>
                    <span className="text-[10px] text-[#717973]">Foreign matter &lt; 1.5%</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="moisture-confirm"
                    checked={moistureVerified}
                    onChange={(e) => setMoistureVerified(e.target.checked)}
                    className="w-4 h-4 rounded text-[#012d1d] accent-[#012d1d] cursor-pointer"
                  />
                  <label htmlFor="moisture-confirm" className="font-medium text-[#1a1c1c] text-xs cursor-pointer">
                    I certify that these {sellQuantityBags} bags meet National Commodity Exchange quality specifications.
                  </label>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setSellStep(2)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#717973] hover:text-[#1a1c1c] cursor-pointer"
                  >
                    ← Back to Pricing
                  </button>

                  <button
                    type="button"
                    disabled={!moistureVerified}
                    onClick={() => setSellStep(4)}
                    className="h-11 px-6 bg-[#012d1d] hover:bg-[#1b4332] disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Proceed to Offtaker Selection</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Select Corporate Offtaker & Logistics Pickup */}
            {sellStep === 4 && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1.5">
                    Select Accredited Corporate Offtaker to Fulfill Contract:
                  </label>
                  <div className="space-y-2">
                    {[
                      {
                        name: 'Grand Cereals & Animal Feed Ltd',
                        specs: 'Instant Binding Match • Jos & Kaduna Processing Mills',
                        rating: '5.0 ★ (120+ Escrows Settled)',
                        badge: 'INSTANT BINDING',
                      },
                      {
                        name: 'Premium Agro Processors Ltd',
                        specs: 'Food Milling & Commodity Offtake • Lagos Hub',
                        rating: '4.9 ★ (85+ Escrows Settled)',
                        badge: 'PRE-FUNDED',
                      },
                      {
                        name: 'Olam Agri Nigeria',
                        specs: 'Integrated Agro-Allied Processing • Kano & Ikeja Mills',
                        rating: '4.9 ★ (210+ Escrows Settled)',
                        badge: 'INSTANT ESCROW',
                      },
                      {
                        name: 'Flour Mills of Nigeria Plc (Golden Penny)',
                        specs: 'National Grain Offtake & Silo Network • Apapa Hub',
                        rating: '5.0 ★ (350+ Escrows Settled)',
                        badge: 'PRE-FUNDED',
                      },
                      {
                        name: 'National Commodity Open Exchange (All Buyers)',
                        specs: 'Broadcast harvest listing across all 36 state off-takers',
                        rating: 'National Exchange Pool',
                        badge: 'OPEN MARKET',
                      },
                    ].map((buyer) => {
                      const isSel = selectedBuyer === buyer.name;
                      return (
                        <div
                          key={buyer.name}
                          onClick={() => setSelectedBuyer(buyer.name)}
                          className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                            isSel
                              ? 'bg-[#e7f5e8] border-[#10b981] ring-1 ring-[#10b981]'
                              : 'bg-[#f9f9f9] border-[#e2e2e2] hover:bg-[#f3f3f3]'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-xs text-[#012d1d]">{buyer.name}</div>
                            <div className="text-[10px] text-[#717973]">{buyer.specs}</div>
                          </div>
                          <span className="text-[10px] font-mono font-bold bg-[#012d1d] text-[#c1ecd4] px-2 py-0.5 rounded">
                            {buyer.badge}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Logistics & Pickup */}
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1.5">
                    Logistics & Farm Pickup Arrangement:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPickupOption('coop_silo')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        pickupOption === 'coop_silo'
                          ? 'bg-[#012d1d] text-white border-[#012d1d]'
                          : 'bg-[#f9f9f9] border-[#c1c8c2] text-[#414844]'
                      }`}
                    >
                      <div className="font-bold text-xs">Zaria Co-op Silo Dispatch</div>
                      <div className="text-[10px] opacity-80 mt-0.5">Direct silo discharge bay to rail/truck</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPickupOption('farm_gate')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        pickupOption === 'farm_gate'
                          ? 'bg-[#012d1d] text-white border-[#012d1d]'
                          : 'bg-[#f9f9f9] border-[#c1c8c2] text-[#414844]'
                      }`}
                    >
                      <div className="font-bold text-xs">Farm Gate Truck Pickup</div>
                      <div className="text-[10px] opacity-80 mt-0.5">30-Ton SinoTruck dispatches to farm road</div>
                    </button>
                  </div>
                </div>

                {/* Assigned Transporter Card */}
                <div className="p-3 bg-[#f9faf9] rounded-xl border border-[#c1c8c2] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 bg-[#e7f5e8] text-[#012d1d] rounded-lg">
                      <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                    </span>
                    <div>
                      <div className="font-bold text-[#012d1d]">Carrier: Ibrahim Haulage Logistics Ltd</div>
                      <div className="text-[10px] text-[#717973]">Truck: KKY-782-XA • Driver: Musa Garba (GPS Connected)</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-[#10b981]/20 text-[#012d1d] border border-[#10b981]/40 rounded text-[10px] font-mono font-bold">
                    VERIFIED FLEET
                  </span>
                </div>

                {/* Final Binding Confirmation Card */}
                <div className="p-3 bg-[#e7f5e8] rounded-xl border border-[#10b981]/50 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-[#012d1d] block">
                      Guaranteed Bank of Agriculture Escrow:
                    </span>
                    <span className="text-[11px] text-[#414844]">
                      Total {sellQuantityBags} Bags • Offtaker: {selectedBuyer}
                    </span>
                  </div>
                  <span className="font-mono font-black text-base text-[#012d1d]">
                    ₦{(sellQuantityBags * askingPricePerBag).toLocaleString()}
                  </span>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setSellStep(3)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-[#717973] hover:text-[#1a1c1c] cursor-pointer"
                  >
                    ← Back to Quality
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleExecuteContract}
                    className="h-12 px-7 bg-[#10b981] hover:bg-[#059669] text-[#022c1b] font-heading font-black text-xs rounded-xl flex items-center gap-2 shadow-lg transition-all active:scale-95 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                        <span>Securing Escrow & Waybill...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[18px]">verified</span>
                        <span>Confirm Sale & Lock Escrow</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 5: Official Electronic Warehouse Receipt & Waybill Confirmation */}
            {sellStep === 5 && createdReceipt && (
              <div className="space-y-4 text-xs animate-fadeIn">
                <div className="p-5 bg-[#012d1d] text-white rounded-2xl border border-[#10b981] text-center space-y-2 relative overflow-hidden">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#10b981] text-[#022c1b] rounded-full font-mono font-bold text-[10px]">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    <span>CENTRAL BANK ESCROW CONTRACT EXECUTED</span>
                  </div>

                  <h3 className="font-heading font-black text-xl text-white">
                    Official Federal Electronic Warehouse Receipt (e-WHR)
                  </h3>
                  <div className="font-mono text-xs text-[#34d399]">
                    Receipt #{createdReceipt.receiptNumber} • Contract #{createdReceipt.orderId}
                  </div>
                </div>

                {/* Receipt Details Breakdown */}
                <div className="p-4 bg-[#f9f9f9] border border-[#e2e2e2] rounded-2xl space-y-2.5">
                  <div className="flex justify-between items-center pb-2 border-b border-[#e2e2e2]">
                    <span className="text-[#717973]">Commodity:</span>
                    <span className="font-bold text-[#1a1c1c] text-sm">{createdReceipt.cropTitle}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-[#e2e2e2]">
                    <span className="text-[#717973]">Quantity Sold:</span>
                    <span className="font-mono font-bold text-[#012d1d]">
                      {createdReceipt.quantityBags} Bags ({(createdReceipt.quantityBags * 0.1).toFixed(1)} MT)
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-[#e2e2e2]">
                    <span className="text-[#717973]">Verified Corporate Offtaker:</span>
                    <span className="font-bold text-[#012d1d]">{createdReceipt.buyerName}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-[#e2e2e2]">
                    <span className="text-[#717973]">Protected Escrow Payout:</span>
                    <span className="font-mono font-black text-base text-[#10b981]">
                      ₦{createdReceipt.totalAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-[#e2e2e2]">
                    <span className="text-[#717973]">Satellite GPS Waybill Code:</span>
                    <span className="font-mono font-bold text-[#012d1d] bg-[#e7f5e8] px-2 py-0.5 rounded">
                      {createdReceipt.trackingCode}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-[#717973]">CBN Digital Hash:</span>
                    <span className="font-mono text-[#717973]">{createdReceipt.escrowHash}</span>
                  </div>
                </div>

                {/* Post-Contract 4-Action Quick Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickSellModal(false);
                      setActiveView('orders');
                    }}
                    className="h-11 px-4 bg-[#012d1d] hover:bg-[#1b4332] text-[#c1ecd4] font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 border border-[#10b981]/50 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-[#10b981]">satellite_alt</span>
                    <span>Track Satellite Dispatch</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPrintReceipt(true)}
                    className="h-11 px-4 bg-[#10b981] hover:bg-[#059669] text-[#022c1b] font-heading font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                    <span>View Official e-WHR (PDF)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickSellModal(false);
                      setActiveView('wallet');
                    }}
                    className="h-11 px-4 bg-[#f3f3f3] hover:bg-[#e8e8e8] text-[#012d1d] font-bold text-xs rounded-xl border border-[#c1c8c2] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                    <span>View Escrow in Wallet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowQuickSellModal(false)}
                    className="h-11 px-4 bg-[#f3f3f3] hover:bg-[#e8e8e8] text-[#1a1c1c] font-bold text-xs rounded-xl border border-[#c1c8c2] transition-colors cursor-pointer"
                  >
                    Done & Return to Hub
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Official Federal Electronic Warehouse Receipt (e-WHR) Modal */}
      {showPrintReceipt && createdReceipt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-auto border-4 border-[#012d1d]">
            <button
              onClick={() => setShowPrintReceipt(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-[#e8e8e8] text-[#717973] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined">close</span>
            </button>

            {/* Official Federal Seal Header */}
            <div className="text-center pb-4 border-b-2 border-[#012d1d] space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#e7f5e8] text-[#012d1d] rounded-full text-[10px] font-mono font-bold tracking-widest uppercase">
                <span>FEDERAL REPUBLIC OF NIGERIA</span>
              </div>
              <h2 className="font-heading font-black text-xl sm:text-2xl text-[#012d1d] tracking-tight uppercase">
                Federal Ministry of Agriculture & Food Security
              </h2>
              <div className="text-xs font-bold text-[#10b981] uppercase tracking-wider">
                National Electronic Warehouse Receipt Registry (e-WHR System)
              </div>
              <p className="text-[11px] text-[#717973]">
                Under the Agricultural Commodity Title Act & Central Bank of Nigeria Escrow Framework
              </p>
            </div>

            {/* Certificate Details */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#f9faf9] rounded-2xl border border-[#c1c8c2] text-xs">
              <div>
                <span className="text-[10px] text-[#717973] uppercase font-bold block">e-WHR Certificate #</span>
                <span className="font-mono font-black text-[#012d1d]">{createdReceipt.receiptNumber}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#717973] uppercase font-bold block">Date Issued</span>
                <span className="font-bold text-[#1a1c1c]">{createdReceipt.issueDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#717973] uppercase font-bold block">Escrow Security Hash</span>
                <span className="font-mono font-bold text-[#10b981] text-[10px] truncate block" title={createdReceipt.escrowHash}>
                  {createdReceipt.escrowHash.slice(0, 18)}...
                </span>
              </div>
            </div>

            {/* Structured Specifications Table */}
            <div className="border border-[#c1c8c2] rounded-2xl overflow-hidden text-xs">
              <div className="bg-[#012d1d] text-white px-4 py-2 font-heading font-bold text-xs uppercase tracking-wider flex justify-between items-center">
                <span>Commodity & Title Specifications</span>
                <span className="text-[#34d399] font-mono text-[10px]">GRADE-A EXPORT CERTIFIED</span>
              </div>
              <div className="divide-y divide-[#e2e2e2] bg-white">
                <div className="grid grid-cols-3 p-3">
                  <span className="font-bold text-[#717973]">Commodity:</span>
                  <span className="col-span-2 font-bold text-[#012d1d]">{createdReceipt.cropTitle}</span>
                </div>
                <div className="grid grid-cols-3 p-3">
                  <span className="font-bold text-[#717973]">Depositor (Farmer):</span>
                  <span className="col-span-2 text-[#1a1c1c] font-medium">
                    {displayName} • NIMC NIN: {maskNin(displayNin)} ({displayLga}, {displayState})
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3">
                  <span className="font-bold text-[#717973]">Volume / Weight:</span>
                  <span className="col-span-2 font-mono font-bold text-[#012d1d]">
                    {createdReceipt.quantityBags} Bags ({(createdReceipt.quantityBags * 0.1).toFixed(1)} Metric Tonnes)
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3">
                  <span className="font-bold text-[#717973]">Warehouse Facility:</span>
                  <span className="col-span-2 text-[#1a1c1c]">{createdReceipt.pickupLocation}</span>
                </div>
                <div className="grid grid-cols-3 p-3">
                  <span className="font-bold text-[#717973]">Designated Offtaker:</span>
                  <span className="col-span-2 font-bold text-[#012d1d]">{createdReceipt.buyerName}</span>
                </div>
                <div className="grid grid-cols-3 p-3 bg-[#e7f5e8]/50">
                  <span className="font-bold text-[#012d1d]">Secured Escrow Value:</span>
                  <span className="col-span-2 font-mono font-black text-base text-[#012d1d]">
                    ₦{createdReceipt.totalAmount.toLocaleString()} (Bank of Agriculture Guarantee)
                  </span>
                </div>
                <div className="grid grid-cols-3 p-3">
                  <span className="font-bold text-[#717973]">Freight Waybill Code:</span>
                  <span className="col-span-2 font-mono font-bold text-[#10b981]">{createdReceipt.trackingCode}</span>
                </div>
              </div>
            </div>

            {/* Official Stamps and Verification Badges */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 border-2 border-[#012d1d] rounded-xl flex flex-col items-center justify-center p-1 text-center bg-[#f9faf9]">
                  <span className="material-symbols-outlined text-[24px] text-[#012d1d]">qr_code_2</span>
                  <span className="text-[7px] font-mono font-bold">VERIFY SCAN</span>
                </div>
                <div className="text-[10px] text-[#717973]">
                  <div className="font-bold text-[#012d1d]">Digital Escrow Seal #BOA-NG-77</div>
                  <div>Central Bank Clearing Subsystem</div>
                  <div className="text-[#10b981] font-mono">Status: IRREVOCABLE TITLE LOCK</div>
                </div>
              </div>

              <div className="text-right text-[10px] text-[#717973]">
                <div className="font-bold text-[#012d1d]">Alh. Bello Danjuma</div>
                <div>Federal Commodity Registrar</div>
                <div>National Agricultural Exchange</div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 pt-3 border-t border-[#e2e2e2]">
              <button
                type="button"
                onClick={() => setShowPrintReceipt(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#717973] hover:text-[#1a1c1c] cursor-pointer"
              >
                Close Document
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="h-11 px-6 bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                <span>Print Official e-WHR Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Farm Modal (Cross-State Registry Enrollment + Physical GPS Coordinates) */}
      {showAddFarmModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#c1c8c2] max-w-xl w-full p-6 space-y-5 shadow-2xl my-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e2e2e2]">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Add New Farm Holding
                </h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  Register a new farm in any state. Submitted holdings enter the Registry as Provisional until verified by state field regulators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddFarmModal(false)}
                aria-label="Close Add New Farm modal"
                className="p-1.5 rounded-lg hover:bg-[#f3f3f3] text-[#717973] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {addFarmError && (
              <div className="p-3 rounded-xl bg-[#fef2f2] border border-[#fca5a5] text-xs font-semibold text-[#991b1b]">
                {addFarmError}
              </div>
            )}

            <form onSubmit={handleSubmitNewFarm} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#1a1c1c] mb-1">Farm Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gwagwalada Sesame Outpost"
                  value={newFarmForm.name}
                  onChange={(e) => setNewFarmForm({ ...newFarmForm, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">State *</label>
                  <select
                    value={newFarmForm.state}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      const nextLga = (NIGERIA_REGISTRY_LOCATIONS[nextState] || ['Central'])[0];
                      setNewFarmForm({ ...newFarmForm, state: nextState, lga: nextLga });
                    }}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                  >
                    {Object.keys(NIGERIA_REGISTRY_LOCATIONS).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">LGA *</label>
                  <select
                    value={newFarmForm.lga}
                    onChange={(e) => setNewFarmForm({ ...newFarmForm, lga: e.target.value })}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                  >
                    {(NIGERIA_REGISTRY_LOCATIONS[newFarmForm.state] || ['Central']).map((lga) => (
                      <option key={lga} value={lga}>
                        {lga}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">Size (Hectares) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={newFarmForm.sizeHectares}
                    onChange={(e) => setNewFarmForm({ ...newFarmForm, sizeHectares: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white font-mono tabular-nums text-[#012d1d] font-bold focus:outline-none focus:border-[#012d1d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">Community / Ward</label>
                  <input
                    type="text"
                    placeholder="e.g. Dobi Ward"
                    value={newFarmForm.community}
                    onChange={(e) => setNewFarmForm({ ...newFarmForm, community: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">Land Tenure</label>
                  <select
                    value={newFarmForm.tenureType}
                    onChange={(e) =>
                      setNewFarmForm({ ...newFarmForm, tenureType: e.target.value as Farm['tenureType'] })
                    }
                    className="w-full h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                  >
                    {TENURE_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">Irrigation Source</label>
                  <select
                    value={newFarmForm.irrigationType}
                    onChange={(e) =>
                      setNewFarmForm({
                        ...newFarmForm,
                        irrigationType: e.target.value as Farm['irrigationType'],
                      })
                    }
                    className="w-full h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                  >
                    {IRRIGATION_OPTIONS.map((irr) => (
                      <option key={irr} value={irr}>
                        {irr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Primary Crops Selection */}
              <div>
                <label className="block font-bold text-[#1a1c1c] mb-1.5">
                  Primary Crop(s) *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FARM_CROP_OPTIONS.map((crop) => {
                    const selected = newFarmForm.primaryCrops.includes(crop);
                    return (
                      <button
                        key={crop}
                        type="button"
                        onClick={() => handleToggleFarmCrop(crop)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#012d1d] text-white border-[#012d1d]'
                            : 'bg-[#f9f9f9] text-[#414844] border-[#c1c8c2] hover:border-[#012d1d]'
                        }`}
                      >
                        {crop}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Physical Geo-Location Coordinates */}
              <div className="p-3.5 rounded-xl bg-[#f9f9f9] border border-[#e2e2e2] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#012d1d]">
                      Real-Time Device GPS Capture (Live NASRDA Satellite Link)
                    </div>
                    <p className="text-[11px] text-[#717973]">
                      Reads live phone/laptop GPS coordinates and transmits immediately to NASRDA for map verification.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={gpsLoading}
                    onClick={() => handleCaptureBrowserGps('new')}
                    className="h-8 px-3 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] disabled:opacity-60 text-white font-bold text-[11px] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs transition-colors"
                  >
                    <span className={`material-symbols-outlined text-[15px] ${gpsLoading ? 'animate-spin' : ''}`}>
                      {gpsLoading ? 'sync' : 'my_location'}
                    </span>
                    <span>{gpsLoading ? 'Acquiring Device GPS...' : 'Capture Current GPS'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#414844] mb-1">
                      Latitude (e.g. 9.076500)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 9.076500"
                      value={newFarmForm.latitude}
                      onChange={(e) => {
                        setNewGpsMeta(null);
                        setNewFarmForm({ ...newFarmForm, latitude: e.target.value });
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white font-mono tabular-nums text-[#012d1d]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#414844] mb-1">
                      Longitude (e.g. 7.398600)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 7.398600"
                      value={newFarmForm.longitude}
                      onChange={(e) => {
                        setNewGpsMeta(null);
                        setNewFarmForm({ ...newFarmForm, longitude: e.target.value });
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white font-mono tabular-nums text-[#012d1d]"
                    />
                  </div>
                </div>

                {gpsStatusMessage && (
                  <div
                    className={`p-2 rounded-lg border text-[11px] font-medium flex flex-wrap items-center justify-between gap-2 ${
                      newGpsMeta
                        ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                    }`}
                  >
                    <span>{gpsStatusMessage}</span>
                    {newGpsMeta && (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-[#A7F3D0] text-[#059669] tabular-nums">
                        ±{newGpsMeta.accuracyMeters}m · NASRDA SYNCED
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setShowAddFarmModal(false)}
                  className="h-10 px-4 rounded-xl text-xs font-bold text-[#414844] hover:bg-[#f3f3f3] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  Submit Farm for Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Farm Physical Geo-Coordinates Modal */}
      {editingGpsFarm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl border border-[#c1c8c2] max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#e2e2e2]">
              <div>
                <h3 className="font-heading font-bold text-base text-[#012d1d]">
                  Farm Geo-Location Coordinates
                </h3>
                <p className="text-xs text-[#717973] mt-0.5">
                  {editingGpsFarm.name} ({editingGpsFarm.lga}, {editingGpsFarm.state})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingGpsFarm(null)}
                aria-label="Close coordinates modal"
                className="p-1 rounded-lg hover:bg-[#f3f3f3] text-[#717973] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveEditedGps} className="space-y-3 text-xs">
              <button
                type="button"
                disabled={editGpsLoading}
                onClick={() => handleCaptureBrowserGps('edit')}
                className="w-full h-9 px-3 rounded-lg bg-[#e7f5e8] hover:bg-[#c1ecd4] border border-[#10b981]/40 text-[#012d1d] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">my_location</span>
                <span>{editGpsLoading ? 'Capturing Device GPS...' : 'Capture Current Device GPS'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">Latitude *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 9.1806"
                    value={editLat}
                    onChange={(e) => setEditLat(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2] font-mono tabular-nums text-[#012d1d]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1a1c1c] mb-1">Longitude *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 7.1794"
                    value={editLng}
                    onChange={(e) => setEditLng(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2] font-mono tabular-nums text-[#012d1d]"
                  />
                </div>
              </div>

              {editGpsNote && (
                <p className="text-[11px] font-medium text-[#1b4332]">{editGpsNote}</p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e2e2e2]">
                <button
                  type="button"
                  onClick={() => setEditingGpsFarm(null)}
                  className="h-9 px-4 rounded-lg text-xs font-bold text-[#414844] hover:bg-[#f3f3f3] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold text-xs cursor-pointer"
                >
                  Save Coordinates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Real-Time Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-[#012d1d] text-[#c1ecd4] rounded-2xl border border-[#10b981] shadow-xl flex items-center justify-between gap-4 transition-all duration-200">
          <div className="flex items-center gap-2.5 text-xs font-bold">
            <span className="material-symbols-outlined text-[20px] text-[#10b981]">verified</span>
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-[#86af99] hover:text-white cursor-pointer">
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};
