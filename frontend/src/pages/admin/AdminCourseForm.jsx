import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { adminService } from '../../services/adminService';

export default function AdminCourseForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [previewPdfFile, setPreviewPdfFile] = useState(null);
  const [existingPdfs, setExistingPdfs] = useState([]);
  const [queuedPdfs, setQueuedPdfs] = useState([]);
  const [hasLegacyPdf, setHasLegacyPdf] = useState(false);
  const [hasPreviewPdf, setHasPreviewPdf] = useState(false);
  const [removingPdfId, setRemovingPdfId] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    slug: '',
    shortDescription: '',
    description: '',
    category: '',
    thumbnail: '',
    price: 499,
    discountPrice: '',
    difficulty: 'Beginner',
    pageCount: 50,
    previewPages: '1,2,3',
    isPublished: false,
  });

  useEffect(() => {
    adminService.listCategories().then((r) => setCategories(r.data || [])).catch(() => {});
    if (isEdit) {
      adminService.getCourse(id).then((r) => {
        const c = r.data;
        setForm({
          title: c.title || '',
          slug: c.slug || '',
          shortDescription: c.shortDescription || '',
          description: c.description || '',
          category: c.category?._id || c.category || '',
          thumbnail: c.thumbnail || '',
          price: c.price ?? 0,
          discountPrice: c.discountPrice ?? '',
          difficulty: c.difficulty || 'Beginner',
          pageCount: c.pageCount || 1,
          previewPages: (c.previewPages || []).join(','),
          isPublished: Boolean(c.isPublished),
        });
        setExistingPdfs(Array.isArray(c.pdfFiles) ? c.pdfFiles : []);
        setHasLegacyPdf(Boolean(c.hasLegacyPdf));
        setHasPreviewPdf(Boolean(c.hasPreviewPdf));
      }).catch(() => setError('Unable to load course.'));
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      pageCount: Number(form.pageCount),
      previewPages: String(form.previewPages)
        .split(',')
        .map((n) => parseInt(n.trim(), 10))
        .filter((n) => Number.isInteger(n) && n >= 1),
    };
    try {
      let courseId = id;
      if (isEdit) {
        await adminService.updateCourse(id, payload);
      } else {
        const res = await adminService.createCourse(payload);
        courseId = res.data?._id;
      }
      if (courseId && pdfFile) {
        await adminService.uploadPdf(courseId, pdfFile);
      }
      if (courseId && previewPdfFile) {
        await adminService.uploadPreviewPdf(courseId, previewPdfFile);
      }
      if (courseId && queuedPdfs.length > 0) {
        for (const item of queuedPdfs) {
          await adminService.uploadCoursePdfItem(courseId, item.file, item.title);
        }
      }
      navigate('/admin/courses');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save course.');
    } finally {
      setSaving(false);
    }
  };

  const handleQueueAdditionalPdfs = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const additions = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      title: file.name.replace(/\.pdf$/i, '').trim() || 'Course PDF',
    }));
    setQueuedPdfs((prev) => [...prev, ...additions]);
    e.target.value = '';
  };

  const handleRemoveExistingPdf = async (pdfId) => {
    if (!id || removingPdfId) return;
    setRemovingPdfId(pdfId);
    setError('');
    try {
      const res = await adminService.deleteCoursePdfItem(id, pdfId);
      setExistingPdfs(Array.isArray(res.data?.pdfFiles) ? res.data.pdfFiles : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to remove PDF.');
    } finally {
      setRemovingPdfId('');
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">
        {isEdit ? 'Edit Course' : 'Create Course'}
      </h1>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input id="title" label="Course Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <Input id="slug" label="URL Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
          <Input id="shortDesc" label="Short Description" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} required />

          <div className="space-y-1.5">
            <label htmlFor="desc" className="block text-sm font-medium text-brand-text">Full Description</label>
            <textarea
              id="desc"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat" className="mb-1.5 block text-sm font-medium text-brand-text">Category</label>
              <select
                id="cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
                className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2.5 text-sm text-brand-text"
              >
                <option value="">Select Category</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="diff" className="mb-1.5 block text-sm font-medium text-brand-text">Difficulty</label>
              <select
                id="diff"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2.5 text-sm text-brand-text"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input id="price" type="number" label="Price (INR)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <Input id="dprice" type="number" label="Discount Price" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} />
            <Input id="pages" type="number" label="Page Count" value={form.pageCount} onChange={(e) => setForm({ ...form, pageCount: e.target.value })} />
          </div>

          <Input id="prevPages" label="Approved Preview Pages (comma-separated)" value={form.previewPages} onChange={(e) => setForm({ ...form, previewPages: e.target.value })} />

          <div className="space-y-2">
            <Input
              id="thumbnail"
              label="Course Thumbnail (URL or Upload Image)"
              placeholder="https://example.com/course-cover.jpg"
              value={form.thumbnail}
              onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
            />
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="thumbnailFile"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 500 * 1024) {
                    setError('Thumbnail image must be 500 KB or smaller (or paste an image URL).');
                    return;
                  }
                  setError('');
                  const reader = new FileReader();
                  reader.onload = () => setForm((prev) => ({ ...prev, thumbnail: String(reader.result || '') }));
                  reader.readAsDataURL(file);
                }}
                className="max-w-xs rounded-lg border border-brand-border bg-brand-bg px-3 py-1.5 text-xs text-brand-muted file:mr-3 file:rounded file:border-0 file:bg-brand-surface file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand-text"
              />
              {form.thumbnail && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, thumbnail: '' }))}
                  className="text-xs text-red-400 hover:underline"
                >
                  Remove thumbnail
                </button>
              )}
            </div>
            {form.thumbnail && (
              <div className="aspect-video w-56 overflow-hidden rounded-lg border border-brand-border bg-brand-bg">
                <img src={form.thumbnail} alt="Thumbnail preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="coursePdf" className="block text-sm font-medium text-brand-text">
                Course PDF (Paid Private File)
              </label>
              <input
                id="coursePdf"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-xs text-brand-muted file:mr-3 file:rounded file:border-0 file:bg-brand-gold file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand-bg"
              />
              {hasLegacyPdf && (
                <p className="text-[11px] text-green-400">
                  Existing single Course PDF is attached (uploading a new file replaces it).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="previewPdf" className="block text-sm font-medium text-brand-text">
                Preview Sample PDF (Optional)
              </label>
              <input
                id="previewPdf"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPreviewPdfFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-xs text-brand-muted file:mr-3 file:rounded file:border-0 file:bg-brand-surface file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand-text"
              />
              {hasPreviewPdf && (
                <p className="text-[11px] text-green-400">
                  Preview Sample PDF is attached (uploading a new file replaces it).
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-brand-border bg-brand-bg/50 p-4">
            <div className="space-y-1">
              <label htmlFor="additionalPdfs" className="block text-sm font-medium text-brand-text">
                Additional Course PDFs (Multiple Downloadable Files)
              </label>
              <p className="text-xs text-brand-muted">
                Attach multiple paid PDFs (e.g., Part 1, Part 2, Cheat Sheet). Each file appears as a separate download button for buyers.
              </p>
            </div>

            <input
              id="additionalPdfs"
              type="file"
              accept="application/pdf,.pdf"
              multiple
              onChange={handleQueueAdditionalPdfs}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-xs text-brand-muted file:mr-3 file:rounded file:border-0 file:bg-brand-gold file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand-bg"
            />

            {existingPdfs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                  Uploaded PDFs ({existingPdfs.length})
                </p>
                {existingPdfs.map((pdf) => (
                  <div
                    key={pdf._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-brand-text">{pdf.title}</p>
                      <p className="text-[11px] text-brand-muted">
                        {pdf.originalFilename || 'PDF file'}
                        {pdf.fileSize ? ` • ${formatBytes(pdf.fileSize)}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={removingPdfId === pdf._id}
                      onClick={() => handleRemoveExistingPdf(pdf._id)}
                      className="text-xs font-medium text-red-400 hover:underline disabled:opacity-50"
                    >
                      {removingPdfId === pdf._id ? 'Removing...' : 'Remove'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {queuedPdfs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-gold">
                  Queued to upload on save ({queuedPdfs.length})
                </p>
                {queuedPdfs.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-gold/30 bg-brand-surface px-3 py-2"
                  >
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        setQueuedPdfs((prev) =>
                          prev.map((q) => (q.id === item.id ? { ...q, title: e.target.value } : q))
                        )
                      }
                      placeholder="Display title (e.g. Module 1)"
                      className="min-w-0 flex-1 rounded border border-brand-border bg-brand-bg px-2.5 py-1 text-xs text-brand-text"
                    />
                    <span className="text-[11px] text-brand-muted">{formatBytes(item.file.size)}</span>
                    <button
                      type="button"
                      onClick={() => setQueuedPdfs((prev) => prev.filter((q) => q.id !== item.id))}
                      className="text-xs text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Course'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
