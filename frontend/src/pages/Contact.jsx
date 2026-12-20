import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { contactService } from '../services/contactService';

export default function Contact() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();
  const [status, setStatus] = useState({ type: '', text: '' });

  const onSubmit = async (data) => {
    setStatus({ type: '', text: '' });
    try {
      const res = await contactService.submit(data);
      setStatus({ type: 'success', text: res.message || 'Message sent successfully.' });
      reset();
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Unable to send message right now.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-brand-text">Contact Us</h1>
      <p className="mt-2 text-sm text-brand-muted">
        Have questions about a course or your order? Send us a message.
      </p>

      <Card className="mt-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            id="name"
            label="Full Name"
            placeholder="Your name"
            error={errors.name?.message}
            {...register('name', { required: 'Name is required' })}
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
            id="subject"
            label="Subject"
            placeholder="Course enquiry"
            error={errors.subject?.message}
            {...register('subject', { required: 'Subject is required' })}
          />

          <div className="space-y-1.5">
            <label htmlFor="message" className="block text-sm font-medium text-brand-text">
              Message
            </label>
            <textarea
              id="message"
              rows={4}
              placeholder="Write your message..."
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold focus:outline-none focus:ring-1 focus:ring-brand-gold"
              {...register('message', { required: 'Message is required' })}
            />
            {errors.message && <p className="text-xs text-red-400">{errors.message.message}</p>}
          </div>

          {status.text && (
            <p className={`text-sm ${status.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
              {status.text}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Sending...' : 'Send Message'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
