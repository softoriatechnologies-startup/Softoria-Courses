import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { paymentService } from '../services/paymentService';

function OrderStatusView({ mode }) {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) {
      setError('No order ID provided.');
      setLoading(false);
      return;
    }
    paymentService
      .getOrderStatus(orderId)
      .then((res) => setOrder(res.data))
      .catch(() => setError('Unable to verify order status from server.'))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="h-48 animate-pulse" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="space-y-4">
          <XCircle className="mx-auto h-10 w-10 text-red-400" />
          <h1 className="text-xl font-bold text-brand-text">{error || 'Order not found'}</h1>
          <Link to="/dashboard"><Button variant="secondary">Go to Dashboard</Button></Link>
        </Card>
      </div>
    );
  }

  const isPaid = order.paymentStatus === 'paid';
  const isPending = order.paymentStatus === 'pending' || order.paymentStatus === 'processing';

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <Card className="space-y-5">
        {isPaid ? (
          <CheckCircle2 className="mx-auto h-12 w-12 text-green-400" />
        ) : isPending ? (
          <Clock className="mx-auto h-12 w-12 text-brand-gold" />
        ) : (
          <XCircle className="mx-auto h-12 w-12 text-red-400" />
        )}

        <h1 className="text-2xl font-extrabold text-brand-text">
          {isPaid
            ? 'Payment Confirmed'
            : isPending
            ? 'Payment Verification Pending'
            : mode === 'failure' || order.paymentStatus === 'failed'
            ? 'Payment Not Completed'
            : 'Order Cancelled'}
        </h1>

        <p className="text-sm text-brand-muted">
          Order #{String(order._id).slice(-6).toUpperCase()} • Status:{' '}
          <strong className="uppercase text-brand-gold">{order.paymentStatus}</strong> • Total: &#8377;
          {order.totalAmount}
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {isPaid ? (
            <Link to="/dashboard">
              <Button variant="primary">Go to My Courses</Button>
            </Link>
          ) : (
            <Link to="/cart">
              <Button variant="primary">Retry Checkout</Button>
            </Link>
          )}
          <Link to="/courses">
            <Button variant="secondary">Browse Courses</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function PaymentSuccess() {
  return <OrderStatusView mode="success" />;
}

export function PaymentFailure() {
  return <OrderStatusView mode="failure" />;
}
