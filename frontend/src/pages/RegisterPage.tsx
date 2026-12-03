import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';
import { useAuth } from '../context/useAuth';
import './AuthPages.css';

interface RegistrationValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

type RegistrationErrors = Partial<Record<keyof RegistrationValues, string>>;

const initialValues: RegistrationValues = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

function RegisterPage() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentUser, isInitializing, register } = useAuth();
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

  const validate = (): RegistrationErrors => {
    const nextErrors: RegistrationErrors = {};
    if (!values.fullName.trim()) {
      nextErrors.fullName = 'Enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (values.password.length < 6 || values.password.length > 1024) {
      nextErrors.password = 'Password must be between 6 and 1024 characters.';
    }
    if (!values.confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.';
    } else if (values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      await register(values);
      navigate('/profile', { replace: true });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to create your account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="START YOUR JOURNEY"
      title="Create an account"
      description="Sign up to keep your TravelBuddy profile close at hand."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="fullName">Full Name</label>
          <input id="fullName" name="fullName" autoComplete="name" value={values.fullName} onChange={handleChange} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'fullName-error' : undefined} />
          {errors.fullName && <p className="auth-field__error" id="fullName-error">{errors.fullName}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="registerEmail">Email</label>
          <input id="registerEmail" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'registerEmail-error' : undefined} />
          {errors.email && <p className="auth-field__error" id="registerEmail-error">{errors.email}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="registerPassword">Password</label>
          <input id="registerPassword" name="password" type="password" autoComplete="new-password" value={values.password} onChange={handleChange} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'registerPassword-error' : undefined} />
          {errors.password && <p className="auth-field__error" id="registerPassword-error">{errors.password}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="confirmPassword">Confirm Password</label>
          <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" value={values.confirmPassword} onChange={handleChange} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined} />
          {errors.confirmPassword && <p className="auth-field__error" id="confirmPassword-error">{errors.confirmPassword}</p>}
        </div>
        {submitError && <p className="auth-form__error" role="alert">{submitError}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}

export default RegisterPage;
