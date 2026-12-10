export type UserRole =
  | 'farmer'
  | 'cooperative'
  | 'buyer'
  | 'supplier'
  | 'transporter'
  | 'institutional_admin'
  | 'gov_admin'
  | 'super_admin'
  | 'fmafs_secretariat'
  | 'statutory_regulator'
  | 'state_adp'
  | 'regulator_nimc'
  | 'regulator_nitda'
  | 'regulator_ndpc'
  | 'regulator_nimet'
  | 'regulator_nihsa'
  | 'regulator_nasrda'
  | 'regulator_arcn'
  | 'regulator_boa';

export type NonGovParticipantRole =
  | 'farmer'
  | 'cooperative'
  | 'buyer'
  | 'supplier'
  | 'transporter';

export type StatutoryAgencyId =
  | 'nimc'
  | 'nitda'
  | 'ndpc'
  | 'nimet'
  | 'nihsa'
  | 'nasrda'
  | 'arcn'
  | 'boa';

export interface AgrowTelemetryEvent {
  id: string;
  timestamp: string;
  actorType: 'farmer' | 'cooperative' | 'buyer' | 'transporter' | 'supplier';
  actorName: string;
  state: string;
  targetAgency: StatutoryAgencyId;
  eventType: string;
  summary: string;
  metadata: Record<string, string | number | boolean>;
  status: 'nominal' | 'flagged' | 'processed';
}

export interface JTWCMember {
  seatNumber: number | string;
  office: string;
  delegateName: string;
  roleAndContribution: string;
  category: 'chair' | 'secretariat' | 'fmafs' | 'regulator' | 'state' | 'finance';
  isVoting: boolean;
  status: 'active' | 'alternate_designated' | 'observer';
}

export interface JTWCTaskTeam {
  id: string;
  number: number;
  name: string;
  leadAgency: string;
  mandate: string;
  output: string;
  timeline: string;
  status: 'active' | 'review' | 'completed';
}

export interface StateReadinessItem {
  state: string;
  zone: 'North-West' | 'North-East' | 'North-Central' | 'South-West' | 'South-East' | 'South-South';
  overallScore: number;
  status: 'ready' | 'remediation' | 'mobilising';
  leadership: boolean;
  staffing: boolean;
  existingSystems: boolean;
  fieldCapacity: boolean;
  identityAccess: boolean;
  equipment: boolean;
  connectivity: boolean;
  offlineTools: boolean;
  safeguards: boolean;
  grievances: boolean;
  registeredFarmers: number;
  verifiedFarmers: number;
  pbc1Numerator: number;
  pbc1Denominator: number;
}

export interface NineStandardsPackage {
  id: string;
  number: number;
  title: string;
  owner: string;
  reviewer: string;
  approvalRoute: string;
  status: 'approved' | 'nitda_review' | 'in_draft';
  description: string;
}

export interface LegacySystemBridge {
  id: string;
  acronym: string;
  fullName: string;
  custodian: string;
  category: 'Core Registry' | 'Extension & Advisory' | 'Agricultural Finance' | 'Geospatial & Climate';
  syncProtocol: string;
  syncFrequency: string;
  recordsSynced: number;
  latencyMs: number;
  status: 'connected' | 'sandbox_sync' | 'audit_pending';
  sampleEndpoint: string;
  sampleRequestJson: string;
  sampleResponseJson: string;
}

export interface AnnexC1Deliverable {
  id: string;
  targetPeriod: string;
  deliverable: string;
  completionEvidence: string;
  owner: string;
  status: 'completed' | 'in_progress' | 'scheduled';
}

export type Language = 'en' | 'ha' | 'yo' | 'ig';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  state: string;
  lga?: string;
  address?: string;
  verificationStatus: 'verified' | 'pending' | 'unverified';
  companyName?: string;
  cacNumber?: string;
  nin?: string;
  photoUrl?: string;
  createdAt: string;
  // Specific role metadata
  cropTypes?: string[];
  farmSizeHectares?: number;
  memberCount?: number;
  vehicleType?: string;
  licensePlate?: string;
  businessType?: string;
  department?: string;
  employeeId?: string;
  gender?: 'Female' | 'Male';
  ndpaConsentToken?: string;
  ndpaConsentGrantedAt?: string;
  ninVerifiedViaOtp?: boolean;
  accreditationNumber?: string;
  gpsCoordinatesLabel?: string;
  onboardingTier?: 'provisional' | 'verified';
}

export interface ParticipantRegistrationPayload {
  role: NonGovParticipantRole;
  fullName: string;
  organizationName?: string;
  phone: string;
  email?: string;
  nin: string;
  gender?: 'Female' | 'Male';
  state: string;
  lga: string;
  communityOrAddress?: string;
  ndpaConsentGranted: boolean;
  ninOtpVerified: boolean;
  cropTypes?: string[];
  farmSizeHectares?: number;
  farmName?: string;
  tenureType?: Farm['tenureType'];
  irrigationType?: Farm['irrigationType'];
  gpsCoordinatesLabel?: string;
  gpsLat?: number;
  gpsLng?: number;
  gpsAccuracyMeters?: number;
  gpsCapturedAt?: string;
  memberCount?: number;
  businessType?: string;
  accreditationNumber?: string;
  vehicleType?: string;
  licensePlate?: string;
  isRefrigerated?: boolean;
  corridor?: string;
}

export type ListingType = 'produce' | 'inputs' | 'service' | 'rfq' | 'freight_slot';

export type PriceIntegrityStatus = 'within_band' | 'watchlist' | 'flagged' | 'cleared' | 'suspended';

export interface NbsPriceBenchmark {
  id: string;
  commodityOrService: string;
  category: 'Grains' | 'Tubers' | 'Vegetables' | 'Inputs' | 'Agro Services' | 'Freight & Cold-Chain';
  unit: string;
  nbsBenchmarkNaira: number;
  minFairNaira: number;
  maxFairNaira: number;
  changePercent30d: number;
  trend: 'up' | 'down' | 'stable';
  referenceMarket: string;
  sourceAgency: string;
  lastSyncedAt: string;
}

export interface Listing {
  id: string;
  title: string;
  cropType: string;
  category: 'Grains' | 'Tubers' | 'Vegetables' | 'Fruits' | 'Inputs' | 'Processed' | 'Services' | 'Logistics';
  listingType?: ListingType;
  targetRoles?: NonGovParticipantRole[];
  price: number;
  unit: string;
  quantity: number;
  availableQuantity: number;
  minOrder: number;
  locationState: string;
  locationLga: string;
  sellerId: string;
  sellerName: string;
  sellerRole: UserRole;
  sellerVerified: boolean;
  imageUrl: string;
  rating: number;
  description: string;
  moistureContent?: string;
  grade?: string;
  serviceSpecs?: string;
  corridor?: string;
  nbsBenchmarkId?: string;
  nbsReferenceNaira?: number;
  nbsDeviationPercent?: number;
  priceIntegrityStatus?: PriceIntegrityStatus;
  regulatorNote?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  listingId: string;
  cropTitle: string;
  imageUrl: string;
  orderKind?: 'purchase' | 'service_booking' | 'rfq_commitment' | 'freight_booking';
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  transporterId?: string;
  transporterName?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  status: 'pending' | 'accepted' | 'in_transit' | 'delivered' | 'completed' | 'cancelled';
  trackingCode: string;
  originState: string;
  destinationState: string;
  isPerishable?: boolean;
  targetTempMinC?: number;
  targetTempMaxC?: number;
  createdAt: string;
  estimatedDeliveryDate: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'credit' | 'debit' | 'escrow_hold' | 'escrow_release';
  amount: number;
  description: string;
  category: 'Produce Sale' | 'Input Purchase' | 'Loan Disbursal' | 'Loan Repayment' | 'Freight Fee' | 'Wallet Top-up' | 'Withdrawal';
  timestamp: string;
  status: 'completed' | 'pending' | 'failed';
  reference: string;
}

export interface Wallet {
  balance: number;
  escrowBalance: number;
  creditLineAvailable: number;
  totalCreditLine: number;
}

export interface LoanApplication {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantRole: UserRole;
  applicantState: string;
  amount: number;
  durationMonths: number;
  purpose: string;
  collateral: string;
  status: 'pre_approved' | 'pending' | 'approved' | 'rejected';
  repaymentEstimate: number;
  interestRate: string;
  expectedRepaymentDate: string;
  createdAt: string;
}

export interface MarketPrice {
  id: string;
  crop: string;
  unit: string;
  priceNaira: number;
  changePercent: number;
  trend: 'up' | 'down' | 'stable';
  topState: string;
}

export interface WeatherInfo {
  state: string;
  tempCelsius: number;
  condition: string;
  humidityPercent: number;
  windSpeedKm: number;
  rainForecastPercent: number;
  advisoryText: string;
}

export interface BroadcastMessage {
  id: string;
  title: string;
  body: string;
  targetRole: 'all' | UserRole;
  targetState: string;
  senderName: string;
  createdAt: string;
  priority: 'info' | 'urgent' | 'critical';
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}

// ==========================================
// REAL-WORLD COOPERATIVE DOMAIN TYPES
// ==========================================

export interface CooperativeMember {
  id: string;
  name: string;
  phone: string;
  cluster: string;
  lga: string;
  state: string;
  farmSizeHectares: number;
  primaryCrops: string[];
  nin: string;
  kycStatus: 'verified' | 'pending' | 'unverified';
  totalAggregatedMT: number;
  loanBalanceNaira: number;
  creditLimitNaira: number;
  joinedDate: string;
  bankName?: string;
  accountNumber?: string;
  registryFarmerId?: string;
  registryStatus?: VerificationStatus;
  lastVerifiedDate?: string | null;
  farmsCount?: number;
}

export type GrainGrade = 'Grade A (Export/Industrial)' | 'Grade B (Standard Commercial)' | 'Grade C (Feed/Discounted)';

export interface WarehouseIntake {
  id: string;
  receiptNumber: string;
  farmerId: string;
  farmerName: string;
  clusterName: string;
  crop: string;
  bagCount: number;
  bagSizeKg: number;
  grossWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  netWeightMT: number;
  moistureContent: number; // e.g. 12.4%
  foreignMatterPercent: number; // e.g. 1.2%
  qualityGrade: GrainGrade;
  storageBin: string; // e.g. "Silo Delta-03"
  warehouseLocation: string; // e.g. "Abeokuta Agro Hub Depot"
  intakeOfficer: string;
  pricePerKgCalculated: number;
  totalValuationNaira: number;
  harvestDeductionNaira: number;
  freightFeeDeductedNaira?: number;
  netPayableToFarmerNaira: number;
  deliveryPassId?: string;
  passCode?: string;
  originFarmName?: string;
  originCoordinates?: string;
  transporterId?: string;
  transporterName?: string;
  vehiclePlateNumber?: string;
  isColdStorage?: boolean;
  storageTempC?: number;
  coldStorageDays?: number;
  coldStorageFeeNaira?: number;
  shelfLifeExtendedDays?: number;
  timestamp: string;
  status: 'weighed' | 'verified_in_silo' | 'dispatched';
}

export interface BulkInputCampaign {
  id: string;
  title: string;
  category: 'Fertilizer' | 'Certified Seeds' | 'Crop Protection' | 'Farming Tools';
  supplierName: string;
  unit: string;
  retailMarketPriceNaira: number;
  groupDiscountPriceNaira: number;
  savingsPercentage: number;
  minimumTargetUnits: number;
  committedUnits: number;
  deadlineDate: string;
  deliveryEstimatedDate: string;
  status: 'pooling' | 'negotiating' | 'ordered' | 'arrived_at_depot' | 'distributed';
  description: string;
  specifications: string;
  participatingMembers: {
    memberId: string;
    memberName: string;
    unitsRequested: number;
    paymentStatus: 'paid_cash' | 'financed_on_credit' | 'pending';
    distributed: boolean;
  }[];
}

export interface OfftakerContract {
  id: string;
  contractNumber: string;
  buyerName: string;
  buyerCompany: string;
  buyerContact: string;
  crop: string;
  requiredGrade: string;
  targetVolumeMT: number;
  fulfilledVolumeMT: number;
  agreedPricePerMT: number;
  totalContractValueNaira: number;
  escrowStatus: '100% Escrow Secured' | '30% Advance Escrowed' | 'Disbursed';
  deliveryDeadline: string;
  destinationWarehouse: string;
  status: 'active' | 'in_fulfillment' | 'fulfilled' | 'pending_dispatch';
  notes: string;
}

export interface MemberLoanRecord {
  id: string;
  memberId: string;
  memberName: string;
  cluster: string;
  cropSeason: string;
  loanType: 'Input Package (Fertilizer + Seeds)' | 'Tractor Mechanization' | 'Cash Working Capital';
  amountGrantedNaira: number;
  amountRepaidNaira: number;
  outstandingBalanceNaira: number;
  interestRatePercent: number;
  disbursedDate: string;
  dueDate: string;
  status: 'active' | 'partially_repaid' | 'fully_repaid' | 'overdue';
  harvestDeductionTonsCommitted: number;
}

// ==========================================
// REAL-WORLD FARMER DOMAIN MODELS
// ==========================================

export type CropGrowthStage = 'Land Prep' | 'Planting' | 'Vegetative' | 'Flowering' | 'Maturity' | 'Harvesting' | 'Post-Harvest';

export interface FarmPlot {
  id: string;
  farmerId: string;
  name: string;
  locationLGA: string;
  state: string;
  hectares: number;
  crop: string;
  variety: string;
  plantingDate: string;
  expectedHarvestDate: string;
  growthStage: CropGrowthStage;
  healthStatus: 'Excellent' | 'Good' | 'Attention Needed' | 'Pest Risk';
  soilType: string;
  expectedYieldMT: number;
  expectedYieldBags: number;
  notes: string;
  farmId?: string;
  plotCode?: string;
  verificationStatus?: VerificationStatus;
}

export type DeliveryAssignmentMode = 'verified_fleet' | 'open_pool' | 'self_haul';

export type DeliveryPassStatus =
  | 'open_for_dispatch'
  | 'assigned'
  | 'en_route_to_farm'
  | 'picked_up'
  | 'scheduled'
  | 'arrived_at_gate'
  | 'weighed'
  | 'settled';

export interface VerifiedTransporter {
  id: string;
  companyName: string;
  driverName: string;
  phone: string;
  vehicleType: string;
  maxCapacityMT: number;
  licensePlate: string;
  homeState: string;
  corridors: string[];
  ratePerMTNaira: number;
  baseDispatchFeeNaira: number;
  rating: number;
  completedTrips: number;
  verified: boolean;
  isRefrigerated?: boolean;
  reeferMinTempC?: number;
  reeferMaxTempC?: number;
}

export interface FarmerDeliveryPass {
  id: string;
  passCode: string; // e.g. "DP-83921"
  farmerId: string;
  farmerName: string;
  cooperativeName: string;
  originFarmId?: string;
  originFarmName?: string;
  originFarmCode?: string;
  originState?: string;
  originLga?: string;
  originCoordinates?: string;
  warehouseLocation: string;
  crop: string;
  estimatedBags: number;
  estimatedWeightMT: number;
  unitLabel?: string;
  deliveryDate: string;
  assignmentMode?: DeliveryAssignmentMode;
  transporterId?: string;
  transporterName?: string;
  transporterPhone?: string;
  vehicleType?: string;
  vehicleCapacityMT?: number;
  vehiclePlateNumber?: string;
  estimatedFreightFeeNaira?: number;
  requiresColdChain?: boolean;
  targetTempRange?: string;
  cargoTempC?: number;
  coldBookingId?: string;
  handoverPin?: string;
  handoverVerified?: boolean;
  freightSettled?: boolean;
  status: DeliveryPassStatus;
  milestoneTimestamps?: Partial<Record<DeliveryPassStatus, string>>;
  receiptId?: string;
  createdAt: string;
}

export interface NigerianBank {
  code: string;
  name: string;
}

// ==========================================
// INSTITUTIONAL ADMIN (FEDERAL PROGRAMME & ADP) MODELS
// ==========================================

export type GeopoliticalZone =
  | 'North Central'
  | 'North East'
  | 'North West'
  | 'South East'
  | 'South South'
  | 'South West';

export interface InputVoucherBatch {
  id: string;
  batchCode: string;
  programmeName: string;
  state: string;
  zone: GeopoliticalZone;
  lgaHub: string;
  inputCategory: 'Fertilizer' | 'Certified Seeds' | 'Crop Protection' | 'Mechanization';
  inputItem: string;
  unit: string;
  subsidizedPriceNaira: number;
  retailPriceNaira: number;
  subsidyRatePercent: number;
  allocatedUnits: number;
  redeemedUnits: number;
  biometricVerifiedCount: number;
  flaggedAnomalies: number;
  agroDealerName: string;
  status: 'Active' | 'Audit Hold' | 'Completed';
  season: string;
  lastAuditDate: string;
  anomalyNote?: string;
}

export interface ExtensionMission {
  id: string;
  missionCode: string;
  agentName: string;
  agentPhone: string;
  specialization: string;
  state: string;
  zone: GeopoliticalZone;
  lga: string;
  clusterTarget: string;
  priority: 'Routine' | 'Pest Alert' | 'Yield Audit' | 'Flood Response';
  status: 'Dispatched' | 'In Field' | 'Report Submitted';
  farmersReached: number;
  dispatchedDate: string;
  fieldSummary: string;
}

export interface StateImplementationStat {
  state: string;
  zone: GeopoliticalZone;
  adpAgency: string;
  readinessTier: 'Tier A' | 'Tier B' | 'Intervention';
  registeredSmallholders: number;
  vouchersAllocated: number;
  vouchersRedeemed: number;
  extensionAgentsActive: number;
  verifiedCooperatives: number;
  subsidizedYieldUpliftPercent: number;
  creditGuaranteedMillions: number;
}

export interface SubSectorMetric {
  id: string;
  subSector:
    | 'Arable Crops & Grains'
    | 'Horticulture & Cash Crops'
    | 'Livestock & Dairy'
    | 'Aquaculture & Fisheries'
    | 'Agro-Processing & Storage'
    | 'Mechanization & Irrigation';
  sharePercent: number;
  outputLabel: string;
  subsidyAllocatedBillions: number;
  yoyGrowthPercent: number;
  activeProgrammes: string;
  registeredEntities: number;
  keyFocus: string;
}

export interface CropPerformanceStat {
  crop: string;
  subSector: string;
  hectaresThousands: number;
  baselineYieldMTPerHa: number;
  subsidizedYieldMTPerHa: number;
  totalOutputMT: number;
  nationalTargetMT: number;
  subsidyImpactROI: string;
  topStates: string;
}

// ==========================================
// FARMER & FARM REGISTRY FOUNDATION
// ==========================================

export type VerificationStatus = 'Verified' | 'Provisional' | 'Unverified';

export interface Plot {
  id: string;
  plotCode: string;
  farmId: string;
  name: string;
  crop: string;
  variety: string;
  areaHectares: number;
  growthStage: CropGrowthStage;
  plantingDate: string;
  expectedHarvestDate?: string;
  expectedYieldMT?: number;
  soilType?: string;
  geoPolygonNote?: string;
}

export interface Farm {
  id: string;
  farmCode: string;
  farmerId: string;
  name: string;
  state: string;
  lga: string;
  community: string;
  sizeHectares: number;
  primaryCrops: string[];
  tenureType: 'Customary Freehold' | 'State Certificate of Occupancy' | 'Cooperative Lease' | 'Family Inheritance';
  irrigationType: 'Rain-fed' | 'Drip Irrigation' | 'Fadama Floodplain' | 'Solar Borehole';
  soilProfile?: string;
  coordinatesLabel?: string;
  gpsLat?: number;
  gpsLng?: number;
  gpsAccuracyMeters?: number;
  gpsCapturedAt?: string;
  gpsSource?: 'device_gps' | 'manual_entry';
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string | null;
  plots?: Plot[];
}

export interface Farmer {
  id: string;
  farmerCode: string;
  fullName: string;
  phone: string;
  nin: string;
  photoUrl?: string;
  gender: 'Female' | 'Male';
  state: string;
  lga: string;
  community: string;
  cooperativeName?: string;
  primaryCrops: string[];
  totalFarmSizeHectares: number;
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string | null;
  registeredDate: string;
  verifierName?: string;
  verificationNote?: string;
  linkedCoopMemberId?: string;
  farms: Farm[];
}

// ==========================================
// REGISTRY-GATED SUBSIDY & VOUCHER LEDGER
// ==========================================

export interface SubsidyTranche {
  id: string;
  trancheCode: string;
  programmeName: string;
  state: string;
  lgaHub: string;
  inputCategory: 'Fertilizer' | 'Certified Seeds' | 'Crop Protection';
  inputItem: string;
  unit: string;
  unitsPerHectareQuota: number;
  subsidizedPriceNaira: number;
  retailPriceNaira: number;
  allocatedUnits: number;
  redeemedUnits: number;
  agroDealerName: string;
  status: 'Active' | 'Paused' | 'Completed';
  season: string;
  lastUpdated: string;
}

export interface FarmerVoucherRecord {
  id: string;
  voucherCode: string;
  trancheId: string;
  trancheCode: string;
  inputItem: string;
  unit: string;
  farmerId: string;
  farmerCode: string;
  farmerName: string;
  nin: string;
  state: string;
  lga: string;
  farmId: string;
  farmName: string;
  totalHectares: number;
  verificationStatusSnapshot: VerificationStatus;
  allocatedUnits: number;
  subsidizedCostNaira: number;
  agroDealerName: string;
  status: 'Issued' | 'Redeemed' | 'Blocked';
  policyNote: string;
  issuedDate: string;
  redeemedDate: string | null;
}

export interface VoucherEligibilityResult {
  eligible: boolean;
  tier: 'Full Quota' | 'Provisional Cap (50%)' | 'Blocked';
  maxUnits: number;
  policyReason: string;
}

// ==========================================
// COLD-CHAIN & PERISHABLE LOGISTICS MODELS
// ==========================================

export type ColdSensorStatus = 'nominal' | 'warning' | 'breach';

export interface PerishableCropProfile {
  cropName: string;
  category: 'Vegetable' | 'Fruit' | 'Aquaculture' | 'Root';
  optimalTempMinC: number;
  optimalTempMaxC: number;
  optimalHumidityPercent: number;
  ambientShelfLifeHours: number;
  coldRoomShelfLifeDays: number;
  unitLabel: string;
  unitWeightKg: number;
  spoilageNote: string;
}

export interface ColdChamber {
  id: string;
  name: string;
  zoneType: 'Sub-Tropical Produce (10-13°C)' | 'Chiller (0-4°C)' | 'High-Humidity Veg (7-10°C)' | 'Blast Freezer (-18°C)';
  targetMinTempC: number;
  targetMaxTempC: number;
  currentTempC: number;
  humidityPercent: number;
  capacityCrates: number;
  occupiedCrates: number;
}

export interface ColdSolarTelemetry {
  solarKwOutput: number;
  batteryChargePercent: number;
  autonomyHoursRemaining: number;
  offGridStatus: 'Solar Charging' | 'Battery Reserve' | 'Hybrid Backup';
}

export interface ColdStorageFacility {
  id: string;
  facilityCode: string;
  name: string;
  scale: 'solar_pod' | 'large_warehouse';
  operatorName: string;
  state: string;
  lga: string;
  coordinatesLabel: string;
  capacityMT: number;
  totalCratesCapacity: number;
  occupiedCrates: number;
  dailyRatePerCrateNaira: number;
  sensorStatus: ColdSensorStatus;
  alertNote?: string;
  solarTelemetry?: ColdSolarTelemetry;
  chambers: ColdChamber[];
  supportedCrops: string[];
}

export interface ColdStorageBooking {
  id: string;
  bookingCode: string;
  farmerId: string;
  farmerName: string;
  originFarmName: string;
  facilityId: string;
  facilityName: string;
  facilityScale: 'solar_pod' | 'large_warehouse';
  chamberId: string;
  chamberName: string;
  crop: string;
  crateCount: number;
  weightMT: number;
  unitLabel: string;
  targetTempRange: string;
  currentTempC: number;
  dailyRateNaira: number;
  plannedDays: number;
  storedDate: string;
  ambientHoursLeft: number;
  chilledDaysRemaining: number;
  status: 'stored' | 'dispatch_booked' | 'in_cold_transit' | 'consolidated' | 'released';
  linkedPassCode?: string;
  coldEwrNumber?: string;
}

