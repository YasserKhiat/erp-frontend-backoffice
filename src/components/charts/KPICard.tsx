import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import './KPICard.css';

interface KPICardProps {
  title: string;
  value: string;
  change?: number;
  changeLabel?: string;
  icon?: ReactNode;
  index?: number;
}

export function KPICard({ title, value, change, changeLabel, icon, index = 0 }: KPICardProps) {
  const trend = change !== undefined ? (change > 0 ? 'up' : change < 0 ? 'down' : 'neutral') : null;

  return (
    <motion.div
      className="kpi-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="kpi-card__header">
        <span className="kpi-card__title">{title}</span>
        {icon && <span className="kpi-card__icon">{icon}</span>}
      </div>
      <div className="kpi-card__value">{value}</div>
      {change !== undefined && (
        <div className={`kpi-card__trend kpi-card__trend--${trend}`}>
          {trend === 'up' && <TrendingUp size={14} />}
          {trend === 'down' && <TrendingDown size={14} />}
          {trend === 'neutral' && <Minus size={14} />}
          <span>{change > 0 ? '+' : ''}{change}%</span>
          {changeLabel && <span className="kpi-card__trend-label">{changeLabel}</span>}
        </div>
      )}
    </motion.div>
  );
}
