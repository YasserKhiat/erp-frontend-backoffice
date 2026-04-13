import { useEffect, useState, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Plus, DollarSign, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/ui/Card';
import { KPICard } from '../../components/charts/KPICard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/feedback/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonCards, SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/States';
import { ExpenseCategory } from '../../constants';
import { toast } from 'sonner';
import type { Expense } from '../../types';
import '../../styles/module-page.css';

interface MonthlyProfit {
  month: number;
  revenue: number;
  variableExpenses: number;
  fixedExpenses: number;
  net: number;
}

interface ProfitResponse {
  year: number;
  months: MonthlyProfit[];
  totals: { revenue: number; variableExpenses: number; fixedExpenses: number; net: number };
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function FinancePage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [profitData, setProfitData] = useState<ProfitResponse | null>(null);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [loadingProfit, setLoadingProfit] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    amount: '',
    expenseDate: '',
    notes: '',
  });

  const fetchExpenses = useCallback(async () => {
    setLoadingExpenses(true);
    try {
      const res = await api.get(endpoints.finance.expenses);
      // Backend returns raw array (not paginated via paginateArray since it uses ListExpensesQueryDto)
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || res.data || []);
      setExpenses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses');
    } finally {
      setLoadingExpenses(false);
    }
  }, []);

  const fetchProfit = useCallback(async () => {
    setLoadingProfit(true);
    try {
      const res = await api.get(endpoints.finance.monthlyProfit);
      // Backend returns: { year, months: [...], totals: {...} }
      setProfitData(res.data);
    } catch {
      // Non-critical - profit chart is a bonus
    } finally {
      setLoadingProfit(false);
    }
  }, []);

  useEffect(() => { fetchExpenses(); fetchProfit(); }, [fetchExpenses, fetchProfit]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(endpoints.finance.createExpense, {
        title: formData.title,
        category: formData.category,
        amount: parseFloat(formData.amount),
        expenseDate: formData.expenseDate,
        notes: formData.notes || undefined,
      });
      toast.success('Expense recorded');
      setShowCreate(false);
      setFormData({ title: '', category: '', amount: '', expenseDate: '', notes: '' });
      fetchExpenses();
      fetchProfit(); // Refresh profitability
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create expense');
    } finally {
      setCreating(false);
    }
  };

  // KPI calculations from profitData
  const totalRevenue = profitData?.totals?.revenue ?? 0;
  const totalExpenses = (profitData?.totals?.variableExpenses ?? 0) + (profitData?.totals?.fixedExpenses ?? 0);
  const netProfit = profitData?.totals?.net ?? 0;

  // Chart data
  const chartData = (profitData?.months || []).map((m) => ({
    name: MONTH_LABELS[m.month - 1] || `M${m.month}`,
    Revenue: m.revenue,
    Expenses: m.variableExpenses + m.fixedExpenses,
    Profit: m.net,
  }));

  const categoryOptions = Object.values(ExpenseCategory).map((c) => ({
    value: c,
    label: c === 'FIXED' ? 'Fixed' : 'Variable',
  }));

  const expenseColumns: Column<Expense>[] = [
    {
      key: 'title',
      header: 'Title',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 500 }}>{row.title}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <Badge variant={row.category === 'FIXED' ? 'info' : 'warning'} size="sm">
          {row.category}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (row) => formatCurrency(Number(row.amount)),
    },
    {
      key: 'expenseDate',
      header: 'Date',
      sortable: true,
      render: (row) => formatDate(row.expenseDate),
    },
    {
      key: 'paidBy',
      header: 'Paid By',
      render: (row) => row.paidBy?.fullName || '—',
    },
  ];

  const retryAll = () => { setError(null); fetchExpenses(); fetchProfit(); };

  return (
    <div>
      <PageHeader
        title="Finance"
        subtitle="Monitor revenue, expenses, and profitability"
        actions={<Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Expense</Button>}
      />

      {error ? (
        <ErrorState message={error} onRetry={retryAll} />
      ) : (
        <>
          {/* KPI Cards */}
          {loadingProfit ? (
            <SkeletonCards count={3} />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
              <KPICard title="Total Revenue" value={formatCurrency(totalRevenue)} icon={<DollarSign size={20} />} index={0} />
              <KPICard title="Total Expenses" value={formatCurrency(totalExpenses)} icon={<TrendingDown size={20} />} index={1} />
              <KPICard title="Net Profit" value={formatCurrency(netProfit)} icon={<TrendingUp size={20} />} index={2} />
            </div>
          )}

          {/* Profitability Chart */}
          {chartData.length > 0 && (
            <Card style={{ marginBottom: 24 }}>
              <CardHeader title="Monthly Profitability" subtitle={`FY ${profitData?.year || new Date().getFullYear()}`} />
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} />
                    <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} />
                    <Tooltip contentStyle={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 13 }} />
                    <Area type="monotone" dataKey="Revenue" stroke="#B8860B" fill="#B8860B22" strokeWidth={2} />
                    <Area type="monotone" dataKey="Expenses" stroke="#ef4444" fill="#ef444422" strokeWidth={2} />
                    <Area type="monotone" dataKey="Profit" stroke="#22c55e" fill="#22c55e22" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Expenses Table */}
          <Card>
            <CardHeader title="Expenses" subtitle="All recorded expenses" />
            {loadingExpenses ? (
              <SkeletonTable rows={5} cols={5} />
            ) : expenses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 32, color: 'var(--color-text-muted)' }}>No expenses recorded yet</div>
            ) : (
              <DataTable data={expenses as any[]} columns={expenseColumns as any[]} pageSize={10} />
            )}
          </Card>
        </>
      )}

      {/* Create Expense Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Record Expense">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required placeholder="e.g. Rent April" />
          <div className="module-page__form-row">
            <Select label="Category" options={categoryOptions} value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} placeholder="Fixed or Variable" required />
            <Input label="Amount (MAD)" type="number" step="0.01" min="0.01" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
          </div>
          <Input label="Expense Date" type="date" value={formData.expenseDate} onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })} required />
          <Input label="Notes (optional)" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Monthly lease payment" />
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Record Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
