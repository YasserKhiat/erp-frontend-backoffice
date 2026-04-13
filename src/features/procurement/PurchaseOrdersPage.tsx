import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, ShoppingCart, Eye } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/feedback/Modal';
import { Select } from '../../components/ui/Select';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import { RoleGuard } from '../../components/auth/RoleGuard';
import { UserRole, SupplierOrderStatus, SUPPLIER_ORDER_STATUS_LABELS } from '../../constants';
import { toast } from 'sonner';
import type { SupplierOrder } from '../../types';
import '../../styles/module-page.css';

const STATUS_VARIANT: Record<string, 'default' | 'info' | 'success' | 'warning' | 'danger'> = {
  DRAFT: 'default',
  SUBMITTED: 'info',
  PARTIALLY_RECEIVED: 'warning',
  RECEIVED: 'success',
  CANCELLED: 'danger',
};

export function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<SupplierOrder | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(endpoints.procurement.supplierOrders);
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchase orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusUpdate = async (orderId: string, status: string) => {
    setUpdatingStatus(true);
    try {
      if (status === 'RECEIVED') {
        await api.patch(endpoints.procurement.receiveSupplierOrder(orderId));
      } else {
        await api.patch(endpoints.procurement.updateSupplierOrderStatus(orderId), { status });
      }
      toast.success('Purchase order updated');
      setSelectedOrder(null);
      fetchOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filtered = orders.filter((o) =>
    o.supplier?.name?.toLowerCase().includes(search.toLowerCase()) ||
    o.status.toLowerCase().includes(search.toLowerCase()),
  );

  const columns: Column<SupplierOrder>[] = [
    {
      key: 'supplier',
      header: 'Supplier',
      sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShoppingCart size={16} style={{ color: 'var(--color-accent)' }} />
          <span style={{ fontWeight: 500 }}>{row.supplier?.name || '—'}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={STATUS_VARIANT[row.status] || 'default'} dot>
          {SUPPLIER_ORDER_STATUS_LABELS[row.status as SupplierOrderStatus] || row.status}
        </Badge>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (row) => `${row.items?.length || 0} item${(row.items?.length || 0) !== 1 ? 's' : ''}`,
    },
    {
      key: 'totalAmount',
      header: 'Total',
      sortable: true,
      render: (row) => formatCurrency(Number(row.totalAmount) || 0),
    },
    {
      key: 'orderedAt',
      header: 'Order Date',
      sortable: true,
      render: (row) => formatDate(row.orderedAt || row.createdAt),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <Button variant="ghost" size="sm" icon={<Eye size={14} />}
          onClick={(e) => { e.stopPropagation(); setSelectedOrder(row); }}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Purchase Orders"
        subtitle="Track supplier orders and deliveries for inventory restocking"
      />

      {loading ? (
        <Card padding="none"><SkeletonTable rows={5} cols={5} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchOrders} />
      ) : (
        <>
          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input className="module-page__search-input" placeholder="Search purchase orders…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No purchase orders" message="Purchase orders will appear here when created" />
          ) : (
            <Card padding="none">
              <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
            </Card>
          )}
        </>
      )}

      {/* Detail Modal */}
      <Modal open={!!selectedOrder} onClose={() => setSelectedOrder(null)} title="Purchase Order Details">
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600 }}>{selectedOrder.supplier?.name}</span>
              <Badge variant={STATUS_VARIANT[selectedOrder.status] || 'default'} dot>
                {SUPPLIER_ORDER_STATUS_LABELS[selectedOrder.status as SupplierOrderStatus] || selectedOrder.status}
              </Badge>
            </div>

            {/* Items */}
            {selectedOrder.items?.length > 0 && (
              <div>
                <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Items</h4>
                {selectedOrder.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--color-border)', fontSize: 13 }}>
                    <span>{item.ingredient?.name || 'Unknown'} × {item.quantity}</span>
                    <span style={{ fontWeight: 500 }}>{formatCurrency(Number(item.lineTotal) || 0)}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, fontWeight: 600, fontSize: 14 }}>
                  <span>Total</span>
                  <span>{formatCurrency(Number(selectedOrder.totalAmount) || 0)}</span>
                </div>
              </div>
            )}

            {selectedOrder.notes && (
              <div style={{ fontSize: 13, background: 'var(--color-bg-subtle)', padding: 12, borderRadius: 8 }}>
                <strong>Notes:</strong> {selectedOrder.notes}
              </div>
            )}

            {/* Status Actions */}
            <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER]}>
              {selectedOrder.status !== 'RECEIVED' && selectedOrder.status !== 'CANCELLED' && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {selectedOrder.status === 'DRAFT' && (
                    <Button size="sm" onClick={() => handleStatusUpdate(selectedOrder.id, 'SUBMITTED')} loading={updatingStatus}>
                      Submit Order
                    </Button>
                  )}
                  {(selectedOrder.status === 'SUBMITTED' || selectedOrder.status === 'PARTIALLY_RECEIVED') && (
                    <Button size="sm" onClick={() => handleStatusUpdate(selectedOrder.id, 'RECEIVED')} loading={updatingStatus}>
                      Mark Received
                    </Button>
                  )}
                  <Button size="sm" variant="danger" onClick={() => handleStatusUpdate(selectedOrder.id, 'CANCELLED')} loading={updatingStatus}>
                    Cancel
                  </Button>
                </div>
              )}
            </RoleGuard>
          </div>
        )}
      </Modal>
    </div>
  );
}
