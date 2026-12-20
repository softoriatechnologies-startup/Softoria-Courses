import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { checkoutService } from '../services/checkoutService';
import { paymentService } from '../services/paymentService';
import { useCart } from '../context/CartContext';

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function Checkout() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { refreshCart } = useCart();

  useEffect(() => {
    checkoutService
      .prepare()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to prepare checkout.'))
      .finally(() => setLoading(false));
  }, []);

  const handlePayNow = async () => {
    if (processing) return;
    setProcessing(true);
    setError('');

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        setError('Failed to load Razorpay Checkout SDK. Please check your connection.');
        setProcessing(false);
        return;
      }

      const orderRes = await paymentService.createOrder();
      const { orderId, razorpayOrderId, amountPaise, currency, keyId, customer } = orderRes.data;

      const options = {
        key: keyId,
        amount: amountPaise,
        currency,
        name: 'Softoria Courses',
        description: 'Programming Course PDFs',
        order_id: razorpayOrderId,
        prefill: {
          name: customer?.name || '',
          email: customer?.email || '',
        },
        theme: { color: '#D4AF37' },
        handler: async (response) => {
          try {
            await paymentService.verifyPayment({
              orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            await refreshCart();
            navigate(`/payment/success?orderId=${orderId}`, { replace: true });
          } catch {
            navigate(`/payment/failure?orderId=${orderId}`, { replace: true });
          }
        },
        modal: {
          ondismiss: async () => {
            await paymentService.cancelOrder(orderId, 'dismissed_by_user').catch(() => {});
            setProcessing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async () => {
        await paymentService.cancelOrder(orderId, 'payment_failed').catch(() => {});
        navigate(`/payment/failure?orderId=${orderId}`, { replace: true });
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to initiate payment.');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="h-64 animate-pulse" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="space-y-4">
          <p className="text-sm text-red-400">{error}</p>
          <Link to="/cart">
            <Button variant="secondary">Return to Cart</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { customer, orderSummary } = data;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-brand-text">Checkout</h1>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-brand-text">Customer Details</h2>
          <div className="space-y-1 text-sm text-brand-muted">
            <p><strong className="text-brand-text">Name:</strong> {customer.name}</p>
            <p><strong className="text-brand-text">Email:</strong> {customer.email}</p>
          </div>
          <div className="border-t border-brand-border pt-4">
            <h3 className="mb-2 text-sm font-bold text-brand-text">
              Courses ({orderSummary.items.length})
            </h3>
            <ul className="space-y-2 text-sm">
              {orderSummary.items.map((it) => (
                <li key={it.courseId} className="flex justify-between text-brand-muted">
                  <span>{it.title}</span>
                  <span className="font-semibold text-brand-text">{formatINR(it.effectivePrice)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-brand-text">Payment Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-brand-muted">
              <span>Subtotal</span>
              <span>{formatINR(orderSummary.subtotal)}</span>
            </div>
            <div className="flex justify-between text-brand-muted">
              <span>
                Discount {orderSummary.appliedCoupon ? `(${orderSummary.appliedCoupon.code})` : ''}
              </span>
              <span className="text-green-400">-{formatINR(orderSummary.discount)}</span>
            </div>
            <div className="flex justify-between border-t border-brand-border pt-3 text-lg font-extrabold text-brand-text">
              <span>Final Amount</span>
              <span className="text-brand-gold">{formatINR(orderSummary.finalAmount)}</span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-brand-gold/30 bg-brand-gold/10 p-3 text-xs text-brand-gold">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Secured by Razorpay (Test Mode). Access is granted only after backend signature verification.</span>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <Button
            variant="primary"
            className="w-full"
            disabled={processing}
            onClick={handlePayNow}
          >
            {processing ? 'Processing Payment...' : `Pay ${formatINR(orderSummary.finalAmount)} with Razorpay`}
          </Button>
        </Card>
      </div>
    </div>
  );
}
