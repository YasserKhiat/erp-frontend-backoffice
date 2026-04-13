import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import {
  DollarSign, ShoppingBag, TrendingUp, Armchair, AlertTriangle,
  Download, FileSpreadsheet,
} from 'lucide-react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { formatCurrency, formatNumber, formatPercent } from '../../utils/formatters';
import { PageHeader } from '../../components/layout/PageHeader';
import { KPICard } from '../../components/charts/KPICard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SkeletonCards } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/States';
import type { DashboardOverview } from '../../types';
import './DashboardPage.css';

const CHART_COLORS = ['#B8860B', '#D4A843', '#8B7355', '#A0926B', '#C4B896'];

export function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!data) setLoading(true);
    setError(null);
    try {
      const res = await api.get(endpoints.dashboard.overview);
      setData(res.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard';
      if (!data) {
        setError(msg);
      } else {
        console.error('[DEV] Dashboard sync error:', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleExportPdf = () => {
    window.open(`${import.meta.env.VITE_API_URL}${endpoints.dashboard.exportPdf}`, '_blank');
  };

  const handleExportExcel = () => {
    window.open(`${import.meta.env.VITE_API_URL}${endpoints.dashboard.exportExcel}`, '_blank');
  };

  if (error && !data) return <ErrorState message={error} onRetry={fetchData} />;

  return (
    <div className="dashboard">
      <PageHeader
        title="Dashboard"
        subtitle={loading && data ? "Syncing..." : "Your restaurant operations at a glance"}
        actions={
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="secondary" size="sm" icon={<Download size={16} />} onClick={handleExportPdf}>
              PDF
            </Button>
            <Button variant="secondary" size="sm" icon={<FileSpreadsheet size={16} />} onClick={handleExportExcel}>
              Excel
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      {loading ? (
        <SkeletonCards count={4} />
      ) : data ? (
        <>
          <div className="dashboard__kpis">
            <KPICard
              title="Total Revenue"
              value={formatCurrency(data.revenue)}
              icon={<DollarSign size={20} />}
              index={0}
            />
            <KPICard
              title="Total Orders"
              value={formatNumber(data.numberOfOrders)}
              icon={<ShoppingBag size={20} />}
              index={1}
            />
            <KPICard
              title="Average Ticket"
              value={formatCurrency(data.averageTicket)}
              icon={<TrendingUp size={20} />}
              index={2}
            />
            <KPICard
              title="Table Occupancy"
              value={formatPercent(data.tableOccupancyRate)}
              icon={<Armchair size={20} />}
              index={3}
            />
          </div>

          {/* Charts Row */}
          <div className="dashboard__charts">
            {/* Profitability by Dish */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.35 }}
            >
              <Card>
                <CardHeader title="Profitability by Dish" subtitle="Top performing items" />
                <div className="dashboard__chart-container">
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={data.profitabilityByDish.slice(0, 6)} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis type="number" tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={120}
                        tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
                      />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--color-bg-card)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '13px',
                        }}
                      />
                      <Bar dataKey="revenue" fill="#B8860B" radius={[0, 4, 4, 0]} name="Revenue" />
                      <Bar dataKey="profit" fill="#D4A843" radius={[0, 4, 4, 0]} name="Profit" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </motion.div>

            {/* Best Sellers */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.35 }}
            >
              <Card>
                <CardHeader title="Best Sellers" subtitle="Most ordered items" />
                <div className="dashboard__chart-container">
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={data.bestSellingItems}
                        dataKey="soldQuantity"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        innerRadius={60}
                        paddingAngle={4}
                        stroke="none"
                      >
                        {data.bestSellingItems.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: 'var(--color-bg-card)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '13px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="dashboard__legend">
                    {data.bestSellingItems.map((item, i) => (
                      <div key={item.menuItemId} className="dashboard__legend-item">
                        <span
                          className="dashboard__legend-dot"
                          style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                        <span className="dashboard__legend-label">{item.name}</span>
                        <span className="dashboard__legend-value">{item.soldQuantity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>

          {/* Bottom Row */}
          <div className="dashboard__bottom">
            {/* Server Performance */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.35 }}
            >
              <Card>
                <CardHeader title="Server Performance" subtitle="Revenue by staff member" />
                <div className="dashboard__table">
                  <table>
                    <thead>
                      <tr>
                        <th>Server</th>
                        <th>Orders</th>
                        <th>Revenue</th>
                        <th>Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.profitabilityByServer.map((server) => (
                        <tr key={server.employeeId}>
                          <td className="dashboard__table-name">{server.employeeName}</td>
                          <td>{server.orderCount}</td>
                          <td>{formatCurrency(server.revenue)}</td>
                          <td>
                            <Badge variant={server.profit >= 0 ? 'success' : 'danger'}>
                              {formatCurrency(server.profit)}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>

            {/* Stock Alerts */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.35 }}
            >
              <Card>
                <CardHeader
                  title="Stock Alerts"
                  subtitle="Items below minimum level"
                  actions={
                    data.stockAlerts.length > 0 && (
                      <Badge variant="danger" dot>{data.stockAlerts.length} alerts</Badge>
                    )
                  }
                />
                {data.stockAlerts.length === 0 ? (
                  <p className="dashboard__no-alerts">All stock levels are healthy</p>
                ) : (
                  <div className="dashboard__alerts">
                    {data.stockAlerts.map((alert) => (
                      <div key={alert.ingredientId} className="dashboard__alert-item">
                        <div className="dashboard__alert-icon">
                          <AlertTriangle size={16} />
                        </div>
                        <div className="dashboard__alert-info">
                          <span className="dashboard__alert-name">{alert.name}</span>
                          <span className="dashboard__alert-detail">
                            {alert.currentStock} / {alert.minStockLevel} min
                          </span>
                        </div>
                        <Badge variant="danger" size="sm">Low</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </motion.div>
          </div>
        </>
      ) : null}
    </div>
  );
}
