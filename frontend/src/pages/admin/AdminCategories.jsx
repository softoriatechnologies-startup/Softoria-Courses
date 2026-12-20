import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { adminService } from '../../services/adminService';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', slug: '', description: '' });
  const [feedback, setFeedback] = useState('');

  const load = () => {
    adminService.listCategories().then((r) => setCategories(r.data || [])).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await adminService.createCategory(form);
      setForm({ name: '', slug: '', description: '' });
      setFeedback('Category created.');
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to create category.');
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setFeedback('');
    try {
      await adminService.deleteCategory(cat._id);
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Cannot delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">Categories</h1>
      <Card>
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <Input id="cname" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input id="cslug" label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
          <Input id="cdesc" label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button type="submit">Add Category</Button>
        </form>
        {feedback && <p className="mt-3 text-xs text-brand-gold">{feedback}</p>}
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Card key={c._id} className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-brand-text">{c.name}</h2>
              <p className="text-xs text-brand-muted">/{c.slug} • {c.courseCount ?? 0} courses</p>
            </div>
            <button type="button" onClick={() => handleDelete(c)} aria-label={`Delete ${c.name}`} className="text-brand-muted hover:text-red-400">
              <Trash2 className="h-4 w-4" />
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
