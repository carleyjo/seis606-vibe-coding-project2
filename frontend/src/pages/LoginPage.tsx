import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';
import { useAuth } from '../context/useAuth';
import './AuthPages.css';

interface LoginValues {
  email: string;
  password: string;
}

type LoginErrors = Partial<Record<keyof LoginValues, string>>;

function getReturnPath(state: unknown): string {
  if (
    state &&
    typeof state === 'object' &&
    'from' in state &&
    state.from &&
    typeof state.from === 'object' &&
    'pathname' in state.from &&
    typeof state.from.pathname === 'string'
  ) {
    return state.from.pathname;
  }

  return '/profile';
}

function LoginPage() {
  const [values, setValues] = useState<LoginValues>({ email: '', password: '' });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentUser, isInitializing, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isInitializing) {
    return <p role="status">Checking your account…</p>;
  }

  if (currentUser) {
    return <Navigate to="/profile" replace />;
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmitError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: LoginErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!values.password) {
      nextErrors.password = 'Enter your password.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      await login(values);
      navigate(getReturnPath(location.state), { replace: true });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to log in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="WELCOME BACK"
      title="Log in"
      description="Access your TravelBuddy profile and saved trip information."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="loginEmail">Email</label>
          <input id="loginEmail" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'loginEmail-error' : undefined} />
          {errors.email && <p className="auth-field__error" id="loginEmail-error">{errors.email}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="loginPassword">Password</label>
          <input id="loginPassword" name="password" type="password" autoComplete="current-password" value={values.password} onChange={handleChange} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'loginPassword-error' : undefined} />
          {errors.password && <p className="auth-field__error" id="loginPassword-error">{errors.password}</p>}
        </div>
        {submitError && <p className="auth-form__error" role="alert">{submitError}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Login'}
        </button>
      </form>
      <p className="auth-switch">New to TravelBuddy? <Link to="/register">Create an account</Link></p>
    </AuthLayout>
  );
}

export default LoginPage;
