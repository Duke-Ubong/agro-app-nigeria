import {
  Listing,
  ListingType,
  NbsPriceBenchmark,
  NonGovParticipantRole,
  PriceIntegrityStatus,
} from '../types';

export const INITIAL_NBS_BENCHMARKS: NbsPriceBenchmark[] = [
  {
    id: 'nbs_maize_bag',
    commodityOrService: 'Dry Yellow / White Maize',
    category: 'Grains',
    unit: '50kg bag',
    nbsBenchmarkNaira: 18500,
    minFairNaira: 16500,
    maxFairNaira: 21500,
    changePercent30d: 3.2,
    trend: 'up',
    referenceMarket: 'NBS Agro-Watch · Kaduna / Zaria Wholesale',
    sourceAgency: 'NBS / FMARD Food Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_rice_bag',
    commodityOrService: 'Paddy / Milled Rice',
    category: 'Grains',
    unit: '50kg bag',
    nbsBenchmarkNaira: 44000,
    minFairNaira: 39000,
    maxFairNaira: 50000,
    changePercent30d: 1.8,
    trend: 'up',
    referenceMarket: 'NBS Agro-Watch · Kano / Kebbi Rice Corridor',
    sourceAgency: 'NBS / FMARD Food Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_yam_bag',
    commodityOrService: 'White Yam Tubers',
    category: 'Tubers',
    unit: 'bag',
    nbsBenchmarkNaira: 24500,
    minFairNaira: 21000,
    maxFairNaira: 28500,
    changePercent30d: 2.1,
    trend: 'up',
    referenceMarket: 'NBS Agro-Watch · Zaki Biam / Benue Index',
    sourceAgency: 'NBS / FMARD Food Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_cassava_mt',
    commodityOrService: 'High-Starch Cassava Tubers',
    category: 'Tubers',
    unit: 'tonne',
    nbsBenchmarkNaira: 85000,
    minFairNaira: 76000,
    maxFairNaira: 98000,
    changePercent30d: 0.0,
    trend: 'stable',
    referenceMarket: 'NBS Agro-Watch · Ogun / Oyo Processing Belt',
    sourceAgency: 'NBS / FMARD Food Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_tomato_crate',
    commodityOrService: 'Fresh Roma Tomatoes',
    category: 'Vegetables',
    unit: 'basket',
    nbsBenchmarkNaira: 12000,
    minFairNaira: 10000,
    maxFairNaira: 14500,
    changePercent30d: -1.5,
    trend: 'down',
    referenceMarket: 'NBS Agro-Watch · Kura / Kano Irrigation Hub',
    sourceAgency: 'NBS / FMARD Food Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_soybeans_mt',
    commodityOrService: 'Clean Soybeans (Grade A)',
    category: 'Grains',
    unit: 'tonne',
    nbsBenchmarkNaira: 420000,
    minFairNaira: 380000,
    maxFairNaira: 475000,
    changePercent30d: 4.1,
    trend: 'up',
    referenceMarket: 'NBS Agro-Watch · Jos / Makurdi Grain Board',
    sourceAgency: 'NBS / NCX Commodity Index',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_npk_bag',
    commodityOrService: 'Certified NPK 20:10:10 Fertilizer',
    category: 'Inputs',
    unit: '50kg bag',
    nbsBenchmarkNaira: 32000,
    minFairNaira: 28500,
    maxFairNaira: 36500,
    changePercent30d: -0.8,
    trend: 'down',
    referenceMarket: 'NBS Input Price Watch · Kano / Kaduna Depots',
    sourceAgency: 'NBS / NASC Input Surveillance',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_hybrid_seed',
    commodityOrService: 'Certified Drought-Tolerant Seeds',
    category: 'Inputs',
    unit: '10kg pack',
    nbsBenchmarkNaira: 14500,
    minFairNaira: 12500,
    maxFairNaira: 17000,
    changePercent30d: 0.5,
    trend: 'stable',
    referenceMarket: 'NBS / NASC Certified Seed Index · Zaria',
    sourceAgency: 'NBS / NASC Input Surveillance',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_tractor_ha',
    commodityOrService: 'Mechanized Ploughing & Harrowing',
    category: 'Agro Services',
    unit: 'hectare',
    nbsBenchmarkNaira: 48000,
    minFairNaira: 40000,
    maxFairNaira: 56000,
    changePercent30d: 2.4,
    trend: 'up',
    referenceMarket: 'NBS Rural Mechanization Rate · North-Central',
    sourceAgency: 'NBS Rural Service Cost Index',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_soil_test',
    commodityOrService: 'Lab Soil NPK & pH Testing + Advisory',
    category: 'Agro Services',
    unit: 'sample',
    nbsBenchmarkNaira: 18000,
    minFairNaira: 15000,
    maxFairNaira: 22000,
    changePercent30d: 0.0,
    trend: 'stable',
    referenceMarket: 'NBS / ARCN Extension Service Standard',
    sourceAgency: 'NBS Rural Service Cost Index',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_cold_storage',
    commodityOrService: 'Solar Cold-Room Preservation & Grading',
    category: 'Agro Services',
    unit: 'crate/week',
    nbsBenchmarkNaira: 1400,
    minFairNaira: 1150,
    maxFairNaira: 1750,
    changePercent30d: -2.0,
    trend: 'down',
    referenceMarket: 'NBS Post-Harvest Storage Index · Kano / Ogun',
    sourceAgency: 'NBS Cold-Chain Cost Index',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_freight_mt',
    commodityOrService: 'Inter-State Dry Grain Haulage',
    category: 'Freight & Cold-Chain',
    unit: 'tonne',
    nbsBenchmarkNaira: 42000,
    minFairNaira: 35000,
    maxFairNaira: 50000,
    changePercent30d: 3.6,
    trend: 'up',
    referenceMarket: 'NBS Transport & AGO Diesel Freight Index',
    sourceAgency: 'NBS Logistics Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'nbs_reefer_trip',
    commodityOrService: 'Refrigerated Cold-Van Corridor Slot',
    category: 'Freight & Cold-Chain',
    unit: 'trip',
    nbsBenchmarkNaira: 260000,
    minFairNaira: 225000,
    maxFairNaira: 305000,
    changePercent30d: 1.9,
    trend: 'up',
    referenceMarket: 'NBS Cold-Chain Haulage Corridor Index',
    sourceAgency: 'NBS Logistics Price Watch',
    lastSyncedAt: '2026-12-10T08:00:00Z',
  },
];

export interface NbsEvaluationResult {
  benchmark: NbsPriceBenchmark | null;
  deviationPercent: number;
  status: PriceIntegrityStatus;
  label: string;
}

export function matchNbsBenchmark(
  cropOrTitle: string,
  category: string,
  unit: string,
  benchmarks: NbsPriceBenchmark[]
): NbsPriceBenchmark | null {
  const q = `${cropOrTitle} ${category} ${unit}`.toLowerCase();

  if (q.includes('maize')) return benchmarks.find((b) => b.id === 'nbs_maize_bag') || null;
  if (q.includes('rice') || q.includes('paddy')) return benchmarks.find((b) => b.id === 'nbs_rice_bag') || null;
  if (q.includes('yam')) return benchmarks.find((b) => b.id === 'nbs_yam_bag') || null;
  if (q.includes('cassava')) return benchmarks.find((b) => b.id === 'nbs_cassava_mt') || null;
  if (q.includes('tomato')) return benchmarks.find((b) => b.id === 'nbs_tomato_crate') || null;
  if (q.includes('soy')) return benchmarks.find((b) => b.id === 'nbs_soybeans_mt') || null;
  if (q.includes('npk') || q.includes('fertilizer') || q.includes('urea')) {
    return benchmarks.find((b) => b.id === 'nbs_npk_bag') || null;
  }
  if (q.includes('seed')) return benchmarks.find((b) => b.id === 'nbs_hybrid_seed') || null;
  if (q.includes('tractor') || q.includes('plough') || q.includes('mechaniz')) {
    return benchmarks.find((b) => b.id === 'nbs_tractor_ha') || null;
  }
  if (q.includes('soil') || q.includes('agronom') || q.includes('lab')) {
    return benchmarks.find((b) => b.id === 'nbs_soil_test') || null;
  }
  if (q.includes('cold-room') || q.includes('cold room') || q.includes('storage') || q.includes('warehous')) {
    return benchmarks.find((b) => b.id === 'nbs_cold_storage') || null;
  }
  if (q.includes('reefer') || q.includes('cold-van') || q.includes('cold van')) {
    return benchmarks.find((b) => b.id === 'nbs_reefer_trip') || null;
  }
  if (q.includes('haulage') || q.includes('freight') || q.includes('truck') || category === 'Logistics') {
    return benchmarks.find((b) => b.id === 'nbs_freight_mt') || null;
  }
  if (category === 'Inputs') return benchmarks.find((b) => b.id === 'nbs_npk_bag') || null;
  if (category === 'Services') return benchmarks.find((b) => b.id === 'nbs_soil_test') || null;
  return benchmarks.find((b) => b.id === 'nbs_maize_bag') || null;
}

export function evaluateListingPrice(
  price: number,
  cropOrTitle: string,
  category: string,
  unit: string,
  benchmarks: NbsPriceBenchmark[],
  explicitBenchmarkId?: string
): NbsEvaluationResult {
  const benchmark =
    (explicitBenchmarkId && benchmarks.find((b) => b.id === explicitBenchmarkId)) ||
    matchNbsBenchmark(cropOrTitle, category, unit, benchmarks);

  if (!benchmark || benchmark.nbsBenchmarkNaira <= 0) {
    return {
      benchmark: null,
      deviationPercent: 0,
      status: 'within_band',
      label: 'Standard Market Rate',
    };
  }

  const deviationPercent = Number(
    (((price - benchmark.nbsBenchmarkNaira) / benchmark.nbsBenchmarkNaira) * 100).toFixed(1)
  );
  const absDev = Math.abs(deviationPercent);

  if (absDev > 20) {
    return {
      benchmark,
      deviationPercent,
      status: 'flagged',
      label: deviationPercent > 0 ? 'Price Alert (>20% Above NBS)' : 'Below Farmgate Floor (<-20%)',
    };
  }

  if (absDev >= 10) {
    return {
      benchmark,
      deviationPercent,
      status: 'watchlist',
      label: deviationPercent > 0 ? 'Watchlist (+10% to +20%)' : 'Discount Watch (-10% to -20%)',
    };
  }

  return {
    benchmark,
    deviationPercent,
    status: 'within_band',
    label: 'Within NBS Fair Band',
  };
}

export interface RoleMarketplaceProfile {
  role: NonGovParticipantRole;
  portalTitle: string;
  portalSubtitle: string;
  needsTabLabel: string;
  needsEmptyHint: string;
  supplyTabLabel: string;
  supplyCtaLabel: string;
  supplyDescription: string;
  defaultCreateType: ListingType;
  allowedCreateTypes: {
    type: ListingType;
    label: string;
    category: Listing['category'];
    defaultUnit: string;
    helper: string;
  }[];
}

export const ROLE_MARKETPLACE_PROFILES: Record<NonGovParticipantRole, RoleMarketplaceProfile> = {
  farmer: {
    role: 'farmer',
    portalTitle: 'Farmer Inputs, Services & Harvest Exchange',
    portalSubtitle:
      'Procure certified inputs, mechanization & transport at NBS-checked rates, or sell your harvest and equipment services directly.',
    needsTabLabel: 'What Your Farm Needs',
    needsEmptyHint: 'No inputs, mechanization, buyer RFQs, or haulage slots match your filters.',
    supplyTabLabel: 'Sell Harvest & Farm Services',
    supplyCtaLabel: 'List Harvest or Service',
    supplyDescription:
      'Publish harvested produce lots, bid into guaranteed buyer RFQs, or rent out tractor/spray equipment to nearby farms.',
    defaultCreateType: 'produce',
    allowedCreateTypes: [
      {
        type: 'produce',
        label: 'Harvest Produce Lot',
        category: 'Grains',
        defaultUnit: '50kg bag',
        helper: 'Direct farmgate commodity lot backed by escrow settlement.',
      },
      {
        type: 'service',
        label: 'Farm Mechanization / Labor Service',
        category: 'Services',
        defaultUnit: 'hectare',
        helper: 'Offer ploughing, ridging, threshing, or spraying capacity per hectare.',
      },
    ],
  },
  cooperative: {
    role: 'cooperative',
    portalTitle: 'Cooperative Aggregation, Inputs & Storage Exchange',
    portalSubtitle:
      'Source wholesale inputs & long-haul freight for your cluster, or monetize eWR silo lots and post-harvest services.',
    needsTabLabel: 'Cluster Needs & Buyer RFQs',
    needsEmptyHint: 'No wholesale inputs, buyer off-take RFQs, or heavy freight slots match your filter.',
    supplyTabLabel: 'Sell Silo Lots & Storage Services',
    supplyCtaLabel: 'List Silo Stock or Service',
    supplyDescription:
      'Offer graded warehouse grain lots, post-harvest drying, and solar cold-room storage slots to surrounding growers.',
    defaultCreateType: 'produce',
    allowedCreateTypes: [
      {
        type: 'produce',
        label: 'Aggregated Silo / eWR Commodity Lot',
        category: 'Grains',
        defaultUnit: 'tonne',
        helper: 'Bulk graded warehouse inventory verified for commercial off-takers.',
      },
      {
        type: 'service',
        label: 'Drying, Grading & Cold Storage Service',
        category: 'Services',
        defaultUnit: 'crate/week',
        helper: 'Offer hub weighing, moisture testing, or solar cold-room preservation.',
      },
    ],
  },
  buyer: {
    role: 'buyer',
    portalTitle: 'Commercial Off-Take & Logistics Sourcing Hub',
    portalSubtitle:
      'Acquire verified farmgate & cooperative commodities benchmarked to NBS rates, or publish guaranteed Off-Take Purchase RFQs.',
    needsTabLabel: 'Source Produce & Cold Freight',
    needsEmptyHint: 'No verified commodity lots or freight corridors match your current filter.',
    supplyTabLabel: 'Post Off-Take RFQs & Contracts',
    supplyCtaLabel: 'Post Purchase RFQ',
    supplyDescription:
      'Broadcast guaranteed purchase tenders with target tonnage, moisture specs, and NBS-verified floor pricing.',
    defaultCreateType: 'rfq',
    allowedCreateTypes: [
      {
        type: 'rfq',
        label: 'Guaranteed Off-Take Purchase RFQ',
        category: 'Grains',
        defaultUnit: 'tonne',
        helper: 'Invite farmers and cooperatives to supply into your locked escrow contract.',
      },
      {
        type: 'produce',
        label: 'Processed / By-Product Sale (Bran, Flour)',
        category: 'Processed',
        defaultUnit: 'tonne',
        helper: 'List milled flour, starch, or animal feed cake for regional buyers.',
      },
    ],
  },
  supplier: {
    role: 'supplier',
    portalTitle: 'Certified Agro-Inputs & Agronomy Services Market',
    portalSubtitle:
      'Monitor cooperative input demand and freight corridors, or list NAFDAC/NASC inputs and paid soil-testing services.',
    needsTabLabel: 'Cluster Demand & Freight Needs',
    needsEmptyHint: 'No cooperative demand requests or distribution freight slots match your filter.',
    supplyTabLabel: 'Sell Inputs & Agronomy Services',
    supplyCtaLabel: 'List Input or Service',
    supplyDescription:
      'Publish certified fertilizers, hybrid seeds, crop protection packs, and laboratory soil-testing packages.',
    defaultCreateType: 'inputs',
    allowedCreateTypes: [
      {
        type: 'inputs',
        label: 'NAFDAC / NASC Certified Input Stock',
        category: 'Inputs',
        defaultUnit: '50kg bag',
        helper: 'Fertilizers, hybrid seeds, and agro-chemicals benchmarked to NBS index.',
      },
      {
        type: 'service',
        label: 'Soil Testing & Extension Service',
        category: 'Services',
        defaultUnit: 'sample',
        helper: 'Paid soil NPK diagnostics, spray calibration, or agronomy package.',
      },
    ],
  },
  transporter: {
    role: 'transporter',
    portalTitle: 'Agricultural Freight Loads & Fleet Capacity Market',
    portalSubtitle:
      'Claim active commodity, input & cold-chain loads needing haulage, or publish scheduled dry and reefer truck route slots.',
    needsTabLabel: 'Loads Needing Haulage & Fleet Services',
    needsEmptyHint: 'No commodity haulage loads or buyer delivery tenders match your filters.',
    supplyTabLabel: 'Offer Truck & Cold-Van Route Slots',
    supplyCtaLabel: 'Publish Route Slot',
    supplyDescription:
      'Advertise available flatbed, grain-tipper, and refrigerated cold-van capacity by corridor and tonnage.',
    defaultCreateType: 'freight_slot',
    allowedCreateTypes: [
      {
        type: 'freight_slot',
        label: 'Scheduled Haulage / Cold-Van Route Slot',
        category: 'Logistics',
        defaultUnit: 'tonne',
        helper: 'Offer confirmed corridor capacity with transparent NBS freight pricing.',
      },
      {
        type: 'service',
        label: 'Dedicated Aggregation / Farm Pickup Service',
        category: 'Logistics',
        defaultUnit: 'trip',
        helper: 'Full-truck charter or multi-farm milk-run logistics rate.',
      },
    ],
  },
};

export function inferListingTargets(listing: Partial<Listing>): {
  listingType: ListingType;
  targetRoles: NonGovParticipantRole[];
} {
  if (listing.listingType && listing.targetRoles && listing.targetRoles.length > 0) {
    return { listingType: listing.listingType, targetRoles: listing.targetRoles };
  }
  if (listing.listingType === 'rfq') {
    return { listingType: 'rfq', targetRoles: ['farmer', 'cooperative'] };
  }
  if (listing.listingType === 'freight_slot' || listing.category === 'Logistics') {
    return {
      listingType: listing.listingType || 'freight_slot',
      targetRoles: ['farmer', 'cooperative', 'buyer', 'supplier'],
    };
  }
  if (listing.listingType === 'service' || listing.category === 'Services') {
    return {
      listingType: 'service',
      targetRoles: ['farmer', 'cooperative', 'buyer'],
    };
  }
  if (listing.listingType === 'inputs' || listing.category === 'Inputs') {
    return {
      listingType: 'inputs',
      targetRoles: ['farmer', 'cooperative'],
    };
  }
  return {
    listingType: 'produce',
    targetRoles: ['buyer', 'cooperative', 'transporter'],
  };
}
