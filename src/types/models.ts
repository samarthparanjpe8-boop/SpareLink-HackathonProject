/**
 * Domain enums and entity models.
 * Mirrors section 12 (Database Design) of IMPLEMENTATION.md.
 * All timestamps are ISO-8601 date-time strings over the wire.
 */

export type ID = string;
export type ISODate = string;

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export type Role = "factory" | "supplier" | "admin";

export type SupplierType =
  | "general_dealer"
  | "industry_specialised"
  | "oem_supplier"
  | "industrial_distributor"
  | "authorised_dealer"
  | "repair_maintenance"
  | "refurbished_used"
  | "custom_manufacturing";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export type PartCondition = "new" | "refurbished" | "used";

export type AvailabilityStatus = "in_stock" | "low_stock" | "out_of_stock" | "made_to_order";

export type RequestStatus =
  | "pending"
  | "quoted"
  | "accepted"
  | "processing"
  | "completed"
  | "rejected"
  | "cancelled";

export type TransactionStatus = "confirmed" | "processing" | "completed" | "cancelled";

export type PaymentStatus = "not_implemented" | "pending" | "paid";

export type DeliveryStatus = "not_implemented" | "pending" | "dispatched" | "delivered";

export type NotificationType =
  | "request_new"
  | "request_quoted"
  | "request_accepted"
  | "request_rejected"
  | "request_status"
  | "ai_alert";

export type ConfidenceLevel = "high" | "medium" | "low" | "insufficient_data";

export type OrganisationType = "factory" | "supplier";

export type ChatParticipantRole = "factory" | "supplier";

export type ChatSender = "user" | "assistant";

export type ChatIntent =
  | "SEARCH_PARTS"
  | "FIND_SUPPLIERS"
  | "GET_TRANSACTION_HISTORY"
  | "ANALYSE_PURCHASES"
  | "PREDICT_DEMAND"
  | "GET_PENDING_REQUESTS"
  | "ANALYSE_INVENTORY"
  | "GET_RESTOCK_RECOMMENDATIONS"
  | "CLARIFY"
  | "GENERAL";

export type PartSortOption = "relevance" | "price_asc" | "price_desc" | "newest" | "distance";

export type SupplierSortOption = "verified_first" | "newest" | "alphabetical" | "distance";

/* ------------------------------------------------------------------ */
/* Shared value objects                                                */
/* ------------------------------------------------------------------ */

/** GeoJSON Point — coordinates are always [longitude, latitude]. */
export interface GeoPoint {
  type: "Point";
  coordinates: [number, number];
}

export interface Timestamped {
  createdAt: ISODate;
  updatedAt: ISODate;
}

/* ------------------------------------------------------------------ */
/* 1. User                                                             */
/* ------------------------------------------------------------------ */

export interface User extends Timestamped {
  _id: ID;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
}

/* ------------------------------------------------------------------ */
/* 2. Industry                                                         */
/* ------------------------------------------------------------------ */

export interface Industry {
  _id: ID;
  name: string;
  slug: string;
  description: string;
  /** Lucide icon key, e.g. "Tractor", "FlaskConical". */
  icon: string;
  subcategories: string[];
  relevantMachinery: string[];
  componentCategories: string[];
  isActive: boolean;
}

/* ------------------------------------------------------------------ */
/* 3. FactoryProfile                                                   */
/* ------------------------------------------------------------------ */

export interface ProcurementPreferences {
  preferredRadiusKm: number;
  preferredSupplierTypes: SupplierType[];
  alertLeadDays: number;
}

export interface FactoryProfile extends Timestamped {
  _id: ID;
  userId: ID;
  companyName: string;
  description?: string;
  industries: Industry[];
  machinery: string[];
  address: string;
  city: string;
  state: string;
  pinCode: string;
  location: GeoPoint;
  procurementPreferences: ProcurementPreferences;
  /** Populated when the API computes distance from a query origin. */
  distanceKm?: number;
}

/* ------------------------------------------------------------------ */
/* 4. SupplierProfile                                                  */
/* ------------------------------------------------------------------ */

export interface VerificationDocument {
  label: string;
  url: string;
}

export interface SupplierProfile extends Timestamped {
  _id: ID;
  userId: ID;
  businessName: string;
  description?: string;
  supplierType: SupplierType;
  industriesServed: Industry[];
  machinerySupported: string[];
  componentCategories: string[];
  brandsSupported: string[];
  servicesOffered: string[];
  address: string;
  city: string;
  state: string;
  pinCode: string;
  location: GeoPoint;
  gstNumber?: string;
  logoUrl?: string;
  verificationDocuments?: VerificationDocument[];
  verificationStatus: VerificationStatus;
  /** Populated when the API computes distance from a query origin. */
  distanceKm?: number;
}

/* ------------------------------------------------------------------ */
/* 5. SparePart                                                        */
/* ------------------------------------------------------------------ */

export interface SparePart extends Timestamped {
  _id: ID;
  /** SupplierProfile id in raw documents; populated in PartView. */
  supplierId: ID;
  name: string;
  partNumber: string;
  description: string;
  industryIds: ID[];
  machineryCategories: string[];
  componentCategory: string;
  manufacturer: string;
  specifications: Record<string, string>;
  images: string[];
  price: number;
  currency: string;
  availableQuantity: number;
  lowStockThreshold: number;
  minimumOrderQuantity: number;
  condition: PartCondition;
  availabilityStatus: AvailabilityStatus;
  isActive: boolean;
}

/** `GET /parts`, `GET /parts/:id`, `GET /search` shape: supplier + industries populated. */
export interface PartView extends Omit<SparePart, "supplierId" | "industryIds"> {
  supplierId: SupplierProfile;
  industryIds: Industry[];
  distanceKm?: number;
}

/* ------------------------------------------------------------------ */
/* 6. SparePartRequest                                                 */
/* ------------------------------------------------------------------ */

export interface StatusHistoryEntry {
  status: RequestStatus;
  changedBy: ID;
  note?: string;
  changedAt: ISODate;
}

export interface SparePartRequest extends Timestamped {
  _id: ID;
  /** Human-readable reference, e.g. REQ-2026-000142. */
  requestId: string;
  factoryId: ID;
  supplierId: ID;
  sparePartId: ID;
  industryId: ID;
  quantity: number;
  targetPrice?: number;
  quotedPrice?: number;
  deliveryLocation: string;
  requiredDeliveryDate?: ISODate;
  additionalRequirements?: string;
  status: RequestStatus;
  rejectionReason?: string;
  statusHistory: StatusHistoryEntry[];
}

/** Request with factory, supplier, part and industry populated. */
export interface RequestView extends Omit<SparePartRequest, "factoryId" | "supplierId" | "sparePartId" | "industryId"> {
  factoryId: FactoryProfile;
  supplierId: SupplierProfile;
  sparePartId: SparePart;
  industryId: Industry;
}

/* ------------------------------------------------------------------ */
/* 7. Transaction                                                      */
/* ------------------------------------------------------------------ */

export interface Transaction extends Timestamped {
  _id: ID;
  /** Human-readable reference, e.g. TXN-2026-000089. */
  transactionId: string;
  requestId: ID;
  factoryId: ID;
  supplierId: ID;
  sparePartId: ID;
  industryId: ID;
  /** Denormalised snapshot for fast aggregation. */
  componentCategory: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  transactionDate: ISODate;
  transactionStatus: TransactionStatus;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus;
}

/** Transaction with counterparties, part and industry populated. */
export interface TransactionView
  extends Omit<Transaction, "factoryId" | "supplierId" | "sparePartId" | "industryId" | "requestId"> {
  requestId: SparePartRequest | null;
  factoryId: FactoryProfile;
  supplierId: SupplierProfile;
  sparePartId: SparePart;
  industryId: Industry;
}

/* ------------------------------------------------------------------ */
/* 8. ChatConversation                                                 */
/* ------------------------------------------------------------------ */

/** Product card rendered inside chat — built from a verified SparePart record. */
export interface ChatPartCard {
  kind: "part";
  partId: ID;
  name: string;
  partNumber: string;
  manufacturer: string;
  componentCategory: string;
  condition: PartCondition;
  price: number;
  currency: string;
  minimumOrderQuantity: number;
  availableQuantity: number;
  availabilityStatus: AvailabilityStatus;
  supplierId: ID;
  supplierName: string;
  supplierCity: string;
  /** Present when computed against the factory's coordinates. */
  distanceKm?: number;
}

/** Supplier card rendered inside chat — built from a verified SupplierProfile record. */
export interface ChatSupplierCard {
  kind: "supplier";
  supplierId: ID;
  businessName: string;
  supplierType: SupplierType;
  verificationStatus: VerificationStatus;
  city: string;
  state: string;
  brandsSupported: string[];
  componentCategories: string[];
  distanceKm?: number;
}

/** Discriminated union stored on assistant messages (`cards: Array`). */
export type ChatCard = ChatPartCard | ChatSupplierCard;

export interface ChatLink {
  label: string;
  href: string;
}

export interface ChatMessage {
  /** Client-generated id for stable rendering keys. */
  id: ID;
  sender: ChatSender;
  content: string;
  intent?: ChatIntent;
  cards?: ChatCard[];
  links?: ChatLink[];
  createdAt: ISODate;
}

export interface ChatConversation {
  _id: ID;
  userId: ID;
  role: ChatParticipantRole;
  conversationTitle: string;
  messages: ChatMessage[];
  expiresAt?: ISODate;
  createdAt: ISODate;
  updatedAt: ISODate;
}

/* ------------------------------------------------------------------ */
/* 9. AIForecast                                                       */
/* ------------------------------------------------------------------ */

export interface HistoricalDataWindow {
  startDate: ISODate;
  endDate: ISODate;
  transactionCount: number;
}

export interface PredictedQuantity {
  expected: number;
  min: number;
  max: number;
}

export interface ConfidenceOrUncertainty {
  level: ConfidenceLevel;
  /** Undefined for insufficient_data, where no point forecast is emitted. */
  coefficientOfVariation?: number;
  note: string;
  requiredTransactions?: number;
  currentTransactions?: number;
}

export interface AIForecast {
  _id: ID;
  organisationId: ID;
  organisationType: OrganisationType;
  industryId: ID;
  sparePartId: ID;
  historicalDataWindow: HistoricalDataWindow;
  predictionHorizonDays: number;
  /** Undefined for insufficient_data; no point forecast is emitted. */
  predictedQuantity?: PredictedQuantity;
  predictedReorderDate?: ISODate;
  predictedDemand?: number;
  confidenceOrUncertainty: ConfidenceOrUncertainty;
  modelVersion: string;
  generatedAt: ISODate;
}

/* ------------------------------------------------------------------ */
/* 10. SavedSupplier                                                   */
/* ------------------------------------------------------------------ */

export interface SavedSupplier {
  _id: ID;
  factoryId: ID;
  supplierId: ID;
  createdAt: ISODate;
}

/* ------------------------------------------------------------------ */
/* 11. Notification                                                    */
/* ------------------------------------------------------------------ */

export interface Notification {
  _id: ID;
  userId: ID;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: ISODate;
  updatedAt: ISODate;
}

/* ------------------------------------------------------------------ */
/* Derived analytics value types                                       */
/* ------------------------------------------------------------------ */

/** Recharts-ready datum: every chart consumes `{ label, value, series? }`. */
export interface ChartPoint {
  label: string;
  value: number;
  series?: Record<string, number>;
}

export interface NamedValue {
  id?: string;
  label: string;
  value: number;
  secondaryValue?: number;
}

export interface MonthPoint {
  /** ISO month key, e.g. "2026-11". */
  month: string;
  label: string;
  value: number;
  /** Transaction count (volume) for the month. */
  volume: number;
}

export interface TopPartStat {
  sparePartId: ID;
  name: string;
  partNumber: string;
  componentCategory: string;
  quantity: number;
  orders: number;
  spend: number;
}
