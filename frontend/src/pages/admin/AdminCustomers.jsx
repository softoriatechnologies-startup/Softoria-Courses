import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { adminService } from '../../services/adminService';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = () => {
    adminService.listCustomers({ search }).then((r) => setCustomers(r.data || [])).catch(() => {});
  };
  useEffect(() => { load(); }, [search]);

  const handleToggle = async (cust) => {
    setFeedback('');
    try {
      await adminService.toggleCustomerStatus(cust._id, !cust.isActive);
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">Customers</h1>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name or email..."
        className="w-full max-w-sm rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm text-brand-text"
      />
      {feedback && <p className="text-xs text-brand-gold">{feedback}</p>}

      {customers.length === 0 ? (
        <Card className="text-sm text-brand-muted">No customers found.</Card>
      ) : (
        <div className="space-y-3">
          {customers.map((c) => (
            <Card key={c._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-brand-text">{c.name}</span>
                  <Badge>{c.isActive ? 'Active' : 'Disabled'}</Badge>
                </div>
                <p className="text-xs text-brand-muted">
                  {c.email} • Joined {new Date(c.createdAt).toLocaleDateString()}
                </p>
              </div>
              <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => handleToggle(c)}>
                {c.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
