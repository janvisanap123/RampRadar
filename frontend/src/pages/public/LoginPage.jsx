import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_HOME_ROUTES } from '../../utils/statusConfig';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }
    setErrors(nextErrors);
    setApiError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(ROLE_HOME_ROUTES[user.role] || '/', { replace: true });
    } catch (err) {
      setApiError(err.message || 'Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rr-auth-wrap">
      <div className="rr-auth-card">
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 6 }}>Sign in to RampRadar</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            Authenticated via JWT inside AES-256-GCM encrypted HttpOnly cookies.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="rr-stack" style={{ gap: 16 }}>
          <Input
            id="login-email"
            type="email"
            label="Email address"
            required
            autoComplete="email"
            placeholder="you@paruluniversity.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />

          <div className="rr-field">
            <div className="rr-row-between">
              <label htmlFor="login-password" className="rr-label">
                Password <span className="rr-required" aria-hidden="true">*</span>
              </label>
              <Link to="/forgot-password" style={{ fontSize: '0.8125rem' }}>
                Forgot password?
              </Link>
            </div>
            <div className="rr-password-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={errors.password ? 'true' : undefined}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                className={`rr-input ${errors.password ? 'rr-input-error' : ''}`}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="rr-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" className="rr-error-text" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          {apiError && (
            <Alert tone="danger" title="Sign In Failed">
              {apiError}
            </Alert>
          )}

          <Button type="submit" variant="primary" fullWidth disabled={submitting}>
            <Lock size={16} aria-hidden="true" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p style={{ marginTop: 18, fontSize: '0.875rem', color: 'var(--color-text-secondary)', textAlign: 'center', marginBottom: 0 }}>
          New student? <Link to="/register">Create a student account</Link>
        </p>
      </div>
    </div>
  );
}
