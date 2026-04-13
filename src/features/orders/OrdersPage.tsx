import { useEffect, useState, useCallback } from 'react';
import { Search, Eye, RefreshCw, FileText, Download, DollarSign, Info, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/feedback/Modal';
import { CreateOrderModal } from './CreateOrderModal';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import { RoleGuard } from '../../components/auth/RoleGuard';
import { useAuthStore } from '../../store/auth';
import { UserRole, OrderStatus, ORDER_STATUS_LABELS } from '../../constants';
import { toast } from 'sonner';
import type { Order, Payment } from '../../types';
import '../../styles/module-page.css';

const STATUS_BADGE_MAP: Record<string, 'default' | 'info' | 'success' | 'warning' | 'danger'> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  PREPARING: 'info',
  READY: 'success',
  SERVED: 'success',
  BILLED: 'default',
  OUT_FOR_DELIVERY: 'info',
  DELIVERED: 'success',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

export function OrdersPage() {
  const { user } = useAuthStore();
  const isBackofficeRole = user ? [UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE].includes(user.role as any) : false;
  const [ordersScope, setOrdersScope] = useState<'global' | 'history'>('global');

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  
  // Payment states
  const [orderPayments, setOrderPayments] = useState<Payment[]>([]);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [addingPayment, setAddingPayment] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // Invoice
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let res;
      let newScope: 'global' | 'history' = 'global';

      if (isBackofficeRole) {
        try {
          res = await api.get(endpoints.orders.list);
        } catch (globalErr: any) {
          // If global endpoint is not implemented (e.g. 404) or fails, fallback to history
          res = await api.get(endpoints.orders.history);
          newScope = 'history';
        }
      } else {
        res = await api.get(endpoints.orders.history);
        newScope = 'history';
      }

      setOrdersScope(newScope);
      const data = res.data?.data || res.data || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [isBackofficeRole]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusUpdate = async () => {
    if (!selectedOrder || !newStatus) return;
    setUpdatingStatus(true);
    try {
      await api.patch(endpoints.orders.updateStatus(selectedOrder.id), { status: newStatus });
      toast.success('Order status updated');
      setSelectedOrder(null);
      setNewStatus('');
      fetchOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const fetchOrderPayments = useCallback(async (orderId: string) => {
    setLoadingPayments(true);
    try {
      const res = await api.get(endpoints.payments.orderPayments(orderId));
      setOrderPayments(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (err) {
      toast.error('Failed to load order payments');
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  useEffect(() => {
    if (selectedOrder) {
      fetchOrderPayments(selectedOrder.id);
    } else {
      setOrderPayments([]);
      setPaymentAmount('');
    }
  }, [selectedOrder, fetchOrderPayments]);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || addingPayment) return;
    
    setAddingPayment(true);
    try {
      await api.post(endpoints.payments.create, {
        orderId: selectedOrder.id,
        amount: Number(paymentAmount),
        method: paymentMethod
      });
      toast.success('Payment added');
      setPaymentAmount('');
      fetchOrderPayments(selectedOrder.id);
      fetchOrders(); // update main view totals/status if needed
    } catch (err: any) {
      toast.error(err.serverMessage || err.message || 'Payment failed');
    } finally {
      setAddingPayment(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!selectedOrder || downloadingInvoice) return;
    setDownloadingInvoice(true);
    try {
      const res = await api.get(endpoints.orders.invoicePdf(selectedOrder.id), { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice_${selectedOrder.orderNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error('Failed to download invoice');
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const paidAmount = orderPayments.reduce((acc, p) => acc + Number(p.amount), 0);
  const remainingAmount = selectedOrder ? Math.max(0, Number(selectedOrder.total) - paidAmount) : 0;

  // Client-side filtering
  const filtered = orders.filter((o) => {
    const matchesSearch = !search || 
      `#${o.orderNumber}`.includes(search) ||
      o.status.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusOptions = Object.values(OrderStatus).map((s) => ({
    value: s,
    label: ORDER_STATUS_LABELS[s],
  }));

  const columns: Column<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Order #',
      sortable: true,
      render: (row) => (
        <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
          #{row.orderNumber}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={STATUS_BADGE_MAP[row.status] || 'default'} dot>
          {ORDER_STATUS_LABELS[row.status as OrderStatus] || row.status}
        </Badge>
      ),
    },
    {
      key: 'orderType',
      header: 'Type',
      render: (row) => row.orderType?.replace('_', ' ') || '—',
    },
    {
      key: 'items',
      header: 'Items',
      render: (row) => {
        const count = row.items?.length || 0;
        return `${count} item${count !== 1 ? 's' : ''}`;
      },
    },
    {
      key: 'total',
      header: 'Total',
      sortable: true,
      render: (row) => formatCurrency(Number(row.total) || 0),
    },
    {
      key: 'createdAt',
      header: 'Date',
      sortable: true,
      render: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          icon={<Eye size={14} />}
          onClick={(e) => { e.stopPropagation(); setSelectedOrder(row); }}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle="View and manage restaurant orders"
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="secondary" icon={<RefreshCw size={16} />} onClick={fetchOrders}>
              Refresh
            </Button>
            <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE]}>
              <Button icon={<Plus size={16} />} onClick={() => setShowCreateModal(true)}>
                New Order
              </Button>
            </RoleGuard>
          </div>
        }
      />

      {loading ? (
        <Card padding="none"><SkeletonTable rows={6} cols={6} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchOrders} />
      ) : (
        <>
          {isBackofficeRole && ordersScope === 'history' && (
            <div style={{ display: 'flex', gap: 8, padding: 16, marginBottom: 16, background: 'var(--color-bg-subtle)', border: '1px solid var(--color-warning)', borderRadius: 8, color: 'var(--color-warning)', alignItems: 'flex-start' }}>
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13, lineHeight: '1.5' }}>
                <strong style={{ display: 'block', marginBottom: 2 }}>Backoffice global orders endpoint not available yet.</strong>
                Current endpoint returns current-user history only. Showing your own history instead of all restaurant orders.
              </div>
            </div>
          )}

          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input
                className="module-page__search-input"
                placeholder="Search by order # or status…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div style={{ minWidth: 160 }}>
              <Select
                options={[{ value: '', label: 'All Statuses' }, ...statusOptions]}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title={isBackofficeRole && ordersScope === 'history' ? "No history found" : "No orders found"}
              message={
                 search || statusFilter 
                   ? 'Try different filters' 
                   : (isBackofficeRole && ordersScope === 'history')
                     ? 'You have no personal order history.'
                     : 'No orders have been placed yet'
              }
            />
          ) : (
            <Card padding="none">
              <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
            </Card>
          )}
        </>
      )}

      {/* Order Detail Modal */}
      <Modal
        open={!!selectedOrder}
        onClose={() => { setSelectedOrder(null); setNewStatus(''); }}
        title={selectedOrder ? `Order #${selectedOrder.orderNumber}` : 'Order Details'}
      >
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Status and Type */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge variant={STATUS_BADGE_MAP[selectedOrder.status] || 'default'} dot>
                {ORDER_STATUS_LABELS[selectedOrder.status as OrderStatus] || selectedOrder.status}
              </Badge>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                {selectedOrder.orderType?.replace('_', ' ')}
              </span>
            </div>

            {/* Order Items */}
            <div>
              <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--color-text-primary)' }}>Items</h4>
              {selectedOrder.items?.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--color-border)', fontSize: 13 }}>
                  <span>{item.menuItem?.name || 'Unknown'} × {item.quantity}</span>
                  <span style={{ fontWeight: 500 }}>{formatCurrency(Number(item.totalPrice) || 0)}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div style={{ borderTop: '2px solid var(--color-border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span>Subtotal</span><span>{formatCurrency(Number(selectedOrder.subtotal) || 0)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span>Tax</span><span>{formatCurrency(Number(selectedOrder.tax) || 0)}</span>
              </div>
              {Number(selectedOrder.loyaltyDiscount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4, color: 'var(--color-success)' }}>
                  <span>Loyalty Discount</span><span>-{formatCurrency(Number(selectedOrder.loyaltyDiscount))}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 600, marginTop: 8 }}>
                <span>Total</span><span>{formatCurrency(Number(selectedOrder.total) || 0)}</span>
              </div>
            </div>

            {/* Date Info */}
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              Created: {formatDateTime(selectedOrder.createdAt)}
              {selectedOrder.table && <span> · Table: {selectedOrder.table.code}</span>}
            </div>

            {/* Status Update */}
            <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE]}>
              {selectedOrder.status !== 'COMPLETED' && selectedOrder.status !== 'CANCELLED' && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <div style={{ flex: 1 }}>
                    <Select
                      options={statusOptions}
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      placeholder="Update status…"
                    />
                  </div>
                  <Button onClick={handleStatusUpdate} loading={updatingStatus} disabled={!newStatus}>
                    Update
                  </Button>
                </div>
              )}
            </RoleGuard>

            {/* Payments Section */}
            <div style={{ marginTop: 16, borderTop: '2px solid var(--color-border)', paddingTop: 16 }}>
              <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Payments</h4>
              {loadingPayments ? (
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Loading payments...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                  {orderPayments.map(p => (
                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>{p.method} · {formatDateTime(p.createdAt)}</span>
                      <span style={{ fontWeight: 500 }}>{formatCurrency(Number(p.amount))}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 4, fontWeight: 600 }}>
                    <span>Paid</span>
                    <span style={{ color: 'var(--color-success)' }}>{formatCurrency(paidAmount)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                    <span>Remaining</span>
                    <span style={{ color: remainingAmount > 0 ? 'var(--color-warning)' : 'var(--color-text-primary)' }}>
                      {formatCurrency(remainingAmount)}
                    </span>
                  </div>
                </div>
              )}

              {remainingAmount > 0 && selectedOrder.status !== 'CANCELLED' && (
                <form onSubmit={handleAddPayment} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginTop: 12, background: 'var(--color-bg-subtle)', padding: 12, borderRadius: 8 }}>
                  <div style={{ flex: 1 }}>
                    <Input 
                      label="Amount" 
                      type="number" 
                      step="0.01" 
                      min="0.01"
                      max={remainingAmount.toString()}
                      value={paymentAmount} 
                      onChange={e => setPaymentAmount(e.target.value)} 
                      required 
                    />
                  </div>
                  <div style={{ width: 120 }}>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4, fontWeight: 500 }}>Method</label>
                    <Select
                      options={[{ value: 'CASH', label: 'Cash' }, { value: 'CARD', label: 'Card' }]}
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                  </div>
                  <Button type="submit" loading={addingPayment} disabled={addingPayment || !paymentAmount} icon={<DollarSign size={14} />}>
                    Pay
                  </Button>
                </form>
              )}

              {/* Invoice Actions */}
              <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                 <Button variant="secondary" onClick={() => window.open(`/api/orders/${selectedOrder.id}/invoice`, '_blank')} icon={<FileText size={14} />}>
                   View Invoice
                 </Button>
                 <Button variant="secondary" onClick={handleDownloadInvoice} loading={downloadingInvoice} disabled={downloadingInvoice} icon={<Download size={14} />}>
                   Download PDF
                 </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <CreateOrderModal 
        open={showCreateModal} 
        onClose={() => setShowCreateModal(false)} 
        onSuccess={fetchOrders} 
      />
    </div>
  );
}
