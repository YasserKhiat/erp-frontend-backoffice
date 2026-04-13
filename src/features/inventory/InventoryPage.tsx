import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Package, AlertTriangle, ArrowRightLeft } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatNumber, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/feedback/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import { RoleGuard } from '../../components/auth/RoleGuard';
import { UserRole, StockMovementType } from '../../constants';
import { toast } from 'sonner';
import type { Ingredient } from '../../types';
import '../../styles/module-page.css';

export function InventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    unit: '',
    minStockLevel: '',
    initialStock: '',
  });
  const [showAdjust, setShowAdjust] = useState<Ingredient | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const [adjustData, setAdjustData] = useState({
    type: StockMovementType.IN,
    quantity: '',
    reason: '',
  });

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(endpoints.inventory.list);
      // Backend returns: { data: Ingredient[], meta: {...} } via envelope
      // Each Ingredient has: { id, name, unit, minStockLevel, imageUrl, inventory: { currentStock } }
      const data = res.data?.data || res.data || [];
      setIngredients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(endpoints.inventory.createIngredient, {
        name: formData.name,
        unit: formData.unit,
        minStockLevel: parseFloat(formData.minStockLevel),
        initialStock: parseFloat(formData.initialStock),
      });
      toast.success('Ingredient added to inventory');
      setShowCreate(false);
      setFormData({ name: '', unit: '', minStockLevel: '', initialStock: '' });
      fetchInventory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create ingredient');
    } finally {
      setCreating(false);
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAdjust) return;
    setAdjusting(true);
    try {
      await api.post(endpoints.inventory.movement, {
        ingredientId: showAdjust.id,
        type: adjustData.type,
        quantity: parseFloat(adjustData.quantity),
        reason: adjustData.reason || undefined,
      });
      toast.success('Stock adjusted');
      setShowAdjust(null);
      setAdjustData({ type: StockMovementType.IN, quantity: '', reason: '' });
      fetchInventory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to adjust stock');
    } finally {
      setAdjusting(false);
    }
  };

  // Client-side filter
  const filtered = ingredients.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );

  // Separate low stock items
  const lowStockItems = filtered.filter((item) => {
    const stock = Number(item.inventory?.currentStock ?? 0);
    const min = Number(item.minStockLevel ?? 0);
    return stock <= min;
  });

  const columns: Column<Ingredient>[] = [
    {
      key: 'name',
      header: 'Ingredient',
      sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {row.imageUrl ? (
            <img
              src={row.imageUrl}
              alt={row.name}
              style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ) : (
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--color-accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={16} style={{ color: 'var(--color-accent)' }} />
            </div>
          )}
          <div>
            <div style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>{row.name}</div>
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Unit: {row.unit}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'currentStock',
      header: 'Current Stock',
      sortable: true,
      render: (row) => {
        const stock = Number(row.inventory?.currentStock ?? 0);
        const min = Number(row.minStockLevel ?? 0);
        const isLow = stock <= min;
        return (
          <span style={{ fontWeight: 500, color: isLow ? 'var(--color-danger)' : 'var(--color-text-primary)' }}>
            {formatNumber(stock)} {row.unit}
          </span>
        );
      },
    },
    {
      key: 'minStockLevel',
      header: 'Min Level',
      render: (row) => `${formatNumber(Number(row.minStockLevel))} ${row.unit}`,
    },
    {
      key: 'defaultSupplier',
      header: 'Supplier',
      render: (row) => row.defaultSupplier?.name || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const stock = Number(row.inventory?.currentStock ?? 0);
        const min = Number(row.minStockLevel ?? 0);
        if (stock <= 0) return <Badge variant="danger" dot>Out of Stock</Badge>;
        if (stock <= min) return <Badge variant="warning" dot>Low Stock</Badge>;
        return <Badge variant="success" dot>In Stock</Badge>;
      },
    },
    {
      key: 'updatedAt',
      header: 'Last Updated',
      render: (row) => formatDate(row.inventory?.updatedAt || row.updatedAt),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER]}>
          <Button variant="ghost" size="sm" icon={<ArrowRightLeft size={14} />} onClick={(e) => { e.stopPropagation(); setShowAdjust(row); }}>
            Adjust
          </Button>
        </RoleGuard>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Track ingredient stock levels and manage supplies"
        actions={
          <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER]}>
            <Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Ingredient</Button>
          </RoleGuard>
        }
      />

      {/* Low Stock Alert Banner */}
      {!loading && lowStockItems.length > 0 && (
        <Card style={{ marginBottom: 16, background: 'var(--color-danger-subtle, #fef2f2)', border: '1px solid var(--color-danger, #ef4444)22' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertTriangle size={20} style={{ color: 'var(--color-danger)' }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-danger)' }}>
                {lowStockItems.length} Low Stock Alert{lowStockItems.length > 1 ? 's' : ''}
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                {lowStockItems.map(i => i.name).join(', ')}
              </div>
            </div>
          </div>
        </Card>
      )}

      {loading ? (
        <Card padding="none"><SkeletonTable rows={6} cols={5} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchInventory} />
      ) : (
        <>
          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input
                className="module-page__search-input"
                placeholder="Search ingredients…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No ingredients" message="Add your first ingredient to get started" />
          ) : (
            <Card padding="none">
              <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
            </Card>
          )}
        </>
      )}

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Ingredient">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder="e.g. Olive Oil" />
          <Input label="Unit" value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} required placeholder="e.g. liters, kg, pieces" />
          <div className="module-page__form-row">
            <Input label="Minimum Stock Level" type="number" step="0.01" value={formData.minStockLevel} onChange={(e) => setFormData({ ...formData, minStockLevel: e.target.value })} required />
            <Input label="Initial Stock" type="number" step="0.01" value={formData.initialStock} onChange={(e) => setFormData({ ...formData, initialStock: e.target.value })} required />
          </div>
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Add Ingredient</Button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal open={!!showAdjust} onClose={() => setShowAdjust(null)} title={showAdjust ? `Adjust Stock - ${showAdjust.name}` : 'Adjust Stock'}>
        <form className="module-page__form" onSubmit={handleAdjust}>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 16 }}>
            Current stock: <strong>{showAdjust ? Number(showAdjust.inventory?.currentStock ?? 0) : 0} {showAdjust?.unit}</strong>
          </p>
          <div className="module-page__form-row">
            <Select 
              label="Movement Type" 
              options={[{value: 'IN', label: 'Receive (IN)'}, {value: 'OUT', label: 'Use (OUT)'}, {value: 'ADJUSTMENT', label: 'Adjustment'}]} 
              value={adjustData.type} 
              onChange={(e) => setAdjustData({ ...adjustData, type: e.target.value as StockMovementType })} 
              required 
            />
            <Input 
              label={`Quantity (${showAdjust?.unit || ''})`} 
              type="number" 
              step="0.01" 
              value={adjustData.quantity} 
              onChange={(e) => setAdjustData({ ...adjustData, quantity: e.target.value })} 
              required 
            />
          </div>
          <Input 
            label="Reason (optional)" 
            value={adjustData.reason} 
            onChange={(e) => setAdjustData({ ...adjustData, reason: e.target.value })} 
            placeholder="e.g. Delivery received, Spoiled, Manual count" 
          />
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowAdjust(null)}>Cancel</Button>
            <Button type="submit" loading={adjusting}>Record Movement</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
