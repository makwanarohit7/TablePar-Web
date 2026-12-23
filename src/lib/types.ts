export type RestaurantStatus = 'ACTIVE' | 'SUSPENDED';

export type RestaurantRole =
  | 'OWNER'
  | 'ADMIN'
  | 'CASHIER'
  | 'WAITER'
  | 'KITCHEN';

export type MembershipStatus = 'ACTIVE' | 'INACTIVE' | 'INVITED';

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING';

export type TaxClassification =
  | 'GST_5'
  | 'GST_12'
  | 'GST_18'
  | 'EXEMPT'
  | 'CUSTOM';

export type TaxMode = 'EXCLUSIVE' | 'INCLUSIVE';

export type OrderStatus = 'OPEN' | 'SENT' | 'COMPLETED' | 'CANCELLED';

export type KitchenStatus = 'PENDING' | 'PREPARING' | 'READY';

export type InvoiceStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'VOID';

export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'OTHER';

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
  fssaiNo?: string;
  upiId?: string;
  invoiceFooterNote?: string;
  logoUrl?: string;
  brandColor: string;
  status: RestaurantStatus;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  isPlatformAdmin: boolean;
  isActive: boolean;
}

export interface RestaurantMembership {
  id: string;
  restaurantId: string;
  userId: string;
  role: RestaurantRole;
  status: MembershipStatus;
  createdAt: string;
}

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  tableNumber: string;
  name?: string;
  capacity: number;
  status: TableStatus;
  sortOrder: number;
  isActive: boolean;
}

export interface Category {
  id: string;
  restaurantId: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  taxRate: number;
  taxType: TaxClassification;
  isAvailable: boolean;
  isActive: boolean;
}

export interface OrderItem {
  id: string;
  restaurantId: string;
  orderId: string;
  productId?: string;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  taxRateSnapshot: number;
  quantity: number;
  notes?: string;
  lineTotal: number;
}

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string;
  createdById: string;
  orderNumber: string;
  source?: 'POS' | 'QR_MENU' | 'EXPRESS';
  tokenNumber?: string;
  status: OrderStatus;
  kitchenStatus?: KitchenStatus;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  notes?: string;
  openedAt: string;
  closedAt?: string;
  items: OrderItem[];
}

export interface InvoiceLineItemSnapshot {
  productName: string;
  unitPrice: number;
  taxRate: number;
  quantity: number;
  notes?: string;
  lineTotal: number;
}

export interface Invoice {
  id: string;
  restaurantId: string;
  orderId: string;
  tableNumber: string;
  invoiceNumber: string;
  tokenNumber?: string;
  orderMode?: 'DINE_IN' | 'QR_SELF' | 'EXPRESS_COUNTER' | 'EXPRESS_PARCEL';
  cashierName?: string;
  customerName?: string;
  customerPhone?: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  roundOffAmount: number;
  grandTotal: number;
  paidAmount: number;
  status: InvoiceStatus;
  lineItemsSnapshot: InvoiceLineItemSnapshot[];
  reprintCount: number;
  voidReason?: string;
  voidedById?: string;
  voidedAt?: string;
  issuedAt: string;
}

export interface Payment {
  id: string;
  restaurantId: string;
  invoiceId: string;
  recordedById: string;
  method: PaymentMethod;
  amount: number;
  reference?: string;
  paidAt: string;
}

export interface RestaurantSetting {
  restaurantId: string;
  currency: string;
  timezone: string;
  invoicePrefix: string;
  nextInvoiceSeq: number;
  nextExpressToken?: number;
  taxMode: TaxMode;
  defaultTaxRate: number;
  enableRounding: boolean;
}

export interface AuditLog {
  id: string;
  restaurantId?: string;
  actorUserId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string;
  createdAt: string;
}

export type WaitlistStatus = 'WAITING' | 'SEATED' | 'CANCELLED' | 'NO_SHOW';

export interface WaitingCustomer {
  id: string;
  restaurantId: string;
  customerName: string;
  customerPhone?: string;
  partySize: number;
  notes?: string;
  status: WaitlistStatus;
  seatedTableId?: string;
  addedAt: string;
  seatedAt?: string;
}
