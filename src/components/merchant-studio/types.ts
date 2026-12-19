export type NavId =
  | 'dashboard'
  | 'merchants'
  | 'providers'
  | 'spaces'
  | 'tiers'
  | 'requests'
  | 'bookings'
  | 'inventory'
  | 'payments'
  | 'matching'
  | 'communications'
  | 'retrievals'
  | 'disputes'
  | 'analytics'
  | 'revenue'
  | 'booking-reports'
  | 'provider-performance'
  | 'settings'
  | 'pricing'
  | 'notifications'
  | 'support';

export type CurrencyCode = 'GBP' | 'USD' | 'NGN';

export type MerchantStatus = 'Active' | 'Pending' | 'Suspended' | 'Inactive';

export type ProviderVerificationStatus =
  | 'Verified'
  | 'Pending Verification'
  | 'Docs Requested'
  | 'Rejected';

export type ProviderStatus = 'Active' | 'Inactive' | 'Suspended';

export type StorageCategory =
  | 'Room Storage'
  | 'Shop Storage'
  | 'Commercial Store'
  | 'Small Warehouse'
  | 'Medium Warehouse'
  | 'Large Warehouse'
  | 'Other Storage Facilities';

export type SpaceAvailability = 'Available' | 'Occupied' | 'Partially Occupied' | 'Unavailable';
export type SpaceVerification = 'Approved' | 'Pending Approval' | 'Rejected';
export type ListingOrigin = 'Provider Submitted' | 'Admin Added';

export type RequestStatus =
  | 'New'
  | 'Under Review'
  | 'Approved for Matching'
  | 'Awaiting Provider'
  | 'Matched'
  | 'Completed'
  | 'Rejected';

export type BookingStatus =
  | 'Confirmed'
  | 'In Storage'
  | 'Pending Check-In'
  | 'Retrieval Scheduled'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus = 'Paid' | 'Pending' | 'Overdue' | 'Refunded';

export type RetrievalStatus = 'Requested' | 'Scheduled' | 'In Progress' | 'Released' | 'Cancelled';

export type DisputeStatus = 'Open' | 'Investigating' | 'Escalated' | 'Resolved';

export interface Merchant {
  id: string;
  businessName: string;
  contactPerson: string;
  email: string;
  phone: string;
  category: string;
  address: string;
  city: string;
  registrationDate: string;
  status: MerchantStatus;
  notes: string;
}

export interface VerificationDoc {
  id: string;
  name: string;
  type: 'ID Document' | 'Business Registration' | 'Property Authorization';
  uploadedAt: string;
  status: 'Verified' | 'Pending' | 'Action Required';
  fileSize: string;
}

export interface Provider {
  id: string;
  businessName: string;
  contactPerson: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  providerType: 'Individual' | 'Commercial Business' | 'Logistics Operator';
  verificationStatus: ProviderVerificationStatus;
  status: ProviderStatus;
  registeredAt: string;
  rating: number;
  reviewCount: number;
  completedBookings: number;
  cancelledBookings: number;
  revenueGenerated: number;
  documents: VerificationDoc[];
}

export interface StorageSpace {
  id: string;
  name: string;
  providerId: string;
  category: StorageCategory;
  location: string;
  fullAddress: string;
  description: string;
  totalCapacitySqm: number;
  availableCapacitySqm: number;
  dimensions: string;
  pricePerMonth: number;
  pricePerPalletWeek: number;
  availability: SpaceAvailability;
  verification: SpaceVerification;
  origin: ListingOrigin;
  conditions: string[];
  securityFeatures: string[];
  accessibility: string;
  photos: string[];
  blockedDates: number[]; // Day indices in current month for availability calendar
  bookedDates: number[];
  createdAt: string;
}

export interface StorageRequest {
  id: string;
  merchantId: string;
  productName: string;
  productCategory: string;
  productDescription: string;
  quantity: number;
  unitLabel: string;
  requiredCapacitySqm: number;
  estimatedDimensions: string;
  specialRequirements: string[];
  preferredLocation: string;
  durationMonths: number;
  preferredStartDate: string;
  instructions: string;
  submittedAt: string;
  status: RequestStatus;
  productPhotos: string[];
  matchedSpaceId?: string;
  assignedProviderId?: string;
  maxMonthlyBudget: number;
}

export interface StorageBooking {
  id: string;
  requestId: string;
  merchantId: string;
  providerId: string;
  spaceId: string;
  allocatedSqm: number;
  startDate: string;
  endDate: string;
  monthlyRate: number;
  commissionAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  checkInCode: string;
}

export interface InventoryItem {
  id: string;
  bookingId: string;
  merchantId: string;
  spaceId: string;
  sku: string;
  productName: string;
  quantity: number;
  unit: string;
  receivedDate: string;
  condition: 'Optimal' | 'Sealed' | 'Fragile' | 'Inspection Needed';
  zone: string;
}

export interface TransactionRecord {
  id: string;
  bookingId: string;
  merchantId: string;
  providerId: string;
  date: string;
  type: 'Booking Payment' | 'Provider Payout' | 'Extension Fee' | 'Refund';
  grossAmount: number;
  commission: number;
  netAmount: number;
  method: 'Bank Transfer' | 'Card Payment' | 'Direct Debit';
  status: PaymentStatus;
}

export interface RetrievalRequest {
  id: string;
  bookingId: string;
  merchantId: string;
  spaceId: string;
  itemsSummary: string;
  quantity: number;
  requestedDate: string;
  scheduledSlot: string;
  pickupType: 'Merchant Courier' | 'SpaciMore Logistics' | 'Self Pickup';
  status: RetrievalStatus;
}

export interface DisputeTicket {
  id: string;
  bookingId: string;
  merchantId: string;
  providerId: string;
  subject: string;
  category: 'Damaged Goods' | 'Access Delay' | 'Billing Discrepancy' | 'Capacity Variance';
  priority: 'High' | 'Medium' | 'Low';
  openedAt: string;
  status: DisputeStatus;
  description: string;
  resolutionNote?: string;
}

export interface ProviderMessageThread {
  id: string;
  providerId: string;
  subject: string;
  unread: boolean;
  lastUpdated: string;
  messages: {
    id: string;
    sender: 'SpaciMore Ops' | 'Provider';
    text: string;
    timestamp: string;
  }[];
}

export interface ActivityEvent {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'merchant' | 'provider' | 'request' | 'booking' | 'inventory' | 'retrieval' | 'payment';
  targetNav: NavId;
  targetId?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetNav: NavId;
}

export interface StoragePackageTier {
  id: 'passive' | 'active' | 'hfc' | 'sfs';
  name: string;
  subtitle: string;
  monthlyUsd: number;
  billingLabel: string;
  weightFeePerKgUsd: number;
  minWeightKg: number;
  weightLocked: boolean;
  description: string;
  includedFeatures: string[];
  fulfillmentModel: string;
  idealFor: string;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  defaultCurrency: CurrencyCode;
  exchangeRateNgnPerUsd: number;
  fixedServiceFeeNgn: number;
  autoMatchSuggestions: boolean;
  requireDualVerification: boolean;
  emailAlertsEnabled: boolean;
  smsAlertsEnabled: boolean;
  disputeEscalationHours: number;
  merchantCommissionPct: number;
  providerCommissionPct: number;
  minBookingDays: number;
  insuranceFeePct: number;
  retrievalHandlingFee: number;
}
