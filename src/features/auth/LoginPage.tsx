import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import './LoginPage.css';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email, password);
    const { isAuthenticated } = useAuthStore.getState();
    if (isAuthenticated) navigate('/', { replace: true });
  };

  return (
    <div className="login-page">
      <div className="login-page__bg" />

      <motion.div
        className="login-card"
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Brand */}
        <div className="login-card__brand">
          <div className="login-card__logo">M</div>
          <h1 className="login-card__title">Maison</h1>
          <p className="login-card__subtitle">Restaurant Operations Platform</p>
        </div>

        {/* Form */}
        <form className="login-card__form" onSubmit={handleSubmit}>
          <div className="login-card__field">
            <label htmlFor="login-email" className="login-card__label">Email</label>
            <div className="login-card__input-wrapper">
              <Mail size={18} className="login-card__input-icon" />
              <input
                id="login-email"
                type="email"
                placeholder="admin@restaurant.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-card__input"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="login-card__field">
            <label htmlFor="login-password" className="login-card__label">Password</label>
            <div className="login-card__input-wrapper">
              <Lock size={18} className="login-card__input-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-card__input"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-card__toggle-pw"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <motion.div
              className="login-card__error"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.2 }}
            >
              {error}
            </motion.div>
          )}

          <button
            type="submit"
            className="login-card__submit"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="login-card__spinner" />
            ) : (
              'Sign in to backoffice'
            )}
          </button>
        </form>

        <p className="login-card__footer">
          Staff & management access only
        </p>
      </motion.div>
    </div>
  );
}
