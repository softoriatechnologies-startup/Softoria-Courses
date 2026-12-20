import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { adminService } from '../../services/adminService';

export function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    adminService.listOrders({ status }).then((r) => setOrders(r.data || [])).catch(() => {});
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-brand-text">Orders</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm text-brand-text">
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {orders.length === 0 ? (
        <Card className="text-sm text-brand-muted">No orders found.</Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold text-brand-text">#{o._id.slice(-6).toUpperCase()} • {o.user?.name || 'Customer'}</p>
                <p className="text-xs text-brand-muted">{o.user?.email} • {(o.items || []).map((i) => i.title).join(', ')}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-brand-gold">&#8377;{o.totalAmount}</p>
                <Badge>{o.paymentStatus}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    adminService.listPayments({ status }).then((r) => setPayments(r.data || [])).catch(() => {});
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-brand-text">Payments</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm text-brand-text">
          <option value="">All Statuses</option>
          <option value="captured">Captured</option>
          <option value="created">Created</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {payments.length === 0 ? (
        <Card className="text-sm text-brand-muted">No payments found.</Card>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <Card key={p._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold text-brand-text">{p.razorpayPaymentId || p.razorpayOrderId}</p>
                <p className="text-xs text-brand-muted">{p.user?.email} • {new Date(p.createdAt).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-brand-gold">&#8377;{p.amount} {p.currency}</p>
                <Badge>{p.status}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
