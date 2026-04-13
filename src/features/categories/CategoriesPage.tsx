import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Tags } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/feedback/Modal';
import { Input } from '../../components/ui/Input';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import { RoleGuard } from '../../components/auth/RoleGuard';
import { UserRole } from '../../constants';
import { toast } from 'sonner';
import type { Category } from '../../types';
import '../../styles/module-page.css';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(endpoints.menu.categories);
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(endpoints.menu.createCategory, { name });
      toast.success('Category created');
      setShowCreate(false);
      setName('');
      fetchCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create');
    } finally {
      setCreating(false);
    }
  };

  // Client-side filter since backend doesn't have search on categories
  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );

  const columns: Column<Category>[] = [
    {
      key: 'name',
      header: 'Category Name',
      sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--color-accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Tags size={14} style={{ color: 'var(--color-accent)' }} />
          </div>
          <span style={{ fontWeight: 500 }}>{row.name}</span>
        </div>
      ),
    },
    {
      key: 'menuItems',
      header: 'Items',
      render: (row) => (row.menuItems?.length ?? 0).toString(),
    },
    { key: 'createdAt', header: 'Created', render: (row) => formatDate(row.createdAt) },
  ];

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organize your menu items by category"
        actions={
          <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER]}>
            <Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Category</Button>
          </RoleGuard>
        }
      />

      {loading ? (
        <Card padding="none"><SkeletonTable rows={4} cols={3} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCategories} />
      ) : (
        <>
          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input
                className="module-page__search-input"
                placeholder="Search categories…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No categories found" message={search ? 'Try a different search term' : 'Create your first category'} />
          ) : (
            <Card padding="none">
              <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
            </Card>
          )}
        </>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Category">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Category Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
