import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, UtensilsCrossed, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/feedback/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import { RoleGuard } from '../../components/auth/RoleGuard';
import { UserRole } from '../../constants';
import { toast } from 'sonner';
import type { MenuItem } from '../../types';
import '../../styles/module-page.css';

export function MenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState<string | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    categoryId: '',
    vegetarian: false,
    halal: false,
    glutenFree: false,
  });
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const PAGE_SIZE = 10;

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounced(search);
      setPage(1); // Reset to page 1 on search
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchMenu = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, limit: PAGE_SIZE };
      if (searchDebounced) params.search = searchDebounced;
      const res = await api.get(endpoints.menu.list, { params });
      // API envelope: { data: [...], meta: { page, limit, total } }
      if (res.data?.data && res.data?.meta) {
        setItems(res.data.data);
        setTotal(res.data.meta.total);
      } else if (Array.isArray(res.data)) {
        setItems(res.data);
        setTotal(res.data.length);
      } else {
        setItems([]);
        setTotal(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load menu');
    } finally {
      setLoading(false);
    }
  }, [page, searchDebounced]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get(endpoints.menu.categories);
      const cats = Array.isArray(res.data) ? res.data : [];
      setCategories(cats);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetchMenu(); }, [fetchMenu]);
  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(endpoints.menu.create, {
        name: formData.name,
        description: formData.description || undefined,
        price: parseFloat(formData.price),
        categoryId: formData.categoryId,
        vegetarian: formData.vegetarian,
        halal: formData.halal,
        glutenFree: formData.glutenFree,
      });
      toast.success('Menu item created');
      setShowCreate(false);
      setFormData({ name: '', description: '', price: '', categoryId: '', vegetarian: false, halal: false, glutenFree: false });
      fetchMenu();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create item');
    } finally {
      setCreating(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!showImageUpload || !e.target.files?.[0]) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', e.target.files[0]);
      await api.post(endpoints.menu.image(showImageUpload), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Image uploaded');
      setShowImageUpload(null);
      fetchMenu();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const columns: Column<MenuItem>[] = [
    {
      key: 'name',
      header: 'Item',
      sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {row.imageUrl ? (
            <img src={row.imageUrl} alt={row.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--color-accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UtensilsCrossed size={16} style={{ color: 'var(--color-accent)' }} />
            </div>
          )}
          <div>
            <div style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>{row.name}</div>
            {row.description && <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.description}</div>}
          </div>
        </div>
      ),
    },
    { key: 'price', header: 'Price', sortable: true, render: (row) => formatCurrency(row.price) },
    {
      key: 'isAvailable',
      header: 'Status',
      render: (row) => <Badge variant={row.isAvailable ? 'success' : 'default'} dot>{row.isAvailable ? 'Available' : 'Unavailable'}</Badge>,
    },
    {
      key: 'tags',
      header: 'Tags',
      render: (row) => (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {row.vegetarian && <Badge variant="success" size="sm">V</Badge>}
          {row.halal && <Badge variant="info" size="sm">H</Badge>}
          {row.glutenFree && <Badge variant="warning" size="sm">GF</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <RoleGuard roles={[UserRole.ADMIN]}>
          <Button
            variant="ghost"
            size="sm"
            icon={<Upload size={14} />}
            onClick={(e) => { e.stopPropagation(); setShowImageUpload(row.id); }}
          >
            Image
          </Button>
        </RoleGuard>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Menu Management"
        subtitle="Manage your restaurant's menu items, recipes, and pricing"
        actions={
          <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER]}>
            <Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Item</Button>
          </RoleGuard>
        }
      />

      {loading && !items.length ? (
        <Card padding="none"><SkeletonTable rows={6} cols={5} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchMenu} />
      ) : (
        <>
          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input
                className="module-page__search-input"
                placeholder="Search menu items…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Card padding="none">
              <DataTable
                data={items as any[]}
                columns={columns as any[]}
                pageSize={PAGE_SIZE}
              />
            </Card>
          </motion.div>

          {/* Server-side pagination controls */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16, alignItems: 'center' }}>
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Page {page} of {totalPages}</span>
              <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Menu Item">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <Input label="Description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          <div className="module-page__form-row">
            <Input label="Price" type="number" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required />
            <Select
              label="Category"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              placeholder="Select category"
              required
            />
          </div>
          {/* Tags */}
          <div style={{ display: 'flex', gap: 16, margin: '8px 0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.vegetarian} onChange={(e) => setFormData({ ...formData, vegetarian: e.target.checked })} />
              Vegetarian
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.halal} onChange={(e) => setFormData({ ...formData, halal: e.target.checked })} />
              Halal
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.glutenFree} onChange={(e) => setFormData({ ...formData, glutenFree: e.target.checked })} />
              Gluten Free
            </label>
          </div>
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Create Item</Button>
          </div>
        </form>
      </Modal>

      {/* Image Upload Modal */}
      <Modal open={!!showImageUpload} onClose={() => setShowImageUpload(null)} title="Upload Item Image">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '8px 0' }}>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
            Select an image file to upload for this menu item.
          </p>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={uploading}
            style={{ fontSize: 13 }}
          />
          {uploading && <p style={{ fontSize: 13, color: 'var(--color-accent)' }}>Uploading…</p>}
        </div>
      </Modal>
    </div>
  );
}
