import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatDate, formatCurrency } from '../../utils/formatters';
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
import { ContractType, EmploymentStatus } from '../../constants';
import { toast } from 'sonner';
import type { Employee } from '../../types';
import '../../styles/module-page.css';

const EMPLOYMENT_BADGE: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
  ACTIVE: 'success',
  INACTIVE: 'warning',
  TERMINATED: 'danger',
};

export function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    position: '',
    hireDate: '',
    contractType: '',
    baseSalary: '',
  });

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(endpoints.personnel.employees);
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setEmployees(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(endpoints.personnel.createEmployee, {
        fullName: formData.fullName,
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        position: formData.position,
        hireDate: formData.hireDate,
        contractType: formData.contractType,
        baseSalary: parseFloat(formData.baseSalary),
      });
      toast.success('Employee created');
      setShowCreate(false);
      setFormData({ fullName: '', email: '', phone: '', position: '', hireDate: '', contractType: '', baseSalary: '' });
      fetchEmployees();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create employee');
    } finally {
      setCreating(false);
    }
  };

  const filtered = employees.filter((e) =>
    e.fullName.toLowerCase().includes(search.toLowerCase()) ||
    e.position.toLowerCase().includes(search.toLowerCase()),
  );

  const contractOptions = Object.values(ContractType).map((c) => ({ value: c, label: c }));

  const columns: Column<Employee>[] = [
    {
      key: 'fullName',
      header: 'Employee',
      sortable: true,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--color-accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 13, color: 'var(--color-accent)' }}>
            {row.fullName.charAt(0)}
          </div>
          <div>
            <div style={{ fontWeight: 500 }}>{row.fullName}</div>
            {row.email && <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{row.email}</div>}
          </div>
        </div>
      ),
    },
    { key: 'position', header: 'Position', sortable: true },
    {
      key: 'contractType',
      header: 'Contract',
      render: (row) => <Badge variant="default" size="sm">{row.contractType}</Badge>,
    },
    {
      key: 'employmentStatus',
      header: 'Status',
      render: (row) => (
        <Badge variant={EMPLOYMENT_BADGE[row.employmentStatus] || 'default'} dot>
          {row.employmentStatus}
        </Badge>
      ),
    },
    {
      key: 'baseSalary',
      header: 'Base Salary',
      sortable: true,
      render: (row) => formatCurrency(Number(row.baseSalary)),
    },
    {
      key: 'hireDate',
      header: 'Hire Date',
      render: (row) => formatDate(row.hireDate),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Manage your restaurant staff"
        actions={<Button icon={<Plus size={16} />} onClick={() => setShowCreate(true)}>Add Employee</Button>}
      />

      {loading ? (
        <Card padding="none"><SkeletonTable rows={6} cols={6} /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchEmployees} />
      ) : (
        <>
          <div className="module-page__filters">
            <div className="module-page__search">
              <Search size={16} className="module-page__search-icon" />
              <input className="module-page__search-input" placeholder="Search employees…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No employees" message="Add your first employee" />
          ) : (
            <Card padding="none">
              <DataTable data={filtered as any[]} columns={columns as any[]} pageSize={10} />
            </Card>
          )}
        </>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Employee">
        <form className="module-page__form" onSubmit={handleCreate}>
          <Input label="Full Name" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} required />
          <div className="module-page__form-row">
            <Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="Optional" />
            <Input label="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="Optional" />
          </div>
          <Input label="Position" value={formData.position} onChange={(e) => setFormData({ ...formData, position: e.target.value })} required placeholder="e.g. Chef de Partie" />
          <div className="module-page__form-row">
            <Input label="Hire Date" type="date" value={formData.hireDate} onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })} required />
            <Select label="Contract Type" options={contractOptions} value={formData.contractType} onChange={(e) => setFormData({ ...formData, contractType: e.target.value })} placeholder="Select type" required />
          </div>
          <Input label="Base Salary (MAD)" type="number" step="0.01" min="0" value={formData.baseSalary} onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })} required />
          <div className="module-page__form-actions">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Create Employee</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
