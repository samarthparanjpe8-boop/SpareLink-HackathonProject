/**
 * API transport shapes, request payloads, query filters and response
 * envelopes. Derived from sections 13-20 of IMPLEMENTATION.md.
 */

import type {
  AIForecast,
  AvailabilityStatus,
  ChartPoint,
  ChatConversation,
  ChatIntent,
  ChatLink,
  ChatMessage,
  ChatPartCard,
  ChatSupplierCard,
  ConfidenceLevel,
  FactoryProfile,
  ID,
  ISODate,
  Industry,
  MonthPoint,
  Notification,
  NotificationType,
  OrganisationType,
  PartCondition,
  PartSortOption,
  PartView,
  ProcurementPreferences,
  RequestStatus,
  RequestView,
  SavedSupplier,
  SparePart,
  SparePartRequest,
  SupplierProfile,
  SupplierSortOption,
  SupplierType,
  TopPartStat,
  TransactionStatus,
  TransactionView,
  User,
  VerificationStatus,
} from "./models";

/* ------------------------------------------------------------------ */
/* Envelopes                                                           */
/* ------------------------------------------------------------------ */

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: Pagination;
}

export interface FieldErrors {
  [field: string]: string[] | undefined;
}

/** Normalised error payload every service call rejects with. */
export interface ApiErrorPayload {
  success: false;
  message: string;
  code?: string;
  fieldErrors?: Record<string, string[]>;
}

export interface RequestOptions {
  signal?: AbortSignal;
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterFactoryInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  description?: string;
  industries: ID[];
  machinery: string[];
  address: string;
  city: string;
  state: string;
  pinCode: string;
  /** [longitude, latitude] */
  coordinates: [number, number];
}

export interface RegisterSupplierInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  businessName: string;
  description?: string;
  supplierType: SupplierType;
  industriesServed: ID[];
  machinerySupported: string[];
  componentCategories: string[];
  brandsSupported: string[];
  servicesOffered: string[];
  address: string;
  city: string;
  state: string;
  pinCode: string;
  /** [longitude, latitude] */
  coordinates: [number, number];
  gstNumber?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  profile: FactoryProfile | SupplierProfile;
}

export interface MeResponse {
  user: User;
  profile: FactoryProfile | SupplierProfile;
}

/* ------------------------------------------------------------------ */
/* Profiles                                                            */
/* ------------------------------------------------------------------ */

export interface UpdateFactoryProfileInput {
  companyName?: string;
  description?: string;
  industries?: ID[];
  machinery?: string[];
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  coordinates?: [number, number];
  contactName?: string;
  contactPhone?: string;
  procurementPreferences?: Partial<ProcurementPreferences>;
}

export interface UpdateSupplierProfileInput {
  businessName?: string;
  description?: string;
  supplierType?: SupplierType;
  industriesServed?: ID[];
  machinerySupported?: string[];
  componentCategories?: string[];
  brandsSupported?: string[];
  servicesOffered?: string[];
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  coordinates?: [number, number];
  gstNumber?: string;
  contactName?: string;
  contactPhone?: string;
}

/* ------------------------------------------------------------------ */
/* Industries                                                          */
/* ------------------------------------------------------------------ */

export interface IndustryListParams {
  search?: string;
}

export interface IndustryDetail extends Industry {
  activeSupplierCount: number;
  activePartCount: number;
}

export interface IndustryCategories {
  subcategories: string[];
  relevantMachinery: string[];
  componentCategories: string[];
}

export interface SupplierTypeMeta {
  code: SupplierType;
  label: string;
  description: string;
}

/** Computed from the live database — never hardcoded in the UI. */
export interface PlatformStats {
  totalIndustries: number;
  totalSuppliers: number;
  verifiedSuppliers: number;
  totalActiveParts: number;
  totalConfirmedTransactions: number;
  totalCities: number;
  totalFactories?: number;
}

/* ------------------------------------------------------------------ */
/* Suppliers                                                           */
/* ------------------------------------------------------------------ */

export interface SupplierListParams {
  industryId?: ID;
  supplierType?: SupplierType;
  category?: string;
  brand?: string;
  city?: string;
  state?: string;
  verified?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  search?: string;
  page?: number;
  limit?: number;
  sort?: SupplierSortOption;
}

export interface SupplierDetail {
  supplier: SupplierProfile;
  listings: PartView[];
  pagination: Pagination;
}

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

export interface PartListParams {
  q?: string;
  industryId?: ID;
  componentCategory?: string;
  supplierType?: SupplierType;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  availabilityStatus?: AvailabilityStatus;
  condition?: PartCondition;
  city?: string;
  state?: string;
  verifiedOnly?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: PartSortOption;
  page?: number;
  limit?: number;
}

export interface PartFacets {
  categories: string[];
  brands: string[];
}

export interface PartListResponse extends PaginatedResponse<PartView> {
  facets: PartFacets;
}

export interface PartInput {
  name: string;
  partNumber: string;
  description: string;
  industryIds: ID[];
  machineryCategories: string[];
  componentCategory: string;
  manufacturer: string;
  specifications: Record<string, string>;
  images?: string[];
  price: number;
  currency?: string;
  availableQuantity: number;
  lowStockThreshold?: number;
  minimumOrderQuantity?: number;
  condition: PartCondition;
  /** Only `made_to_order` can be forced; otherwise derived from stock. */
  availabilityStatus?: AvailabilityStatus;
}

export type UpdatePartInput = Partial<PartInput> & { isActive?: boolean };

export interface StockUpdateInput {
  availableQuantity?: number;
  lowStockThreshold?: number;
}

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

export interface CreateRequestInput {
  sparePartId: ID;
  quantity: number;
  targetPrice?: number;
  deliveryLocation: string;
  requiredDeliveryDate?: ISODate;
  additionalRequirements?: string;
}

export interface RequestListParams {
  status?: RequestStatus;
  industryId?: ID;
  page?: number;
  limit?: number;
}

export interface QuoteRequestInput {
  quotedPrice: number;
  note?: string;
}

export interface AcceptRequestInput {
  /** Optional counter-price agreed on acceptance; falls back to quoted/target/listed price. */
  quotedPrice?: number;
  note?: string;
}

export interface RejectRequestInput {
  rejectionReason: string;
}

export interface RequestStatusUpdateInput {
  status: "quoted" | "processing" | "completed";
  quotedPrice?: number;
  note?: string;
}

export interface CancelRequestInput {
  note?: string;
}

export interface AcceptRequestResponse {
  request: RequestView;
  transaction: TransactionView;
}

export interface DeletePartResponse {
  _id: ID;
  softDeleted: boolean;
}

export interface MarkAllReadResponse {
  updated: number;
}

/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */

export interface TransactionListParams {
  fromDate?: ISODate;
  toDate?: ISODate;
  industryId?: ID;
  category?: string;
  status?: TransactionStatus;
  counterpartyId?: ID;
  page?: number;
  limit?: number;
}

/* ------------------------------------------------------------------ */
/* Saved suppliers & notifications                                     */
/* ------------------------------------------------------------------ */

export interface SavedSupplierView extends SavedSupplier {
  supplier: SupplierProfile;
}

export interface NotificationListResponse {
  unreadCount: number;
  data: Notification[];
}

export interface NotificationInput {
  userId: ID;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}

/* ------------------------------------------------------------------ */
/* Factual analytics (`/analytics/*`)                                  */
/* ------------------------------------------------------------------ */

export interface RequestStatusCounts {
  all: number;
  pending: number;
  quoted: number;
  accepted: number;
  processing: number;
  completed: number;
  rejected: number;
  cancelled: number;
}

export interface FactoryAnalytics {
  totalRequests: number;
  requestStatusCounts: RequestStatusCounts;
  confirmedTransactions: number;
  totalSpend: number;
  averageOrderValue: number;
  topParts: TopPartStat[];
  spendByIndustry: ChartPoint[];
  spendByCategory: ChartPoint[];
  monthlySpendTrend: MonthPoint[];
  supplierDistribution: ChartPoint[];
}

export interface SupplierCustomerSummary {
  factoryId: ID;
  companyName: string;
  city: string;
  industries: string[];
  requestCount: number;
  confirmedTransactions: number;
  totalRevenue: number;
  lastOrderDate?: ISODate;
}

export interface SupplierAnalytics {
  totalListings: number;
  activeProducts: number;
  lowStockProducts: number;
  pendingRequests: number;
  acceptedRequests: number;
  processingRequests: number;
  completedTransactions: number;
  confirmedTransactions: number;
  totalRevenue: number;
  averageOrderValue: number;
  mostRequestedParts: TopPartStat[];
  demandByIndustry: ChartPoint[];
  revenueByCategory: ChartPoint[];
  monthlyRevenueTrend: MonthPoint[];
  stockMovementSummary: {
    inStock: number;
    lowStock: number;
    outOfStock: number;
    madeToOrder: number;
    stockValue: number;
  };
  customers: SupplierCustomerSummary[];
}

/* ------------------------------------------------------------------ */
/* SpareLink Intelligence (`/ai/*`)                                    */
/* ------------------------------------------------------------------ */

/** One point of the historical-to-predicted chart. */
export interface ForecastChartPoint {
  label: string;
  /** Actual historical demand; null in future periods. */
  actual: number | null;
  /** Model estimate; null in historical periods (except the bridge month). */
  predicted: number | null;
  /** Uncertainty band around the estimate. */
  lower?: number | null;
  upper?: number | null;
}

export interface ForecastPartRef {
  _id: ID;
  name: string;
  partNumber: string;
  componentCategory: string;
  manufacturer?: string;
  supplierId?: ID;
  price?: number;
  currency?: string;
  condition?: PartCondition;
}

export interface DemandForecastSeries {
  sparePartId: ID;
  sparePart: ForecastPartRef;
  industryId: ID;
  industryName: string;
  sufficientData: boolean;
  transactionCount: number;
  requiredTransactions: number;
  historicalWindow: { startDate: ISODate; endDate: ISODate };
  confidence: ConfidenceLevel;
  confidenceNote: string;
  averageIntervalDays?: number;
  averageQuantity?: number;
  lastTransactionDate?: ISODate;
  predictedReorderDate?: ISODate;
  daysUntilReorder?: number;
  predictionHorizonDays: number;
  predictedQuantity?: { expected: number; min: number; max: number };
  predictedDemand?: number;
  estimatedExpenditure?: number;
  /** Recharts series: solid actuals then dashed estimate with band. */
  series: ForecastChartPoint[];
  explanation?: string;
  outlierAdjusted?: boolean;
  seasonalityDetected: boolean;
  seasonalityNote?: string;
  modelVersion: string;
  generatedAt: ISODate;
  disclaimer: string;
}

export interface ReorderRecommendation {
  sparePart: ForecastPartRef;
  industryName: string;
  history: {
    confirmedTransactions: number;
    lastPurchaseDate: ISODate;
    averageIntervalDays: number;
  };
  prediction: {
    predictedReorderDate: ISODate;
    daysUntilReorder: number;
    predictedQuantityRange: { expected: number; min: number; max: number };
    estimatedExpenditure: number;
    confidence: Exclude<ConfidenceLevel, "insufficient_data">;
    disclaimer: string;
  };
  explanation: string;
}

export interface ReorderRecommendationsResponse {
  success: true;
  hasSufficientData: boolean;
  minimumTransactionsRequired: number;
  data: ReorderRecommendation[];
}

export interface TransactionAnalysis {
  organisationType: OrganisationType;
  totalVolume: number;
  totalValue: number;
  confirmedTransactions: number;
  averageOrderValue: number;
  averagePurchaseIntervalDays?: number;
  topParts: TopPartStat[];
  monthlyTrend: MonthPoint[];
  byIndustry: ChartPoint[];
  byCategory: ChartPoint[];
  byCounterparty: ChartPoint[];
  averageIntervals: {
    sparePartId: ID;
    name: string;
    partNumber: string;
    averageIntervalDays: number;
    orders: number;
  }[];
}

export interface InsightsPayload {
  historical: TransactionAnalysis;
  topForecasts: DemandForecastSeries[];
  insufficientParts: DemandForecastSeries[];
  aiSummary: string;
  hasSufficientData: boolean;
  minimumTransactionsRequired: number;
}

export interface TransactionAnalysisResponse {
  success: true;
  data: TransactionAnalysis;
}

export interface DemandForecastResponse {
  success: true;
  hasSufficientData: boolean;
  minimumTransactionsRequired: number;
  data: DemandForecastSeries[];
}

/** Privacy-gated aggregate: only slices with >= minimumContributingFactories are returned. */
export interface IndustryDemandSlice {
  industryId: ID;
  industryName: string;
  category?: string;
  direction: "up" | "down" | "flat";
  growthPercent: number;
  currentQuarterQuantity: number;
  previousQuarterQuantity: number;
  distinctFactories: number;
  periodLabel: string;
  narrative: string;
}

export interface IndustryDemandResponse {
  success: true;
  minimumContributingFactories: number;
  suppressedSliceCount: number;
  data: IndustryDemandSlice[];
}

export interface RestockAlert {
  sparePart: ForecastPartRef;
  currentStock: number;
  predictedNext30DaysDemand: number;
  stockoutRiskScore: number;
  urgency: "high" | "medium" | "low";
  message: string;
}

export interface SlowMovingSku {
  sparePart: ForecastPartRef;
  daysSinceLastSale: number | null;
  stockOnHand: number;
  stockValue: number;
}

export interface SupplierInsights {
  restockAlerts: RestockAlert[];
  slowMovingSkus: SlowMovingSku[];
  highDemandIndustries: ChartPoint[];
  forecasts: DemandForecastSeries[];
  insufficientParts: DemandForecastSeries[];
  aiSummary: string;
}

export interface SupplierInsightsResponse {
  success: true;
  data: SupplierInsights;
}

/* ------------------------------------------------------------------ */
/* Chat (SpareLink AI Assistant)                                       */
/* ------------------------------------------------------------------ */

export type SuggestedPrompt = string;

export interface ChatRequest {
  message: string;
  conversationId?: ID;
}

export interface ChatResponse {
  conversationId: ID;
  reply: string;
  intent: ChatIntent;
  /** Structured cards from verified records — never parsed from `reply`. */
  cards: {
    parts: ChatPartCard[];
    suppliers: ChatSupplierCard[];
  };
  links: ChatLink[];
  message: ChatMessage[];
  createdAt: ISODate;
}

export interface ChatHistoryResponse {
  data: ChatConversation[];
}

/* ------------------------------------------------------------------ */
/* Misc view models                                                    */
/* ------------------------------------------------------------------ */

export interface PartDetailResponse {
  part: PartView;
  relatedParts?: PartView[];
}

export interface RequestCounts {
  byStatus: Record<RequestStatus, number>;
}

export interface SavedSuppliersResponse {
  data: SavedSupplierView[];
}

export type { AIForecast, SparePart, SparePartRequest, TransactionStatus, VerificationStatus };
