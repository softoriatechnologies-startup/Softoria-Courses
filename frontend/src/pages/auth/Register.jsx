import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');

  const passwordVal = watch('password');

  const onSubmit = async (data) => {
    setErrorMsg('');
    try {
      await registerUser(data);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to register.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-text">Create Account</h1>
          <p className="mt-1 text-sm text-brand-muted">Start learning programming at your own pace.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            id="name"
            label="Full Name"
            placeholder="Your full name"
            error={errors.name?.message}
            {...register('name', { required: 'Full name is required' })}
          />
          <Input
            id="email"
            type="email"
            label="Email Address"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email', { required: 'Email is required' })}
          />
          <Input
            id="password"
            type="password"
            label="Password (min 8 characters)"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Minimum 8 characters required' },
            })}
          />
          <Input
            id="confirmPassword"
            type="password"
            label="Confirm Password"
            placeholder="••••••••"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Please confirm your password',
              validate: (v) => v === passwordVal || 'Passwords do not match',
            })}
          />

          <label className="flex items-start gap-2 text-xs text-brand-muted">
            <input
              type="checkbox"
              className="mt-0.5 accent-brand-gold"
              {...register('acceptTerms', { required: 'You must accept the terms' })}
            />
            <span>
              I accept the{' '}
              <Link to="/terms-and-conditions" className="text-brand-gold hover:underline">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy-policy" className="text-brand-gold hover:underline">
                Privacy Policy
              </Link>.
            </span>
          </label>
          {errors.acceptTerms && <p className="text-xs text-red-400">{errors.acceptTerms.message}</p>}

          {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-brand-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-gold hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
