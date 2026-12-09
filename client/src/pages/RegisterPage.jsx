import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { getDashboardPathForRole, useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    studentId: '',
    department: '',
    hostel: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function validateForm() {
    const errors = {};
    if (formData.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (
      formData.password.length < 8 ||
      !/[A-Z]/.test(formData.password) ||
      !/[a-z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password)
    ) {
      errors.password =
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.';
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');
    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        studentId: formData.studentId.trim() || null,
        department: formData.department.trim() || null,
        hostel: formData.hostel.trim() || null,
        phone: formData.phone.trim() || null,
      });
      toast.success('Account created successfully.');
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      const apiDetails = err.response?.data?.details;
      if (Array.isArray(apiDetails)) {
        const mapped = {};
        apiDetails.forEach((d) => {
          if (d.field) mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
      setErrorMessage(
        err.response?.data?.message || 'Registration failed. Please check your details.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create Student Account"
      subtitle="Register to submit and track campus maintenance requests"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-cf-text">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Aarav Patel"
            className="mt-1.5 cf-input"
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-cf-text">
            Campus Email <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="aarav.patel@campusfix.edu"
            className="mt-1.5 cf-input"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="studentId" className="block text-sm font-medium text-cf-text">
              Student ID
            </label>
            <input
              id="studentId"
              name="studentId"
              type="text"
              value={formData.studentId}
              onChange={handleChange}
              placeholder="CS2024001"
              className="mt-1.5 cf-input"
            />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-cf-text">
              Phone Number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+91 98100 00000"
              className="mt-1.5 cf-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="department" className="block text-sm font-medium text-cf-text">
              Department
            </label>
            <input
              id="department"
              name="department"
              type="text"
              value={formData.department}
              onChange={handleChange}
              placeholder="Computer Science"
              className="mt-1.5 cf-input"
            />
          </div>
          <div>
            <label htmlFor="hostel" className="block text-sm font-medium text-cf-text">
              Hostel
            </label>
            <input
              id="hostel"
              name="hostel"
              type="text"
              value={formData.hostel}
              onChange={handleChange}
              placeholder="Aryabhatta Hostel"
              className="mt-1.5 cf-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-cf-text">
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={formData.password}
              onChange={handleChange}
              placeholder="Min 8 chars, upper, lower, number"
              className="cf-input pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-cf-muted hover:text-cf-text"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-cf-text">
            Confirm Password <span className="text-red-500">*</span>
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            className="mt-1.5 cf-input"
          />
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="cf-btn-primary w-full py-2.5">
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-cf-muted">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-orange-600 hover:text-orange-500 dark:text-orange-400"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
