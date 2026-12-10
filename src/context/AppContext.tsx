import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Listing,
  Order,
  Transaction,
  LoanApplication,
  BroadcastMessage,
  AuditLog,
  User,
  Language,
  MarketPrice,
  WeatherInfo,
  UserRole,
  CooperativeMember,
  WarehouseIntake,
  BulkInputCampaign,
  OfftakerContract,
  MemberLoanRecord,
  FarmPlot,
  CropGrowthStage,
  FarmerDeliveryPass,
  DeliveryPassStatus,
  VerifiedTransporter,
  Farmer,
  Farm,
  Plot,
  VerificationStatus,
  SubsidyTranche,
  FarmerVoucherRecord,
  ColdStorageFacility,
  ColdStorageBooking,
  AgrowTelemetryEvent,
  StatutoryAgencyId,
  ParticipantRegistrationPayload,
  NbsPriceBenchmark,
} from '../types';
import {
  INITIAL_LISTINGS,
  INITIAL_ORDERS,
  INITIAL_TRANSACTIONS,
  INITIAL_LOANS,
  BROADCAST_MESSAGES,
  INITIAL_AUDIT_LOGS,
  INITIAL_USERS,
  MARKET_PRICES,
  WEATHER_DATA,
} from '../data/mockData';
import {
  INITIAL_NBS_BENCHMARKS,
  evaluateListingPrice,
  inferListingTargets,
} from '../data/nbsMarketData';
import {
  INITIAL_COOP_MEMBERS,
  INITIAL_WAREHOUSE_INTAKES,
  INITIAL_BULK_CAMPAIGNS,
  INITIAL_OFFTAKER_CONTRACTS,
  INITIAL_MEMBER_LOANS,
} from '../data/cooperativeData';
import {
  INITIAL_FARM_PLOTS,
  INITIAL_DELIVERY_PASSES,
  VERIFIED_TRANSPORTERS,
  estimateHaulageFreight,
} from '../data/farmerData';
import { INITIAL_REGISTRY_FARMERS } from '../data/farmerRegistryData';
import {
  INITIAL_SUBSIDY_TRANCHES,
  INITIAL_FARMER_VOUCHERS,
  evaluateVoucherEligibility,
} from '../data/subsidyVoucherData';
import {
  INITIAL_COLD_FACILITIES,
  INITIAL_COLD_BOOKINGS,
  getCropColdProfile,
} from '../data/coldChainData';
import { INITIAL_TELEMETRY_EVENTS } from '../views/dashboards/agrow/telemetryData';

const DEMO_STORAGE_KEY = 'agroapp_registry_demo_v2';

interface PersistedDemoState {
  version: 1;
  activeDemoFarmerId?: string;
  registryFarmers?: Farmer[];
  subsidyTranches?: SubsidyTranche[];
  farmerVouchers?: FarmerVoucherRecord[];
  coopMembers?: CooperativeMember[];
  farmPlots?: FarmPlot[];
  farmerDeliveryPasses?: FarmerDeliveryPass[];
  warehouseIntakes?: WarehouseIntake[];
  auditLogs?: AuditLog[];
  coldFacilities?: ColdStorageFacility[];
  coldBookings?: ColdStorageBooking[];
  telemetryEvents?: AgrowTelemetryEvent[];
  revokedConsentTokens?: Record<string, boolean>;
  customUsers?: User[];
}

function loadPersistedDemoState(): PersistedDemoState | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedDemoState;
    if (parsed && parsed.version === 1) return parsed;
  } catch (e) {
    return null;
  }
  return null;
}

interface AppContextType {
  listings: Listing[];
  addListing: (listing: Partial<Listing> & { title: string; price: number; availableQuantity: number }) => void;
  createListing: (listing: Partial<Listing> & { title: string; price: number; availableQuantity: number }) => void;
  nbsBenchmarks: NbsPriceBenchmark[];
  refreshNbsBenchmarks: (actorName?: string) => void;
  moderateListingPriceIntegrity: (
    listingId: string,
    action: 'suspend' | 'clear',
    regulatorName: string,
    note?: string
  ) => void;
  orders: Order[];
  addOrder: (order: Order) => void;
  createOrder: (listingId: string, quantity: number, buyer: User) => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  transactions: Transaction[];
  walletTransactions: Transaction[];
  walletBalance: number;
  addTransaction: (
    tx: Omit<Transaction, 'id' | 'timestamp' | 'reference' | 'userId' | 'category'> & {
      userId?: string;
      category?: Transaction['category'];
      reference?: string;
    }
  ) => void;
  withdrawFromWallet: (
    amount: number,
    bankCode: string,
    bankName: string,
    accountNumber: string,
    accountName: string
  ) => boolean;
  loans: LoanApplication[];
  applyForLoan: (loanData: any) => void;
  applyLoan: (loanData: any) => void;
  updateLoanStatus: (loanId: string, status: LoanApplication['status']) => void;
  broadcasts: BroadcastMessage[];
  addBroadcast: (bc: Omit<BroadcastMessage, 'id' | 'createdAt'>) => void;
  auditLogs: AuditLog[];
  addAuditLog: (actorName: string, actorRole: UserRole, action: string, details: string) => void;
  usersList: User[];
  updateUserStatus: (userId: string, updates: Partial<User>) => void;
  deleteUser: (userId: string) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  lowBandwidthMode: boolean;
  isDataSaver: boolean;
  toggleLowBandwidthMode: () => void;
  toggleDataSaver: () => void;
  marketPrices: MarketPrice[];
  weatherData: WeatherInfo[];
  weather: WeatherInfo;
  pestAlerts: any[];
  extensionGuides: any[];
  activeView: string;
  setActiveView: (view: string) => void;
  selectedStateFilter: string;
  setSelectedStateFilter: (state: string) => void;
  // Cooperative domain state & actions
  coopMembers: CooperativeMember[];
  addCoopMember: (member: Omit<CooperativeMember, 'id' | 'joinedDate'>) => void;
  updateCoopMember: (memberId: string, updates: Partial<CooperativeMember>) => void;
  warehouseIntakes: WarehouseIntake[];
  logWarehouseIntake: (intake: Omit<WarehouseIntake, 'id' | 'receiptNumber' | 'timestamp'>) => WarehouseIntake;
  bulkInputCampaigns: BulkInputCampaign[];
  createBulkInputCampaign: (campaign: Omit<BulkInputCampaign, 'id'>) => void;
  joinBulkInputCampaign: (
    campaignId: string,
    memberId: string,
    units: number,
    paymentStatus: 'paid_cash' | 'financed_on_credit'
  ) => void;
  markBulkInputDistributed: (campaignId: string, memberId: string) => void;
  offtakerContracts: OfftakerContract[];
  updateContractProgress: (contractId: string, addedMT: number) => void;
  memberLoans: MemberLoanRecord[];
  recordLoanRepayment: (loanId: string, amountNaira: number) => void;
  // Farmer domain state & actions
  farmPlots: FarmPlot[];
  addFarmPlot: (plot: Omit<FarmPlot, 'id'>) => void;
  updateFarmPlotStage: (plotId: string, stage: CropGrowthStage) => void;
  farmerDeliveryPasses: FarmerDeliveryPass[];
  verifiedTransporters: VerifiedTransporter[];
  createDeliveryPass: (
    pass: Omit<FarmerDeliveryPass, 'id' | 'passCode' | 'status' | 'createdAt' | 'handoverPin'> & {
      status?: DeliveryPassStatus;
    }
  ) => FarmerDeliveryPass;
  claimDeliveryPass: (passId: string, transporter: VerifiedTransporter) => { ok: boolean; error?: string };
  advanceDeliveryPassStage: (
    passId: string,
    nextStatus: DeliveryPassStatus,
    pinAttempt?: string
  ) => { ok: boolean; error?: string };
  orderBulkInputForFarmer: (campaignId: string, units: number, paymentOption: 'cash' | 'credit') => void;
  // Farmer & Farm Registry state & actions
  registryFarmers: Farmer[];
  activeDemoFarmerId: string;
  setActiveDemoFarmerId: (farmerId: string) => void;
  updateFarmerVerification: (
    farmerId: string,
    status: VerificationStatus,
    note?: string,
    verifierName?: string
  ) => void;
  registerFarmerWithFarm: (payload: {
    fullName: string;
    phone: string;
    nin: string;
    gender: 'Female' | 'Male';
    state: string;
    lga: string;
    community: string;
    cooperativeName?: string;
    verificationStatus: VerificationStatus;
    farmName: string;
    farmSizeHectares: number;
    primaryCrops: string[];
    tenureType: Farm['tenureType'];
    irrigationType: Farm['irrigationType'];
    soilProfile?: string;
    coordinatesLabel?: string;
    initialPlot?: {
      name: string;
      crop: string;
      variety: string;
      areaHectares: number;
      growthStage: CropGrowthStage;
      plantingDate: string;
    };
  }) => Farmer;
  addFarmToFarmer: (
    farmerId: string,
    farmPayload: {
      name: string;
      state: string;
      lga: string;
      community: string;
      sizeHectares: number;
      primaryCrops: string[];
      tenureType: Farm['tenureType'];
      irrigationType: Farm['irrigationType'];
      soilProfile?: string;
      coordinatesLabel?: string;
      gpsLat?: number;
      gpsLng?: number;
      gpsAccuracyMeters?: number;
      gpsCapturedAt?: string;
      gpsSource?: 'device_gps' | 'manual_entry';
      submittedByFarmer?: boolean;
    }
  ) => Farm | undefined;
  updateFarmCoordinates: (
    farmerId: string,
    farmId: string,
    coordinatesLabel: string,
    gpsMeta?: {
      lat?: number;
      lng?: number;
      accuracyMeters?: number;
      capturedAt?: string;
      source?: 'device_gps' | 'manual_entry';
    }
  ) => void;
  emitLiveFarmGpsCapture: (payload: {
    farmerId?: string;
    farmerName: string;
    farmId?: string;
    farmCode?: string;
    farmName: string;
    state: string;
    lga?: string;
    lat: number;
    lng: number;
    accuracyMeters?: number;
    coordinatesLabel: string;
    capturedAt?: string;
  }) => void;
  updateSingleFarmVerification: (
    farmerId: string,
    farmId: string,
    status: VerificationStatus,
    verifierName?: string
  ) => void;
  addPlotToFarm: (
    farmerId: string,
    farmId: string,
    plotPayload: {
      name: string;
      crop: string;
      variety: string;
      areaHectares: number;
      growthStage: CropGrowthStage;
      plantingDate: string;
      soilType?: string;
    }
  ) => { ok: boolean; error?: string };
  // Registry-gated Subsidy & Voucher Ledger
  subsidyTranches: SubsidyTranche[];
  farmerVouchers: FarmerVoucherRecord[];
  createSubsidyTranche: (payload: {
    programmeName: string;
    state: string;
    lgaHub: string;
    inputCategory: SubsidyTranche['inputCategory'];
    inputItem: string;
    unit: string;
    unitsPerHectareQuota: number;
    subsidizedPriceNaira: number;
    retailPriceNaira: number;
    allocatedUnits: number;
    agroDealerName: string;
    season: string;
  }) => SubsidyTranche;
  issueFarmerVoucher: (
    farmerId: string,
    trancheId: string,
    requestedUnits?: number
  ) => { ok: boolean; record: FarmerVoucherRecord; message: string };
  redeemFarmerVoucher: (voucherId: string) => void;
  // Cold-Chain & Perishable Preservation domain
  coldFacilities: ColdStorageFacility[];
  coldBookings: ColdStorageBooking[];
  bookSolarColdRoom: (payload: {
    facilityId: string;
    chamberId: string;
    farmerId: string;
    farmerName: string;
    originFarmName: string;
    crop: string;
    crateCount: number;
    plannedDays: number;
  }) => { ok: boolean; booking?: ColdStorageBooking; error?: string };
  consolidateColdWarehouseIntake: (payload: {
    warehouseId: string;
    chamberId: string;
    bookingId?: string;
    deliveryPassId?: string;
    farmerId: string;
    farmerName: string;
    originFarmName: string;
    crop: string;
    crateCount: number;
    weightMT: number;
    moistureOrQualityNote?: string;
    plannedDays: number;
  }) => { ok: boolean; intake?: WarehouseIntake; coldEwrNumber?: string; error?: string };
  bookColdVanFromStorage: (
    bookingId: string,
    destinationWarehouse: string,
    transporterId?: string
  ) => { ok: boolean; pass?: FarmerDeliveryPass; error?: string };
  toggleFacilitySensorAlert: (facilityId: string, simulateBreach?: boolean) => void;
  // AGROW Component 2.2 Live Telemetry & NDPC Privacy Governance
  telemetryEvents: AgrowTelemetryEvent[];
  emitTelemetryEvent: (event: {
    actorType: AgrowTelemetryEvent['actorType'];
    actorName: string;
    state: string;
    targetAgency: StatutoryAgencyId;
    eventType: string;
    summary: string;
    metadata?: Record<string, string | number | boolean>;
    status?: AgrowTelemetryEvent['status'];
  }) => void;
  revokedConsentTokens: Record<string, boolean>;
  toggleConsentTokenRevocation: (tokenId: string, partyName: string, note?: string) => void;
  enrollParticipantFromRegistration: (payload: ParticipantRegistrationPayload) => {
    user: User;
    farmer?: Farmer;
  };
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persistedSnapshot] = useState<PersistedDemoState | null>(() => loadPersistedDemoState());

  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [nbsBenchmarks, setNbsBenchmarks] = useState<NbsPriceBenchmark[]>(INITIAL_NBS_BENCHMARKS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [walletBalance, setWalletBalance] = useState<number>(4500000);
  const [loans, setLoans] = useState<LoanApplication[]>(INITIAL_LOANS);
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>(BROADCAST_MESSAGES);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(
    () => persistedSnapshot?.auditLogs || INITIAL_AUDIT_LOGS
  );
  const [usersList, setUsersList] = useState<User[]>(() => {
    const custom = persistedSnapshot?.customUsers || [];
    if (custom.length === 0) return INITIAL_USERS;
    const customIds = new Set(custom.map((u) => u.id));
    return [...custom, ...INITIAL_USERS.filter((u) => !customIds.has(u.id))];
  });
  const [language, setLanguage] = useState<Language>('en');
  const [lowBandwidthMode, setLowBandwidthMode] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<string>(() => {
    try {
      if (typeof window !== 'undefined') {
        const hash = window.location.hash.toLowerCase();
        if (hash === '#roles' || hash === '#role_selection' || hash === '#role') return 'role_selection';
        if (hash === '#splash' || hash === '#intro') return 'splash';
        const saved = localStorage.getItem('agro_user_role');
        if (saved) return 'dashboard';
      }
    } catch (e) {}
    return 'splash';
  });
  const [selectedStateFilter, setSelectedStateFilter] = useState<string>('All States');

  // Cooperative domain state
  const [coopMembers, setCoopMembers] = useState<CooperativeMember[]>(
    () => persistedSnapshot?.coopMembers || INITIAL_COOP_MEMBERS
  );
  const [warehouseIntakes, setWarehouseIntakes] = useState<WarehouseIntake[]>(
    () => persistedSnapshot?.warehouseIntakes || INITIAL_WAREHOUSE_INTAKES
  );
  const [bulkInputCampaigns, setBulkInputCampaigns] = useState<BulkInputCampaign[]>(INITIAL_BULK_CAMPAIGNS);
  const [offtakerContracts, setOfftakerContracts] = useState<OfftakerContract[]>(INITIAL_OFFTAKER_CONTRACTS);
  const [memberLoans, setMemberLoans] = useState<MemberLoanRecord[]>(INITIAL_MEMBER_LOANS);

  // Farmer domain state
  const [farmPlots, setFarmPlots] = useState<FarmPlot[]>(
    () => persistedSnapshot?.farmPlots || INITIAL_FARM_PLOTS
  );
  const [farmerDeliveryPasses, setFarmerDeliveryPasses] = useState<FarmerDeliveryPass[]>(
    () => persistedSnapshot?.farmerDeliveryPasses || INITIAL_DELIVERY_PASSES
  );

  // Farmer & Farm Registry state (backfills canonical Abebe Usman seed if missing from earlier snapshot)
  const [registryFarmers, setRegistryFarmers] = useState<Farmer[]>(() => {
    const saved = persistedSnapshot?.registryFarmers;
    if (!saved || saved.length === 0) return INITIAL_REGISTRY_FARMERS;
    const hasCanonicalFarmer = saved.some((f) => f.id === 'frm_000' || f.nin === '12345678901');
    return hasCanonicalFarmer ? saved : [INITIAL_REGISTRY_FARMERS[0], ...saved];
  });
  const [activeDemoFarmerId, setActiveDemoFarmerId] = useState<string>(
    () => persistedSnapshot?.activeDemoFarmerId || 'frm_000'
  );

  // Registry-gated Subsidy & Voucher Ledger state
  const [subsidyTranches, setSubsidyTranches] = useState<SubsidyTranche[]>(
    () => persistedSnapshot?.subsidyTranches || INITIAL_SUBSIDY_TRANCHES
  );
  const [farmerVouchers, setFarmerVouchers] = useState<FarmerVoucherRecord[]>(() => {
    const saved = persistedSnapshot?.farmerVouchers;
    if (!saved || saved.length === 0) return INITIAL_FARMER_VOUCHERS;
    const hasCanonicalVoucher = saved.some((v) => v.id === 'fv_000' || v.farmerId === 'frm_000');
    return hasCanonicalVoucher ? saved : [INITIAL_FARMER_VOUCHERS[0], ...saved];
  });

  // Cold-Chain & Perishable Storage state
  const [coldFacilities, setColdFacilities] = useState<ColdStorageFacility[]>(
    () => persistedSnapshot?.coldFacilities || INITIAL_COLD_FACILITIES
  );
  const [coldBookings, setColdBookings] = useState<ColdStorageBooking[]>(
    () => persistedSnapshot?.coldBookings || INITIAL_COLD_BOOKINGS
  );
  const [telemetryEvents, setTelemetryEvents] = useState<AgrowTelemetryEvent[]>(
    () => persistedSnapshot?.telemetryEvents || INITIAL_TELEMETRY_EVENTS
  );
  const [revokedConsentTokens, setRevokedConsentTokens] = useState<Record<string, boolean>>(
    () => persistedSnapshot?.revokedConsentTokens || {}
  );

  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const payload: PersistedDemoState = {
        version: 1,
        activeDemoFarmerId,
        registryFarmers,
        subsidyTranches,
        farmerVouchers,
        coopMembers,
        farmPlots,
        farmerDeliveryPasses,
        warehouseIntakes,
        auditLogs,
        coldFacilities,
        coldBookings,
        telemetryEvents,
        revokedConsentTokens,
        customUsers: usersList.filter((u) => u.id.startsWith('usr_reg_')),
      };
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      // Ignore storage quota errors cleanly
    }
  }, [
    activeDemoFarmerId,
    registryFarmers,
    subsidyTranches,
    farmerVouchers,
    coopMembers,
    farmPlots,
    farmerDeliveryPasses,
    warehouseIntakes,
    auditLogs,
    coldFacilities,
    coldBookings,
    telemetryEvents,
    revokedConsentTokens,
    usersList,
  ]);

  const emitTelemetryEvent: AppContextType['emitTelemetryEvent'] = (event) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const formattedState = event.state.includes('State') || event.state.includes('FCT') ? event.state : `${event.state} State`;
    const newEvent: AgrowTelemetryEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowTime,
      actorType: event.actorType,
      actorName: event.actorName,
      state: formattedState,
      targetAgency: event.targetAgency,
      eventType: event.eventType,
      summary: event.summary,
      metadata: event.metadata || {},
      status: event.status || 'nominal',
    };
    setTelemetryEvents((prev) => [newEvent, ...prev.slice(0, 59)]);
  };

  const toggleConsentTokenRevocation: AppContextType['toggleConsentTokenRevocation'] = (
    tokenId,
    partyName,
    note
  ) => {
    const currentlyRevoked = Boolean(revokedConsentTokens[tokenId]);
    const nextRevoked = !currentlyRevoked;
    setRevokedConsentTokens((prev) => ({
      ...prev,
      [tokenId]: nextRevoked,
    }));
    addAuditLog(
      'NDPC Privacy Compliance Desk',
      'regulator_ndpc',
      nextRevoked ? 'REVOKE_CONSENT_TOKEN' : 'RESTORE_CONSENT_TOKEN',
      `${nextRevoked ? 'Revoked' : 'Restored'} access token ${tokenId} for ${partyName}${note ? ` — ${note}` : ''}`
    );
    emitTelemetryEvent({
      actorType: 'buyer',
      actorName: partyName,
      state: 'FCT Abuja',
      targetAgency: 'ndpc',
      eventType: nextRevoked ? 'CONSENT_TOKEN_REVOKED' : 'CONSENT_TOKEN_RESTORED',
      summary: `${nextRevoked ? 'Access suspended' : 'Purpose-bound access restored'} for ${partyName} (${tokenId}) under NDPA Section 24.`,
      metadata: { tokenId, status: nextRevoked ? 'REVOKED' : 'ACTIVE' },
      status: nextRevoked ? 'flagged' : 'nominal',
    });
  };

  const refreshNbsBenchmarks: AppContextType['refreshNbsBenchmarks'] = (
    actorName = 'NITDA / NBS Agro-Watch Feed'
  ) => {
    const syncedAt = new Date().toISOString();
    const updatedBenchmarks = nbsBenchmarks.map((item, idx) => {
      const nudgeFactor = idx % 3 === 0 ? 1.008 : idx % 3 === 1 ? 0.994 : 1.002;
      const nextMid = Math.round((item.nbsBenchmarkNaira * nudgeFactor) / 50) * 50;
      const nextDelta = Number(
        (item.changePercent30d + (nudgeFactor > 1 ? 0.3 : -0.2)).toFixed(1)
      );
      return {
        ...item,
        nbsBenchmarkNaira: nextMid,
        minFairNaira: Math.round((nextMid * 0.88) / 50) * 50,
        maxFairNaira: Math.round((nextMid * 1.15) / 50) * 50,
        changePercent30d: nextDelta,
        trend: nextDelta > 0.3 ? ('up' as const) : nextDelta < -0.3 ? ('down' as const) : ('stable' as const),
        lastSyncedAt: syncedAt,
      };
    });
    setNbsBenchmarks(updatedBenchmarks);
    setListings((prev) =>
      prev.map((l) => {
        if (l.priceIntegrityStatus === 'suspended' || l.priceIntegrityStatus === 'cleared') {
          return l;
        }
        const evalRes = evaluateListingPrice(
          l.price,
          `${l.cropType} ${l.title}`,
          l.category,
          l.unit,
          updatedBenchmarks,
          l.nbsBenchmarkId
        );
        return {
          ...l,
          nbsBenchmarkId: evalRes.benchmark?.id || l.nbsBenchmarkId,
          nbsReferenceNaira: evalRes.benchmark?.nbsBenchmarkNaira ?? l.nbsReferenceNaira,
          nbsDeviationPercent: evalRes.deviationPercent,
          priceIntegrityStatus: evalRes.status,
        };
      })
    );
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName,
      state: 'FCT Abuja',
      targetAgency: 'nitda',
      eventType: 'NBS_BENCHMARK_FEED_SYNC',
      summary: `Synchronized ${updatedBenchmarks.length} NBS commodity & agro-service price corridors across marketplace catalog.`,
      metadata: { benchmarksCount: updatedBenchmarks.length, source: 'NBS Agro-Watch' },
      status: 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'buyer',
      actorName,
      state: 'FCT Abuja',
      targetAgency: 'boa',
      eventType: 'NBS_PRICE_CORRIDOR_REFRESHED',
      summary: `Updated live NBS farmgate & freight fairness bands for escrow transaction monitoring.`,
      metadata: { benchmarksCount: updatedBenchmarks.length },
      status: 'nominal',
    });
  };

  const moderateListingPriceIntegrity: AppContextType['moderateListingPriceIntegrity'] = (
    listingId,
    action,
    regulatorName,
    note
  ) => {
    const target = listings.find((l) => l.id === listingId);
    if (!target) return;
    const nextStatus = action === 'suspend' ? 'suspended' : 'cleared';
    const resolutionNote =
      note ||
      (action === 'suspend'
        ? `Suspended by ${regulatorName} for NBS price corridor breach (${target.nbsDeviationPercent ?? 0}% variance).`
        : `Verified and cleared by ${regulatorName} after regional logistics/grade review.`);

    setListings((prev) =>
      prev.map((l) =>
        l.id === listingId
          ? {
              ...l,
              priceIntegrityStatus: nextStatus,
              regulatorNote: resolutionNote,
            }
          : l
      )
    );
    addAuditLog(
      regulatorName,
      'regulator_boa',
      action === 'suspend' ? 'SUSPEND_MARKET_LISTING' : 'CLEAR_MARKET_LISTING',
      `${action === 'suspend' ? 'Suspended' : 'Cleared'} listing "${target.title}" (${target.sellerName}) — ${resolutionNote}`
    );
    emitTelemetryEvent({
      actorType:
        target.sellerRole === 'cooperative' ||
        target.sellerRole === 'buyer' ||
        target.sellerRole === 'supplier' ||
        target.sellerRole === 'transporter'
          ? target.sellerRole
          : 'farmer',
      actorName: target.sellerName,
      state: target.locationState,
      targetAgency: 'boa',
      eventType: action === 'suspend' ? 'MARKET_LISTING_SUSPENDED' : 'MARKET_PRICE_CLEARED',
      summary: `${regulatorName} ${action === 'suspend' ? 'suspended' : 'cleared'} "${target.title}" (₦${target.price.toLocaleString()}/${target.unit}).`,
      metadata: { listingId: target.id, status: nextStatus },
      status: action === 'suspend' ? 'flagged' : 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName: regulatorName,
      state: target.locationState,
      targetAgency: 'nitda',
      eventType: 'MARKET_CATALOG_POLICY_ENFORCED',
      summary: `Catalog integrity policy applied to ${target.id} (${nextStatus.toUpperCase()}).`,
      metadata: { listingId: target.id, status: nextStatus },
      status: action === 'suspend' ? 'flagged' : 'nominal',
    });
  };

  const addListing = (listingData: any) => {
    const normalizedCategory =
      listingData.category === 'Grains & Cereals' ? 'Grains' : listingData.category || 'Grains';
    const inferred = inferListingTargets({
      listingType: listingData.listingType,
      targetRoles: listingData.targetRoles,
      category: normalizedCategory,
    });
    const nbsEval = evaluateListingPrice(
      Number(listingData.price),
      `${listingData.cropType || ''} ${listingData.title || ''}`,
      normalizedCategory,
      listingData.unit || '50kg bag',
      nbsBenchmarks,
      listingData.nbsBenchmarkId
    );

    const newListing: Listing = {
      id: `lst_${Date.now()}`,
      title: listingData.title,
      cropType: listingData.cropType || listingData.crop || 'Grains',
      category: normalizedCategory,
      listingType: inferred.listingType,
      targetRoles: inferred.targetRoles,
      price: Number(listingData.price),
      unit: listingData.unit || '50kg bag',
      quantity: listingData.quantity ?? listingData.availableQuantity ?? 0,
      availableQuantity: listingData.availableQuantity ?? listingData.quantity ?? 0,
      minOrder: listingData.minOrder ?? listingData.minOrderQuantity ?? 1,
      locationState: listingData.locationState || 'Ogun State',
      locationLga: listingData.locationLga || 'Central',
      sellerId: listingData.sellerId || 'usr_farmer_1',
      sellerName: listingData.sellerName || 'Verified Producer',
      sellerRole: listingData.sellerRole || 'farmer',
      sellerVerified: listingData.sellerVerified ?? listingData.isCertified ?? true,
      imageUrl: listingData.imageUrl || '',
      rating: listingData.rating ?? 5.0,
      description: listingData.description || '',
      moistureContent: listingData.moistureContent,
      grade: listingData.grade,
      serviceSpecs: listingData.serviceSpecs,
      corridor: listingData.corridor,
      nbsBenchmarkId: nbsEval.benchmark?.id,
      nbsReferenceNaira: nbsEval.benchmark?.nbsBenchmarkNaira,
      nbsDeviationPercent: nbsEval.deviationPercent,
      priceIntegrityStatus: nbsEval.status,
      regulatorNote:
        nbsEval.status === 'flagged'
          ? `Automatic NBS surveillance alert: ${nbsEval.deviationPercent > 0 ? '+' : ''}${nbsEval.deviationPercent}% variance vs NBS reference ₦${nbsEval.benchmark?.nbsBenchmarkNaira.toLocaleString()}.`
          : undefined,
      createdAt: new Date().toISOString(),
    };
    setListings((prev) => [newListing, ...prev]);
    addAuditLog(newListing.sellerName, newListing.sellerRole, 'CREATE_LISTING', `Created ${newListing.listingType} listing "${newListing.title}" (${nbsEval.label})`);
    const listingActor: AgrowTelemetryEvent['actorType'] =
      newListing.sellerRole === 'cooperative' ||
      newListing.sellerRole === 'buyer' ||
      newListing.sellerRole === 'supplier' ||
      newListing.sellerRole === 'transporter'
        ? newListing.sellerRole
        : 'farmer';

    if (nbsEval.status === 'flagged' || nbsEval.status === 'watchlist') {
      emitTelemetryEvent({
        actorType: listingActor,
        actorName: newListing.sellerName,
        state: newListing.locationState,
        targetAgency: 'boa',
        eventType: 'MARKET_PRICE_ANOMALY',
        summary: `NBS variance ${nbsEval.deviationPercent > 0 ? '+' : ''}${nbsEval.deviationPercent}% flagged on "${newListing.title}" (₦${newListing.price.toLocaleString()} vs NBS ₦${(nbsEval.benchmark?.nbsBenchmarkNaira || newListing.price).toLocaleString()}).`,
        metadata: {
          listingId: newListing.id,
          deviationPct: nbsEval.deviationPercent,
          status: nbsEval.status,
        },
        status: 'flagged',
      });
    }

    if (listingActor === 'supplier' || newListing.category === 'Inputs') {
      emitTelemetryEvent({
        actorType: 'supplier',
        actorName: newListing.sellerName,
        state: newListing.locationState,
        targetAgency: 'nitda',
        eventType: 'INPUT_CATALOG_API_SYNC',
        summary: `Synced "${newListing.title}" (${newListing.availableQuantity} ${newListing.unit}, ${nbsEval.label}) via OpenAPI 3.1.`,
        metadata: { listingId: newListing.id, unitPriceNaira: newListing.price, nbsDeltaPct: nbsEval.deviationPercent },
        status: nbsEval.status === 'flagged' ? 'flagged' : 'nominal',
      });
      emitTelemetryEvent({
        actorType: 'supplier',
        actorName: newListing.sellerName,
        state: newListing.locationState,
        targetAgency: 'arcn',
        eventType: 'CERTIFIED_INPUT_LISTED',
        summary: `Registered certified offering "${newListing.title}" (${newListing.grade || 'NASC Tagged'}) for ${newListing.locationState}.`,
        metadata: { cropCategory: newListing.cropType, quantity: newListing.availableQuantity },
        status: 'nominal',
      });
    } else if (listingActor === 'transporter' || newListing.listingType === 'freight_slot') {
      emitTelemetryEvent({
        actorType: 'transporter',
        actorName: newListing.sellerName,
        state: newListing.locationState,
        targetAgency: 'nihsa',
        eventType: 'FREIGHT_SLOT_PUBLISHED',
        summary: `Published haulage slot "${newListing.title}" (${newListing.corridor || newListing.locationState}) at ₦${newListing.price.toLocaleString()}/${newListing.unit}.`,
        metadata: { listingId: newListing.id, capacity: newListing.availableQuantity, nbsDeltaPct: nbsEval.deviationPercent },
        status: 'nominal',
      });
      emitTelemetryEvent({
        actorType: 'transporter',
        actorName: newListing.sellerName,
        state: newListing.locationState,
        targetAgency: 'boa',
        eventType: 'FREIGHT_TARIFF_INDEXED',
        summary: `Logged logistics tariff "${newListing.title}" against NBS Transport Watch (${nbsEval.deviationPercent >= 0 ? '+' : ''}${nbsEval.deviationPercent}%).`,
        metadata: { listingId: newListing.id, priceNaira: newListing.price },
        status: nbsEval.status === 'flagged' ? 'flagged' : 'nominal',
      });
    } else {
      emitTelemetryEvent({
        actorType: listingActor,
        actorName: newListing.sellerName,
        state: newListing.locationState,
        targetAgency: 'boa',
        eventType: newListing.listingType === 'rfq' ? 'OFFTAKE_RFQ_PUBLISHED' : 'PRODUCE_MARKET_LISTED',
        summary: `Published ${newListing.availableQuantity} ${newListing.unit} of ${newListing.title} at ₦${newListing.price.toLocaleString()}/${newListing.unit} (${nbsEval.label}).`,
        metadata: { listingId: newListing.id, crop: newListing.cropType, totalAskNaira: newListing.price * newListing.availableQuantity },
        status: nbsEval.status === 'flagged' ? 'flagged' : 'nominal',
      });
    }
  };

  const createOrder = (listingId: string, quantity: number, buyer: User) => {
    const listing = listings.find((l) => l.id === listingId);
    if (!listing) return;

    const totalPrice = listing.price * quantity;
    const orderKind: Order['orderKind'] =
      listing.listingType === 'service'
        ? 'service_booking'
        : listing.listingType === 'rfq'
        ? 'rfq_commitment'
        : listing.listingType === 'freight_slot'
        ? 'freight_booking'
        : 'purchase';

    const newOrder: Order = {
      id: `ord_${Date.now().toString().slice(-4)}`,
      listingId,
      cropTitle: listing.title,
      imageUrl: listing.imageUrl,
      orderKind,
      buyerId: buyer.id,
      buyerName: buyer.name,
      sellerId: listing.sellerId,
      sellerName: listing.sellerName,
      transporterId: listing.listingType === 'freight_slot' ? listing.sellerId : undefined,
      transporterName: listing.listingType === 'freight_slot' ? listing.sellerName : undefined,
      quantity,
      unit: listing.unit,
      unitPrice: listing.price,
      totalPrice,
      status: 'pending',
      trackingCode: `TRK-NG-${Math.floor(1000 + Math.random() * 9000)}`,
      originState: listing.locationState,
      destinationState: buyer.state || 'Lagos State',
      createdAt: new Date().toISOString(),
      estimatedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };

    setOrders((prev) => [newOrder, ...prev]);

    setListings((prev) =>
      prev.map((l) =>
        l.id === listingId
          ? { ...l, availableQuantity: Math.max(0, l.availableQuantity - quantity) }
          : l
      )
    );

    const txCategory: Transaction['category'] =
      orderKind === 'freight_booking'
        ? 'Freight Fee'
        : listing.category === 'Inputs'
        ? 'Input Purchase'
        : 'Produce Sale';

    addTransaction({
      userId: buyer.id,
      type: 'escrow_hold',
      amount: totalPrice,
      description: `Escrow hold (${orderKind.replace(/_/g, ' ')}) #${newOrder.id} - ${listing.title}`,
      category: txCategory,
      status: 'pending',
    });

    const buyerActorType: AgrowTelemetryEvent['actorType'] =
      buyer.role === 'farmer' ||
      buyer.role === 'cooperative' ||
      buyer.role === 'buyer' ||
      buyer.role === 'supplier' ||
      buyer.role === 'transporter'
        ? buyer.role
        : 'buyer';

    addAuditLog(buyer.name, buyer.role, 'CREATE_ORDER', `Created ${orderKind} #${newOrder.id} for ₦${totalPrice.toLocaleString()}`);
    emitTelemetryEvent({
      actorType: buyerActorType,
      actorName: buyer.companyName || buyer.name,
      state: newOrder.originState,
      targetAgency: 'boa',
      eventType: 'ESCROW_HOLD_CREATED',
      summary: `Escrow hold of ₦${totalPrice.toLocaleString()} initialized for ${quantity} ${listing.unit} of ${listing.title} (#${newOrder.id}).`,
      metadata: { orderId: newOrder.id, amountNaira: totalPrice, kind: orderKind },
      status: 'nominal',
    });
    emitTelemetryEvent({
      actorType: buyerActorType,
      actorName: buyer.companyName || buyer.name,
      state: newOrder.destinationState,
      targetAgency: 'ndpc',
      eventType: 'CONSENTED_DATA_QUERY',
      summary: `Accessed purpose-bound contract record for #${newOrder.id} under NDPA commercial scope.`,
      metadata: { orderId: newOrder.id, scope: orderKind },
      status: 'nominal',
    });
    emitTelemetryEvent({
      actorType: buyerActorType,
      actorName: buyer.companyName || buyer.name,
      state: newOrder.originState,
      targetAgency: 'nitda',
      eventType: 'ORDER_API_SETTLEMENT_PING',
      summary: `Validated marketplace transaction #${newOrder.id} (${quantity} ${listing.unit}) across federated trade gateway.`,
      metadata: { orderId: newOrder.id, endpoint: '/api/v2/orders/escrow', latencyMs: 54 },
      status: 'nominal',
    });
  };

  const addOrder = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      if (status === 'completed' || status === 'delivered') {
        addTransaction({
          userId: order.sellerId,
          type: 'escrow_release',
          amount: order.totalPrice,
          description: `Escrow payment released for Order #${order.id}`,
          category: 'Produce Sale',
          status: 'completed',
        });
        emitTelemetryEvent({
          actorType: 'buyer',
          actorName: order.buyerName,
          state: order.originState,
          targetAgency: 'boa',
          eventType: 'ESCROW_PAYOUT_RELEASE',
          summary: `Released ₦${order.totalPrice.toLocaleString()} escrow settlement to ${order.sellerName} for #${order.id}.`,
          metadata: { orderId: order.id, amountNaira: order.totalPrice },
          status: 'nominal',
        });
      }
      addAuditLog('System / User', 'gov_admin', 'UPDATE_ORDER', `Order #${orderId} status changed to ${status}`);
    }
  };

  const addTransaction = (txData: any) => {
    const newTx: Transaction = {
      userId: txData.userId || 'usr_farmer_1',
      category: txData.category || (txData.type === 'credit' ? 'Wallet Top-up' : 'Withdrawal'),
      ...txData,
      id: `tx_${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString(),
      reference: txData.reference || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    setTransactions((prev) => [newTx, ...prev]);
    if (txData.type === 'credit' && txData.status === 'completed') {
      setWalletBalance((prev) => prev + txData.amount);
    } else if (txData.type === 'debit' && txData.status === 'completed') {
      setWalletBalance((prev) => Math.max(0, prev - txData.amount));
    }
  };

  const withdrawFromWallet = (
    amount: number,
    _bankCode: string,
    bankName: string,
    accountNumber: string,
    accountName: string
  ): boolean => {
    if (amount <= 0 || amount > walletBalance) return false;
    addTransaction({
      userId: 'usr_farmer_1',
      type: 'debit',
      amount,
      description: `NIBSS Payout to ${bankName} (${accountNumber}) - ${accountName}`,
      category: 'Withdrawal',
      status: 'completed',
    });
    addAuditLog(accountName, 'farmer', 'WALLET_WITHDRAWAL', `Withdrew ₦${amount.toLocaleString()} to ${bankName}`);
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: accountName,
      state: 'Kaduna State',
      targetAgency: 'boa',
      eventType: 'NIBSS_WALLET_PAYOUT',
      summary: `Settled ₦${amount.toLocaleString()} NIBSS bank payout to ${bankName} (${accountNumber.slice(0, 3)}***${accountNumber.slice(-3)}).`,
      metadata: { bank: bankName, amountNaira: amount },
      status: 'nominal',
    });
    return true;
  };

  const applyForLoan = (loanData: any) => {
    const duration = loanData.durationMonths ?? loanData.tenureMonths ?? 6;
    const newLoan: LoanApplication = {
      id: `loan_${Date.now().toString().slice(-4)}`,
      applicantId: loanData.applicantId || loanData.farmerId || 'usr_farmer_1',
      applicantName: loanData.applicantName || 'Verified Farmer',
      applicantRole: loanData.applicantRole || 'farmer',
      applicantState: loanData.applicantState || 'Kaduna State',
      amount: loanData.amount,
      durationMonths: duration,
      purpose: loanData.purpose,
      collateral: loanData.collateral || 'Cooperative Harvest Guarantee',
      status: loanData.status === 'under_review' ? 'pending' : loanData.status || 'pending',
      repaymentEstimate: loanData.repaymentEstimate ?? Math.round(loanData.amount * 1.05),
      interestRate:
        typeof loanData.interestRate === 'number'
          ? `${loanData.interestRate}% Seasonal Subsidized`
          : loanData.interestRate || '5% Seasonal Subsidized',
      expectedRepaymentDate: loanData.expectedRepaymentDate || 'October 2026',
      createdAt: new Date().toISOString(),
    };
    setLoans((prev) => [newLoan, ...prev]);
    addAuditLog(
      newLoan.applicantName,
      newLoan.applicantRole,
      'APPLY_LOAN',
      `Applied for credit of ₦${newLoan.amount.toLocaleString()}`
    );
    emitTelemetryEvent({
      actorType: newLoan.applicantRole === 'cooperative' ? 'cooperative' : 'farmer',
      actorName: newLoan.applicantName,
      state: newLoan.applicantState,
      targetAgency: 'boa',
      eventType: 'CREDIT_APPLICATION_QUEUED',
      summary: `Submitted ₦${newLoan.amount.toLocaleString()} seasonal input/working-capital loan (${newLoan.purpose}).`,
      metadata: { loanId: newLoan.id, amountNaira: newLoan.amount },
      status: 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'buyer',
      actorName: 'BOA / NADF Credit Desk',
      state: newLoan.applicantState,
      targetAgency: 'ndpc',
      eventType: 'CREDIT_UNDERWRITING_LOOKUP',
      summary: `Queried consented farm tenure & harvest history for Loan #${newLoan.id} (${newLoan.applicantName}).`,
      metadata: { loanId: newLoan.id, scope: 'Credit Underwriting' },
      status: 'nominal',
    });
  };

  const updateLoanStatus = (loanId: string, status: LoanApplication['status']) => {
    setLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, status } : l))
    );
    const loan = loans.find((l) => l.id === loanId);
    if (loan) {
      addAuditLog('Credit Committee', 'institutional_admin', 'LOAN_DECISION', `Loan #${loanId} set to ${status}`);
      emitTelemetryEvent({
        actorType: loan.applicantRole === 'cooperative' ? 'cooperative' : 'farmer',
        actorName: loan.applicantName,
        state: loan.applicantState,
        targetAgency: 'boa',
        eventType: 'CREDIT_COMMITTEE_DECISION',
        summary: `Loan #${loanId} (₦${loan.amount.toLocaleString()}) transitioned to ${status.toUpperCase()} by BOA / NADF Credit Desk.`,
        metadata: { loanId, amountNaira: loan.amount, decision: status },
        status: status === 'rejected' ? 'flagged' : 'nominal',
      });
    }
  };

  const addBroadcast = (bcData: Omit<BroadcastMessage, 'id' | 'createdAt'>) => {
    const newBc: BroadcastMessage = {
      ...bcData,
      id: `bc_${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toISOString(),
    };
    setBroadcasts((prev) => [newBc, ...prev]);
    addAuditLog(bcData.senderName, 'gov_admin', 'BROADCAST_MESSAGE', `Sent broadcast: ${bcData.title}`);
  };

  const addAuditLog = (actorName: string, actorRole: UserRole, action: string, details: string) => {
    const newLog: AuditLog = {
      id: `log_${Date.now().toString().slice(-4)}`,
      actorName,
      actorRole,
      action,
      details,
      timestamp: new Date().toISOString(),
      ipAddress: '102.89.44.12',
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const updateUserStatus = (userId: string, updates: Partial<User>) => {
    setUsersList((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...updates } : u))
    );
    addAuditLog('Admin', 'super_admin', 'UPDATE_USER', `Updated user ${userId}`);
  };

  const deleteUser = (userId: string) => {
    setUsersList((prev) => prev.filter((u) => u.id !== userId));
    addAuditLog('Super Admin', 'super_admin', 'DELETE_USER', `Deleted user ${userId}`);
  };

  // Cooperative actions
  const addCoopMember = (member: Omit<CooperativeMember, 'id' | 'joinedDate'>) => {
    const newMember: CooperativeMember = {
      ...member,
      id: `mem_${Date.now().toString().slice(-4)}`,
      joinedDate: new Date().toISOString().split('T')[0],
    };
    setCoopMembers((prev) => [newMember, ...prev]);
    addAuditLog('Cooperative Secretary', 'cooperative', 'ENROLL_MEMBER', `Enrolled ${newMember.name} into ${newMember.cluster}`);
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: `${newMember.name} (${newMember.cluster})`,
      state: newMember.state || 'Ogun State',
      targetAgency: 'nimc',
      eventType: 'COOP_MEMBER_NIN_QUEUED',
      summary: `Queued cooperative member ${newMember.name} (${newMember.farmSizeHectares} Ha ${newMember.primaryCrops.join(', ')}) for NIMC NIN deduplication.`,
      metadata: { cluster: newMember.cluster, hectares: newMember.farmSizeHectares, kycStatus: newMember.kycStatus },
      status: newMember.kycStatus === 'verified' ? 'nominal' : 'flagged',
    });
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: newMember.cluster,
      state: 'Ogun State',
      targetAgency: 'ndpc',
      eventType: 'PRIVACY_NOTICE_CONSENT_LOGGED',
      summary: `Captured cluster data sharing consent for ${newMember.name} under cooperative aggregation scope.`,
      metadata: { cluster: newMember.cluster, scope: 'Cooperative Aggregation' },
      status: 'nominal',
    });
  };

  const updateCoopMember = (memberId: string, updates: Partial<CooperativeMember>) => {
    const existing = coopMembers.find((m) => m.id === memberId);
    setCoopMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, ...updates } : m)));
    if (existing && updates.kycStatus) {
      emitTelemetryEvent({
        actorType: 'cooperative',
        actorName: `${existing.name} (${existing.cluster})`,
        state: 'Ogun State',
        targetAgency: 'nimc',
        eventType: updates.kycStatus === 'verified' ? 'COOP_KYC_VERIFIED' : 'COOP_KYC_FLAGGED',
        summary: `Updated cooperative roster NIN KYC status for ${existing.name} to ${updates.kycStatus.toUpperCase()}.`,
        metadata: { memberId, cluster: existing.cluster, kycStatus: updates.kycStatus },
        status: updates.kycStatus === 'verified' ? 'nominal' : 'flagged',
      });
    }
  };

  const logWarehouseIntake = (
    intakeData: Omit<WarehouseIntake, 'id' | 'receiptNumber' | 'timestamp'>
  ): WarehouseIntake => {
    const newIntake: WarehouseIntake = {
      ...intakeData,
      id: `intk_${Date.now().toString().slice(-4)}`,
      receiptNumber: `WHR-OG-2025-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
    };
    setWarehouseIntakes((prev) => [newIntake, ...prev]);
    setCoopMembers((prev) =>
      prev.map((m) =>
        m.id === intakeData.farmerId
          ? {
              ...m,
              totalAggregatedMT: Number((m.totalAggregatedMT + intakeData.netWeightMT).toFixed(2)),
              loanBalanceNaira: Math.max(0, m.loanBalanceNaira - intakeData.harvestDeductionNaira),
            }
          : m
      )
    );
    if (intakeData.harvestDeductionNaira > 0) {
      setMemberLoans((prev) =>
        prev.map((loan) => {
          if (loan.memberId !== intakeData.farmerId || loan.status === 'fully_repaid') return loan;
          const applied = Math.min(loan.outstandingBalanceNaira, intakeData.harvestDeductionNaira);
          const remaining = loan.outstandingBalanceNaira - applied;
          return {
            ...loan,
            amountRepaidNaira: loan.amountRepaidNaira + applied,
            outstandingBalanceNaira: remaining,
            status: remaining <= 0 ? 'fully_repaid' : 'partially_repaid',
          };
        })
      );
    }
    if (intakeData.deliveryPassId) {
      const linkedPass = farmerDeliveryPasses.find((p) => p.id === intakeData.deliveryPassId);
      const settledAt = new Date().toISOString();
      setFarmerDeliveryPasses((prev) =>
        prev.map((p) =>
          p.id === intakeData.deliveryPassId
            ? {
                ...p,
                status: 'settled',
                receiptId: newIntake.receiptNumber,
                freightSettled: Boolean(intakeData.freightFeeDeductedNaira || p.estimatedFreightFeeNaira),
                milestoneTimestamps: {
                  ...(p.milestoneTimestamps || {}),
                  weighed: settledAt,
                  settled: settledAt,
                },
              }
            : p
        )
      );

      const freightAmount = intakeData.freightFeeDeductedNaira ?? linkedPass?.estimatedFreightFeeNaira ?? 0;
      if (freightAmount > 0 && linkedPass?.transporterId) {
        addTransaction({
          userId: linkedPass.transporterId,
          type: 'credit',
          amount: freightAmount,
          description: `Haulage settlement for Pass ${linkedPass.passCode} (${newIntake.receiptNumber})`,
          category: 'Freight Fee',
          status: 'completed',
        });
      }
    }

    addAuditLog(
      intakeData.intakeOfficer,
      'cooperative',
      'LOG_WAREHOUSE_INTAKE',
      `Issued ${newIntake.receiptNumber} for ${intakeData.netWeightMT} MT ${intakeData.crop} from ${intakeData.farmerName}${
        intakeData.passCode ? ` (Pass ${intakeData.passCode})` : ''
      }`
    );
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: intakeData.clusterName || intakeData.warehouseLocation,
      state: 'Ogun State',
      targetAgency: 'boa',
      eventType: 'EWR_COLLATERAL_ISSUED',
      summary: `Issued ${newIntake.receiptNumber} for ${intakeData.netWeightMT} MT ${intakeData.crop} valued at ₦${intakeData.totalValuationNaira.toLocaleString()}.`,
      metadata: { receiptNumber: newIntake.receiptNumber, netWeightMT: intakeData.netWeightMT },
      status: 'nominal',
    });
    return newIntake;
  };

  const createBulkInputCampaign = (campaignData: Omit<BulkInputCampaign, 'id'>) => {
    const newCampaign: BulkInputCampaign = {
      ...campaignData,
      id: `bulk_${Date.now().toString().slice(-4)}`,
    };
    setBulkInputCampaigns((prev) => [newCampaign, ...prev]);
    addAuditLog('Cooperative Procurement', 'cooperative', 'CREATE_BULK_POOL', `Opened bulk pool: ${newCampaign.title}`);
  };

  const joinBulkInputCampaign = (
    campaignId: string,
    memberId: string,
    units: number,
    paymentStatus: 'paid_cash' | 'financed_on_credit'
  ) => {
    const member = coopMembers.find((m) => m.id === memberId);
    if (!member || units <= 0) return;
    setBulkInputCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== campaignId) return c;
        const existingIdx = c.participatingMembers.findIndex((pm) => pm.memberId === memberId);
        const updatedMembers = [...c.participatingMembers];
        if (existingIdx >= 0) {
          updatedMembers[existingIdx] = {
            ...updatedMembers[existingIdx],
            unitsRequested: updatedMembers[existingIdx].unitsRequested + units,
            paymentStatus,
          };
        } else {
          updatedMembers.push({
            memberId,
            memberName: member.name,
            unitsRequested: units,
            paymentStatus,
            distributed: false,
          });
        }
        return {
          ...c,
          committedUnits: c.committedUnits + units,
          participatingMembers: updatedMembers,
        };
      })
    );
    const campaign = bulkInputCampaigns.find((c) => c.id === campaignId);
    addAuditLog('Cooperative Inputs', 'cooperative', 'ALLOCATE_BULK_INPUT', `Allocated ${units} units to ${member.name}`);
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: `${member.name} (${member.cluster})`,
      state: member.state || 'Ogun State',
      targetAgency: 'arcn',
      eventType: 'BULK_INPUT_ALLOCATION',
      summary: `Allocated ${units} ${campaign?.unit || 'units'} of ${campaign?.title || 'certified inputs'} to ${member.name} (${paymentStatus.replace(/_/g, ' ')}).`,
      metadata: { campaignId, units, paymentStatus },
      status: 'nominal',
    });
    if (paymentStatus === 'financed_on_credit' && campaign) {
      emitTelemetryEvent({
        actorType: 'cooperative',
        actorName: member.cluster,
        state: member.state || 'Ogun State',
        targetAgency: 'boa',
        eventType: 'INPUT_CREDIT_COMMITTED',
        summary: `Financed ${units} ${campaign.unit} of ${campaign.title} (₦${(campaign.groupDiscountPriceNaira * units).toLocaleString()}) under harvest-deduction credit.`,
        metadata: { memberName: member.name, creditNaira: campaign.groupDiscountPriceNaira * units },
        status: 'nominal',
      });
    }
  };

  const markBulkInputDistributed = (campaignId: string, memberId: string) => {
    setBulkInputCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              participatingMembers: c.participatingMembers.map((pm) =>
                pm.memberId === memberId ? { ...pm, distributed: true } : pm
              ),
            }
          : c
      )
    );
  };

  const updateContractProgress = (contractId: string, addedMT: number) => {
    const targetContract = offtakerContracts.find((c) => c.id === contractId);
    setOfftakerContracts((prev) =>
      prev.map((c) => {
        if (c.id !== contractId) return c;
        const nextFulfilled = Math.min(c.targetVolumeMT, c.fulfilledVolumeMT + addedMT);
        return {
          ...c,
          fulfilledVolumeMT: nextFulfilled,
          status: nextFulfilled >= c.targetVolumeMT ? 'fulfilled' : 'in_fulfillment',
        };
      })
    );
    if (targetContract && addedMT > 0) {
      emitTelemetryEvent({
        actorType: 'cooperative',
        actorName: targetContract.buyerCompany || targetContract.buyerName,
        state: 'Ogun State',
        targetAgency: 'boa',
        eventType: 'CONTRACT_DELIVERY_PROGRESS',
        summary: `Logged +${addedMT} MT delivery milestone for ${targetContract.crop} offtake contract (${targetContract.contractNumber}).`,
        metadata: { contractNumber: targetContract.contractNumber, addedMT, payoutNaira: Math.round(addedMT * targetContract.agreedPricePerMT) },
        status: 'nominal',
      });
    }
  };

  const recordLoanRepayment = (loanId: string, amountNaira: number) => {
    if (amountNaira <= 0) return;
    const targetLoan = memberLoans.find((l) => l.id === loanId);
    setMemberLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const applied = Math.min(l.outstandingBalanceNaira, amountNaira);
        const remaining = Math.max(0, l.outstandingBalanceNaira - applied);
        return {
          ...l,
          amountRepaidNaira: l.amountRepaidNaira + applied,
          outstandingBalanceNaira: remaining,
          status: remaining <= 0 ? 'fully_repaid' : 'partially_repaid',
        };
      })
    );
    addTransaction({
      userId: 'usr_farmer_1',
      type: 'debit',
      amount: amountNaira,
      description: `Seasonal input loan repayment (#${loanId})`,
      category: 'Loan Repayment',
      status: 'completed',
    });
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: targetLoan?.memberName || 'Cooperative Member',
      state: 'Ogun State',
      targetAgency: 'boa',
      eventType: 'CREDIT_REPAYMENT_POSTED',
      summary: `Posted ₦${amountNaira.toLocaleString()} input credit repayment on ${targetLoan?.loanType || 'loan'} (#${loanId}).`,
      metadata: { loanId, amountNaira, cluster: targetLoan?.cluster || 'Cluster' },
      status: 'nominal',
    });
  };

  // Farmer actions
  const addFarmPlot = (plotData: Omit<FarmPlot, 'id'>) => {
    const newPlot: FarmPlot = {
      ...plotData,
      id: `plot_${Date.now().toString().slice(-4)}`,
    };
    setFarmPlots((prev) => [newPlot, ...prev]);
    addAuditLog('Farmer', 'farmer', 'ADD_FARM_PLOT', `Registered plot ${newPlot.name} (${newPlot.hectares} Ha)`);
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: 'Active Portal Smallholder',
      state: 'Kaduna State',
      targetAgency: 'arcn',
      eventType: 'PLOT_AGRONOMY_REGISTERED',
      summary: `Logged new ${newPlot.hectares} Ha plot (${newPlot.crop} • ${newPlot.growthStage}) into crop surveillance ledger.`,
      metadata: { crop: newPlot.crop, hectares: newPlot.hectares },
      status: 'nominal',
    });
  };

  const updateFarmPlotStage = (plotId: string, stage: CropGrowthStage) => {
    const targetPlot = farmPlots.find((p) => p.id === plotId);
    setFarmPlots((prev) => prev.map((p) => (p.id === plotId ? { ...p, growthStage: stage } : p)));
    if (targetPlot) {
      emitTelemetryEvent({
        actorType: 'farmer',
        actorName: `Smallholder (${targetPlot.name})`,
        state: 'Kaduna State',
        targetAgency: 'arcn',
        eventType: 'CROP_GROWTH_STAGE_UPDATE',
        summary: `Plot "${targetPlot.name}" (${targetPlot.crop}, ${targetPlot.hectares} Ha) transitioned to ${stage} stage.`,
        metadata: { plotId, crop: targetPlot.crop, stage },
        status: 'nominal',
      });
      emitTelemetryEvent({
        actorType: 'farmer',
        actorName: `Smallholder (${targetPlot.name})`,
        state: 'Kaduna State',
        targetAgency: 'nimet',
        eventType: 'STAGE_CLIMATE_WINDOW_SYNC',
        summary: `Updated phenological stage (${targetPlot.crop}: ${stage}) for localized NiMet rain/heat window alerts.`,
        metadata: { crop: targetPlot.crop, stage },
        status: 'nominal',
      });
    }
  };

  const createDeliveryPass: AppContextType['createDeliveryPass'] = (passData) => {
    const now = new Date().toISOString();
    const initialStatus: DeliveryPassStatus =
      passData.status ||
      (passData.assignmentMode === 'open_pool'
        ? 'open_for_dispatch'
        : passData.assignmentMode === 'self_haul'
        ? 'scheduled'
        : 'assigned');

    const newPass: FarmerDeliveryPass = {
      ...passData,
      id: `pass_${Date.now().toString().slice(-5)}`,
      passCode: `DP-${Math.floor(10000 + Math.random() * 89999)}`,
      handoverPin: Math.floor(1000 + Math.random() * 9000).toString(),
      handoverVerified: passData.assignmentMode === 'self_haul',
      freightSettled: false,
      status: initialStatus,
      milestoneTimestamps: {
        [initialStatus]: now,
      },
      createdAt: now,
    };
    setFarmerDeliveryPasses((prev) => [newPass, ...prev]);
    addAuditLog(
      passData.farmerName,
      'farmer',
      'CREATE_DELIVERY_PASS',
      `Generated pass ${newPass.passCode} (${newPass.assignmentMode || 'verified_fleet'}) for ${passData.estimatedWeightMT} MT ${passData.crop} from ${
        passData.originFarmName || 'Registered Farm'
      }`
    );
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: passData.farmerName,
      state: passData.originState || 'Kaduna',
      targetAgency: 'nihsa',
      eventType: 'HAULAGE_CORRIDOR_REGISTERED',
      summary: `Dispatched ${passData.estimatedWeightMT} MT ${passData.crop} corridor (${newPass.passCode}) from ${passData.originLga || passData.originState} toward ${passData.warehouseLocation}.`,
      metadata: { passCode: newPass.passCode, tonnageMT: passData.estimatedWeightMT },
      status: 'nominal',
    });
    return newPass;
  };

  const claimDeliveryPass: AppContextType['claimDeliveryPass'] = (passId, transporter) => {
    const targetPass = farmerDeliveryPasses.find((p) => p.id === passId);
    if (!targetPass) {
      return { ok: false, error: 'Delivery pass could not be located.' };
    }
    if (targetPass.status !== 'open_for_dispatch') {
      return { ok: false, error: 'This haulage job has already been claimed.' };
    }
    if (transporter.maxCapacityMT < targetPass.estimatedWeightMT) {
      return {
        ok: false,
        error: `Vehicle capacity (${transporter.maxCapacityMT} MT) is below estimated load (${targetPass.estimatedWeightMT} MT).`,
      };
    }

    const now = new Date().toISOString();
    setFarmerDeliveryPasses((prev) =>
      prev.map((p) =>
        p.id === passId
          ? {
              ...p,
              transporterId: transporter.id,
              transporterName: transporter.companyName,
              transporterPhone: transporter.phone,
              vehicleType: transporter.vehicleType,
              vehicleCapacityMT: transporter.maxCapacityMT,
              vehiclePlateNumber: transporter.licensePlate,
              status: 'assigned',
              milestoneTimestamps: {
                ...(p.milestoneTimestamps || {}),
                assigned: now,
              },
            }
          : p
      )
    );

    addAuditLog(
      transporter.companyName,
      'transporter',
      'CLAIM_DELIVERY_PASS',
      `Claimed farm pickup ${targetPass.passCode} (${targetPass.estimatedWeightMT} MT ${targetPass.crop}) with plate ${transporter.licensePlate}`
    );
    emitTelemetryEvent({
      actorType: 'transporter',
      actorName: transporter.companyName,
      state: targetPass.originState || 'Kaduna',
      targetAgency: 'nihsa',
      eventType: 'TRANSPORTER_CORRIDOR_CLAIMED',
      summary: `Fleet vehicle ${transporter.licensePlate} claimed pickup ${targetPass.passCode}; hydrological flood corridor screen cleared.`,
      metadata: { passCode: targetPass.passCode, plate: transporter.licensePlate },
      status: 'nominal',
    });
    return { ok: true };
  };

  const advanceDeliveryPassStage: AppContextType['advanceDeliveryPassStage'] = (
    passId,
    nextStatus,
    pinAttempt
  ) => {
    const targetPass = farmerDeliveryPasses.find((p) => p.id === passId);
    if (!targetPass) {
      return { ok: false, error: 'Delivery pass not found.' };
    }

    if (
      nextStatus === 'picked_up' &&
      targetPass.assignmentMode !== 'self_haul' &&
      targetPass.handoverPin
    ) {
      if (!pinAttempt || pinAttempt.trim() !== targetPass.handoverPin) {
        return {
          ok: false,
          error: 'Handover PIN does not match the farmer’s 4-digit gate code.',
        };
      }
    }

    const now = new Date().toISOString();
    setFarmerDeliveryPasses((prev) =>
      prev.map((p) =>
        p.id === passId
          ? {
              ...p,
              status: nextStatus,
              handoverVerified:
                nextStatus === 'picked_up' || nextStatus === 'arrived_at_gate'
                  ? true
                  : p.handoverVerified,
              milestoneTimestamps: {
                ...(p.milestoneTimestamps || {}),
                [nextStatus]: now,
              },
            }
          : p
      )
    );

    addAuditLog(
      targetPass.transporterName || targetPass.farmerName,
      targetPass.assignmentMode === 'self_haul' ? 'farmer' : 'transporter',
      'DELIVERY_PASS_MILESTONE',
      `Pass ${targetPass.passCode} updated to ${nextStatus.replace(/_/g, ' ')}`
    );
    emitTelemetryEvent({
      actorType: targetPass.assignmentMode === 'self_haul' ? 'farmer' : 'transporter',
      actorName: targetPass.transporterName || targetPass.farmerName,
      state: targetPass.originState || 'Kaduna',
      targetAgency: 'nihsa',
      eventType: 'HAULAGE_MILESTONE_TELEMETRY',
      summary: `Pass ${targetPass.passCode} transitioned to ${nextStatus.replace(/_/g, ' ')} on corridor to ${targetPass.warehouseLocation}.`,
      metadata: { passCode: targetPass.passCode, stage: nextStatus },
      status: 'nominal',
    });
    if (targetPass.requiresColdChain) {
      emitTelemetryEvent({
        actorType: 'transporter',
        actorName: targetPass.transporterName || targetPass.farmerName,
        state: targetPass.originState || 'Kano',
        targetAgency: 'nimet',
        eventType: 'REEFER_THERMAL_TRANSIT',
        summary: `Refrigerated pass ${targetPass.passCode} (${targetPass.cargoTempC ?? 10}°C) updated to ${nextStatus.replace(/_/g, ' ')} along transit corridor.`,
        metadata: { passCode: targetPass.passCode, targetTemp: targetPass.targetTempRange || '8–12°C' },
        status: 'nominal',
      });
    }
    return { ok: true };
  };

  const orderBulkInputForFarmer = (campaignId: string, units: number, paymentOption: 'cash' | 'credit') => {
    const campaign = bulkInputCampaigns.find((c) => c.id === campaignId);
    const defaultMember = coopMembers[0];
    if (!campaign || !defaultMember || units <= 0) return;

    const paymentStatus = paymentOption === 'cash' ? 'paid_cash' : 'financed_on_credit';
    joinBulkInputCampaign(campaignId, defaultMember.id, units, paymentStatus);

    const totalCost = campaign.groupDiscountPriceNaira * units;
    if (paymentOption === 'cash') {
      addTransaction({
        userId: 'usr_farmer_1',
        type: 'debit',
        amount: totalCost,
        description: `Bulk input purchase: ${units} ${campaign.unit} (${campaign.title})`,
        category: 'Input Purchase',
        status: 'completed',
      });
    } else {
      const newLoan: MemberLoanRecord = {
        id: `ln_${Date.now().toString().slice(-4)}`,
        memberId: defaultMember.id,
        memberName: defaultMember.name,
        cluster: defaultMember.cluster,
        cropSeason: 'Current Season',
        loanType: 'Input Package (Fertilizer + Seeds)',
        amountGrantedNaira: totalCost,
        amountRepaidNaira: 0,
        outstandingBalanceNaira: totalCost,
        interestRatePercent: 5.0,
        disbursedDate: new Date().toISOString().split('T')[0],
        dueDate: '2026-10-31',
        status: 'active',
        harvestDeductionTonsCommitted: Number((totalCost / 480000).toFixed(1)),
      };
      setMemberLoans((prev) => [newLoan, ...prev]);
    }
  };

  // Farmer & Farm Registry actions
  const updateFarmerVerification = (
    farmerId: string,
    status: VerificationStatus,
    note?: string,
    verifierName = 'Federal & State ADP Registry Desk'
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const nextVerifiedDate = status === 'Unverified' ? null : today;
    const targetFarmer = registryFarmers.find((f) => f.id === farmerId);

    setRegistryFarmers((prev) =>
      prev.map((farmer) => {
        if (farmer.id !== farmerId) return farmer;
        return {
          ...farmer,
          verificationStatus: status,
          lastVerifiedDate: nextVerifiedDate,
          verifierName,
          verificationNote: note !== undefined ? note : farmer.verificationNote,
          farms: farmer.farms.map((farm) => ({
            ...farm,
            verificationStatus: status,
            lastVerifiedDate: nextVerifiedDate,
          })),
        };
      })
    );

    if (targetFarmer?.linkedCoopMemberId) {
      const mappedKyc: CooperativeMember['kycStatus'] =
        status === 'Verified' ? 'verified' : status === 'Provisional' ? 'pending' : 'unverified';
      setCoopMembers((prev) =>
        prev.map((m) =>
          m.id === targetFarmer.linkedCoopMemberId
            ? {
                ...m,
                kycStatus: mappedKyc,
                registryStatus: status,
                lastVerifiedDate: nextVerifiedDate,
              }
            : m
        )
      );
    }

    addAuditLog(
      verifierName,
      'gov_admin',
      'FARMER_VERIFICATION_UPDATED',
      `Set ${targetFarmer?.fullName || farmerId} (${targetFarmer?.farmerCode || farmerId}) to ${status}${note ? ` — ${note}` : ''}`
    );
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: targetFarmer?.fullName || farmerId,
      state: targetFarmer?.state || 'Kaduna',
      targetAgency: 'nimc',
      eventType: status === 'Verified' ? 'NIN_VERIFY_SUCCESS' : 'NIN_TRIAGE_UPDATED',
      summary: `${targetFarmer?.fullName || farmerId} identity status updated to ${status} by ${verifierName}.`,
      metadata: { farmerCode: targetFarmer?.farmerCode || farmerId, status },
      status: status === 'Unverified' ? 'flagged' : 'nominal',
    });
  };

  const registerFarmerWithFarm: AppContextType['registerFarmerWithFarm'] = (payload) => {
    const today = new Date().toISOString().split('T')[0];
    const suffix = Date.now().toString().slice(-4);
    const statePrefix = payload.state.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const lgaPrefix = payload.lga.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'LGA';
    const farmerId = `frm_${Date.now()}`;
    const farmId = `farm_${Date.now()}`;
    const lastVerifiedDate = payload.verificationStatus === 'Unverified' ? null : today;

    const plots: Plot[] | undefined = payload.initialPlot
      ? [
          {
            id: `rplot_${Date.now()}`,
            plotCode: `PLT-${statePrefix}-${suffix}A`,
            farmId,
            name: payload.initialPlot.name,
            crop: payload.initialPlot.crop,
            variety: payload.initialPlot.variety,
            areaHectares: payload.initialPlot.areaHectares,
            growthStage: payload.initialPlot.growthStage,
            plantingDate: payload.initialPlot.plantingDate,
          },
        ]
      : undefined;

    const initialFarm: Farm = {
      id: farmId,
      farmCode: `FRM-${statePrefix}-${lgaPrefix}-${suffix}`,
      farmerId,
      name: payload.farmName,
      state: payload.state,
      lga: payload.lga,
      community: payload.community,
      sizeHectares: payload.farmSizeHectares,
      primaryCrops: payload.primaryCrops,
      tenureType: payload.tenureType,
      irrigationType: payload.irrigationType,
      soilProfile: payload.soilProfile || 'Loamy Sand',
      coordinatesLabel: payload.coordinatesLabel,
      verificationStatus: payload.verificationStatus,
      lastVerifiedDate,
      plots,
    };

    const newFarmer: Farmer = {
      id: farmerId,
      farmerCode: `FMAFS-${statePrefix}-${suffix}`,
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      nin: payload.nin.trim(),
      gender: payload.gender,
      state: payload.state,
      lga: payload.lga,
      community: payload.community.trim(),
      cooperativeName: payload.cooperativeName?.trim() || undefined,
      primaryCrops: payload.primaryCrops,
      totalFarmSizeHectares: payload.farmSizeHectares,
      verificationStatus: payload.verificationStatus,
      lastVerifiedDate,
      registeredDate: today,
      verifierName: payload.verificationStatus === 'Unverified' ? undefined : 'Federal & State ADP Registry Desk',
      verificationNote:
        payload.verificationStatus === 'Unverified'
          ? 'Newly captured in portal; awaiting field boundary verification.'
          : 'Registered and initial parcel verified via portal enrollment.',
      farms: [initialFarm],
    };

    setRegistryFarmers((prev) => [newFarmer, ...prev]);
    addAuditLog(
      'Registry Enrollment Officer',
      'gov_admin',
      'REGISTER_FARMER_FARM',
      `Registered ${newFarmer.fullName} (${newFarmer.farmerCode}) with ${initialFarm.sizeHectares} Ha in ${newFarmer.lga}, ${newFarmer.state}`
    );
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: newFarmer.fullName,
      state: newFarmer.state,
      targetAgency: 'nimc',
      eventType: 'NIN_ENROLMENT_SUBMITTED',
      summary: `Registered ${newFarmer.fullName} (${newFarmer.farmerCode}) with ${initialFarm.sizeHectares} Ha in ${newFarmer.lga}; status: ${newFarmer.verificationStatus}.`,
      metadata: { farmerCode: newFarmer.farmerCode, ninMasked: `${newFarmer.nin.slice(0, 4)}***${newFarmer.nin.slice(-4)}` },
      status: newFarmer.verificationStatus === 'Unverified' ? 'flagged' : 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: newFarmer.fullName,
      state: newFarmer.state,
      targetAgency: 'ndpc',
      eventType: 'PRIVACY_NOTICE_CONSENT_LOGGED',
      summary: `Captured NDPA Section 24 enrollment consent notice for ${newFarmer.farmerCode} (${newFarmer.state}).`,
      metadata: { farmerCode: newFarmer.farmerCode, scope: 'Registry & Extension' },
      status: 'nominal',
    });
    return newFarmer;
  };

  const enrollParticipantFromRegistration: AppContextType['enrollParticipantFromRegistration'] = (
    payload
  ) => {
    const nowIso = new Date().toISOString();
    const today = nowIso.split('T')[0];
    const ts = Date.now();
    const suffix = ts.toString().slice(-4);
    const stateClean = payload.state.replace(/ State$/i, '').trim() || 'Kaduna';
    const stateLabel = stateClean === 'FCT Abuja' ? 'FCT Abuja' : `${stateClean} State`;
    const statePrefix = stateClean.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const lgaPrefix = payload.lga.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'LGA';
    const consentToken = `NDPA-S24-${statePrefix}-${suffix}`;
    const maskedNin = `${payload.nin.slice(0, 3)}****${payload.nin.slice(-4)}`;

    const displayName =
      payload.role === 'farmer'
        ? payload.fullName.trim()
        : payload.organizationName?.trim() || payload.fullName.trim();

    const slug = displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 24) || `member.${suffix}`;

    const newUser: User = {
      id: `usr_reg_${payload.role}_${ts}`,
      name: displayName,
      email: payload.email?.trim() || `${slug}@agrow.ng`,
      phone: payload.phone.trim(),
      role: payload.role,
      state: stateLabel,
      lga: payload.lga,
      address:
        payload.communityOrAddress?.trim() ||
        `${payload.lga}, ${stateClean}`,
      verificationStatus: payload.ninOtpVerified ? 'verified' : 'pending',
      companyName:
        payload.role === 'farmer'
          ? undefined
          : payload.organizationName?.trim() || displayName,
      cacNumber: payload.accreditationNumber?.trim() || undefined,
      accreditationNumber: payload.accreditationNumber?.trim() || undefined,
      nin: payload.nin.trim(),
      gender: payload.gender,
      ndpaConsentToken: consentToken,
      ndpaConsentGrantedAt: nowIso,
      ninVerifiedViaOtp: payload.ninOtpVerified,
      gpsCoordinatesLabel: payload.gpsCoordinatesLabel,
      onboardingTier: payload.ninOtpVerified ? 'verified' : 'provisional',
      createdAt: nowIso,
      cropTypes: payload.cropTypes,
      farmSizeHectares: payload.farmSizeHectares,
      memberCount: payload.memberCount,
      vehicleType: payload.vehicleType,
      licensePlate: payload.licensePlate,
      businessType: payload.businessType,
    };

    setUsersList((prev) => [newUser, ...prev]);

    let createdFarmer: Farmer | undefined;
    if (payload.role === 'farmer') {
      const farmerId = `frm_reg_${ts}`;
      const farmId = `farm_reg_${ts}`;
      const sizeHa = Math.max(0.5, Number(payload.farmSizeHectares || 2.0));
      const crops = payload.cropTypes && payload.cropTypes.length > 0 ? payload.cropTypes : ['White Maize'];
      const verificationStatus: VerificationStatus = payload.ninOtpVerified ? 'Verified' : 'Provisional';
      const farmName =
        payload.farmName?.trim() || `${payload.fullName.trim().split(' ')[0]}'s ${payload.lga} Farm`;

      const initialFarm: Farm = {
        id: farmId,
        farmCode: `FRM-${statePrefix}-${lgaPrefix}-${suffix}`,
        farmerId,
        name: farmName,
        state: stateClean,
        lga: payload.lga,
        community: payload.communityOrAddress?.trim() || payload.lga,
        sizeHectares: sizeHa,
        primaryCrops: crops,
        tenureType: payload.tenureType || 'Customary Freehold',
        irrigationType: payload.irrigationType || 'Rain-fed',
        soilProfile: 'Loamy Sand',
        coordinatesLabel: payload.gpsCoordinatesLabel,
        gpsLat: payload.gpsLat,
        gpsLng: payload.gpsLng,
        gpsAccuracyMeters: payload.gpsAccuracyMeters,
        gpsCapturedAt: payload.gpsCapturedAt,
        gpsSource: typeof payload.gpsLat === 'number' ? 'device_gps' : undefined,
        verificationStatus,
        lastVerifiedDate: payload.ninOtpVerified ? today : null,
        plots: [
          {
            id: `rplot_reg_${ts}`,
            plotCode: `PLT-${statePrefix}-${suffix}A`,
            farmId,
            name: `${crops[0]} Primary Parcel`,
            crop: crops[0],
            variety: 'Certified Seed',
            areaHectares: sizeHa,
            growthStage: 'Vegetative',
            plantingDate: today,
          },
        ],
      };

      createdFarmer = {
        id: farmerId,
        farmerCode: `FMAFS-${statePrefix}-${suffix}`,
        fullName: payload.fullName.trim(),
        phone: payload.phone.trim(),
        nin: payload.nin.trim(),
        gender: payload.gender || 'Male',
        state: stateClean,
        lga: payload.lga,
        community: payload.communityOrAddress?.trim() || payload.lga,
        primaryCrops: crops,
        totalFarmSizeHectares: sizeHa,
        verificationStatus,
        lastVerifiedDate: payload.ninOtpVerified ? today : null,
        registeredDate: today,
        verifierName: payload.ninOtpVerified
          ? 'NIMC NIDAP SMS-OTP Self-Service'
          : undefined,
        verificationNote: payload.ninOtpVerified
          ? 'Compulsory 11-digit NIN confirmed via mobile SMS OTP during participant onboarding.'
          : 'Compulsory 11-digit NIN captured; SMS OTP confirmation queued as Provisional.',
        farms: [initialFarm],
      };

      setRegistryFarmers((prev) => [createdFarmer!, ...prev]);
      setActiveDemoFarmerId(createdFarmer.id);

      const initialDashboardPlot: FarmPlot = {
        id: `plot_reg_${ts}`,
        farmerId: createdFarmer.id,
        name: initialFarm.name,
        locationLGA: payload.lga,
        state: stateClean,
        hectares: sizeHa,
        crop: crops[0],
        variety: 'Certified AGROW Seed',
        plantingDate: today,
        expectedHarvestDate: new Date(Date.now() + 95 * 86400000).toISOString().split('T')[0],
        growthStage: 'Vegetative',
        healthStatus: 'Good',
        soilType: 'Loamy Sand',
        expectedYieldMT: Number((sizeHa * 3.8).toFixed(1)),
        expectedYieldBags: Math.round(sizeHa * 38),
        notes: 'Created during AGROW participant registration.',
        farmId: initialFarm.id,
        plotCode: `PLT-${statePrefix}-${suffix}A`,
        verificationStatus,
      };
      setFarmPlots((prev) => [initialDashboardPlot, ...prev]);

      if (typeof payload.gpsLat === 'number' && typeof payload.gpsLng === 'number') {
        emitTelemetryEvent({
          actorType: 'farmer',
          actorName: createdFarmer.fullName,
          state: stateClean,
          targetAgency: 'nasrda',
          eventType: 'FARM_POLYGON_SUBMITTED',
          summary: `Captured mobile GPS (${payload.gpsCoordinatesLabel || `${payload.gpsLat.toFixed(5)}, ${payload.gpsLng.toFixed(5)}`}) during farmer self-registration in ${payload.lga}, ${stateClean}.`,
          metadata: {
            farmCode: initialFarm.farmCode,
            farmName: initialFarm.name,
            hectares: sizeHa,
            lat: Number(payload.gpsLat.toFixed(6)),
            lng: Number(payload.gpsLng.toFixed(6)),
            ...(payload.gpsCoordinatesLabel ? { coordinates: payload.gpsCoordinatesLabel } : {}),
            ...(typeof payload.gpsAccuracyMeters === 'number'
              ? { accuracyMeters: Math.round(payload.gpsAccuracyMeters) }
              : {}),
            source: 'device_gps',
          },
          status: 'nominal',
        });
      } else {
        emitTelemetryEvent({
          actorType: 'farmer',
          actorName: createdFarmer.fullName,
          state: stateClean,
          targetAgency: 'arcn',
          eventType: 'SMALLHOLDER_CROP_PROFILE',
          summary: `Registered ${sizeHa} Ha smallholder profile (${crops.join(', ')}) in ${payload.lga}, ${stateClean}.`,
          metadata: { farmerCode: createdFarmer.farmerCode, crops: crops.join(', '), hectares: sizeHa },
          status: 'nominal',
        });
      }
    } else if (payload.role === 'cooperative') {
      const coopName = payload.organizationName?.trim() || `${payload.lga} Growers Cooperative`;
      const newMember: CooperativeMember = {
        id: `mem_reg_${ts}`,
        name: payload.fullName.trim(),
        phone: payload.phone.trim(),
        cluster: coopName,
        lga: payload.lga,
        state: stateClean,
        farmSizeHectares: Number(payload.farmSizeHectares || 12),
        primaryCrops: payload.cropTypes && payload.cropTypes.length > 0 ? payload.cropTypes : ['White Maize'],
        nin: payload.nin.trim(),
        kycStatus: payload.ninOtpVerified ? 'verified' : 'pending',
        totalAggregatedMT: 0,
        loanBalanceNaira: 0,
        creditLimitNaira: 1500000,
        joinedDate: today,
      };
      setCoopMembers((prev) => [newMember, ...prev]);
      emitTelemetryEvent({
        actorType: 'cooperative',
        actorName: coopName,
        state: stateClean,
        targetAgency: 'boa',
        eventType: 'COOP_CLUSTER_REGISTERED',
        summary: `Enrolled cooperative "${coopName}" (${payload.memberCount || 25} members, Chair: ${payload.fullName.trim()}) for eWR & credit eligibility.`,
        metadata: {
          memberCount: payload.memberCount || 25,
          ...(payload.accreditationNumber ? { cacNumber: payload.accreditationNumber } : {}),
        },
        status: 'nominal',
      });
    } else if (payload.role === 'buyer') {
      emitTelemetryEvent({
        actorType: 'buyer',
        actorName: displayName,
        state: stateClean,
        targetAgency: 'nitda',
        eventType: 'BUYER_OPENAPI_ONBOARDED',
        summary: `Onboarded off-taker "${displayName}" (${payload.businessType || 'Commercial Off-Taker'}) onto federated trade gateway.`,
        metadata: {
          contactPerson: payload.fullName.trim(),
          ...(payload.accreditationNumber ? { cacNumber: payload.accreditationNumber } : {}),
        },
        status: 'nominal',
      });
    } else if (payload.role === 'supplier') {
      emitTelemetryEvent({
        actorType: 'supplier',
        actorName: displayName,
        state: stateClean,
        targetAgency: 'arcn',
        eventType: 'AGRODEALER_CATALOG_REGISTERED',
        summary: `Registered agro-input dealer "${displayName}" (${payload.cropTypes?.join(', ') || 'Certified Seeds & Fertilizer'}) in ${payload.lga}, ${stateClean}.`,
        metadata: {
          ...(payload.accreditationNumber ? { accreditation: payload.accreditationNumber } : {}),
        },
        status: 'nominal',
      });
    } else if (payload.role === 'transporter') {
      emitTelemetryEvent({
        actorType: 'transporter',
        actorName: displayName,
        state: stateClean,
        targetAgency: 'nihsa',
        eventType: 'CORRIDOR_FLEET_REGISTERED',
        summary: `Enrolled logistics operator "${displayName}" (${payload.vehicleType || 'Agricultural Haulage'}${payload.licensePlate ? ` · ${payload.licensePlate}` : ''}) on ${payload.corridor || stateClean} corridor.`,
        metadata: {
          vehicleType: payload.vehicleType || 'Truck',
          isRefrigerated: Boolean(payload.isRefrigerated),
        },
        status: 'nominal',
      });
      if (payload.isRefrigerated) {
        emitTelemetryEvent({
          actorType: 'transporter',
          actorName: displayName,
          state: stateClean,
          targetAgency: 'nimet',
          eventType: 'REEFER_FLEET_READY',
          summary: `Registered cold-chain reefer fleet "${displayName}" for thermal agro-transit telemetry.`,
          metadata: { licensePlate: payload.licensePlate || 'Pending Plate' },
          status: 'nominal',
        });
      }
    }

    addAuditLog(
      displayName,
      payload.role,
      'PARTICIPANT_SELF_REGISTERED',
      `Registered ${payload.role} account for ${displayName} (${payload.lga}, ${stateClean}) with compulsory NIN ${maskedNin} & consent ${consentToken}`
    );

    emitTelemetryEvent({
      actorType: payload.role,
      actorName: displayName,
      state: stateClean,
      targetAgency: 'nimc',
      eventType: payload.ninOtpVerified ? 'NIN_OTP_VERIFIED' : 'NIN_ENROLMENT_SUBMITTED',
      summary: `${
        payload.ninOtpVerified ? 'Verified compulsory NIN & mobile SMS OTP' : 'Captured compulsory NIN (Provisional SMS pending)'
      } for ${payload.role.toUpperCase()} "${displayName}" (${maskedNin}).`,
      metadata: {
        ninMasked: maskedNin,
        otpConfirmed: payload.ninOtpVerified,
        role: payload.role,
      },
      status: payload.ninOtpVerified ? 'nominal' : 'flagged',
    });

    emitTelemetryEvent({
      actorType: payload.role,
      actorName: displayName,
      state: stateClean,
      targetAgency: 'ndpc',
      eventType: 'PRIVACY_NOTICE_CONSENT_LOGGED',
      summary: `Logged NDPA Section 24 informed consent (${consentToken}) for ${displayName} (${payload.role}).`,
      metadata: {
        consentToken,
        ndpaSection: 'Section 24',
        scope: 'Identity, Extension & Market Escrow',
      },
      status: 'nominal',
    });

    return { user: newUser, farmer: createdFarmer };
  };

  const addFarmToFarmer: AppContextType['addFarmToFarmer'] = (farmerId, farmPayload) => {
    const today = new Date().toISOString().split('T')[0];
    const suffix = Date.now().toString().slice(-4);
    const statePrefix = farmPayload.state.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const lgaPrefix = farmPayload.lga.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'LGA';
    const targetFarmer = registryFarmers.find((f) => f.id === farmerId);
    if (!targetFarmer) return undefined;

    const newFarm: Farm = {
      id: `farm_${Date.now()}`,
      farmCode: `FRM-${statePrefix}-${lgaPrefix}-${suffix}`,
      farmerId,
      name: farmPayload.name.trim(),
      state: farmPayload.state,
      lga: farmPayload.lga,
      community: farmPayload.community.trim(),
      sizeHectares: Number(farmPayload.sizeHectares.toFixed(2)),
      primaryCrops: farmPayload.primaryCrops,
      tenureType: farmPayload.tenureType,
      irrigationType: farmPayload.irrigationType,
      soilProfile: farmPayload.soilProfile || 'Sandy Loam',
      coordinatesLabel: farmPayload.coordinatesLabel?.trim() || undefined,
      gpsLat: farmPayload.gpsLat,
      gpsLng: farmPayload.gpsLng,
      gpsAccuracyMeters: farmPayload.gpsAccuracyMeters,
      gpsCapturedAt: farmPayload.gpsCapturedAt,
      gpsSource: farmPayload.gpsSource,
      verificationStatus: 'Provisional',
      lastVerifiedDate: farmPayload.submittedByFarmer ? null : today,
    };

    setRegistryFarmers((prev) =>
      prev.map((farmer) => {
        if (farmer.id !== farmerId) return farmer;
        const mergedCrops = Array.from(new Set([...farmer.primaryCrops, ...farmPayload.primaryCrops]));
        const nextTotalHa = Number((farmer.totalFarmSizeHectares + farmPayload.sizeHectares).toFixed(2));
        return {
          ...farmer,
          primaryCrops: mergedCrops,
          totalFarmSizeHectares: nextTotalHa,
          farms: [...farmer.farms, newFarm],
        };
      })
    );

    if (targetFarmer.linkedCoopMemberId) {
      setCoopMembers((prev) =>
        prev.map((m) =>
          m.id === targetFarmer.linkedCoopMemberId
            ? { ...m, farmsCount: (m.farmsCount || 1) + 1 }
            : m
        )
      );
    }

    addAuditLog(
      farmPayload.submittedByFarmer ? targetFarmer.fullName : 'Registry Enrollment Officer',
      farmPayload.submittedByFarmer ? 'farmer' : 'gov_admin',
      'ADD_FARM_HOLDING',
      `Added farm "${newFarm.name}" (${newFarm.sizeHectares} Ha in ${newFarm.lga}, ${newFarm.state}${
        newFarm.coordinatesLabel ? ` · GPS ${newFarm.coordinatesLabel}` : ''
      }) pending verification.`
    );
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: targetFarmer.fullName,
      state: newFarm.state,
      targetAgency: 'nasrda',
      eventType: 'FARM_POLYGON_SUBMITTED',
      summary: `Submitted ${newFarm.sizeHectares} Ha parcel (${newFarm.farmCode}) in ${newFarm.lga}, ${newFarm.state}${
        newFarm.coordinatesLabel ? ` at ${newFarm.coordinatesLabel}` : ''
      } for NASRDA boundary verification.`,
      metadata: {
        farmCode: newFarm.farmCode,
        farmName: newFarm.name,
        hectares: newFarm.sizeHectares,
        ...(newFarm.coordinatesLabel ? { coordinates: newFarm.coordinatesLabel } : {}),
        ...(typeof newFarm.gpsLat === 'number' && typeof newFarm.gpsLng === 'number'
          ? { lat: Number(newFarm.gpsLat.toFixed(6)), lng: Number(newFarm.gpsLng.toFixed(6)) }
          : {}),
        ...(typeof newFarm.gpsAccuracyMeters === 'number'
          ? { accuracyMeters: Math.round(newFarm.gpsAccuracyMeters) }
          : {}),
      },
      status: 'nominal',
    });
    return newFarm;
  };

  const updateFarmCoordinates: AppContextType['updateFarmCoordinates'] = (
    farmerId,
    farmId,
    coordinatesLabel,
    gpsMeta
  ) => {
    const cleanCoords = coordinatesLabel.trim();
    if (!cleanCoords) return;
    const targetFarmer = registryFarmers.find((f) => f.id === farmerId);
    const targetFarm = targetFarmer?.farms.find((fm) => fm.id === farmId);
    const capturedTimestamp = gpsMeta?.capturedAt || new Date().toISOString();

    setRegistryFarmers((prev) =>
      prev.map((farmer) => {
        if (farmer.id !== farmerId) return farmer;
        return {
          ...farmer,
          farms: farmer.farms.map((farm) =>
            farm.id === farmId
              ? {
                  ...farm,
                  coordinatesLabel: cleanCoords,
                  ...(typeof gpsMeta?.lat === 'number' ? { gpsLat: gpsMeta.lat } : {}),
                  ...(typeof gpsMeta?.lng === 'number' ? { gpsLng: gpsMeta.lng } : {}),
                  ...(typeof gpsMeta?.accuracyMeters === 'number'
                    ? { gpsAccuracyMeters: gpsMeta.accuracyMeters }
                    : {}),
                  gpsCapturedAt: capturedTimestamp,
                  gpsSource: gpsMeta?.source || farm.gpsSource || 'manual_entry',
                }
              : farm
          ),
        };
      })
    );

    if (targetFarmer && targetFarm) {
      addAuditLog(
        targetFarmer.fullName,
        'farmer',
        'UPDATE_FARM_COORDINATES',
        `Submitted geo-coordinates (${cleanCoords}) for ${targetFarm.name} (${targetFarm.farmCode}) for NASRDA review.`
      );
      emitTelemetryEvent({
        actorType: 'farmer',
        actorName: targetFarmer.fullName,
        state: targetFarm.state,
        targetAgency: 'nasrda',
        eventType: 'GPS_COORDINATES_UPDATED',
        summary: `Updated parcel centroid (${cleanCoords}) for ${targetFarm.farmCode} (${targetFarm.sizeHectares} Ha).`,
        metadata: {
          farmCode: targetFarm.farmCode,
          farmName: targetFarm.name,
          coordinates: cleanCoords,
          ...(typeof gpsMeta?.lat === 'number' && typeof gpsMeta?.lng === 'number'
            ? { lat: Number(gpsMeta.lat.toFixed(6)), lng: Number(gpsMeta.lng.toFixed(6)) }
            : {}),
          ...(typeof gpsMeta?.accuracyMeters === 'number'
            ? { accuracyMeters: Math.round(gpsMeta.accuracyMeters) }
            : {}),
          source: gpsMeta?.source || 'manual_entry',
        },
        status: 'nominal',
      });
    }
  };

  const emitLiveFarmGpsCapture: AppContextType['emitLiveFarmGpsCapture'] = (payload) => {
    const capturedAt = payload.capturedAt || new Date().toISOString();
    const latFixed = Number(payload.lat.toFixed(6));
    const lngFixed = Number(payload.lng.toFixed(6));
    const accuracyRounded =
      typeof payload.accuracyMeters === 'number' ? Math.round(payload.accuracyMeters) : undefined;

    addAuditLog(
      payload.farmerName,
      'farmer',
      'LIVE_GPS_CAPTURED',
      `Captured real-time device GPS (${latFixed}, ${lngFixed}${
        accuracyRounded ? ` · ±${accuracyRounded}m` : ''
      }) for ${payload.farmName} (${payload.lga ? `${payload.lga}, ` : ''}${payload.state}) and transmitted to NASRDA.`
    );

    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: payload.farmerName,
      state: payload.state,
      targetAgency: 'nasrda',
      eventType: 'LIVE_GPS_COORDINATE_CAPTURED',
      summary: `Live device GPS fix (${payload.coordinatesLabel}${
        accuracyRounded ? ` · ±${accuracyRounded}m` : ''
      }) transmitted for ${payload.farmName}${payload.lga ? ` in ${payload.lga}` : ''}.`,
      metadata: {
        farmName: payload.farmName,
        ...(payload.farmCode ? { farmCode: payload.farmCode } : {}),
        ...(payload.farmId ? { farmId: payload.farmId } : {}),
        ...(payload.lga ? { lga: payload.lga } : {}),
        lat: latFixed,
        lng: lngFixed,
        coordinates: payload.coordinatesLabel,
        ...(accuracyRounded !== undefined ? { accuracyMeters: accuracyRounded } : {}),
        capturedAt,
        source: 'device_gps',
      },
      status: 'nominal',
    });
  };

  const updateSingleFarmVerification: AppContextType['updateSingleFarmVerification'] = (
    farmerId,
    farmId,
    status,
    verifierName = 'Federal & State ADP Regulator'
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const nextDate = status === 'Unverified' ? null : today;
    const targetFarmer = registryFarmers.find((f) => f.id === farmerId);
    const targetFarm = targetFarmer?.farms.find((fm) => fm.id === farmId);

    setRegistryFarmers((prev) =>
      prev.map((farmer) => {
        if (farmer.id !== farmerId) return farmer;
        return {
          ...farmer,
          farms: farmer.farms.map((farm) =>
            farm.id === farmId
              ? { ...farm, verificationStatus: status, lastVerifiedDate: nextDate }
              : farm
          ),
        };
      })
    );

    if (targetFarmer && targetFarm) {
      addAuditLog(
        verifierName,
        'gov_admin',
        'FARM_VERIFICATION_UPDATED',
        `Set parcel "${targetFarm.name}" (${targetFarm.farmCode}) belonging to ${targetFarmer.fullName} to ${status}.`
      );
      emitTelemetryEvent({
        actorType: 'farmer',
        actorName: targetFarmer.fullName,
        state: targetFarm.state,
        targetAgency: 'nasrda',
        eventType: 'PARCEL_BOUNDARY_AUDIT',
        summary: `NASRDA / ADP boundary status for ${targetFarm.farmCode} set to ${status} by ${verifierName}.`,
        metadata: { farmCode: targetFarm.farmCode, status },
        status: status === 'Unverified' ? 'flagged' : 'nominal',
      });
    }
  };

  const addPlotToFarm: AppContextType['addPlotToFarm'] = (farmerId, farmId, plotPayload) => {
    const targetFarmer = registryFarmers.find((f) => f.id === farmerId);
    const targetFarm = targetFarmer?.farms.find((fm) => fm.id === farmId);
    if (!targetFarmer || !targetFarm) {
      return { ok: false, error: 'Target farm holding could not be located.' };
    }

    const allocatedHa = (targetFarm.plots || []).reduce((sum, p) => sum + p.areaHectares, 0);
    const remainingHa = Number((targetFarm.sizeHectares - allocatedHa).toFixed(2));
    if (plotPayload.areaHectares <= 0 || plotPayload.areaHectares > remainingHa + 0.001) {
      return {
        ok: false,
        error: `Plot size exceeds unallocated farm boundary (${Math.max(0, remainingHa).toFixed(1)} Ha available).`,
      };
    }

    const statePrefix = targetFarm.state.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const suffix = Date.now().toString().slice(-3);
    const nextLetter = String.fromCharCode(65 + (targetFarm.plots?.length || 0));
    const newPlot: Plot = {
      id: `rplot_${Date.now()}`,
      plotCode: `PLT-${statePrefix}-${suffix}${nextLetter}`,
      farmId,
      name: plotPayload.name.trim(),
      crop: plotPayload.crop,
      variety: plotPayload.variety.trim() || 'Certified Variety',
      areaHectares: Number(plotPayload.areaHectares.toFixed(2)),
      growthStage: plotPayload.growthStage,
      plantingDate: plotPayload.plantingDate,
      soilType: plotPayload.soilType || targetFarm.soilProfile || 'Loamy Sand',
    };

    setRegistryFarmers((prev) =>
      prev.map((farmer) => {
        if (farmer.id !== farmerId) return farmer;
        const nextFarmerCrops = Array.from(new Set([...farmer.primaryCrops, plotPayload.crop]));
        return {
          ...farmer,
          primaryCrops: nextFarmerCrops,
          farms: farmer.farms.map((farm) => {
            if (farm.id !== farmId) return farm;
            const nextFarmCrops = Array.from(new Set([...farm.primaryCrops, plotPayload.crop]));
            return {
              ...farm,
              primaryCrops: nextFarmCrops,
              plots: [...(farm.plots || []), newPlot],
            };
          }),
        };
      })
    );

    addAuditLog(
      'State ADP Field Inspector',
      'gov_admin',
      'ADD_FARM_PLOT',
      `Subdivided ${newPlot.areaHectares} Ha plot "${newPlot.name}" (${newPlot.crop}) on ${targetFarm.farmCode} for ${targetFarmer.fullName}`
    );
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: targetFarmer.fullName,
      state: targetFarm.state,
      targetAgency: 'arcn',
      eventType: 'SUBDIVIDED_PLOT_LOGGED',
      summary: `Subdivided ${newPlot.areaHectares} Ha plot (${newPlot.crop} · ${newPlot.variety}) on ${targetFarm.farmCode}.`,
      metadata: { plotCode: newPlot.plotCode, crop: newPlot.crop, hectares: newPlot.areaHectares },
      status: 'nominal',
    });

    return { ok: true };
  };

  const createSubsidyTranche: AppContextType['createSubsidyTranche'] = (payload) => {
    const today = new Date().toISOString().split('T')[0];
    const statePrefix = payload.state.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const suffix = Date.now().toString().slice(-3);
    const newTranche: SubsidyTranche = {
      ...payload,
      id: `tr_${Date.now()}`,
      trancheCode: `NAGS-${statePrefix}-2026-${suffix}`,
      redeemedUnits: 0,
      status: 'Active',
      lastUpdated: today,
    };
    setSubsidyTranches((prev) => [newTranche, ...prev]);
    addAuditLog(
      'Federal Subsidy Directorate',
      'gov_admin',
      'CREATE_SUBSIDY_TRANCHE',
      `Opened tranche ${newTranche.trancheCode}: ${newTranche.allocatedUnits.toLocaleString()} ${newTranche.unit}s of ${newTranche.inputItem} in ${newTranche.state}`
    );
    return newTranche;
  };

  const issueFarmerVoucher: AppContextType['issueFarmerVoucher'] = (
    farmerId,
    trancheId,
    requestedUnits
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const farmer = registryFarmers.find((f) => f.id === farmerId);
    const tranche = subsidyTranches.find((t) => t.id === trancheId);

    if (!farmer || !tranche) {
      throw new Error('Selected farmer or subsidy tranche was not found.');
    }

    const eligibility = evaluateVoucherEligibility(farmer, tranche);
    const primaryFarm = farmer.farms[0];
    const statePrefix = farmer.state.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const suffix = Date.now().toString().slice(-5);

    if (!eligibility.eligible) {
      const blockedRecord: FarmerVoucherRecord = {
        id: `fv_${Date.now()}`,
        voucherCode: `BLK-${statePrefix}-${suffix}`,
        trancheId: tranche.id,
        trancheCode: tranche.trancheCode,
        inputItem: tranche.inputItem,
        unit: tranche.unit,
        farmerId: farmer.id,
        farmerCode: farmer.farmerCode,
        farmerName: farmer.fullName,
        nin: farmer.nin,
        state: farmer.state,
        lga: farmer.lga,
        farmId: primaryFarm?.id || 'unmapped',
        farmName: primaryFarm?.name || 'Unmapped Holding',
        totalHectares: farmer.totalFarmSizeHectares,
        verificationStatusSnapshot: farmer.verificationStatus,
        allocatedUnits: 0,
        subsidizedCostNaira: 0,
        agroDealerName: tranche.agroDealerName,
        status: 'Blocked',
        policyNote: eligibility.policyReason,
        issuedDate: today,
        redeemedDate: null,
      };
      setFarmerVouchers((prev) => [blockedRecord, ...prev]);
      addAuditLog(
        'Registry Subsidy Gate',
        'gov_admin',
        'VOUCHER_BLOCKED_UNVERIFIED',
        `Blocked voucher claim for ${farmer.fullName} (${farmer.farmerCode}) on ${tranche.trancheCode} — Unverified status`
      );
      return {
        ok: false,
        record: blockedRecord,
        message: eligibility.policyReason,
      };
    }

    const availableTrancheUnits = Math.max(0, tranche.allocatedUnits - tranche.redeemedUnits);
    const boundedUnits = Math.max(
      1,
      Math.min(requestedUnits ?? eligibility.maxUnits, eligibility.maxUnits, Math.max(1, availableTrancheUnits))
    );

    const issuedRecord: FarmerVoucherRecord = {
      id: `fv_${Date.now()}`,
      voucherCode: `VCH-${statePrefix}-${suffix}`,
      trancheId: tranche.id,
      trancheCode: tranche.trancheCode,
      inputItem: tranche.inputItem,
      unit: tranche.unit,
      farmerId: farmer.id,
      farmerCode: farmer.farmerCode,
      farmerName: farmer.fullName,
      nin: farmer.nin,
      state: farmer.state,
      lga: farmer.lga,
      farmId: primaryFarm?.id || 'farm_primary',
      farmName: primaryFarm?.name || 'Primary Farm Holding',
      totalHectares: farmer.totalFarmSizeHectares,
      verificationStatusSnapshot: farmer.verificationStatus,
      allocatedUnits: boundedUnits,
      subsidizedCostNaira: boundedUnits * tranche.subsidizedPriceNaira,
      agroDealerName: tranche.agroDealerName,
      status: 'Issued',
      policyNote: eligibility.policyReason,
      issuedDate: today,
      redeemedDate: null,
    };

    setFarmerVouchers((prev) => [issuedRecord, ...prev]);
    addAuditLog(
      'Federal Subsidy Desk',
      'gov_admin',
      'ISSUE_SUBSIDY_VOUCHER',
      `Issued ${issuedRecord.voucherCode} (${boundedUnits} ${tranche.unit}s of ${tranche.inputItem}) to ${farmer.fullName} [${farmer.verificationStatus}]`
    );
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName: tranche.agroDealerName,
      state: farmer.state,
      targetAgency: 'nitda',
      eventType: 'SUBSIDY_VOUCHER_API_SYNC',
      summary: `Issued voucher ${issuedRecord.voucherCode} (${boundedUnits} ${tranche.unit}s) to ${farmer.fullName}; OpenAPI 3.1 payload validated.`,
      metadata: { voucherCode: issuedRecord.voucherCode, units: boundedUnits },
      status: 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName: tranche.agroDealerName,
      state: farmer.state,
      targetAgency: 'boa',
      eventType: 'NADF_VOUCHER_COMMITMENT',
      summary: `NADF subsidy commitment of ₦${issuedRecord.subsidizedCostNaira.toLocaleString()} logged for ${issuedRecord.voucherCode}.`,
      metadata: { voucherCode: issuedRecord.voucherCode, costNaira: issuedRecord.subsidizedCostNaira },
      status: 'nominal',
    });

    return {
      ok: true,
      record: issuedRecord,
      message: `Issued ${boundedUnits} ${tranche.unit}s under ${eligibility.tier}.`,
    };
  };

  const redeemFarmerVoucher = (voucherId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const target = farmerVouchers.find((v) => v.id === voucherId);
    if (!target || target.status !== 'Issued') return;

    setFarmerVouchers((prev) =>
      prev.map((v) =>
        v.id === voucherId ? { ...v, status: 'Redeemed', redeemedDate: today } : v
      )
    );

    setSubsidyTranches((prev) =>
      prev.map((tr) => {
        if (tr.id !== target.trancheId) return tr;
        const nextRedeemed = Math.min(tr.allocatedUnits, tr.redeemedUnits + target.allocatedUnits);
        return {
          ...tr,
          redeemedUnits: nextRedeemed,
          status: nextRedeemed >= tr.allocatedUnits ? 'Completed' : tr.status,
          lastUpdated: today,
        };
      })
    );

    addAuditLog(
      'Biometric Agro-Dealer POS',
      'institutional_admin',
      'REDEEM_SUBSIDY_VOUCHER',
      `Redeemed ${target.voucherCode} (${target.allocatedUnits} ${target.unit}s) for ${target.farmerName}`
    );
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName: target.agroDealerName,
      state: target.state,
      targetAgency: 'nitda',
      eventType: 'POS_VOUCHER_REDEMPTION_API',
      summary: `Redeemed ${target.voucherCode} (${target.allocatedUnits} ${target.unit}s) via biometric agro-dealer gateway.`,
      metadata: { voucherCode: target.voucherCode, units: target.allocatedUnits, latencyMs: 62 },
      status: 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'supplier',
      actorName: target.agroDealerName,
      state: target.state,
      targetAgency: 'arcn',
      eventType: 'CERTIFIED_INPUT_REDEEMED',
      summary: `Verified seed/fertilizer batch "${target.inputItem}" (${target.allocatedUnits} ${target.unit}s) delivered to ${target.farmerName}.`,
      metadata: { voucherCode: target.voucherCode, inputItem: target.inputItem },
      status: 'nominal',
    });
  };

  const bookSolarColdRoom: AppContextType['bookSolarColdRoom'] = (payload) => {
    const facility = coldFacilities.find((f) => f.id === payload.facilityId);
    const chamber = facility?.chambers.find((c) => c.id === payload.chamberId);
    if (!facility || !chamber) {
      return { ok: false, error: 'Selected cold facility or chamber could not be found.' };
    }
    const freeCrates = chamber.capacityCrates - chamber.occupiedCrates;
    if (payload.crateCount <= 0 || payload.crateCount > freeCrates) {
      return {
        ok: false,
        error: `Requested ${payload.crateCount} crates exceeds remaining space (${Math.max(0, freeCrates)} crates available in ${chamber.name}).`,
      };
    }

    const profile = getCropColdProfile(payload.crop);
    const unitWeightKg = profile?.unitWeightKg ?? 25;
    const weightMT = Number(((payload.crateCount * unitWeightKg) / 1000).toFixed(2));
    const newBooking: ColdStorageBooking = {
      id: `cbk_${Date.now().toString().slice(-5)}`,
      bookingCode: `CLD-POD-${Math.floor(1000 + Math.random() * 8999)}`,
      farmerId: payload.farmerId,
      farmerName: payload.farmerName,
      originFarmName: payload.originFarmName,
      facilityId: facility.id,
      facilityName: facility.name,
      facilityScale: facility.scale,
      chamberId: chamber.id,
      chamberName: chamber.name,
      crop: payload.crop,
      crateCount: payload.crateCount,
      weightMT,
      unitLabel: profile?.unitLabel || '25kg Crate',
      targetTempRange: `${chamber.targetMinTempC}–${chamber.targetMaxTempC}°C`,
      currentTempC: chamber.currentTempC,
      dailyRateNaira: facility.dailyRatePerCrateNaira,
      plannedDays: Math.max(1, payload.plannedDays),
      storedDate: new Date().toISOString().split('T')[0],
      ambientHoursLeft: profile?.ambientShelfLifeHours ?? 36,
      chilledDaysRemaining: profile?.coldRoomShelfLifeDays ?? 14,
      status: 'stored',
    };

    setColdFacilities((prev) =>
      prev.map((f) =>
        f.id === facility.id
          ? {
              ...f,
              occupiedCrates: f.occupiedCrates + payload.crateCount,
              chambers: f.chambers.map((c) =>
                c.id === chamber.id
                  ? { ...c, occupiedCrates: c.occupiedCrates + payload.crateCount }
                  : c
              ),
            }
          : f
      )
    );
    setColdBookings((prev) => [newBooking, ...prev]);

    addAuditLog(
      payload.farmerName,
      'farmer',
      'BOOK_SOLAR_COLD_ROOM',
      `Reserved ${payload.crateCount} crates (${weightMT} MT ${payload.crop}) at ${facility.name} (${newBooking.bookingCode})`
    );
    emitTelemetryEvent({
      actorType: 'farmer',
      actorName: payload.farmerName,
      state: facility.state,
      targetAgency: 'arcn',
      eventType: 'COLD_POD_PRESERVATION_LOG',
      summary: `Preserved ${payload.crateCount} crates (${weightMT} MT ${payload.crop}) in ${facility.name} at ${chamber.currentTempC}°C.`,
      metadata: { bookingCode: newBooking.bookingCode, weightMT, tempC: chamber.currentTempC },
      status: 'nominal',
    });
    return { ok: true, booking: newBooking };
  };

  const consolidateColdWarehouseIntake: AppContextType['consolidateColdWarehouseIntake'] = (payload) => {
    const warehouse = coldFacilities.find((f) => f.id === payload.warehouseId && f.scale === 'large_warehouse');
    const chamber = warehouse?.chambers.find((c) => c.id === payload.chamberId);
    if (!warehouse || !chamber) {
      return { ok: false, error: 'Target Cold Storage Warehouse or chamber was not found.' };
    }
    const freeCrates = chamber.capacityCrates - chamber.occupiedCrates;
    if (payload.crateCount <= 0 || payload.crateCount > freeCrates) {
      return {
        ok: false,
        error: `Requested ${payload.crateCount} crates exceeds chamber pallet capacity (${Math.max(0, freeCrates)} free).`,
      };
    }

    const profile = getCropColdProfile(payload.crop);
    const statePrefix = warehouse.state.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'NG';
    const coldEwrNumber = `CEWR-${statePrefix}-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const unitWeightKg = profile?.unitWeightKg ?? 25;
    const netWeightKg = Math.round(payload.weightMT * 1000);
    const grossWeightKg = Math.round(netWeightKg + payload.crateCount * 1.5);
    const tareWeightKg = grossWeightKg - netWeightKg;

    const coldBasePricesPerKg: Record<string, number> = {
      'Fresh Roma Tomatoes': 620,
      'Bell Peppers & Chili': 880,
      'Fresh Okra': 540,
      'Leafy Greens (Ugu / Efo)': 490,
      'Sweet Mango & Citrus': 510,
      'Fresh Catfish / Tilapia': 2400,
    };
    const pricePerKg = coldBasePricesPerKg[payload.crop] || 600;
    const totalValuationNaira = netWeightKg * pricePerKg;
    const coldStorageFeeNaira = payload.crateCount * warehouse.dailyRatePerCrateNaira * Math.max(1, payload.plannedDays);

    const linkedPass = payload.deliveryPassId
      ? farmerDeliveryPasses.find((p) => p.id === payload.deliveryPassId)
      : undefined;
    const linkedBooking = payload.bookingId
      ? coldBookings.find((b) => b.id === payload.bookingId)
      : undefined;
    const freightFeeDeductedNaira = linkedPass?.estimatedFreightFeeNaira ?? 0;
    const netPayableToFarmerNaira = Math.max(0, totalValuationNaira - coldStorageFeeNaira - freightFeeDeductedNaira);

    const intake = logWarehouseIntake({
      farmerId: payload.farmerId,
      farmerName: payload.farmerName,
      clusterName: `${warehouse.lga} Cold Aggregation Zone`,
      crop: payload.crop,
      bagCount: payload.crateCount,
      bagSizeKg: unitWeightKg,
      grossWeightKg,
      tareWeightKg,
      netWeightKg,
      netWeightMT: Number(payload.weightMT.toFixed(2)),
      moistureContent: chamber.humidityPercent,
      foreignMatterPercent: 0.4,
      qualityGrade: 'Grade A (Export/Industrial)',
      storageBin: `${chamber.name} (${chamber.currentTempC}°C)`,
      warehouseLocation: warehouse.name,
      intakeOfficer: 'Cold-Chain QA & Weighbridge Officer',
      pricePerKgCalculated: pricePerKg,
      totalValuationNaira,
      harvestDeductionNaira: 0,
      freightFeeDeductedNaira,
      netPayableToFarmerNaira,
      deliveryPassId: linkedPass?.id,
      passCode: linkedPass?.passCode,
      originFarmName: payload.originFarmName,
      originCoordinates: linkedPass?.originCoordinates,
      transporterId: linkedPass?.transporterId,
      transporterName: linkedPass?.transporterName,
      vehiclePlateNumber: linkedPass?.vehiclePlateNumber,
      isColdStorage: true,
      storageTempC: chamber.currentTempC,
      coldStorageDays: Math.max(1, payload.plannedDays),
      coldStorageFeeNaira,
      shelfLifeExtendedDays: profile?.coldRoomShelfLifeDays ?? 16,
      status: 'verified_in_silo',
    });

    // Update warehouse capacity (and free originating solar pod crates if consolidating from a solar pod booking)
    setColdFacilities((prev) =>
      prev.map((f) => {
        if (f.id === warehouse.id) {
          return {
            ...f,
            occupiedCrates: f.occupiedCrates + payload.crateCount,
            chambers: f.chambers.map((c) =>
              c.id === chamber.id
                ? { ...c, occupiedCrates: c.occupiedCrates + payload.crateCount }
                : c
            ),
          };
        }
        if (linkedBooking && linkedBooking.facilityScale === 'solar_pod' && f.id === linkedBooking.facilityId) {
          return {
            ...f,
            occupiedCrates: Math.max(0, f.occupiedCrates - linkedBooking.crateCount),
            chambers: f.chambers.map((c) =>
              c.id === linkedBooking.chamberId
                ? { ...c, occupiedCrates: Math.max(0, c.occupiedCrates - linkedBooking.crateCount) }
                : c
            ),
          };
        }
        return f;
      })
    );

    if (linkedBooking) {
      setColdBookings((prev) =>
        prev.map((b) =>
          b.id === linkedBooking.id
            ? {
                ...b,
                facilityId: warehouse.id,
                facilityName: warehouse.name,
                facilityScale: 'large_warehouse',
                chamberId: chamber.id,
                chamberName: chamber.name,
                targetTempRange: `${chamber.targetMinTempC}–${chamber.targetMaxTempC}°C`,
                currentTempC: chamber.currentTempC,
                status: 'consolidated',
                coldEwrNumber,
              }
            : b
        )
      );
    } else {
      const consolidatedBooking: ColdStorageBooking = {
        id: `cbk_${Date.now().toString().slice(-5)}`,
        bookingCode: `CLD-WH-${Math.floor(1000 + Math.random() * 8999)}`,
        farmerId: payload.farmerId,
        farmerName: payload.farmerName,
        originFarmName: payload.originFarmName,
        facilityId: warehouse.id,
        facilityName: warehouse.name,
        facilityScale: 'large_warehouse',
        chamberId: chamber.id,
        chamberName: chamber.name,
        crop: payload.crop,
        crateCount: payload.crateCount,
        weightMT: Number(payload.weightMT.toFixed(2)),
        unitLabel: profile?.unitLabel || '25kg Crate',
        targetTempRange: `${chamber.targetMinTempC}–${chamber.targetMaxTempC}°C`,
        currentTempC: chamber.currentTempC,
        dailyRateNaira: warehouse.dailyRatePerCrateNaira,
        plannedDays: Math.max(1, payload.plannedDays),
        storedDate: new Date().toISOString().split('T')[0],
        ambientHoursLeft: 0,
        chilledDaysRemaining: profile?.coldRoomShelfLifeDays ?? 16,
        status: 'consolidated',
        linkedPassCode: linkedPass?.passCode,
        coldEwrNumber,
      };
      setColdBookings((prev) => [consolidatedBooking, ...prev]);
    }

    addAuditLog(
      warehouse.operatorName,
      'cooperative',
      'ISSUE_COLD_EWR',
      `Consolidated ${payload.crateCount} crates (${payload.weightMT} MT ${payload.crop}) into ${warehouse.name}; issued ${coldEwrNumber}`
    );
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: warehouse.operatorName,
      state: warehouse.state,
      targetAgency: 'boa',
      eventType: 'COLD_EWR_COLLATERAL_ISSUED',
      summary: `Issued Cold Electronic Warehouse Receipt ${coldEwrNumber} for ${payload.weightMT} MT ${payload.crop} (${warehouse.name}).`,
      metadata: { coldEwrNumber, weightMT: payload.weightMT },
      status: 'nominal',
    });

    return { ok: true, intake, coldEwrNumber };
  };

  const bookColdVanFromStorage: AppContextType['bookColdVanFromStorage'] = (
    bookingId,
    destinationWarehouse,
    transporterId
  ) => {
    const booking = coldBookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, error: 'Cold storage batch could not be located.' };
    }
    const sourceFacility = coldFacilities.find((f) => f.id === booking.facilityId);
    const reeferFleet = VERIFIED_TRANSPORTERS.filter((t) => t.isRefrigerated);
    const selectedReefer =
      reeferFleet.find((t) => t.id === transporterId) ||
      reeferFleet.find((t) => t.maxCapacityMT >= booking.weightMT) ||
      reeferFleet[0];

    const originState = sourceFacility?.state || 'Kano';
    const estimatedFreight = estimateHaulageFreight(
      originState,
      destinationWarehouse,
      booking.weightMT,
      selectedReefer
    );

    const createdPass = createDeliveryPass({
      farmerId: booking.farmerId,
      farmerName: booking.farmerName,
      cooperativeName: sourceFacility?.operatorName || 'Cold-Chain Cluster Cooperative',
      originFarmName: `${booking.facilityName} (${booking.bookingCode})`,
      originState,
      originLga: sourceFacility?.lga || 'Central',
      originCoordinates: sourceFacility?.coordinatesLabel,
      warehouseLocation: destinationWarehouse,
      crop: booking.crop,
      estimatedBags: booking.crateCount,
      estimatedWeightMT: booking.weightMT,
      unitLabel: booking.unitLabel,
      deliveryDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      assignmentMode: selectedReefer ? 'verified_fleet' : 'open_pool',
      transporterId: selectedReefer?.id,
      transporterName: selectedReefer?.companyName || 'Open Cold-Van Pool',
      transporterPhone: selectedReefer?.phone,
      vehicleType: selectedReefer?.vehicleType,
      vehicleCapacityMT: selectedReefer?.maxCapacityMT,
      vehiclePlateNumber: selectedReefer?.licensePlate,
      estimatedFreightFeeNaira: estimatedFreight,
      requiresColdChain: true,
      targetTempRange: booking.targetTempRange,
      cargoTempC: booking.currentTempC,
      coldBookingId: booking.id,
    });

    setColdBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              status: 'dispatch_booked',
              linkedPassCode: createdPass.passCode,
            }
          : b
      )
    );

    addAuditLog(
      booking.farmerName,
      'farmer',
      'DISPATCH_COLD_VAN',
      `Booked Cold Van (${selectedReefer?.licensePlate || 'Pool'}) pass ${createdPass.passCode} for ${booking.bookingCode} → ${destinationWarehouse}`
    );
    emitTelemetryEvent({
      actorType: 'transporter',
      actorName: selectedReefer?.companyName || 'Open Cold-Van Pool',
      state: originState,
      targetAgency: 'nimet',
      eventType: 'REEFER_THERMAL_ROUTE_BOOKED',
      summary: `Booked refrigerated transit (${createdPass.passCode}, target ${booking.targetTempRange}) from ${booking.facilityName} to ${destinationWarehouse}.`,
      metadata: { passCode: createdPass.passCode, plate: selectedReefer?.licensePlate || 'POOL', weightMT: booking.weightMT },
      status: 'nominal',
    });

    return { ok: true, pass: createdPass };
  };

  const toggleFacilitySensorAlert: AppContextType['toggleFacilitySensorAlert'] = (
    facilityId,
    simulateBreach
  ) => {
    const facility = coldFacilities.find((f) => f.id === facilityId);
    if (!facility) return;

    const triggerBreach =
      simulateBreach !== undefined ? simulateBreach : facility.sensorStatus === 'nominal';

    const updatedChambers = facility.chambers.map((c, idx) => {
      if (triggerBreach) {
        const spikedTemp = idx === 0 ? Number((c.targetMaxTempC + 4.8).toFixed(1)) : Number((c.targetMaxTempC + 1.6).toFixed(1));
        return { ...c, currentTempC: spikedTemp };
      }
      const nominalMid = Number(((c.targetMinTempC + c.targetMaxTempC) / 2).toFixed(1));
      return { ...c, currentTempC: nominalMid };
    });

    setColdFacilities((prev) =>
      prev.map((f) =>
        f.id === facilityId
          ? {
              ...f,
              sensorStatus: triggerBreach ? 'breach' : 'nominal',
              alertNote: triggerBreach
                ? `Thermal excursion: ${updatedChambers[0].name} at ${updatedChambers[0].currentTempC}°C (above ${updatedChambers[0].targetMaxTempC}°C threshold). Backup compressor engaged.`
                : undefined,
              chambers: updatedChambers,
            }
          : f
      )
    );

    setColdBookings((prev) =>
      prev.map((b) => {
        if (b.facilityId !== facilityId) return b;
        const ch = updatedChambers.find((c) => c.id === b.chamberId);
        return ch ? { ...b, currentTempC: ch.currentTempC } : b;
      })
    );

    addAuditLog(
      facility.operatorName,
      'cooperative',
      'COLD_SENSOR_UPDATE',
      triggerBreach
        ? `Thermal threshold breach triggered at ${facility.name} (${updatedChambers[0].currentTempC}°C)`
        : `Restored nominal cooling at ${facility.name}`
    );
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: facility.operatorName,
      state: facility.state,
      targetAgency: 'arcn',
      eventType: triggerBreach ? 'COLD_SENSOR_EXCURSION' : 'COLD_SENSOR_RESTORED',
      summary: triggerBreach
        ? `Post-harvest thermal spike detected at ${facility.name} (${updatedChambers[0].currentTempC}°C > ${updatedChambers[0].targetMaxTempC}°C).`
        : `Restored nominal cold-room preservation setpoint (${updatedChambers[0].currentTempC}°C) at ${facility.name}.`,
      metadata: { facilityName: facility.name, tempC: updatedChambers[0].currentTempC },
      status: triggerBreach ? 'flagged' : 'nominal',
    });
    emitTelemetryEvent({
      actorType: 'cooperative',
      actorName: facility.operatorName,
      state: facility.state,
      targetAgency: 'nimet',
      eventType: 'THERMAL_FACILITY_TELEMETRY',
      summary: `Cold hub thermal probe ping from ${facility.name} (${facility.lga}): ${updatedChambers[0].currentTempC}°C (${triggerBreach ? 'BREACH' : 'NOMINAL'}).`,
      metadata: { facilityName: facility.name, tempC: updatedChambers[0].currentTempC },
      status: triggerBreach ? 'flagged' : 'nominal',
    });
  };

  const resetDemoData = () => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    } catch (e) {}
    setRegistryFarmers(INITIAL_REGISTRY_FARMERS);
    setActiveDemoFarmerId('frm_000');
    setSubsidyTranches(INITIAL_SUBSIDY_TRANCHES);
    setFarmerVouchers(INITIAL_FARMER_VOUCHERS);
    setCoopMembers(INITIAL_COOP_MEMBERS);
    setFarmPlots(INITIAL_FARM_PLOTS);
    setFarmerDeliveryPasses(INITIAL_DELIVERY_PASSES);
    setWarehouseIntakes(INITIAL_WAREHOUSE_INTAKES);
    setColdFacilities(INITIAL_COLD_FACILITIES);
    setColdBookings(INITIAL_COLD_BOOKINGS);
    setTelemetryEvents(INITIAL_TELEMETRY_EVENTS);
    setListings(INITIAL_LISTINGS);
    setNbsBenchmarks(INITIAL_NBS_BENCHMARKS);
    setOrders(INITIAL_ORDERS);
    setRevokedConsentTokens({});
    setUsersList(INITIAL_USERS);
    setAuditLogs([
      {
        id: `log_${Date.now().toString().slice(-4)}`,
        actorName: 'Demo System Controller',
        actorRole: 'super_admin',
        action: 'RESET_DEMO_DATA',
        details: 'Restored National Registry, Subsidy Tranches, Cold-Chain Nodes, NBS Market Benchmarks, and Cooperative baselines.',
        timestamp: new Date().toISOString(),
        ipAddress: '102.89.44.12',
      },
      ...INITIAL_AUDIT_LOGS,
    ]);
  };

  const toggleLowBandwidthMode = () => {
    setLowBandwidthMode((prev) => !prev);
  };

  const PEST_ALERTS = [
    { id: 'pa_1', title: 'Fall Armyworm Advisory', crop: 'Maize & Sorghum', threatLevel: 'High', state: 'Kaduna, Kano', description: 'Early leaf damage reported. Apply recommended bio-pesticide early morning.' },
    { id: 'pa_2', title: 'Cassava Mosaic Virus Warning', crop: 'Cassava', threatLevel: 'Medium', state: 'Ogun, Oyo', description: 'Monitor clean planting stem cuttings from certified FMFS suppliers.' }
  ];

  const EXTENSION_GUIDES = [
    { id: 'eg_1', title: 'Climate-Smart Irrigation for Dry Season Tomatoes', category: 'Water Management', readTime: '5 min' },
    { id: 'eg_2', title: 'Optimal Grain Storage & Aflatoxin Control Guidelines', category: 'Post-Harvest', readTime: '8 min' },
    { id: 'eg_3', title: 'Soil Conditioning & Organic Fertilizer Blending', category: 'Soil Health', readTime: '6 min' }
  ];

  return (
    <AppContext.Provider
      value={{
        listings,
        addListing,
        createListing: addListing,
        nbsBenchmarks,
        refreshNbsBenchmarks,
        moderateListingPriceIntegrity,
        orders,
        addOrder,
        createOrder,
        updateOrderStatus,
        transactions,
        walletTransactions: transactions,
        walletBalance,
        addTransaction,
        withdrawFromWallet,
        loans,
        applyForLoan,
        applyLoan: applyForLoan,
        updateLoanStatus,
        broadcasts,
        addBroadcast,
        auditLogs,
        addAuditLog,
        usersList,
        updateUserStatus,
        deleteUser,
        language,
        setLanguage,
        lowBandwidthMode,
        isDataSaver: lowBandwidthMode,
        toggleLowBandwidthMode,
        toggleDataSaver: toggleLowBandwidthMode,
        marketPrices: MARKET_PRICES,
        weatherData: WEATHER_DATA,
        weather: WEATHER_DATA[0],
        pestAlerts: PEST_ALERTS,
        extensionGuides: EXTENSION_GUIDES,
        activeView,
        setActiveView,
        selectedStateFilter,
        setSelectedStateFilter,
        coopMembers,
        addCoopMember,
        updateCoopMember,
        warehouseIntakes,
        logWarehouseIntake,
        bulkInputCampaigns,
        createBulkInputCampaign,
        joinBulkInputCampaign,
        markBulkInputDistributed,
        offtakerContracts,
        updateContractProgress,
        memberLoans,
        recordLoanRepayment,
        farmPlots,
        addFarmPlot,
        updateFarmPlotStage,
        farmerDeliveryPasses,
        verifiedTransporters: VERIFIED_TRANSPORTERS,
        createDeliveryPass,
        claimDeliveryPass,
        advanceDeliveryPassStage,
        orderBulkInputForFarmer,
        registryFarmers,
        activeDemoFarmerId,
        setActiveDemoFarmerId,
        updateFarmerVerification,
        registerFarmerWithFarm,
        addFarmToFarmer,
        updateFarmCoordinates,
        emitLiveFarmGpsCapture,
        updateSingleFarmVerification,
        addPlotToFarm,
        subsidyTranches,
        farmerVouchers,
        createSubsidyTranche,
        issueFarmerVoucher,
        redeemFarmerVoucher,
        coldFacilities,
        coldBookings,
        bookSolarColdRoom,
        consolidateColdWarehouseIntake,
        bookColdVanFromStorage,
        toggleFacilitySensorAlert,
        telemetryEvents,
        emitTelemetryEvent,
        revokedConsentTokens,
        toggleConsentTokenRevocation,
        enrollParticipantFromRegistration,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
