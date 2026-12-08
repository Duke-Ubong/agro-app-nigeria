import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CropGrowthStage, Farm, Farmer, VerificationStatus } from '../../types';
import { NIGERIA_REGISTRY_LOCATIONS } from '../../data/farmerRegistryData';
import { FarmPolygonSvg } from '../../components/common/FarmPolygonSvg';

const COMMON_CROPS = [
  'White Maize',
  'Yellow Maize',
  'Paddy Rice',
  'Soybeans',
  'Sorghum',
  'Cassava',
  'White Yam',
  'Irish Potato',
  'Sesame',
  'Cowpea',
  'Tomatoes',
];

const STATUS_META: Record<
  VerificationStatus,
  { badgeClass: string; icon: string; label: string }
> = {
  Verified: {
    badgeClass: 'bg-[#c1ecd4] text-[#002114] border border-[#96d5b2]',
    icon: 'verified',
    label: 'Verified',
  },
  Provisional: {
    badgeClass: 'bg-[#ffdeac] text-[#5c3700] border border-[#f2c67c]',
    icon: 'pending_actions',
    label: 'Provisional',
  },
  Unverified: {
    badgeClass: 'bg-[#ffdad6] text-[#93000a] border border-[#f5b4ad]',
    icon: 'gpp_maybe',
    label: 'Unverified',
  },
};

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

const GROWTH_STAGE_OPTIONS: CropGrowthStage[] = [
  'Land Prep',
  'Planting',
  'Vegetative',
  'Flowering',
  'Maturity',
  'Harvesting',
  'Post-Harvest',
];

interface FarmerRegistryTabProps {
  focusedFarmerId?: string | null;
  onClearFocusedFarmer?: () => void;
}

export const FarmerRegistryTab: React.FC<FarmerRegistryTabProps> = ({
  focusedFarmerId,
  onClearFocusedFarmer,
}) => {
  const {
    registryFarmers,
    activeDemoFarmerId,
    setActiveDemoFarmerId,
    updateFarmerVerification,
    updateSingleFarmVerification,
    registerFarmerWithFarm,
    addFarmToFarmer,
    addPlotToFarm,
  } = useApp();

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('All States');
  const [lgaFilter, setLgaFilter] = useState('All LGAs');
  const [cropFilter, setCropFilter] = useState('All Crops');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Needs Inspection' | VerificationStatus>(
    'All'
  );

  // Drawer & Modal state
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [auditNoteInput, setAuditNoteInput] = useState('');
  const [showAddFarmForm, setShowAddFarmForm] = useState(false);
  const [activePlotFarmId, setActivePlotFarmId] = useState<string | null>(null);
  const [plotError, setPlotError] = useState<string | null>(null);
  const [newPlotForm, setNewPlotForm] = useState({
    name: '',
    crop: 'White Maize',
    variety: 'SAMMAZ 15',
    areaHectares: '1.5',
    growthStage: 'Vegetative' as CropGrowthStage,
    plantingDate: '2026-06-01',
  });
  const [newFarmForm, setNewFarmForm] = useState({
    name: '',
    state: 'Kaduna',
    lga: 'Zaria',
    community: '',
    sizeHectares: '2.5',
    crop: 'White Maize',
    tenureType: 'Customary Freehold' as Farm['tenureType'],
    irrigationType: 'Rain-fed' as Farm['irrigationType'],
  });

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [includeInitialPlot, setIncludeInitialPlot] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    fullName: '',
    phone: '+234 ',
    nin: '',
    gender: 'Male' as 'Female' | 'Male',
    state: 'Kaduna',
    lga: 'Zaria',
    community: '',
    cooperativeName: '',
    verificationStatus: 'Provisional' as VerificationStatus,
    farmName: '',
    farmSizeHectares: '3.0',
    selectedCrops: ['White Maize'] as string[],
    tenureType: 'Customary Freehold' as Farm['tenureType'],
    irrigationType: 'Rain-fed' as Farm['irrigationType'],
    plotName: 'Block A - Primary Parcel',
    plotVariety: 'SAMMAZ 15',
    plotAreaHectares: '2.0',
    plotGrowthStage: 'Vegetative' as CropGrowthStage,
    plotPlantingDate: '2026-06-01',
  });

  // Derived filter options
  const availableStates = useMemo(() => {
    const stateSet = new Set<string>(Object.keys(NIGERIA_REGISTRY_LOCATIONS));
    registryFarmers.forEach((farmer) => {
      stateSet.add(farmer.state);
      farmer.farms.forEach((farm) => stateSet.add(farm.state));
    });
    return Array.from(stateSet).sort();
  }, [registryFarmers]);

  const availableLgas = useMemo(() => {
    const lgaSet = new Set<string>();
    if (stateFilter !== 'All States') {
      (NIGERIA_REGISTRY_LOCATIONS[stateFilter] || []).forEach((lga) => lgaSet.add(lga));
      registryFarmers.forEach((farmer) => {
        if (farmer.state === stateFilter) lgaSet.add(farmer.lga);
        farmer.farms.forEach((farm) => {
          if (farm.state === stateFilter) lgaSet.add(farm.lga);
        });
      });
    } else {
      registryFarmers.forEach((farmer) => {
        lgaSet.add(farmer.lga);
        farmer.farms.forEach((farm) => lgaSet.add(farm.lga));
      });
    }
    return Array.from(lgaSet).sort();
  }, [registryFarmers, stateFilter]);

  const availableCrops = useMemo(() => {
    const cropSet = new Set<string>();
    registryFarmers.forEach((farmer) => {
      farmer.primaryCrops.forEach((crop) => cropSet.add(crop));
      farmer.farms.forEach((farm) => farm.primaryCrops.forEach((crop) => cropSet.add(crop)));
    });
    return Array.from(cropSet).sort();
  }, [registryFarmers]);

  const filteredFarmers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registryFarmers.filter((farmer) => {
      if (statusFilter === 'Needs Inspection') {
        const hasPendingFarm = farmer.farms.some((f) => f.verificationStatus !== 'Verified');
        if (farmer.verificationStatus === 'Verified' && !hasPendingFarm) return false;
      } else if (statusFilter !== 'All' && farmer.verificationStatus !== statusFilter) {
        return false;
      }
      if (stateFilter !== 'All States') {
        const matchesState =
          farmer.state === stateFilter || farmer.farms.some((f) => f.state === stateFilter);
        if (!matchesState) return false;
      }
      if (lgaFilter !== 'All LGAs') {
        const matchesLga =
          farmer.lga === lgaFilter || farmer.farms.some((f) => f.lga === lgaFilter);
        if (!matchesLga) return false;
      }
      if (cropFilter !== 'All Crops') {
        const matchesCrop =
          farmer.primaryCrops.includes(cropFilter) ||
          farmer.farms.some((f) => f.primaryCrops.includes(cropFilter));
        if (!matchesCrop) return false;
      }
      if (q) {
        const haystack = [
          farmer.fullName,
          farmer.nin,
          farmer.phone,
          farmer.farmerCode,
          farmer.community,
          farmer.lga,
          farmer.state,
          farmer.cooperativeName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [registryFarmers, searchQuery, stateFilter, lgaFilter, cropFilter, statusFilter]);

  const summaryStats = useMemo(() => {
    const totalFarmers = registryFarmers.length;
    const verifiedCount = registryFarmers.filter((f) => f.verificationStatus === 'Verified').length;
    const provisionalCount = registryFarmers.filter((f) => f.verificationStatus === 'Provisional').length;
    const unverifiedCount = registryFarmers.filter((f) => f.verificationStatus === 'Unverified').length;
    const totalFarms = registryFarmers.reduce((acc, f) => acc + f.farms.length, 0);
    const totalPlots = registryFarmers.reduce(
      (acc, f) => acc + f.farms.reduce((sum, farm) => sum + (farm.plots?.length || 0), 0),
      0
    );
    const totalHectares = registryFarmers.reduce((acc, f) => acc + f.totalFarmSizeHectares, 0);
    const verifiedRate = totalFarmers > 0 ? Math.round((verifiedCount / totalFarmers) * 100) : 0;
    return {
      totalFarmers,
      verifiedCount,
      provisionalCount,
      unverifiedCount,
      totalFarms,
      totalPlots,
      totalHectares,
      verifiedRate,
    };
  }, [registryFarmers]);

  const selectedFarmer: Farmer | null = useMemo(
    () => registryFarmers.find((f) => f.id === selectedFarmerId) || null,
    [registryFarmers, selectedFarmerId]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setStateFilter('All States');
    setLgaFilter('All LGAs');
    setCropFilter('All Crops');
    setStatusFilter('All');
  };

  const handleOpenFarmerDrawer = (farmer: Farmer) => {
    setSelectedFarmerId(farmer.id);
    setAuditNoteInput(farmer.verificationNote || '');
    setShowAddFarmForm(false);
    setActivePlotFarmId(null);
    setPlotError(null);
    setNewFarmForm({
      name: '',
      state: farmer.state,
      lga: farmer.lga,
      community: farmer.community,
      sizeHectares: '2.5',
      crop: farmer.primaryCrops[0] || 'White Maize',
      tenureType: 'Customary Freehold',
      irrigationType: 'Rain-fed',
    });
  };

  React.useEffect(() => {
    if (!focusedFarmerId) return;
    const match = registryFarmers.find((f) => f.id === focusedFarmerId);
    if (match) {
      handleOpenFarmerDrawer(match);
    }
    onClearFocusedFarmer?.();
  }, [focusedFarmerId, registryFarmers, onClearFocusedFarmer]);

  const handleExportRegistryCsv = () => {
    const escapeCell = (val: string | number | null | undefined) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const headers = [
      'Farmer Code',
      'Full Name',
      'NIN',
      'Phone',
      'Gender',
      'State',
      'LGA',
      'Community',
      'Cooperative',
      'Primary Crops',
      'Farms Count',
      'Total Hectares',
      'Verification Status',
      'Last Verified Date',
    ];
    const rows = filteredFarmers.map((f) =>
      [
        f.farmerCode,
        f.fullName,
        f.nin,
        f.phone,
        f.gender,
        f.state,
        f.lga,
        f.community,
        f.cooperativeName || 'Independent',
        f.primaryCrops.join('; '),
        f.farms.length,
        f.totalFarmSizeHectares.toFixed(1),
        f.verificationStatus,
        f.lastVerifiedDate || 'Unverified',
      ]
        .map(escapeCell)
        .join(',')
    );
    const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `agroapp-farmer-registry-${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleOpenAddPlot = (farm: Farm) => {
    const allocatedHa = (farm.plots || []).reduce((sum, p) => sum + p.areaHectares, 0);
    const remainingHa = Math.max(0.1, Number((farm.sizeHectares - allocatedHa).toFixed(1)));
    setPlotError(null);
    setActivePlotFarmId(farm.id);
    setNewPlotForm({
      name: `Parcel ${String.fromCharCode(65 + (farm.plots?.length || 0))} - ${farm.primaryCrops[0] || 'Maize'}`,
      crop: farm.primaryCrops[0] || 'White Maize',
      variety: 'Certified Hybrid',
      areaHectares: String(Math.min(remainingHa, 1.5)),
      growthStage: 'Vegetative',
      plantingDate: '2026-06-01',
    });
  };

  const handleAddPlotSubmit = (e: React.FormEvent, farmId: string) => {
    e.preventDefault();
    if (!selectedFarmer) return;
    setPlotError(null);
    const area = parseFloat(newPlotForm.areaHectares);
    if (!newPlotForm.name.trim() || isNaN(area) || area <= 0) {
      setPlotError('Enter a valid plot name and positive hectare size.');
      return;
    }
    const res = addPlotToFarm(selectedFarmer.id, farmId, {
      name: newPlotForm.name,
      crop: newPlotForm.crop,
      variety: newPlotForm.variety,
      areaHectares: area,
      growthStage: newPlotForm.growthStage,
      plantingDate: newPlotForm.plantingDate,
    });
    if (!res.ok) {
      setPlotError(res.error || 'Could not subdivide plot.');
      return;
    }
    setActivePlotFarmId(null);
  };

  const handleVerifyAction = (status: VerificationStatus) => {
    if (!selectedFarmer) return;
    updateFarmerVerification(selectedFarmer.id, status, auditNoteInput.trim() || undefined);
  };

  const handleAddSecondaryFarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer) return;
    const size = parseFloat(newFarmForm.sizeHectares);
    if (!newFarmForm.name.trim() || !newFarmForm.community.trim() || isNaN(size) || size <= 0) {
      return;
    }
    addFarmToFarmer(selectedFarmer.id, {
      name: newFarmForm.name,
      state: newFarmForm.state,
      lga: newFarmForm.lga,
      community: newFarmForm.community,
      sizeHectares: Number(size.toFixed(2)),
      primaryCrops: [newFarmForm.crop],
      tenureType: newFarmForm.tenureType,
      irrigationType: newFarmForm.irrigationType,
    });
    setShowAddFarmForm(false);
    setNewFarmForm((prev) => ({ ...prev, name: '' }));
  };

  const toggleRegisterCrop = (crop: string) => {
    setRegisterForm((prev) => {
      const exists = prev.selectedCrops.includes(crop);
      if (exists && prev.selectedCrops.length === 1) return prev;
      return {
        ...prev,
        selectedCrops: exists
          ? prev.selectedCrops.filter((c) => c !== crop)
          : [...prev.selectedCrops, crop],
      };
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError(null);

    const cleanNin = registerForm.nin.replace(/\s+/g, '');
    const parsedSize = parseFloat(registerForm.farmSizeHectares);
    const parsedPlotArea = parseFloat(registerForm.plotAreaHectares);

    if (!registerForm.fullName.trim()) {
      setRegisterError('Enter the farmer full legal name.');
      return;
    }
    if (!/^\d{11}$/.test(cleanNin)) {
      setRegisterError('NIN must be exactly 11 numeric digits.');
      return;
    }
    if (!registerForm.phone.trim() || registerForm.phone.trim().length < 10) {
      setRegisterError('Enter a valid Nigerian mobile number.');
      return;
    }
    if (!registerForm.community.trim() || !registerForm.farmName.trim()) {
      setRegisterError('Enter both community/ward and farm parcel name.');
      return;
    }
    if (isNaN(parsedSize) || parsedSize <= 0) {
      setRegisterError('Farm size must be greater than 0 hectares.');
      return;
    }
    if (includeInitialPlot && (isNaN(parsedPlotArea) || parsedPlotArea <= 0 || parsedPlotArea > parsedSize)) {
      setRegisterError('Initial plot area must be between 0.1 Ha and total farm size.');
      return;
    }

    const created = registerFarmerWithFarm({
      fullName: registerForm.fullName,
      phone: registerForm.phone,
      nin: cleanNin,
      gender: registerForm.gender,
      state: registerForm.state,
      lga: registerForm.lga,
      community: registerForm.community,
      cooperativeName: registerForm.cooperativeName,
      verificationStatus: registerForm.verificationStatus,
      farmName: registerForm.farmName,
      farmSizeHectares: Number(parsedSize.toFixed(2)),
      primaryCrops: registerForm.selectedCrops,
      tenureType: registerForm.tenureType,
      irrigationType: registerForm.irrigationType,
      initialPlot: includeInitialPlot
        ? {
            name: registerForm.plotName.trim() || 'Primary Parcel',
            crop: registerForm.selectedCrops[0] || 'White Maize',
            variety: registerForm.plotVariety.trim() || 'Certified Hybrid',
            areaHectares: Number(parsedPlotArea.toFixed(2)),
            growthStage: registerForm.plotGrowthStage,
            plantingDate: registerForm.plotPlantingDate,
          }
        : undefined,
    });

    setIsRegisterModalOpen(false);
    setRegisterForm({
      fullName: '',
      phone: '+234 ',
      nin: '',
      gender: 'Male',
      state: 'Kaduna',
      lga: 'Zaria',
      community: '',
      cooperativeName: '',
      verificationStatus: 'Provisional',
      farmName: '',
      farmSizeHectares: '3.0',
      selectedCrops: ['White Maize'],
      tenureType: 'Customary Freehold',
      irrigationType: 'Rain-fed',
      plotName: 'Block A - Primary Parcel',
      plotVariety: 'SAMMAZ 15',
      plotAreaHectares: '2.0',
      plotGrowthStage: 'Vegetative',
      plotPlantingDate: '2026-06-01',
    });
    setIncludeInitialPlot(false);
    handleOpenFarmerDrawer(created);
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Registered Farmers
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {summaryStats.totalFarmers}
            </span>
            <span className="text-[11px] text-[#414844] tabular-nums">
              {summaryStats.provisionalCount} provisional • {summaryStats.unverifiedCount} pending
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            NIN &amp; Field Verified
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {summaryStats.verifiedCount}
            </span>
            <span className="text-xs font-semibold text-[#002114] bg-[#c1ecd4] px-2 py-0.5 rounded tabular-nums">
              {summaryStats.verifiedRate}% verified
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Mapped Farm Holdings
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {summaryStats.totalFarms}
            </span>
            <span className="text-[11px] text-[#414844] tabular-nums">
              {summaryStats.totalPlots} subdivided plots
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#c1c8c2] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#717973]">
            Total Cultivated Area
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-heading font-bold text-2xl text-[#012d1d] tabular-nums">
              {summaryStats.totalHectares.toFixed(1)} Ha
            </span>
            <span className="text-[11px] text-[#414844] tabular-nums">
              Across {availableStates.length} states
            </span>
          </div>
        </div>
      </div>

      {/* Main Registry Workspace */}
      <div className="bg-white rounded-xl border border-[#c1c8c2] overflow-hidden">
        {/* Header & Primary Action */}
        <div className="p-4 border-b border-[#e2e2e2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-base text-[#012d1d]">
              National Farmer &amp; Farm Registry
            </h2>
            <p className="text-xs text-[#717973]">
              Biometric NIN identity ledger, multi-farm geo-holdings, and State ADP field verification log.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportRegistryCsv}
              className="h-10 px-3.5 bg-white hover:bg-[#f3f3f3] text-[#012d1d] border border-[#c1c8c2] font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">download</span>
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRegisterError(null);
                setIsRegisterModalOpen(true);
              }}
              className="h-10 px-4 bg-[#012d1d] hover:bg-[#1b4332] text-white font-heading font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              <span>Register Farmer &amp; Farm</span>
            </button>
          </div>
        </div>

        {/* Multi-Criteria Filter Bar */}
        <div className="p-4 bg-[#f9f9f9] border-b border-[#e2e2e2] space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-4 relative">
              <span className="material-symbols-outlined text-[18px] text-[#717973] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search farmer name, 11-digit NIN, phone, or ID..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#c1c8c2] bg-white text-xs text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by State"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setLgaFilter('All LGAs');
                }}
                className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white text-xs font-semibold text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
              >
                <option value="All States">All States ({availableStates.length})</option>
                {availableStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by LGA"
                value={lgaFilter}
                onChange={(e) => setLgaFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white text-xs font-semibold text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
              >
                <option value="All LGAs">All LGAs ({availableLgas.length})</option>
                {availableLgas.map((lga) => (
                  <option key={lga} value={lga}>
                    {lga}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by Primary Crop"
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white text-xs font-semibold text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
              >
                <option value="All Crops">All Crops</option>
                {availableCrops.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Needs Inspection', 'Verified', 'Provisional', 'Unverified'] as const).map(
                (status) => {
                  const isActive = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#012d1d] text-white'
                          : 'bg-white border border-[#c1c8c2] text-[#414844] hover:border-[#012d1d]'
                      }`}
                    >
                      {status}
                    </button>
                  );
                }
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#717973]">
              <span className="tabular-nums">
                Showing <strong className="text-[#012d1d]">{filteredFarmers.length}</strong> of{' '}
                {registryFarmers.length} records
              </span>
              {(searchQuery ||
                stateFilter !== 'All States' ||
                lgaFilter !== 'All LGAs' ||
                cropFilter !== 'All Crops' ||
                statusFilter !== 'All') && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-semibold text-[#012d1d] hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Registry Data Table */}
        {filteredFarmers.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <span className="material-symbols-outlined text-[36px] text-[#717973]">
              folder_off
            </span>
            <div>
              <p className="font-heading font-bold text-sm text-[#012d1d]">
                No farmers match the active registry filters
              </p>
              <p className="text-xs text-[#717973] mt-0.5">
                Adjust state, LGA, crop, verification status, or search keywords to view records.
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-4 bg-[#f3f3f3] hover:bg-[#e8e8e8] border border-[#c1c8c2] rounded-lg text-xs font-semibold text-[#012d1d] cursor-pointer"
            >
              Reset Registry Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#f3f3f3] text-[#012d1d] font-bold border-b border-[#c1c8c2]">
                  <th className="p-3">Farmer &amp; Registry Code</th>
                  <th className="p-3">NIN &amp; Contact</th>
                  <th className="p-3">State / LGA</th>
                  <th className="p-3">Primary Crops</th>
                  <th className="p-3 text-right">Holdings &amp; Area</th>
                  <th className="p-3">Verification Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e2e2]">
                {filteredFarmers.map((farmer) => {
                  const statusMeta = STATUS_META[farmer.verificationStatus];
                  const isSelected = selectedFarmer?.id === farmer.id;
                  return (
                    <tr
                      key={farmer.id}
                      onClick={() => handleOpenFarmerDrawer(farmer)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#f0f7f3]' : 'hover:bg-[#f9f9f9]'
                      }`}
                    >
                      <td className="p-3">
                        <div className="font-bold text-[#012d1d]">{farmer.fullName}</div>
                        <div className="text-[11px] text-[#717973] font-mono tabular-nums mt-0.5">
                          {farmer.farmerCode}
                          {farmer.cooperativeName ? ` · ${farmer.cooperativeName}` : ''}
                        </div>
                      </td>

                      <td className="p-3 font-mono tabular-nums">
                        <div className="text-[#1a1c1c] font-semibold">NIN {farmer.nin}</div>
                        <div className="text-[11px] text-[#717973] mt-0.5">{farmer.phone}</div>
                      </td>

                      <td className="p-3">
                        <div className="font-semibold text-[#1a1c1c]">{farmer.state}</div>
                        <div className="text-[11px] text-[#717973] mt-0.5">
                          {farmer.lga} · {farmer.community}
                        </div>
                      </td>

                      <td className="p-3 max-w-[200px]">
                        <div className="text-[#1a1c1c] font-medium leading-snug">
                          {farmer.primaryCrops.join(', ')}
                        </div>
                      </td>

                      <td className="p-3 text-right tabular-nums">
                        <div className="font-bold text-[#012d1d]">
                          {farmer.totalFarmSizeHectares.toFixed(1)} Ha
                        </div>
                        <div className="text-[11px] text-[#717973] mt-0.5">
                          {farmer.farms.length} {farmer.farms.length === 1 ? 'farm' : 'farms'}
                          {(() => {
                            const pendingFarms = farmer.farms.filter(
                              (fm) => fm.verificationStatus !== 'Verified'
                            ).length;
                            return pendingFarms > 0 ? (
                              <span className="text-[#9a3412] font-semibold">
                                {' '}
                                · {pendingFarms} pending vetting
                              </span>
                            ) : null;
                          })()}
                        </div>
                      </td>

                      <td className="p-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${statusMeta.badgeClass}`}
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {statusMeta.icon}
                          </span>
                          <span>{statusMeta.label}</span>
                        </span>
                        <div className="text-[10px] text-[#717973] mt-1 font-mono tabular-nums">
                          {farmer.lastVerifiedDate
                            ? `Verified ${farmer.lastVerifiedDate}`
                            : 'Not yet verified'}
                        </div>
                      </td>

                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenFarmerDrawer(farmer);
                          }}
                          className="h-8 px-3 rounded-lg border border-[#c1c8c2] bg-white hover:border-[#012d1d] hover:bg-[#f0f7f3] text-[#012d1d] font-semibold text-[11px] cursor-pointer"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-Over Farmer & Farm Detail Drawer */}
      {selectedFarmer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div
            className="flex-1"
            onClick={() => setSelectedFarmerId(null)}
            aria-hidden="true"
          />
          <aside className="w-full max-w-2xl bg-white h-full border-l border-[#c1c8c2] flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="p-5 bg-[#012d1d] text-white flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#c1ecd4] font-mono tabular-nums">
                  <span>{selectedFarmer.farmerCode}</span>
                  <span>·</span>
                  <span>NIN {selectedFarmer.nin}</span>
                </div>
                <h3 className="font-heading font-bold text-xl mt-1">
                  {selectedFarmer.fullName}
                </h3>
                <p className="text-xs text-[#86af99] mt-0.5">
                  {selectedFarmer.community}, {selectedFarmer.lga} LGA, {selectedFarmer.state} State
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveDemoFarmerId(selectedFarmer.id)}
                  className={`h-9 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    activeDemoFarmerId === selectedFarmer.id
                      ? 'bg-[#10b981] text-[#022c1b] border-[#10b981]'
                      : 'bg-[#1b4332] hover:bg-[#265a44] text-[#c1ecd4] border-[#3f6653]'
                  }`}
                >
                  {activeDemoFarmerId === selectedFarmer.id
                    ? 'Active on Farmer Portal ✓'
                    : 'Set as Farmer Portal Profile'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFarmerId(null)}
                  aria-label="Close detail drawer"
                  className="w-9 h-9 rounded-lg bg-[#1b4332] hover:bg-[#265a44] text-white flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Identity Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f9f9f9] p-4 rounded-xl border border-[#e2e2e2] text-xs">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#717973]">Status</div>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                      STATUS_META[selectedFarmer.verificationStatus].badgeClass
                    }`}
                  >
                    <span className="material-symbols-outlined text-[13px]">
                      {STATUS_META[selectedFarmer.verificationStatus].icon}
                    </span>
                    <span>{selectedFarmer.verificationStatus}</span>
                  </span>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#717973]">Phone</div>
                  <div className="font-mono font-semibold text-[#1a1c1c] mt-1 tabular-nums">
                    {selectedFarmer.phone}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#717973]">Total Holding</div>
                  <div className="font-bold text-[#012d1d] mt-1 tabular-nums">
                    {selectedFarmer.totalFarmSizeHectares.toFixed(1)} Ha ({selectedFarmer.farms.length}{' '}
                    {selectedFarmer.farms.length === 1 ? 'farm' : 'farms'})
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#717973]">Last Verified</div>
                  <div className="font-mono text-[#1a1c1c] mt-1 tabular-nums">
                    {selectedFarmer.lastVerifiedDate || 'Unverified'}
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-4 pt-2 border-t border-[#e2e2e2] flex flex-wrap justify-between gap-2 text-[11px] text-[#414844]">
                  <span>
                    <strong>Cooperative:</strong>{' '}
                    {selectedFarmer.cooperativeName || 'Independent Smallholder'}
                  </span>
                  <span className="font-mono tabular-nums">
                    <strong>Registered:</strong> {selectedFarmer.registeredDate} ·{' '}
                    <strong>Gender:</strong> {selectedFarmer.gender}
                  </span>
                </div>
              </div>

              {/* Verification Decision Controls */}
              <div className="rounded-xl border border-[#c1c8c2] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-heading font-bold text-sm text-[#012d1d]">
                    Registry Verification Action
                  </h4>
                  {selectedFarmer.verifierName && (
                    <span className="text-[11px] text-[#717973]">
                      Officer: {selectedFarmer.verifierName}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#414844] mb-1">
                    Inspection / Field Verification Note
                  </label>
                  <input
                    type="text"
                    value={auditNoteInput}
                    onChange={(e) => setAuditNoteInput(e.target.value)}
                    placeholder="Record NIN match, polygon audit, or pending document note..."
                    className="w-full h-9 px-3 rounded-lg border border-[#c1c8c2] text-xs text-[#1a1c1c] focus:outline-none focus:border-[#012d1d]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleVerifyAction('Verified')}
                    className="h-9 px-3.5 rounded-lg bg-[#012d1d] hover:bg-[#1b4332] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    <span>Approve Verified</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyAction('Provisional')}
                    className="h-9 px-3.5 rounded-lg bg-[#ffdeac] hover:bg-[#f6cf92] text-[#5c3700] border border-[#f2c67c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">pending_actions</span>
                    <span>Mark Provisional</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyAction('Unverified')}
                    className="h-9 px-3.5 rounded-lg bg-[#ffdad6] hover:bg-[#f7c2bc] text-[#93000a] border border-[#f5b4ad] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">gpp_maybe</span>
                    <span>Flag Unverified</span>
                  </button>
                </div>
              </div>

              {/* Linked Farms & Plots Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-heading font-bold text-sm text-[#012d1d]">
                    Linked Farms &amp; Optional Plots ({selectedFarmer.farms.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowAddFarmForm((prev) => !prev)}
                    className="h-8 px-3 rounded-lg border border-[#012d1d] text-[#012d1d] hover:bg-[#f0f7f3] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {showAddFarmForm ? 'close' : 'add_location_alt'}
                    </span>
                    <span>{showAddFarmForm ? 'Cancel' : 'Add Farm Holding'}</span>
                  </button>
                </div>

                {showAddFarmForm && (
                  <form
                    onSubmit={handleAddSecondaryFarm}
                    className="p-4 rounded-xl bg-[#f9f9f9] border border-[#c1c8c2] space-y-3 text-xs"
                  >
                    <div className="font-bold text-[#012d1d]">Attach Additional Farm to {selectedFarmer.fullName}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Farm Name (e.g. Sabon Gari Fadama)"
                        value={newFarmForm.name}
                        onChange={(e) => setNewFarmForm({ ...newFarmForm, name: e.target.value })}
                        className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white sm:col-span-2"
                      />
                      <select
                        value={newFarmForm.state}
                        onChange={(e) => {
                          const nextState = e.target.value;
                          const nextLga = (NIGERIA_REGISTRY_LOCATIONS[nextState] || ['Central'])[0];
                          setNewFarmForm({ ...newFarmForm, state: nextState, lga: nextLga });
                        }}
                        className="h-9 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                      >
                        {availableStates.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="LGA"
                        value={newFarmForm.lga}
                        onChange={(e) => setNewFarmForm({ ...newFarmForm, lga: e.target.value })}
                        className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Community / Ward"
                        value={newFarmForm.community}
                        onChange={(e) =>
                          setNewFarmForm({ ...newFarmForm, community: e.target.value })
                        }
                        className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                      />
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        required
                        placeholder="Size (Ha)"
                        value={newFarmForm.sizeHectares}
                        onChange={(e) =>
                          setNewFarmForm({ ...newFarmForm, sizeHectares: e.target.value })
                        }
                        className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                      />
                      <select
                        value={newFarmForm.crop}
                        onChange={(e) => setNewFarmForm({ ...newFarmForm, crop: e.target.value })}
                        className="h-9 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                      >
                        {COMMON_CROPS.map((crop) => (
                          <option key={crop} value={crop}>
                            {crop}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newFarmForm.irrigationType}
                        onChange={(e) =>
                          setNewFarmForm({
                            ...newFarmForm,
                            irrigationType: e.target.value as Farm['irrigationType'],
                          })
                        }
                        className="h-9 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                      >
                        {IRRIGATION_OPTIONS.map((irr) => (
                          <option key={irr} value={irr}>
                            {irr}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="h-9 px-4 bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold rounded-lg cursor-pointer"
                      >
                        Save Farm Holding
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {selectedFarmer.farms.map((farm) => {
                    const farmStatus = STATUS_META[farm.verificationStatus];
                    return (
                      <div
                        key={farm.id}
                        className="rounded-xl border border-[#c1c8c2] p-4 space-y-3 bg-white"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold text-[#717973] tabular-nums">
                                {farm.farmCode}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${farmStatus.badgeClass}`}
                              >
                                <span className="material-symbols-outlined text-[12px]">
                                  {farmStatus.icon}
                                </span>
                                <span>{farm.verificationStatus}</span>
                              </span>
                            </div>
                            <h5 className="font-heading font-bold text-sm text-[#012d1d] mt-1">
                              {farm.name}
                            </h5>
                            <p className="text-xs text-[#414844]">
                              {farm.community}, {farm.lga} LGA, {farm.state}
                            </p>
                          </div>

                          <div className="text-right tabular-nums">
                            <div className="font-heading font-bold text-base text-[#012d1d]">
                              {farm.sizeHectares.toFixed(1)} Ha
                            </div>
                            <div className="text-[11px] text-[#717973] font-mono">
                              {farm.lastVerifiedDate
                                ? `Verified ${farm.lastVerifiedDate}`
                                : 'Awaiting vetting'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#e2e2e2] text-[11px] text-[#414844]">
                          <div>
                            <span className="text-[#717973] block">Crops</span>
                            <strong className="text-[#1a1c1c]">{farm.primaryCrops.join(', ')}</strong>
                          </div>
                          <div>
                            <span className="text-[#717973] block">Tenure</span>
                            <strong className="text-[#1a1c1c]">{farm.tenureType}</strong>
                          </div>
                          <div>
                            <span className="text-[#717973] block">Irrigation</span>
                            <strong className="text-[#1a1c1c]">{farm.irrigationType}</strong>
                          </div>
                          <div className="col-span-2 sm:col-span-3 pt-1.5 border-t border-[#f0f0f0] flex flex-wrap items-center justify-between gap-2">
                            {farm.coordinatesLabel ? (
                              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#012d1d] tabular-nums">
                                <span className="material-symbols-outlined text-[14px] text-[#1b4332]">
                                  my_location
                                </span>
                                <span>
                                  GPS: <strong>{farm.coordinatesLabel}</strong>
                                </span>
                                <span className="font-sans text-[#3f6653]">
                                  · Submitted for vetting
                                  {farm.soilProfile ? ` · Soil: ${farm.soilProfile}` : ''}
                                </span>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#9a3412] font-medium">
                                <span className="material-symbols-outlined text-[14px]">
                                  location_off
                                </span>
                                <span>GPS coordinates not yet submitted by farmer</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <FarmPolygonSvg farm={farm} compact />

                        {/* Regulator Per-Farm Vetting Controls */}
                        <div className="pt-2 border-t border-[#e2e2e2] flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#414844]">
                            Regulator Farm Vetting:
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={farm.verificationStatus === 'Verified'}
                              onClick={() =>
                                updateSingleFarmVerification(selectedFarmer.id, farm.id, 'Verified')
                              }
                              className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                                farm.verificationStatus === 'Verified'
                                  ? 'bg-[#c1ecd4] text-[#002114] border border-[#96d5b2] opacity-80 cursor-default'
                                  : 'bg-[#012d1d] hover:bg-[#1b4332] text-white cursor-pointer'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[13px]">verified</span>
                              <span>{farm.verificationStatus === 'Verified' ? 'Approved' : 'Approve Farm'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={farm.verificationStatus === 'Provisional'}
                              onClick={() =>
                                updateSingleFarmVerification(selectedFarmer.id, farm.id, 'Provisional')
                              }
                              className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                                farm.verificationStatus === 'Provisional'
                                  ? 'bg-[#ffdeac] text-[#5c3700] border border-[#f2c67c] opacity-80 cursor-default'
                                  : 'bg-white border border-[#c1c8c2] hover:border-[#5c3700] text-[#5c3700] cursor-pointer'
                              }`}
                            >
                              <span>Provisional</span>
                            </button>
                            <button
                              type="button"
                              disabled={farm.verificationStatus === 'Unverified'}
                              onClick={() =>
                                updateSingleFarmVerification(selectedFarmer.id, farm.id, 'Unverified')
                              }
                              className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                                farm.verificationStatus === 'Unverified'
                                  ? 'bg-[#ffdad6] text-[#93000a] border border-[#f5b4ad] opacity-80 cursor-default'
                                  : 'bg-white border border-[#c1c8c2] hover:border-[#93000a] text-[#93000a] cursor-pointer'
                              }`}
                            >
                              <span>Flag</span>
                            </button>
                          </div>
                        </div>

                        {/* Optional Plot Breakdown & Inline Subdivision */}
                        {(() => {
                          const allocatedHa = (farm.plots || []).reduce(
                            (sum, p) => sum + p.areaHectares,
                            0
                          );
                          const remainingHa = Math.max(
                            0,
                            Number((farm.sizeHectares - allocatedHa).toFixed(1))
                          );
                          const isAddingPlotHere = activePlotFarmId === farm.id;

                          return (
                            <div className="pt-2 border-t border-[#e2e2e2] space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="text-[11px] font-bold text-[#012d1d] uppercase tracking-wider tabular-nums">
                                  Subdivided Plots ({farm.plots?.length || 0}) · {remainingHa.toFixed(1)} Ha unallocated
                                </div>
                                {remainingHa >= 0.1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isAddingPlotHere
                                        ? setActivePlotFarmId(null)
                                        : handleOpenAddPlot(farm)
                                    }
                                    className="h-7 px-2.5 rounded border border-[#c1c8c2] hover:border-[#012d1d] text-[11px] font-semibold text-[#012d1d] cursor-pointer"
                                  >
                                    {isAddingPlotHere ? 'Cancel' : '+ Add Plot'}
                                  </button>
                                )}
                              </div>

                              {isAddingPlotHere && (
                                <form
                                  onSubmit={(e) => handleAddPlotSubmit(e, farm.id)}
                                  className="p-3 rounded-lg bg-[#f9f9f9] border border-[#c1c8c2] space-y-2 text-[11px]"
                                >
                                  {plotError && (
                                    <div className="p-2 rounded bg-[#ffdad6] text-[#93000a] font-semibold">
                                      {plotError}
                                    </div>
                                  )}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <input
                                      type="text"
                                      required
                                      placeholder="Plot Name"
                                      value={newPlotForm.name}
                                      onChange={(e) =>
                                        setNewPlotForm({ ...newPlotForm, name: e.target.value })
                                      }
                                      className="h-8 px-2.5 rounded border border-[#c1c8c2] bg-white"
                                    />
                                    <select
                                      value={newPlotForm.crop}
                                      onChange={(e) =>
                                        setNewPlotForm({ ...newPlotForm, crop: e.target.value })
                                      }
                                      className="h-8 px-2 rounded border border-[#c1c8c2] bg-white"
                                    >
                                      {COMMON_CROPS.map((crop) => (
                                        <option key={crop} value={crop}>
                                          {crop}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="text"
                                      placeholder="Seed Variety"
                                      value={newPlotForm.variety}
                                      onChange={(e) =>
                                        setNewPlotForm({ ...newPlotForm, variety: e.target.value })
                                      }
                                      className="h-8 px-2.5 rounded border border-[#c1c8c2] bg-white"
                                    />
                                    <input
                                      type="number"
                                      step="0.1"
                                      min="0.1"
                                      max={remainingHa}
                                      required
                                      placeholder={`Area (max ${remainingHa} Ha)`}
                                      value={newPlotForm.areaHectares}
                                      onChange={(e) =>
                                        setNewPlotForm({
                                          ...newPlotForm,
                                          areaHectares: e.target.value,
                                        })
                                      }
                                      className="h-8 px-2.5 rounded border border-[#c1c8c2] bg-white tabular-nums"
                                    />
                                    <select
                                      value={newPlotForm.growthStage}
                                      onChange={(e) =>
                                        setNewPlotForm({
                                          ...newPlotForm,
                                          growthStage: e.target.value as CropGrowthStage,
                                        })
                                      }
                                      className="h-8 px-2 rounded border border-[#c1c8c2] bg-white"
                                    >
                                      {GROWTH_STAGE_OPTIONS.map((stage) => (
                                        <option key={stage} value={stage}>
                                          {stage}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="date"
                                      value={newPlotForm.plantingDate}
                                      onChange={(e) =>
                                        setNewPlotForm({
                                          ...newPlotForm,
                                          plantingDate: e.target.value,
                                        })
                                      }
                                      className="h-8 px-2.5 rounded border border-[#c1c8c2] bg-white tabular-nums"
                                    />
                                  </div>
                                  <div className="flex justify-end">
                                    <button
                                      type="submit"
                                      className="h-8 px-3 rounded bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold cursor-pointer"
                                    >
                                      Save Subdivided Plot
                                    </button>
                                  </div>
                                </form>
                              )}

                              {farm.plots && farm.plots.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {farm.plots.map((plot) => (
                                    <div
                                      key={plot.id}
                                      className="p-2.5 rounded-lg bg-[#f9f9f9] border border-[#e2e2e2] text-[11px] space-y-1"
                                    >
                                      <div className="flex items-center justify-between font-bold text-[#012d1d]">
                                        <span>{plot.name}</span>
                                        <span className="tabular-nums">{plot.areaHectares} Ha</span>
                                      </div>
                                      <div className="text-[#414844]">
                                        {plot.crop} · {plot.variety}
                                      </div>
                                      <div className="flex items-center justify-between text-[10px] text-[#717973] font-mono tabular-nums">
                                        <span>{plot.plotCode}</span>
                                        <span>
                                          {plot.growthStage} · {plot.plantingDate}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-[11px] text-[#717973]">
                                  Whole-farm boundary recorded (individual plot subdivisions optional).
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Register Farmer & Farm Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#c1c8c2] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-[#e2e2e2] flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-lg text-[#012d1d]">
                  Register Farmer &amp; Initial Farm Holding
                </h3>
                <p className="text-xs text-[#717973]">
                  Enroll smallholder NIN identity and geo-located parcel into the National Registry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterModalOpen(false)}
                aria-label="Close registration modal"
                className="w-8 h-8 rounded-lg hover:bg-[#f3f3f3] text-[#414844] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {registerError && (
                <div className="p-3 rounded-lg bg-[#ffdad6] border border-[#f5b4ad] text-[#93000a] font-semibold">
                  {registerError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#012d1d] mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={registerForm.fullName}
                    onChange={(e) => setRegisterForm({ ...registerForm, fullName: e.target.value })}
                    placeholder="e.g. Mallam Yusuf Abdulkadir"
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">11-Digit NIN</label>
                  <input
                    type="text"
                    required
                    maxLength={11}
                    value={registerForm.nin}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        nin: e.target.value.replace(/\D/g, '').slice(0, 11),
                      })
                    }
                    placeholder="11 numeric digits"
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                    placeholder="+234 803 000 0000"
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">State</label>
                  <select
                    value={registerForm.state}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      const defaultLga = (NIGERIA_REGISTRY_LOCATIONS[nextState] || ['Central'])[0];
                      setRegisterForm({ ...registerForm, state: nextState, lga: defaultLga });
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                  >
                    {availableStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">LGA</label>
                  <select
                    value={registerForm.lga}
                    onChange={(e) => setRegisterForm({ ...registerForm, lga: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                  >
                    {(NIGERIA_REGISTRY_LOCATIONS[registerForm.state] || [registerForm.lga]).map(
                      (lga) => (
                        <option key={lga} value={lga}>
                          {lga}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Community / Ward</label>
                  <input
                    type="text"
                    required
                    value={registerForm.community}
                    onChange={(e) => setRegisterForm({ ...registerForm, community: e.target.value })}
                    placeholder="e.g. Bomo Settlement"
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1">Gender &amp; Initial Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={registerForm.gender}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          gender: e.target.value as 'Female' | 'Male',
                        })
                      }
                      className="h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    <select
                      value={registerForm.verificationStatus}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          verificationStatus: e.target.value as VerificationStatus,
                        })
                      }
                      className="h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                    >
                      <option value="Provisional">Provisional</option>
                      <option value="Verified">Verified</option>
                      <option value="Unverified">Unverified</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#012d1d] mb-1">
                    Cooperative Affiliation (Optional)
                  </label>
                  <input
                    type="text"
                    value={registerForm.cooperativeName}
                    onChange={(e) =>
                      setRegisterForm({ ...registerForm, cooperativeName: e.target.value })
                    }
                    placeholder="e.g. Zaria Maize & Sorghum Producers Guild"
                    className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2]"
                  />
                </div>
              </div>

              {/* Farm Holding Section */}
              <div className="pt-3 border-t border-[#e2e2e2] space-y-3">
                <div className="font-heading font-bold text-sm text-[#012d1d]">
                  Primary Farm Holding Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-[#012d1d] mb-1">Farm Name</label>
                    <input
                      type="text"
                      required
                      value={registerForm.farmName}
                      onChange={(e) => setRegisterForm({ ...registerForm, farmName: e.target.value })}
                      placeholder="e.g. Bomo Fadama North Plot"
                      className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#012d1d] mb-1">Farm Size (Ha)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={registerForm.farmSizeHectares}
                      onChange={(e) =>
                        setRegisterForm({ ...registerForm, farmSizeHectares: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-[#c1c8c2] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#012d1d] mb-1">Tenure Type</label>
                    <select
                      value={registerForm.tenureType}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          tenureType: e.target.value as Farm['tenureType'],
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                    >
                      {TENURE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-[#012d1d] mb-1">Irrigation Profile</label>
                    <select
                      value={registerForm.irrigationType}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          irrigationType: e.target.value as Farm['irrigationType'],
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                    >
                      {IRRIGATION_OPTIONS.map((irr) => (
                        <option key={irr} value={irr}>
                          {irr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#012d1d] mb-1.5">Primary Crops</label>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_CROPS.map((crop) => {
                      const active = registerForm.selectedCrops.includes(crop);
                      return (
                        <button
                          key={crop}
                          type="button"
                          onClick={() => toggleRegisterCrop(crop)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#012d1d] border-[#012d1d] text-white'
                              : 'bg-[#f9f9f9] border-[#c1c8c2] text-[#414844] hover:border-[#012d1d]'
                          }`}
                        >
                          {crop}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Optional Plot Subdivision Toggle */}
              <div className="pt-3 border-t border-[#e2e2e2] space-y-3">
                <label className="flex items-center gap-2 font-bold text-[#012d1d] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeInitialPlot}
                    onChange={(e) => setIncludeInitialPlot(e.target.checked)}
                    className="w-4 h-4 accent-[#012d1d]"
                  />
                  <span>Subdivide an initial crop Plot (optional)</span>
                </label>

                {includeInitialPlot && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#f9f9f9] border border-[#e2e2e2]">
                    <input
                      type="text"
                      placeholder="Plot Name"
                      value={registerForm.plotName}
                      onChange={(e) => setRegisterForm({ ...registerForm, plotName: e.target.value })}
                      className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Seed Variety (e.g. SAMMAZ 15)"
                      value={registerForm.plotVariety}
                      onChange={(e) =>
                        setRegisterForm({ ...registerForm, plotVariety: e.target.value })
                      }
                      className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      placeholder="Plot Area (Ha)"
                      value={registerForm.plotAreaHectares}
                      onChange={(e) =>
                        setRegisterForm({ ...registerForm, plotAreaHectares: e.target.value })
                      }
                      className="h-9 px-3 rounded-lg border border-[#c1c8c2] bg-white tabular-nums"
                    />
                    <select
                      value={registerForm.plotGrowthStage}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          plotGrowthStage: e.target.value as CropGrowthStage,
                        })
                      }
                      className="h-9 px-2.5 rounded-lg border border-[#c1c8c2] bg-white"
                    >
                      {GROWTH_STAGE_OPTIONS.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#e2e2e2] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-[#c1c8c2] text-[#414844] font-bold hover:bg-[#f3f3f3] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#012d1d] hover:bg-[#1b4332] text-white font-bold cursor-pointer"
                >
                  Save Farmer &amp; Farm Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
