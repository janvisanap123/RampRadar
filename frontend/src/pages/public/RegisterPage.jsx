import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { useAuth } from '../../contexts/AuthContext';
import { collegesApi } from '../../services';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [colleges, setColleges] = useState([]);
  const [collegesLoading, setCollegesLoading] = useState(true);
  const [collegesError, setCollegesError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    collegeId: '',
    department: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await collegesApi.listPublic();
        if (!active) return;
        const list = res.data || [];
        setColleges(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, collegeId: list[0]._id }));
        }
      } catch (err) {
        if (active) setCollegesError(err.message || 'Could not load approved colleges.');
      } finally {
        if (active) setCollegesLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!form.collegeId) {
      nextErrors.collegeId = 'Please select your college or university.';
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    setApiError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        collegeId: form.collegeId,
        department: form.department.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setApiError(err.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rr-auth-wrap">
      <div className="rr-auth-card">
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 6 }}>Student Registration</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            Report campus barriers and access verified navigation guidance.
          </p>
        </div>

        {collegesError && (
          <div style={{ marginBottom: 16 }}>
            <Alert tone="danger" title="Backend Unreachable">
              {collegesError} Start the backend (`cd backend && npm run dev`) to load approved
              colleges.
            </Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="rr-stack" style={{ gap: 14 }}>
          <Input
            id="reg-name"
            label="Full name"
            required
            autoComplete="name"
            placeholder="e.g. Janvi Sanap"
            value={form.fullName}
            onChange={update('fullName')}
            error={errors.fullName}
          />

          <Select
            id="reg-college"
            label="College / Institution"
            required
            value={form.collegeId}
            onChange={update('collegeId')}
            error={errors.collegeId}
            disabled={collegesLoading || colleges.length === 0}
          >
            {collegesLoading && <option value="">Loading approved colleges...</option>}
            {!collegesLoading && colleges.length === 0 && (
              <option value="">No approved colleges available</option>
            )}
            {colleges.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.code})
              </option>
            ))}
          </Select>

          <Input
            id="reg-dept"
            label="Department (optional)"
            placeholder="e.g. BTech CSE"
            value={form.department}
            onChange={update('department')}
          />

          <Input
            id="reg-email"
            type="email"
            label="Email address"
            required
            autoComplete="email"
            placeholder="you@paruluniversity.ac.in"
            value={form.email}
            onChange={update('email')}
            error={errors.email}
          />

          <div className="rr-field">
            <label htmlFor="reg-password" className="rr-label">
              Password <span className="rr-required" aria-hidden="true">*</span>
            </label>
            <div className="rr-password-wrap">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={update('password')}
                aria-invalid={errors.password ? 'true' : undefined}
                className={`rr-input ${errors.password ? 'rr-input-error' : ''}`}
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
            {errors.password ? (
              <p className="rr-error-text" role="alert">{errors.password}</p>
            ) : (
              <p className="rr-hint">Minimum 8 characters. Password pasting is enabled (WCAG 2.2).</p>
            )}
          </div>

          <Input
            id="reg-confirm"
            type={showPassword ? 'text' : 'password'}
            label="Confirm password"
            required
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={update('confirmPassword')}
            error={errors.confirmPassword}
          />

          {apiError && (
            <Alert tone="danger" title="Registration Failed">
              {apiError}
            </Alert>
          )}

          <Button type="submit" variant="primary" fullWidth disabled={submitting || collegesLoading}>
            {submitting ? 'Creating Account...' : 'Create Student Account'}
          </Button>
        </form>

        <div style={{ marginTop: 16 }}>
          <Alert tone="ai" title="Staff & Management Accounts">
            <span style={{ fontSize: '0.8125rem' }}>
              College Management, Maintenance Staff, and Platform Admin accounts are provisioned by
              your institution or Platform Admin — not via public sign-up.
            </span>
          </Alert>
        </div>

        <p style={{ marginTop: 18, fontSize: '0.875rem', color: 'var(--color-text-secondary)', textAlign: 'center', marginBottom: 0 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
