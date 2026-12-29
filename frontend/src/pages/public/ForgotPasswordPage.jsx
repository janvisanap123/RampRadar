import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { authApi } from '../../services';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSuccessMessage('');
    setApiError('');
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setSuccessMessage(res.message);
    } catch (err) {
      setApiError(err.message || 'Unable to submit reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rr-auth-wrap">
      <div className="rr-auth-card">
        <h1 style={{ fontSize: '1.5rem', marginBottom: 6 }}>Reset your password</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
          Enter your registered email address to request a password reset link.
        </p>

        <form onSubmit={handleSubmit} noValidate className="rr-stack" style={{ gap: 16 }}>
          <Input
            id="forgot-email"
            type="email"
            label="Email address"
            required
            autoComplete="email"
            placeholder="you@paruluniversity.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
          />

          {successMessage && (
            <Alert tone="info" title="Request Recorded">
              {successMessage}
            </Alert>
          )}
          {apiError && (
            <Alert tone="danger" title="Request Failed">
              {apiError}
            </Alert>
          )}

          <Button type="submit" variant="primary" fullWidth disabled={submitting}>
            {submitting ? 'Submitting...' : 'Request Reset Link'}
          </Button>
        </form>

        <div style={{ marginTop: 20 }}>
          <Link to="/login" className="rr-row" style={{ gap: 6, fontSize: '0.875rem' }}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
