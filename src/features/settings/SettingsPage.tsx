import { motion } from 'framer-motion';
import { User, Shield, Bell, Palette } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import '../../styles/module-page.css';

export function SettingsPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account and application preferences" />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 720 }}>
        {/* Profile */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader title="Profile" subtitle="Your account information" />
            <div className="module-page__form">
              <div className="module-page__form-row">
                <Input label="Full Name" value={user?.fullName || ''} disabled />
                <Input label="Email" value={user?.email || ''} disabled />
              </div>
              <div className="module-page__form-row">
                <Input label="Role" value={user?.role || ''} disabled />
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <Badge variant="accent" size="md">{user?.role}</Badge>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Security */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card>
            <CardHeader title="Security" subtitle="Manage your password and authentication" />
            <div className="module-page__form">
              <Input label="Current Password" type="password" placeholder="••••••••" />
              <div className="module-page__form-row">
                <Input label="New Password" type="password" placeholder="••••••••" />
                <Input label="Confirm Password" type="password" placeholder="••••••••" />
              </div>
              <div className="module-page__form-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
                <Button variant="secondary">Update Password</Button>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Preferences */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader title="Preferences" subtitle="Notifications and display options" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--color-border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Bell size={18} style={{ color: 'var(--color-text-muted)' }} />
                  <div><div style={{ fontWeight: 500, fontSize: '0.875rem' }}>Email Notifications</div><div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Receive alerts for important events</div></div>
                </div>
                <Badge variant="success">Enabled</Badge>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Palette size={18} style={{ color: 'var(--color-text-muted)' }} />
                  <div><div style={{ fontWeight: 500, fontSize: '0.875rem' }}>Theme</div><div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Light mode</div></div>
                </div>
                <Badge variant="default">Light</Badge>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
