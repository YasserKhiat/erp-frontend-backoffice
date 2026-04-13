/* ============================================
   Entity Types — Mapped from Prisma Schema
   ============================================ */

import type {
  UserRole,
  OrderStatus,
  OrderType,
  TableStatus,
  PaymentMethod,
  PaymentStatus,
  StockMovementType,
  SupplierOrderStatus,
  ReservationStatus,
  EmploymentStatus,
  ContractType,
  AttendanceStatus,
  AbsenceStatus,
  ExpenseCategory,
  ReviewType,
  BankMovementType,
} from '../constants';

/* ── API Envelope ── */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
}

export interface ApiError {
  success: false;
  error: string;
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

/* ── User / Auth ── */

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: Pick<User, 'id' | 'email' | 'fullName' | 'role'>;
}

export interface LoginPayload {
  email: string;
  password: string;
}

/* ── Menu ── */

export interface Category {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  menuItems?: MenuItem[];
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  isAvailable: boolean;
  vegetarian: boolean;
  halal: boolean;
  glutenFree: boolean;
  categoryId: string;
  category?: Category;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuItemPayload {
  name: string;
  description?: string;
  price: number;
  isAvailable?: boolean;
  vegetarian?: boolean;
  halal?: boolean;
  glutenFree?: boolean;
  categoryId: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantityNeeded: number;
  ingredient?: Ingredient;
}

export interface MenuItemRecipe {
  menuItem: MenuItem;
  ingredients: RecipeIngredient[];
}

export interface MenuItemMargin {
  menuItemId: string;
  name: string;
  price: number;
  estimatedCost: number;
  margin: number;
  marginPercent: number;
}

export interface FormulaBundle {
  id: string;
  name: string;
  description?: string;
  price: number;
  isAvailable: boolean;
  items: FormulaBundleItem[];
  createdAt: string;
  updatedAt: string;
}

export interface FormulaBundleItem {
  id: string;
  bundleId: string;
  menuItemId: string;
  quantity: number;
  menuItem?: MenuItem;
}

/* ── Inventory ── */

export interface Ingredient {
  id: string;
  name: string;
  imageUrl?: string;
  unit: string;
  minStockLevel: number;
  defaultSupplierId?: string;
  defaultSupplier?: Supplier;
  createdAt: string;
  updatedAt: string;
  inventory?: Inventory;
}

export interface Inventory {
  id: string;
  ingredientId: string;
  currentStock: number;
  updatedAt: string;
  ingredient?: Ingredient;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
  createdAt: string;
  ingredient?: Ingredient;
}

export interface CreateIngredientPayload {
  name: string;
  unit: string;
  minStockLevel: number;
  initialStock: number;
  defaultSupplierId?: string;
}

export interface StockMovementPayload {
  ingredientId: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
}

/* ── Orders ── */

export interface Order {
  id: string;
  orderNumber: number;
  customerId?: string;
  employeeId?: string;
  status: OrderStatus;
  orderType: OrderType;
  tableNumber?: number;
  tableId?: string;
  notes?: string;
  billNumber?: string;
  billedAt?: string;
  subtotal: number;
  loyaltyDiscount: number;
  tax: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  employee?: User;
  table?: DiningTable;
  items: OrderItem[];
  payments?: Payment[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  menuItem?: MenuItem;
}

/* ── Tables ── */

export interface DiningTable {
  id: string;
  code: string;
  seats: number;
  status: TableStatus;
  assignedWaiterId?: string;
  assignedWaiter?: User;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTablePayload {
  code: string;
  seats: number;
}

/* ── Reservations ── */

export interface Reservation {
  id: string;
  userId?: string;
  tableId: string;
  guestCount: number;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  notes?: string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  table?: DiningTable;
}

export interface CreateReservationPayload {
  tableId: string;
  guestCount: number;
  startAt: string;
  endAt: string;
  notes?: string;
}

/* ── Payments ── */

export interface Payment {
  id: string;
  orderId: string;
  userId?: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef?: string;
  isReconciled: boolean;
  createdAt: string;
  updatedAt: string;
  order?: Order;
  user?: User;
}

export interface CashClosing {
  id: string;
  closedDate: string;
  expectedCash: number;
  actualCash: number;
  discrepancy: number;
  totalRevenue: number;
  totalPayments: number;
  isReconciled: boolean;
  closedById?: string;
  notes?: string;
  createdAt: string;
}

export interface TreasurySummary {
  totalRevenue: number;
  byMethod: Record<string, number>;
  periodStart: string;
  periodEnd: string;
}

/* ── Procurement ── */

export interface Supplier {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierCatalogItem {
  id: string;
  supplierId: string;
  ingredientId: string;
  supplierSku?: string;
  unit?: string;
  leadTimeDays?: number;
  unitPrice: number;
  isActive: boolean;
  supplier?: Supplier;
  ingredient?: Ingredient;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierOrder {
  id: string;
  supplierId: string;
  status: SupplierOrderStatus;
  notes?: string;
  orderedAt: string;
  receivedAt?: string;
  totalAmount: number;
  supplier?: Supplier;
  items: SupplierOrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SupplierOrderItem {
  id: string;
  supplierOrderId: string;
  ingredientId: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  ingredient?: Ingredient;
}

/* ── Personnel ── */

export interface Employee {
  id: string;
  userId?: string;
  fullName: string;
  email?: string;
  phone?: string;
  position: string;
  employmentStatus: EmploymentStatus;
  hireDate: string;
  baseSalary: number;
  contractType: ContractType;
  createdAt: string;
  updatedAt: string;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  checkInAt?: string;
  checkOutAt?: string;
  status: AttendanceStatus;
  notes?: string;
  employee?: Employee;
  createdAt: string;
}

export interface Absence {
  id: string;
  employeeId: string;
  date: string;
  reason: string;
  status: AbsenceStatus;
  employee?: Employee;
  createdAt: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  periodStart: string;
  periodEnd: string;
  grossSalary: number;
  cnssDeduction: number;
  taxDeduction: number;
  otherDeduction: number;
  netSalary: number;
  notes?: string;
  employee?: Employee;
  createdAt: string;
}

/* ── Finance ── */

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  paidById?: string;
  notes?: string;
  paidBy?: User;
  createdAt: string;
}

export interface RevenueData {
  period: string;
  revenue: number;
  orderCount: number;
}

export interface ProfitData {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
}

/* ── Reviews ── */

export interface Review {
  id: string;
  userId: string;
  orderId: string;
  orderItemId?: string;
  menuItemId?: string;
  type: ReviewType;
  rating: number;
  comment?: string;
  user?: User;
  menuItem?: MenuItem;
  createdAt: string;
}

/* ── Dashboard ── */

export interface DashboardOverview {
  filters: {
    period: string;
    from: string | null;
    to: string | null;
    categoryId: string | null;
    orderType: string | null;
    employeeId: string | null;
  };
  revenue: number;
  numberOfOrders: number;
  bestSellingItems: Array<{
    menuItemId: string;
    name: string;
    soldQuantity: number;
  }>;
  stockAlerts: Array<{
    ingredientId: string;
    name: string;
    currentStock: number;
    minStockLevel: number;
  }>;
  monthlyProfitEstimate: number;
  averageTicket: number;
  tableOccupancyRate: number;
  profitabilityByDish: Array<{
    menuItemId: string;
    name: string;
    revenue: number;
    estimatedCost: number;
    profit: number;
  }>;
  profitabilityByServer: Array<{
    employeeId: string;
    employeeName: string;
    revenue: number;
    orderCount: number;
    profit: number;
  }>;
}

/* ── Bank / Reconciliation ── */

export interface BankMovement {
  id: string;
  movementDate: string;
  amount: number;
  type: BankMovementType;
  reference?: string;
  notes?: string;
  isReconciled: boolean;
  createdAt: string;
}

export interface ReconciliationSession {
  id: string;
  periodStart: string;
  periodEnd: string;
  expectedTotal: number;
  bankTotal: number;
  discrepancy: number;
  reconciledPayments: number;
  reconciledClosings: number;
  createdAt: string;
}

/* ── Notifications ── */

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR';
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

