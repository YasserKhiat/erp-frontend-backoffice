/* ============================================
   API Endpoint Constants
   ============================================ */

export const endpoints = {
  /* ── Auth ── */
  auth: {
    login: '/auth/login',
    register: '/auth/register',
  },

  /* ── Dashboard ── */
  dashboard: {
    overview: '/dashboard/overview',
    report: '/dashboard/report',
    exportPdf: '/dashboard/report/export/pdf',
    exportExcel: '/dashboard/report/export/excel',
  },

  /* ── Menu ── */
  menu: {
    list: '/menu',
    detail: (id: string) => `/menu/${id}`,
    create: '/menu/items',
    delete: (id: string) => `/menu/items/${id}`,
    image: (id: string) => `/menu/${id}/image`,
    recipe: (id: string) => `/menu/items/${id}/recipe`,
    margin: (id: string) => `/menu/items/${id}/margin`,
    categories: '/menu/categories',
    createCategory: '/menu/categories',
    formulas: '/menu/formulas',
    createFormula: '/menu/formulas',
  },

  /* ── Categories ── */
  categories: {
    list: '/categories',
  },

  /* ── Inventory ── */
  inventory: {
    list: '/inventory',
    createIngredient: '/inventory/ingredients',
    deleteIngredient: (id: string) => `/inventory/ingredients/${id}`,
    movement: '/inventory/movements',
    lowStock: '/inventory/alerts/low-stock',
    movementHistory: '/inventory/movements/history',
  },

  /* ── Ingredients ── */
  ingredients: {
    list: '/ingredients',
    image: (id: string) => `/ingredients/${id}/image`,
  },

  orders: {
    list: '/orders',
    history: '/orders/history',
    create: '/orders',
    cart: '/orders/cart',
    cartCreateItem: '/orders/cart/items',
    cartUpdateItem: (cartItemId: string) => `/orders/cart/items/${cartItemId}`,
    cartRemoveItem: (cartItemId: string) => `/orders/cart/items/${cartItemId}`,
    cartClear: '/orders/cart/clear',
    detail: (id: string) => `/orders/${id}`,
    updateStatus: (id: string) => `/orders/${id}/status`,
    updateItem: (orderId: string, itemId: string) => `/orders/${orderId}/items/${itemId}`,
    removeItem: (orderId: string, itemId: string) => `/orders/${orderId}/items/${itemId}`,
    invoice: (id: string) => `/orders/${id}/invoice`,
    invoicePdf: (id: string) => `/orders/${id}/invoice/pdf`,
  },

  /* ── Reservations ── */
  reservations: {
    list: '/reservations',
    create: '/reservations',
    update: (id: string) => `/reservations/${id}`,
    cancel: (id: string) => `/reservations/${id}/cancel`,
    updateStatus: (id: string) => `/reservations/${id}/status`,
    availability: '/reservations/availability',
  },

  /* ── Tables ── */
  tables: {
    list: '/tables',
    create: '/tables',
    updateStatus: (id: string) => `/tables/${id}/status`,
    assignWaiter: (id: string) => `/tables/${id}/assign-waiter`,
  },

  /* ── Payments ── */
  payments: {
    list: '/payments',
    create: '/payments',
    mixed: '/payments/mixed',
    orderPayments: (orderId: string) => `/payments/order/${orderId}`,
    dailyClosing: '/payments/closing/daily',
    treasury: '/payments/treasury/summary',
    reconciliation: '/payments/reconciliation',
    bankMovement: '/payments/reconciliation/bank-movement',
    runReconciliation: '/payments/reconciliation/run',
  },

  /* ── Procurement ── */
  procurement: {
    suppliers: '/suppliers',
    createSupplier: '/suppliers',
    supplierCatalog: (id: string) => `/suppliers/${id}/catalog`,
    createCatalogItem: (id: string) => `/suppliers/${id}/catalog`,
    updateCatalogItem: (supplierId: string, catalogItemId: string) =>
      `/suppliers/${supplierId}/catalog/${catalogItemId}`,
    catalog: '/procurement/catalog',
    supplierOrders: '/supplier-orders',
    createSupplierOrder: '/supplier-orders',
    updateSupplierOrderStatus: (id: string) => `/supplier-orders/${id}/status`,
    receiveSupplierOrder: (id: string) => `/supplier-orders/${id}/receive`,
  },

  /* ── Personnel ── */
  personnel: {
    employees: '/employees',
    createEmployee: '/employees',
    employee: (id: string) => `/employees/${id}`,
    updateEmployee: (id: string) => `/employees/${id}`,
    attendance: '/attendance',
    createAttendance: '/attendance',
    absences: '/absences',
    createAbsence: '/absences',
    payroll: '/payroll',
    calculatePayroll: '/payroll/calculate',
    runPayroll: '/payroll/run',
  },

  /* ── Finance ── */
  finance: {
    expenses: '/finance/expenses',
    createExpense: '/finance/expenses',
    revenue: '/finance/revenue',
    monthlyProfit: '/finance/profit/monthly',
    annualProfit: '/finance/profit/annual',
  },

  /* ── Reviews ── */
  reviews: {
    menuItem: (menuItemId: string) => `/reviews/menu/${menuItemId}`,
    service: '/reviews/service',
  },

  /* ── Loyalty ── */
  loyalty: {
    adjust: '/loyalty/adjust',
  },

  /* ── Notifications ── */
  notifications: {
    list: '/notifications/me',
    unreadCount: '/notifications/me/unread-count',
    markRead: (id: string) => `/notifications/${id}/read`,
    markAllRead: '/notifications/me/read-all',
    stream: '/notifications/stream',
  },
} as const;
