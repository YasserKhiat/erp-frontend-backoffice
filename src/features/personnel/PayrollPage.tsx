import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/States';
import type { PayrollRecord } from '../../types';
import '../../styles/module-page.css';

export function PayrollPage() {
  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get(endpoints.personnel.payroll); setRecords(Array.isArray(res.data) ? res.data : []); } catch (err) { setError(err instanceof Error ? err.message : 'Failed'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const columns: Column<Record<string, unknown>>[] = [
    { key: 'employee', header: 'Employee', render: (row) => <span style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>{(row as unknown as PayrollRecord).employee?.fullName || '—'}</span> },
    { key: 'period', header: 'Period', render: (row) => { const p = row as unknown as PayrollRecord; return `${formatDate(p.periodStart, 'MMM d')} – ${formatDate(p.periodEnd, 'MMM d, yyyy')}`; } },
    { key: 'grossSalary', header: 'Gross', sortable: true, render: (row) => formatCurrency(Number((row as unknown as PayrollRecord).grossSalary)) },
    { key: 'deductions', header: 'Deductions', render: (row) => { const p = row as unknown as PayrollRecord; return formatCurrency(Number(p.cnssDeduction) + Number(p.taxDeduction) + Number(p.otherDeduction)); } },
    { key: 'netSalary', header: 'Net Salary', sortable: true, render: (row) => <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>{formatCurrency(Number((row as unknown as PayrollRecord).netSalary))}</span> },
  ];

  return (
    <div>
      <PageHeader title="Payroll" subtitle="Salary records and payroll processing" />
      {loading ? <Card padding="none"><SkeletonTable rows={6} cols={5} /></Card> : error ? <ErrorState message={error} onRetry={fetchData} /> : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><Card padding="none"><DataTable data={records as unknown as Record<string, unknown>[]} columns={columns} /></Card></motion.div>
      )}
    </div>
  );
}
