import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { adminService } from '../../services/adminService';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [form, setForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minimumPurchase: 0,
    expiresAt: '',
  });

  const load = () => {
    adminService.listCoupons().then((r) => setCoupons(r.data || [])).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await adminService.createCoupon(form);
      setForm({ code: '', discountType: 'percentage', discountValue: 10, minimumPurchase: 0, expiresAt: '' });
      setFeedback('Coupon created.');
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to create coupon.');
    }
  };

  const handleToggle = async (c) => {
    await adminService.toggleCouponStatus(c._id, !c.isActive);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">Coupons</h1>
      <Card>
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-end">
          <Input id="code" label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
          <div>
            <label htmlFor="dtype" className="mb-1.5 block text-sm font-medium text-brand-text">Type</label>
            <select id="dtype" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2.5 text-sm text-brand-text">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (INR)</option>
            </select>
          </div>
          <Input id="dval" type="number" label="Value" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} required />
          <Input id="exp" type="date" label="Expires At" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} required />
          <Button type="submit">Create</Button>
        </form>
        {feedback && <p className="mt-3 text-xs text-brand-gold">{feedback}</p>}
      </Card>

      <div className="space-y-3">
        {coupons.map((c) => (
          <Card key={c._id} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-brand-gold">{c.code}</span>
                <Badge>{c.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
              <p className="text-xs text-brand-muted">
                {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`} • Used {c.usedCount}/{c.usageLimit ?? '∞'} • Expires {new Date(c.expiresAt).toLocaleDateString()}
              </p>
            </div>
            <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => handleToggle(c)}>
              {c.isActive ? 'Deactivate' : 'Activate'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
