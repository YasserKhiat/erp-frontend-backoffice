import { useEffect } from 'react';
import { useAuthStore } from '../store/auth';
import { AppRouter } from './Router';

export function App() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return <AppRouter />;
}
