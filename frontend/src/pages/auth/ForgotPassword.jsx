import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { authService } from '../../services/authService';

export default function ForgotPassword() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [status, setStatus] = useState({ type: '', text: '' });

  const onSubmit = async ({ email }) => {
    setStatus({ type: '', text: '' });
    try {
      const res = await authService.forgotPassword(email);
      setStatus({ type: 'success', text: res.message });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Unable to process request.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-text">Forgot Password</h1>
          <p className="mt-1 text-sm text-brand-muted">
            Enter your email address to receive a password reset link.
          </p>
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

          {status.text && (
            <p className={`text-sm ${status.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
              {status.text}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Sending...' : 'Send Reset Link'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
