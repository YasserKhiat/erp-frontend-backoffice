import { useEffect, useState, useCallback } from 'react';
import { DollarSign, CreditCard, Banknote, ArrowRightLeft, Search, CheckCircle, AlertTriangle, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatDateTime, formatDate } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/ui/Card';
import { KPICard } from '../../components/charts/KPICard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/feedback/Modal';
import { DataTable, type Column } from '../../components/data/DataTable';
import { SkeletonCards, SkeletonTable } from '../../components/feedback/Skeleton';
import { ErrorState, EmptyState } from '../../components/feedback/States';
import { RoleGuard } from '../../components/auth/RoleGuard';
import { UserRole, PaymentStatus, PAYMENT_STATUS_LABELS } from '../../constants';
import { toast } from 'sonner';
import type { Payment, TreasurySummary } from '../../types';
import '../../styles/module-page.css';

const PAYMENT_BADGE: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'default',
};

export function PaymentsPage() {
  const [activeTab, setActiveTab] = useState<'transactions' | 'closing' | 'reconciliation'>('transactions');
  
  // Transactions State
  const [payments, setPayments] = useState<Payment[]>([]);
  const [treasury, setTreasury] = useState<any>(null); // any to handle dynamic backend mapped payload
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Daily Closing State
  const [dailyClosingDetails, setDailyClosingDetails] = useState<any>(null);
  const [closingDate, setClosingDate] = useState(new Date().toISOString().slice(0, 10));
  const [actualCash, setActualCash] = useState<string>('');
  const [closingNotes, setClosingNotes] = useState<string>('');
  const [closingLoading, setClosingLoading] = useState(false);
  
  // Reconciliation State
  const [reconciliationSummary, setReconciliationSummary] = useState<any>(null);
  const [recordMovementOpen, setRecordMovementOpen] = useState(false);
  const [movementForm, setMovementForm] = useState({ type: 'CREDIT', amount: '', movementDate: new Date().toISOString().slice(0, 10), reference: '', notes: '' });

  const fetchPayments = useCallback(async () => {
    setLoadingPayments(true);
    setError(null);
    try {
      const [resPayments, resTreasury] = await Promise.all([
        api.get(endpoints.payments.list),
        api.get(endpoints.payments.treasury)
      ]);
      const data = resPayments.data?.data || resPayments.data || [];
      setPayments(Array.isArray(data) ? data : []);
      setTreasury(resTreasury.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments data');
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  const fetchDailyClosing = useCallback(async () => {
    try {
      const res = await api.get(endpoints.payments.dailyClosing, { params: { date: closingDate } });
      setDailyClosingDetails(res.data);
      if (res.data?.status === 'OPEN') {
        setActualCash(res.data.byMethod?.cash?.toString() || '0');
      }
    } catch {
      toast.error('Failed to load daily closing status');
    }
  }, [closingDate]);

  const fetchReconciliation = useCallback(async () => {
    try {
      const res = await api.get(endpoints.payments.reconciliation);
      setReconciliationSummary(res.data);
    } catch {
       // non critical 
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'transactions') fetchPayments();
    if (activeTab === 'closing') fetchDailyClosing();
    if (activeTab === 'reconciliation') fetchReconciliation();
  }, [activeTab, fetchPayments, fetchDailyClosing, fetchReconciliation]);

  // Handle Close Day
  const handleCloseCash = async (e: React.FormEvent) => {
    e.preventDefault();
    setClosingLoading(true);
    try {
      await api.post(endpoints.payments.dailyClosing, {
        date: closingDate,
        actualCash: parseFloat(actualCash),
        notes: closingNotes || undefined
      });
      toast.success('Successfully closed daily cash!');
      fetchDailyClosing();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to close daily cash');
    } finally {
      setClosingLoading(false);
    }
  };

  // Handle Bank Movement
  const handleBankMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(endpoints.payments.bankMovement, {
        ...movementForm,
        amount: parseFloat(movementForm.amount)
      });
      toast.success('Bank movement recorded');
      setRecordMovementOpen(false);
      setMovementForm({ type: 'CREDIT', amount: '', movementDate: new Date().toISOString().slice(0, 10), reference: '', notes: '' });
      fetchReconciliation();
    } catch (err) {
      toast.error('Failed to create bank movement');
    }
  };

  const filtered = payments.filter((p) =>
    !search ||
    p.method?.toLowerCase().includes(search.toLowerCase()) ||
    p.status?.toLowerCase().includes(search.toLowerCase()) ||
    p.transactionRef?.toLowerCase().includes(search.toLowerCase()),
  );

  const columns: Column<Payment>[] = [
    {
      key: 'method',
      header: 'Method',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {row.method === 'CASH' ? <Banknote size={14} /> : row.method === 'CARD' ? <CreditCard size={14} /> : <ArrowRightLeft size={14} />}
          <span>{row.method}</span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 500 }}>{formatCurrency(Number(row.amount))}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={PAYMENT_BADGE[row.status] || 'default'} dot>
          {PAYMENT_STATUS_LABELS[row.status as PaymentStatus] || row.status}
        </Badge>
      ),
    },
    {
      key: 'transactionRef',
      header: 'Reference',
      render: (row) => row.transactionRef || '—',
    },
    {
      key: 'createdAt',
      header: 'Date',
      sortable: true,
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div>
      <PageHeader title="Treasury & Payments" subtitle="Manage daily cash closings, bank reconciliation, and view all transactions" />
      
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, borderBottom: '1px solid var(--color-border)' }}>
        <button className={`tab-button ${activeTab === 'transactions' ? 'active' : ''}`} onClick={() => setActiveTab('transactions')}>Transactions</button>
        <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER]}>
          <button className={`tab-button ${activeTab === 'closing' ? 'active' : ''}`} onClick={() => setActiveTab('closing')}>Daily Cash Closing</button>
          <button className={`tab-button ${activeTab === 'reconciliation' ? 'active' : ''}`} onClick={() => setActiveTab('reconciliation')}>Bank Reconciliation</button>
        </RoleGuard>
      </div>

      {activeTab === 'transactions' && (
        <>
          {error ? (
            <ErrorState message={error} onRetry={fetchPayments} />
          ) : (
            <>
              {loadingPayments ? (
                <SkeletonCards count={4} />
              ) : treasury ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
                  <KPICard title="Total Inflow" value={formatCurrency(treasury.inflow || 0)} icon={<DollarSign size={20} />} index={0} />
                  <KPICard title="Cash Inflow" value={formatCurrency(treasury.inflowByMethod?.cash || 0)} icon={<Banknote size={20} />} index={1} />
                  <KPICard title="Card Inflow" value={formatCurrency(treasury.inflowByMethod?.card || 0)} icon={<CreditCard size={20} />} index={2} />
                  <KPICard title="Transfer Inflow" value={formatCurrency(treasury.inflowByMethod?.transfer || 0)} icon={<ArrowRightLeft size={20} />} index={3} />
                </div>
              ) : null}

              <Card>
                <CardHeader title="Transactions" subtitle="Payment history" />
                <div className="module-page__filters" style={{ padding: '0 0 16px 0' }}>
                  <div className="module-page__search">
                    <Search size={16} className="module-page__search-icon" />
                    <input className="module-page__search-input" placeholder="Search payments…" value={search} onChange={(e) => setSearch(e.target.value)} />
                  </div>
                </div>
                {loadingPayments ? (
                  <SkeletonTable rows={6} cols={5} />
                ) : filtered.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 32, color: 'var(--color-text-muted)' }}>No payment transactions found</div>
                ) : (
                  <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
                )}
              </Card>
            </>
          )}
        </>
      )}

      {activeTab === 'closing' && (
        <Card>
          <CardHeader title="Daily Cash Closing" subtitle="Reconcile daily physical cash with system expected cash" />
          <div style={{ maxWidth: 500 }}>
            <div style={{ marginBottom: 24 }}>
              <Input label="Select Date" type="date" value={closingDate} onChange={e => { setClosingDate(e.target.value); }} />
            </div>

            {!dailyClosingDetails ? (
               <div style={{ padding: 16 }}>Loading closing details...</div>
            ) : dailyClosingDetails.status === 'CLOSED' ? (
               <div style={{ background: 'var(--color-success-subtle)', padding: 16, borderRadius: 8, display: 'flex', gap: 12, alignItems: 'center' }}>
                 <CheckCircle size={24} style={{ color: 'var(--color-success)' }} />
                 <div>
                   <h4 style={{ margin: 0, color: 'var(--color-success)', fontWeight: 600 }}>Cash Closed for {formatDate(dailyClosingDetails.date)}</h4>
                   <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--color-text-muted)' }}>
                     Expected: {formatCurrency(Number(dailyClosingDetails.closing?.expectedCash || 0))} · 
                     Actual: {formatCurrency(Number(dailyClosingDetails.closing?.actualCash || 0))}
                   </p>
                 </div>
               </div>
            ) : (
               <form onSubmit={handleCloseCash}>
                 <div style={{ background: 'var(--color-bg-subtle)', padding: 16, borderRadius: 8, marginBottom: 16 }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                     <span style={{ color: 'var(--color-text-muted)' }}>System Expected Cash:</span>
                     <span style={{ fontWeight: 600 }}>{formatCurrency(Number(dailyClosingDetails.byMethod?.cash || 0))}</span>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                     <span style={{ color: 'var(--color-text-muted)' }}>System Total Revenue:</span>
                     <span style={{ fontWeight: 600 }}>{formatCurrency(Number(dailyClosingDetails.total || 0))}</span>
                   </div>
                 </div>

                 <div style={{ marginBottom: 16 }}>
                   <Input 
                      label="Actual Cash in Till (MAD)" 
                      type="number" step="0.01" value={actualCash} 
                      onChange={e => setActualCash(e.target.value)} required 
                   />
                 </div>
                 
                 <div style={{ marginBottom: 24 }}>
                   <Input 
                      label="Closing Notes (optional)" 
                      value={closingNotes} 
                      onChange={e => setClosingNotes(e.target.value)} 
                      placeholder="e.g. Missing 5 MAD change..." 
                   />
                 </div>

                 <Button type="submit" loading={closingLoading}>Close Day</Button>
               </form>
            )}
          </div>
        </Card>
      )}

      {activeTab === 'reconciliation' && (
        <>
          <Card style={{ marginBottom: 24 }}>
            <CardHeader title="Pending Items" subtitle="Items waiting to be reconciled with bank statements" actions={
              <Button icon={<Plus size={16} />} onClick={() => setRecordMovementOpen(true)}>Record Bank Movement</Button>
            } />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              <div style={{ background: 'var(--color-bg-subtle)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Unreconciled Payments</div>
                <div style={{ fontSize: 24, fontWeight: 600 }}>{reconciliationSummary?.unreconciled?.payments || 0}</div>
              </div>
              <div style={{ background: 'var(--color-bg-subtle)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Unreconciled Cash Closings</div>
                <div style={{ fontSize: 24, fontWeight: 600 }}>{reconciliationSummary?.unreconciled?.closings || 0}</div>
              </div>
              <div style={{ background: 'var(--color-bg-subtle)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Unreconciled Bank Movements</div>
                <div style={{ fontSize: 24, fontWeight: 600 }}>{reconciliationSummary?.unreconciled?.bankMovements || 0}</div>
              </div>
            </div>
            {/* Could add a 'Run Reconciliation' button here linking to a wider flow if needed */}
          </Card>

          <Modal open={recordMovementOpen} onClose={() => setRecordMovementOpen(false)} title="Record Bank Movement">
            <form className="module-page__form" onSubmit={handleBankMovement}>
              <div className="module-page__form-row">
                 <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                   <label style={{ fontSize: 13, fontWeight: 500 }}>Movement Type</label>
                   <select value={movementForm.type} onChange={e => setMovementForm({...movementForm, type: e.target.value})} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--color-border)' }}>
                     <option value="CREDIT">Credit (Inflow)</option>
                     <option value="DEBIT">Debit (Outflow)</option>
                   </select>
                 </div>
                 <Input label="Amount" type="number" step="0.01" value={movementForm.amount} onChange={e => setMovementForm({...movementForm, amount: e.target.value})} required />
              </div>
              <Input label="Date" type="date" value={movementForm.movementDate} onChange={e => setMovementForm({...movementForm, movementDate: e.target.value})} required />
              <Input label="Reference ID" value={movementForm.reference} onChange={e => setMovementForm({...movementForm, reference: e.target.value})} placeholder="e.g. TR-54992" required />
              <Input label="Notes" value={movementForm.notes} onChange={e => setMovementForm({...movementForm, notes: e.target.value})} />
              <div className="module-page__form-actions">
                <Button variant="secondary" type="button" onClick={() => setRecordMovementOpen(false)}>Cancel</Button>
                <Button type="submit">Record Movement</Button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* Basic styles for tab buttons if not global */}
      <style>{`
        .tab-button {
          background: none;
          border: none;
          padding: 8px 16px;
          color: var(--color-text-muted);
          font-weight: 500;
          cursor: pointer;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
        }
        .tab-button:hover {
          color: var(--color-text-primary);
        }
        .tab-button.active {
          color: var(--color-accent);
          border-bottom-color: var(--color-accent);
        }
      `}</style>
    </div>
  );
}
