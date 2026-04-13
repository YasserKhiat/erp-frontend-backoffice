import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/States';
import type { Attendance } from '../../types';
import '../../styles/module-page.css';

export function AttendancePage() {
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get(endpoints.personnel.attendance); setRecords(Array.isArray(res.data) ? res.data : []); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const sv = (s: string): 'success' | 'warning' | 'danger' => { switch (s) { case 'PRESENT': return 'success'; case 'LATE': return 'warning'; case 'ABSENT': return 'danger'; default: return 'warning'; } };

  const columns: Column<Record<string, unknown>>[] = [
    { key: 'employee', header: 'Employee', render: (row) => <span style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>{(row as unknown as Attendance).employee?.fullName || '—'}</span> },
    { key: 'date', header: 'Date', sortable: true, render: (row) => formatDate((row as unknown as Attendance).date) },
    { key: 'checkInAt', header: 'Check In', render: (row) => (row as unknown as Attendance).checkInAt ? formatDate((row as unknown as Attendance).checkInAt!, 'HH:mm') : '—' },
    { key: 'checkOutAt', header: 'Check Out', render: (row) => (row as unknown as Attendance).checkOutAt ? formatDate((row as unknown as Attendance).checkOutAt!, 'HH:mm') : '—' },
    { key: 'status', header: 'Status', render: (row) => <Badge variant={sv((row as unknown as Attendance).status)} dot>{(row as unknown as Attendance).status}</Badge> },
  ];

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Track staff attendance and work hours" />
      {loading ? <Card padding="none"><SkeletonTable rows={8} cols={5} /></Card> : error ? <ErrorState message={error} onRetry={fetchData} /> : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><Card padding="none"><DataTable data={records as unknown as Record<string, unknown>[]} columns={columns} pageSize={12} /></Card></motion.div>
      )}
    </div>
  );
}
