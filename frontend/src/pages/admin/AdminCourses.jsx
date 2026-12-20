import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Upload } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { adminService } from '../../services/adminService';

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const load = () => {
    setLoading(true);
    adminService
      .listCourses({ search })
      .then((r) => setCourses(r.data || []))
      .catch(() => setFeedback('Unable to load courses.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search]);

  const handleTogglePublish = async (course) => {
    setFeedback('');
    try {
      await adminService.togglePublish(course._id, !course.isPublished);
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleUploadPdf = async (courseId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback('');
    try {
      await adminService.uploadPdf(courseId, file);
      setFeedback('Course PDF uploaded securely.');
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'PDF upload failed.');
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete "${course.title}"?`)) return;
    setFeedback('');
    try {
      await adminService.deleteCourse(course._id);
      setFeedback('Course deleted.');
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to delete course.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-brand-text">Courses</h1>
        <Link to="/admin/courses/create">
          <Button variant="primary" className="text-xs">
            <Plus className="h-4 w-4" /> Create Course
          </Button>
        </Link>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search courses..."
        className="w-full max-w-sm rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm text-brand-text"
      />

      {feedback && <p className="text-sm text-brand-gold">{feedback}</p>}

      {loading ? (
        <Card className="h-48 animate-pulse" />
      ) : courses.length === 0 ? (
        <Card className="text-sm text-brand-muted">No courses found.</Card>
      ) : (
        <div className="space-y-3">
          {courses.map((c) => (
            <Card key={c._id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-brand-text">{c.title}</h2>
                  <Badge>{c.isPublished ? 'Published' : 'Draft'}</Badge>
                  {c.hasPdf && <Badge>PDF Attached</Badge>}
                </div>
                <p className="text-xs text-brand-muted">
                  /{c.slug} • &#8377;{c.price} • {c.category?.name || 'Uncategorized'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-border px-3 py-1.5 text-xs text-brand-text hover:border-brand-gold">
                  <Upload className="h-3.5 w-3.5 text-brand-gold" />
                  Upload PDF
                  <input type="file" accept="application/pdf" className="hidden" onChange={(e) => handleUploadPdf(c._id, e)} />
                </label>
                <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => handleTogglePublish(c)}>
                  {c.isPublished ? 'Unpublish' : 'Publish'}
                </Button>
                <Link to={`/admin/courses/edit/${c._id}`}>
                  <Button variant="secondary" className="px-3 py-1.5 text-xs">Edit</Button>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  aria-label={`Delete ${c.title}`}
                  className="rounded-lg border border-brand-border p-1.5 text-brand-muted hover:border-red-400 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
