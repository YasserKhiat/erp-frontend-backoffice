import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Truck } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/feedback/Modal';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/States';
import { toast } from 'sonner';
import type { Supplier } from '../../types';
import '../../styles/module-page.css';

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', address: '' });
  const [creating, setCreating] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get(endpoints.procurement.suppliers); setSuppliers(Array.isArray(res.data) ? res.data : []); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setCreating(true);
    try { await api.post(endpoints.procurement.createSupplier, formData); toast.success('Supplier created'); setShowCreate(false); setFormData({ name: '', email: '', phone: '', address: '' }); fetchData(); } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); } finally { setCreating(false); }
  };

  const filtered = suppliers.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));

  const columns: Column<Record<string, unknown>>[] = [
    { key: 'name', header: 'Supplier', sortable: true, render: (row) => (<div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--color-accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Truck size={16} style={{ color: 'var(--color-accent)' }} /></div><span style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>{(row as unknown as Supplier).name}</span></div>) },
    { key: 'email', header: 'Email', render: (row) => (row as unknown as Supplier).email || '—' },
    { key: 'phone', header: 'Phone', render: (row) => (row as unknown as Supplier).phone || '—' },
    { key: 'isActive', header: 'Status', render: (row) => <Badge variant={(row as unknown as Supplier).isActive ? 'success' : 'default'} dot>{(row as unknown as Supplier).isActive ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <div>
      <PageHeader title="Suppliers" subtitle="Manage your ingredient suppliers" actions={<Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Supplier</Button>} />
      {loading ? <Card padding="none"><SkeletonTable rows={5} cols={4} /></Card> : error ? <ErrorState message={error} onRetry={fetchData} /> : (
        <><div className="module-page__filters"><div className="module-page__search"><Search size={16} className="module-page__search-icon" /><input className="module-page__search-input" placeholder="Search suppliers…" value={search} onChange={(e) => setSearch(e.target.value)} /></div></div><motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><Card padding="none"><DataTable data={filtered as unknown as Record<string, unknown>[]} columns={columns} /></Card></motion.div></>
      )}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Supplier">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <div className="module-page__form-row"><Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} /><Input label="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} /></div>
          <Input label="Address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
          <div className="module-page__form-actions"><Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button><Button type="submit" loading={creating}>Create</Button></div>
        </form>
      </Modal>
    </div>
  );
}
