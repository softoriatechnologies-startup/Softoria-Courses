import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useCart } from '../context/CartContext';

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function Cart() {
  const { cart, loading, removeFromCart, applyCoupon, removeCoupon } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');
  const navigate = useNavigate();

  const handleRemove = async (courseId) => {
    setBusyId(courseId);
    setFeedback({ type: '', text: '' });
    try {
      await removeFromCart(courseId);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setBusyId('');
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setFeedback({ type: '', text: '' });
    try {
      await applyCoupon(couponInput.trim());
      setFeedback({ type: 'success', text: 'Coupon applied.' });
      setCouponInput('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Invalid coupon.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-extrabold text-brand-text">Shopping Cart</h1>

      {loading ? (
        <Card className="h-56 animate-pulse" />
      ) : cart.items.length === 0 ? (
        <Card className="space-y-4 py-14 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-brand-gold" />
          <h2 className="text-xl font-bold text-brand-text">Your cart is empty</h2>
          <p className="text-sm text-brand-muted">
            Explore our structured programming PDFs to start learning.
          </p>
          <Link to="/courses" className="inline-block pt-2">
            <Button variant="primary">Continue Shopping</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.items.map((item) => (
              <Card key={item.courseId} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-brand-border bg-brand-bg">
                    {item.thumbnail ? (
                      <img src={item.thumbnail} alt={item.title} className="h-full w-full object-cover" />
                    ) : (
                      <FileText className="h-6 w-6 text-brand-gold" />
                    )}
                  </div>
                  <div>
                    <Link to={`/courses/${item.slug}`} className="font-bold text-brand-text hover:text-brand-gold">
                      {item.title}
                    </Link>
                    <p className="text-xs text-brand-muted">
                      {item.category?.name || 'Course'} • {item.difficulty}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <span className="font-bold text-brand-gold">{formatINR(item.effectivePrice)}</span>
                    {item.hasCourseDiscount && (
                      <span className="ml-2 text-xs text-brand-muted line-through">
                        {formatINR(item.originalPrice)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busyId === item.courseId}
                    onClick={() => handleRemove(item.courseId)}
                    aria-label={`Remove ${item.title}`}
                    className="rounded-lg border border-brand-border p-2 text-brand-muted hover:border-red-400 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}

            <div>
              <Link to="/courses" className="text-sm font-semibold text-brand-gold hover:underline">
                &larr; Continue Shopping
              </Link>
            </div>
          </div>

          <div>
            <Card className="space-y-5">
              <h2 className="text-lg font-bold text-brand-text">Order Summary</h2>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-sm uppercase text-brand-text focus:border-brand-gold focus:outline-none"
                />
                <Button type="submit" variant="secondary" className="px-3.5 text-xs">
                  Apply
                </Button>
              </form>

              {cart.appliedCoupon && (
                <div className="flex items-center justify-between rounded-lg border border-brand-gold/40 bg-brand-gold/10 px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-brand-gold">
                    <Tag className="h-3.5 w-3.5" /> {cart.appliedCoupon.code} applied
                  </span>
                  <button type="button" onClick={removeCoupon} className="text-brand-muted hover:text-red-400">
                    Remove
                  </button>
                </div>
              )}

              {feedback.text && (
                <p className={`text-xs ${feedback.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                  {feedback.text}
                </p>
              )}

              <div className="space-y-2 border-t border-brand-border pt-4 text-sm">
                <div className="flex justify-between text-brand-muted">
                  <span>Subtotal</span>
                  <span>{formatINR(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between text-brand-muted">
                  <span>Coupon Discount</span>
                  <span className="text-green-400">-{formatINR(cart.discount)}</span>
                </div>
                <div className="flex justify-between border-t border-brand-border pt-2 text-base font-extrabold text-brand-text">
                  <span>Final Total</span>
                  <span className="text-brand-gold">{formatINR(cart.finalAmount)}</span>
                </div>
              </div>

              <Button variant="primary" className="w-full" onClick={() => navigate('/checkout')}>
                Proceed to Checkout
              </Button>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
