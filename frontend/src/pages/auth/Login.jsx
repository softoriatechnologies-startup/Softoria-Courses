import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [errorMsg, setErrorMsg] = useState('');

  const from = location.state?.from || '/dashboard';

  const onSubmit = async (data) => {
    setErrorMsg('');
    try {
      const res = await login(data);
      const isAdmin = res.user?.role === 'admin';
      const fromPath = location.state?.from;
      const target = isAdmin
        ? fromPath?.startsWith('/admin')
          ? fromPath
          : '/admin/dashboard'
        : fromPath || '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to sign in.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-text">Welcome Back</h1>
          <p className="mt-1 text-sm text-brand-muted">Sign in to access your courses and downloads.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
            label="Password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required' })}
          />

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-brand-muted">
              <input type="checkbox" {...register('rememberMe')} className="accent-brand-gold" />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-brand-gold hover:underline">
              Forgot password?
            </Link>
          </div>

          {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-center text-xs text-brand-muted">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-brand-gold hover:underline">
            Create one
          </Link>
        </p>
      </Card>
    </div>
  );
}
