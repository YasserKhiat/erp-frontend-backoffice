import { useNavigate } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import '../../styles/module-page.css';

export function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      gap: '20px',
      textAlign: 'center',
      padding: '40px',
    }}>
      <div style={{
        width: 72,
        height: 72,
        borderRadius: '50%',
        background: 'var(--color-danger-subtle, #fef2f2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <ShieldX size={32} style={{ color: 'var(--color-danger, #ef4444)' }} />
      </div>
      <h2 style={{ color: 'var(--color-text-primary)', fontSize: '24px', fontWeight: 600 }}>
        Access Restricted
      </h2>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: 400 }}>
        Your account does not have permission to access this section.
        Contact your administrator if you believe this is an error.
      </p>
      <Button variant="secondary" onClick={() => navigate(-1)}>
        Go Back
      </Button>
    </div>
  );
}
