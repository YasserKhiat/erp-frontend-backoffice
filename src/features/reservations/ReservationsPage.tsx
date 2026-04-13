import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Eye, CalendarClock } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatDate, formatDateTime } from '../../utils/formatters';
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
import { UserRole, ReservationStatus, RESERVATION_STATUS_LABELS } from '../../constants';
import { toast } from 'sonner';
import type { Reservation, DiningTable } from '../../types';
import '../../styles/module-page.css';

const STATUS_VARIANT: Record<string, 'default' | 'info' | 'success' | 'warning' | 'danger'> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  SEATED: 'success',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  NO_SHOW: 'danger',
};

export function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [creating, setCreating] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [formData, setFormData] = useState({
    tableId: '',
    guestCount: '',
    startAt: '',
    endAt: '',
    notes: '',
  });

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(endpoints.reservations.list);
      const data = res.data?.data || res.data || [];
      setReservations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTables = useCallback(async () => {
    try {
      const res = await api.get(endpoints.tables.list);
      setTables(Array.isArray(res.data) ? res.data : []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetchReservations(); fetchTables(); }, [fetchReservations, fetchTables]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(formData.startAt);
    const end = new Date(formData.endAt);
    
    if (start >= end) {
      toast.error('End time must be after start time');
      return;
    }

    setCreating(true);
    try {
      await api.post(endpoints.reservations.create, {
        tableId: formData.tableId,
        guestCount: parseInt(formData.guestCount),
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        notes: formData.notes || undefined,
      });
      toast.success('Reservation created');
      setShowCreate(false);
      setFormData({ tableId: '', guestCount: '', startAt: '', endAt: '', notes: '' });
      fetchReservations();
    } catch (err: any) {
      toast.error(err.serverMessage || err.message || 'Failed to create reservation due to conflict');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusUpdate = async (resId: string, status: string) => {
    setUpdatingStatus(true);
    try {
      if (status === 'CANCELLED') {
        await api.patch(endpoints.reservations.cancel(resId));
      } else {
        await api.patch(endpoints.reservations.updateStatus(resId), { status });
      }
      toast.success('Reservation updated');
      setSelectedReservation(null);
      setNewStatus('');
      fetchReservations();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filtered = reservations.filter((r) => {
    const matchesSearch = !search ||
      r.table?.code?.toLowerCase().includes(search.toLowerCase()) ||
      r.user?.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      r.notes?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusOptions = Object.values(ReservationStatus).map((s) => ({
    value: s,
    label: RESERVATION_STATUS_LABELS[s],
  }));

  const columns: Column<Reservation>[] = [
    {
      key: 'table',
      header: 'Table',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CalendarClock size={16} style={{ color: 'var(--color-accent)' }} />
          <span style={{ fontWeight: 500 }}>{row.table?.code || '—'}</span>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'Guest',
      render: (row) => row.user?.fullName || 'Walk-in',
    },
    {
      key: 'guestCount',
      header: 'Guests',
      render: (row) => `${row.guestCount}`,
    },
    {
      key: 'startAt',
      header: 'Date & Time',
      sortable: true,
      render: (row) => formatDateTime(row.startAt),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={STATUS_VARIANT[row.status] || 'default'} dot>
          {RESERVATION_STATUS_LABELS[row.status as ReservationStatus] || row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <Button variant="ghost" size="sm" icon={<Eye size={14} />}
          onClick={(e) => { e.stopPropagation(); setSelectedReservation(row); }}>
          Details
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reservations"
        subtitle="Manage table reservations and guest bookings"
        actions={
          <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE]}>
            <Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>New Reservation</Button>
          </RoleGuard>
        }
      />

      {loading ? (
        <Card padding="none"><SkeletonTable rows={6} cols={5} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReservations} />
      ) : (
        <>
          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input
                className="module-page__search-input"
                placeholder="Search by table, guest name…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div style={{ minWidth: 160 }}>
              <Select
                options={[{ value: '', label: 'All Statuses' }, ...statusOptions]}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No reservations" message="No reservations match your criteria" />
          ) : (
            <Card padding="none">
              <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
            </Card>
          )}
        </>
      )}

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Reservation">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Select
            label="Table"
            options={tables.map((t) => ({ value: t.id, label: `${t.code} (${t.seats} seats)` }))}
            value={formData.tableId}
            onChange={(e) => setFormData({ ...formData, tableId: e.target.value })}
            placeholder="Select table"
            required
          />
          <Input
            label="Number of Guests"
            type="number"
            min={1}
            max={20}
            value={formData.guestCount}
            onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
            required
          />
          <div className="module-page__form-row">
            <Input
              label="Start"
              type="datetime-local"
              value={formData.startAt}
              onChange={(e) => setFormData({ ...formData, startAt: e.target.value })}
              required
            />
            <Input
              label="End"
              type="datetime-local"
              value={formData.endAt}
              onChange={(e) => setFormData({ ...formData, endAt: e.target.value })}
              required
            />
          </div>
          <Input
            label="Notes (optional)"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Window side please…"
          />
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Create Reservation</Button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={!!selectedReservation}
        onClose={() => { setSelectedReservation(null); setNewStatus(''); }}
        title="Reservation Details"
      >
        {selectedReservation && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge variant={STATUS_VARIANT[selectedReservation.status] || 'default'} dot>
                {RESERVATION_STATUS_LABELS[selectedReservation.status as ReservationStatus] || selectedReservation.status}
              </Badge>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
              <div>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: 2 }}>Table</div>
                <div style={{ fontWeight: 500 }}>{selectedReservation.table?.code || '—'}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: 2 }}>Guests</div>
                <div style={{ fontWeight: 500 }}>{selectedReservation.guestCount}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: 2 }}>Start</div>
                <div style={{ fontWeight: 500 }}>{formatDateTime(selectedReservation.startAt)}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: 2 }}>End</div>
                <div style={{ fontWeight: 500 }}>{formatDateTime(selectedReservation.endAt)}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: 2 }}>Booked by</div>
                <div style={{ fontWeight: 500 }}>{selectedReservation.user?.fullName || 'Staff / Walk-in'}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: 2 }}>Created</div>
                <div style={{ fontWeight: 500 }}>{formatDate(selectedReservation.createdAt)}</div>
              </div>
            </div>

            {selectedReservation.notes && (
              <div style={{ fontSize: 13, background: 'var(--color-bg-subtle)', padding: 12, borderRadius: 8 }}>
                <strong>Notes:</strong> {selectedReservation.notes}
              </div>
            )}

            {/* Status Actions */}
            <RoleGuard roles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE]}>
              {selectedReservation.status !== 'COMPLETED' && selectedReservation.status !== 'CANCELLED' && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {selectedReservation.status === 'PENDING' && (
                    <Button size="sm" onClick={() => handleStatusUpdate(selectedReservation.id, 'CONFIRMED')} loading={updatingStatus}>
                      Confirm
                    </Button>
                  )}
                  {selectedReservation.status === 'CONFIRMED' && (
                    <Button size="sm" onClick={() => handleStatusUpdate(selectedReservation.id, 'SEATED')} loading={updatingStatus}>
                      Seat Guests
                    </Button>
                  )}
                  {selectedReservation.status === 'SEATED' && (
                    <Button size="sm" onClick={() => handleStatusUpdate(selectedReservation.id, 'COMPLETED')} loading={updatingStatus}>
                      Complete
                    </Button>
                  )}
                  <Button size="sm" variant="danger" onClick={() => handleStatusUpdate(selectedReservation.id, 'CANCELLED')} loading={updatingStatus}>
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
