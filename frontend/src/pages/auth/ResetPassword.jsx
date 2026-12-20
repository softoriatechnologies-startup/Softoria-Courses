import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { authService } from '../../services/authService';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const [status, setStatus] = useState({ type: '', text: '' });

  const newPass = watch('newPassword');

  const onSubmit = async (data) => {
    setStatus({ type: '', text: '' });
    try {
      const res = await authService.resetPassword({ token, ...data });
      setStatus({ type: 'success', text: res.message });
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Unable to reset password.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-5">
        <h1 className="text-2xl font-extrabold text-brand-text">Reset Password</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            id="newPassword"
            type="password"
            label="New Password (min 8 characters)"
            error={errors.newPassword?.message}
            {...register('newPassword', {
              required: 'New password is required',
              minLength: { value: 8, message: 'Minimum 8 characters required' },
            })}
          />
          <Input
            id="confirmPassword"
            type="password"
            label="Confirm New Password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Please confirm your password',
              validate: (v) => v === newPass || 'Passwords do not match',
            })}
          />
          {status.text && (
            <p className={`text-sm ${status.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
              {status.text}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting || !token} className="w-full">
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
