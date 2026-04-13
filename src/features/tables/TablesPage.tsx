import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Armchair } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { TABLE_STATUS_LABELS, type TableStatus } from '../../constants';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/feedback/Modal';
import { SkeletonCards } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/States';
import { toast } from 'sonner';
import type { DiningTable } from '../../types';
import '../../styles/module-page.css';

const sv = (s: TableStatus): 'success' | 'warning' | 'danger' => {
  switch (s) { case 'AVAILABLE': return 'success'; case 'OCCUPIED': return 'danger'; case 'RESERVED': return 'warning'; default: return 'warning'; }
};

export function TablesPage() {
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({ code: '', seats: '' });
  const [creating, setCreating] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get(endpoints.tables.list); setTables(Array.isArray(res.data) ? res.data : []); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setCreating(true);
    try { await api.post(endpoints.tables.create, { code: formData.code, seats: parseInt(formData.seats) }); toast.success('Table created'); setShowCreate(false); setFormData({ code: '', seats: '' }); fetchData(); } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed'); } finally { setCreating(false); }
  };

  return (
    <div>
      <PageHeader title="Tables" subtitle="Floor plan and seating management" actions={<Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Table</Button>} />
      {loading ? <SkeletonCards count={8} /> : error ? <ErrorState message={error} onRetry={fetchData} /> : (
        <div className="module-page__grid">
          {tables.map((table, i) => (
            <motion.div key={table.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card hover>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--color-accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Armchair size={22} style={{ color: 'var(--color-accent)' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--color-text-primary)' }}>{table.code}</div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>{table.seats} seats</div>
                    </div>
                  </div>
                  <Badge variant={sv(table.status)} dot>{TABLE_STATUS_LABELS[table.status]}</Badge>
                </div>
                {table.assignedWaiter && (
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                    Waiter: <strong>{table.assignedWaiter.fullName}</strong>
                  </div>
                )}
              </Card>
            </motion.div>
          ))}
        </div>
      )}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Table" size="sm">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Table Code" placeholder="e.g. T-01" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} required />
          <Input label="Seats" type="number" value={formData.seats} onChange={(e) => setFormData({ ...formData, seats: e.target.value })} required />
          <div className="module-page__form-actions"><Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button><Button type="submit" loading={creating}>Create</Button></div>
        </form>
      </Modal>
    </div>
  );
}
