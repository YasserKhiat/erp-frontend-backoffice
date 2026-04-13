import { AlertTriangle, Inbox } from 'lucide-react';
import { Button } from '../ui/Button';
import './States.css';

interface EmptyStateProps {
  title?: string;
  message?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({
  title = 'No data yet',
  message = 'There are no items to display.',
  action,
}: EmptyStateProps) {
  return (
    <div className="state-container">
      <div className="state-icon state-icon--empty">
        <Inbox size={32} />
      </div>
      <h3 className="state-title">{title}</h3>
      <p className="state-message">{message}</p>
      {action && (
        <Button variant="secondary" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="state-container">
      <div className="state-icon state-icon--error">
        <AlertTriangle size={32} />
      </div>
      <h3 className="state-title">{title}</h3>
      <p className="state-message">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function LoadingSpinner() {
  return (
    <div className="state-container">
      <div className="loading-spinner" />
    </div>
  );
}
