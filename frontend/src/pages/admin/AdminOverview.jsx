import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import { adminService } from '../../services/adminService';

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch(() => setError('Unable to load dashboard analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Card className="h-64 animate-pulse" />;
  if (error) return <Card className="text-sm text-red-400">{error}</Card>;

  const s = data?.summary || {};
  const cards = [
    { label: 'Total Revenue', value: formatINR(s.totalRevenue), gold: true },
    { label: 'Total Courses', value: `${s.totalCourses} (${s.publishedCourses} published)` },
    { label: 'Total Customers', value: s.totalCustomers },
    { label: 'Total Orders', value: s.totalOrders },
    { label: 'Successful Payments', value: s.successfulPayments },
    { label: 'Pending Payments', value: s.pendingPayments },
    { label: 'Total Downloads', value: s.totalDownloads },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-brand-text">Admin Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <p className="text-xs text-brand-muted">{c.label}</p>
            <p className={`mt-1 text-2xl font-extrabold ${c.gold ? 'text-brand-gold' : 'text-brand-text'}`}>
              {c.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-base font-bold text-brand-text">Top Purchased Courses</h2>
          {(data?.topCourses || []).length === 0 ? (
            <p className="text-sm text-brand-muted">No paid course sales recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.topCourses.map((tc) => (
                <li key={tc._id} className="flex justify-between border-b border-brand-border/60 pb-2">
                  <span className="text-brand-text">{tc.title}</span>
                  <span className="text-brand-gold font-semibold">
                    {tc.salesCount} sales • {formatINR(tc.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-bold text-brand-text">Recent Admin Activity</h2>
          {(data?.recentActivity || []).length === 0 ? (
            <p className="text-sm text-brand-muted">No admin activity recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {data.recentActivity.map((act) => (
                <li key={act._id} className="flex justify-between border-b border-brand-border/60 pb-2">
                  <span className="text-brand-text font-medium">{act.action} ({act.resourceType})</span>
                  <span className="text-brand-muted">{new Date(act.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
