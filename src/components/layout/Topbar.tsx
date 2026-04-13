import { Bell, Search, Check, Info, AlertTriangle, AlertCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth';
import { useNotificationStore } from '../../store/notifications';
import { getInitials, formatDate } from '../../utils/formatters';
import { useState, useEffect, useRef } from 'react';
import './Topbar.css';

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/menu': 'Menu Management',
  '/categories': 'Categories',
  '/inventory': 'Inventory',
  '/orders': 'Orders',
  '/reservations': 'Reservations',
  '/tables': 'Tables',
  '/payments': 'Payments',
  '/suppliers': 'Suppliers',
  '/purchase-orders': 'Purchase Orders',
  '/employees': 'Employees',
  '/attendance': 'Attendance',
  '/payroll': 'Payroll',
  '/finance': 'Finance',
  '/reviews': 'Reviews',
  '/settings': 'Settings',
};

export function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { 
    notifications, 
    unreadCount, 
    isConnected,
    initStream, 
    stopStream, 
    markAsRead, 
    markAllAsRead 
  } = useNotificationStore();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  
  const pageTitle = routeTitles[location.pathname] || 'Backoffice';

  useEffect(() => {
    initStream();
    return () => stopStream();
  }, [initStream, stopStream]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notif: any) => {
    if (!notif.isRead) markAsRead(notif.id);
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
    setIsNotifOpen(false);
  };

  const getNotifIcon = (type: string) => {
    switch (type) {
      case 'SUCCESS': return <Check size={16} color="var(--color-success)" />;
      case 'WARNING': return <AlertTriangle size={16} color="var(--color-warning)" />;
      case 'ERROR': return <AlertCircle size={16} color="var(--color-danger)" />;
      case 'INFO':
      default:
        return <Info size={16} color="var(--color-info)" />;
    }
  };

  return (
    <header className="topbar">
      {!isConnected && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, background: 'var(--color-warning)', color: '#000', fontSize: 11, textAlign: 'center', padding: 2, zIndex: 1000 }}>
          Live updates disconnected, retrying...
        </div>
      )}
      <div className="topbar__left">
        <h1 className="topbar__title">{pageTitle}</h1>
      </div>

      <div className="topbar__right">
        {/* Search */}
        <div className="topbar__search">
          <Search size={16} className="topbar__search-icon" />
          <input
            type="text"
            placeholder="Search anything…"
            className="topbar__search-input"
            id="global-search"
          />
          <kbd className="topbar__search-shortcut">⌘K</kbd>
        </div>

        {/* Notifications */}
        <div className="topbar__notifications-wrapper" ref={notifRef} style={{ position: 'relative' }}>
          <button 
            className="topbar__icon-btn" 
            aria-label="Notifications" 
            id="notifications-btn"
            onClick={() => setIsNotifOpen(!isNotifOpen)}
          >
            <Bell size={20} />
            {unreadCount > 0 && <span className="topbar__notification-dot" />}
          </button>

          {isNotifOpen && (
            <div className="topbar__notifications-dropdown" style={{
              position: 'absolute', top: '100%', right: 0, marginTop: 8,
              width: 340, background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', 
              border: '1px solid var(--color-border)',
              borderRadius: 12, boxShadow: 'var(--shadow-lg)', zIndex: 100,
              display: 'flex', flexDirection: 'column', maxHeight: 400
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--color-border)' }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Notifications</h3>
                {unreadCount > 0 && (
                  <button 
                    onClick={() => markAllAsRead()}
                    style={{ fontSize: 12, color: 'var(--color-accent)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: 13 }}>
                    No notifications
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div 
                      key={n.id} 
                      onClick={() => handleNotificationClick(n)}
                      style={{ 
                        display: 'flex', gap: 12, padding: '12px 16px', cursor: 'pointer',
                        borderBottom: '1px solid var(--color-border)',
                        background: n.isRead ? 'transparent' : 'var(--color-bg-subtle)'
                      }}
                    >
                      <div style={{ marginTop: 2 }}>{getNotifIcon(n.type)}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: n.isRead ? 500 : 600, color: 'var(--color-text)', marginBottom: 2 }}>
                          {n.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 4, lineHeight: 1.4 }}>
                          {n.message}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-light)' }}>
                          {formatDate(n.createdAt)}
                        </div>
                      </div>
                      {!n.isRead && (
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-accent)', alignSelf: 'center' }} />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User */}
        <div className="topbar__user" id="user-menu">
          <div className="topbar__user-avatar">
            {getInitials(user?.fullName || 'U')}
          </div>
          <div className="topbar__user-info">
            <span className="topbar__user-name">{user?.fullName}</span>
            <span className="topbar__user-role">{user?.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
