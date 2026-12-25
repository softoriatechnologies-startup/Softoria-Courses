import React, { useEffect, useState, useMemo } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { adminService } from '../../services/adminService';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  // Course management modal state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const load = () => {
    adminService.listCustomers({ search }).then((r) => setCustomers(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [search]);

  useEffect(() => {
    adminService
      .listCourses({ limit: 100 })
      .then((r) => setAllCourses(r.data || []))
      .catch(() => {});
  }, []);

  const handleToggle = async (cust) => {
    setFeedback('');
    try {
      await adminService.toggleCustomerStatus(cust._id, !cust.isActive);
      load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to update status.');
    }
  };

  const loadCustomerCourses = async (customerId) => {
    setDetailsLoading(true);
    try {
      const res = await adminService.getCustomer(customerId);
      setEnrolledCourses(res.data?.enrolledCourses || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load student courses.');
      setEnrolledCourses([]);
    } finally {
      setDetailsLoading(false);
    }
  };

  const openCoursesModal = (cust) => {
    setSelectedCustomer(cust);
    setSelectedCourseId('');
    loadCustomerCourses(cust._id);
  };

  const availableCourses = useMemo(() => {
    const ownedIds = new Set(enrolledCourses.map((c) => String(c.courseId)));
    return allCourses.filter((c) => !ownedIds.has(String(c._id)));
  }, [allCourses, enrolledCourses]);

  const handleGrantCourse = async (e) => {
    e.preventDefault();
    if (!selectedCustomer || !selectedCourseId || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await adminService.grantCustomerCourse(selectedCustomer._id, selectedCourseId);
      toast.success(res.message || 'Course granted to student.');
      setSelectedCourseId('');
      await loadCustomerCourses(selectedCustomer._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to grant course.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRevokeCourse = async (course) => {
    if (!selectedCustomer || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await adminService.revokeCustomerCourse(selectedCustomer._id, course.courseId);
      toast.success(res.message || `Removed "${course.title}".`);
      await loadCustomerCourses(selectedCustomer._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to remove course.');
    } finally {
      setActionBusy(false);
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
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => openCoursesModal(c)}
                >
                  <BookOpen className="h-3.5 w-3.5" /> Manage Courses
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleToggle(c)}>
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Manage Student Courses Modal */}
      <Dialog open={Boolean(selectedCustomer)} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Student Courses</DialogTitle>
            {selectedCustomer && (
              <p className="text-xs text-brand-muted">
                {selectedCustomer.name} ({selectedCustomer.email})
              </p>
            )}
          </DialogHeader>

          {/* Grant Manual Course */}
          <form onSubmit={handleGrantCourse} className="space-y-2 rounded-xl border border-brand-border bg-brand-bg/70 p-4">
            <label htmlFor="manual-course-select" className="block text-xs font-semibold uppercase tracking-wider text-brand-gold">
              Add Manual Course
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                id="manual-course-select"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                disabled={actionBusy || availableCourses.length === 0}
                className="flex-1 rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm text-brand-text focus:border-brand-gold focus:outline-none"
              >
                <option value="">
                  {availableCourses.length === 0
                    ? 'All courses already assigned'
                    : 'Select a course to grant...'}
                </option>
                {availableCourses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.title}{course.isPublished ? '' : ' (Draft)'}
                  </option>
                ))}
              </select>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!selectedCourseId || actionBusy}
                className="shrink-0"
              >
                <Plus className="h-3.5 w-3.5" /> Grant Course
              </Button>
            </div>
          </form>

          {/* Enrolled Courses List */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Active Courses ({enrolledCourses.length})
            </h3>
            {detailsLoading ? (
              <p className="text-sm text-brand-muted">Loading student courses...</p>
            ) : enrolledCourses.length === 0 ? (
              <div className="rounded-xl border border-brand-border bg-brand-bg/40 p-4 text-center text-xs text-brand-muted">
                This student does not have access to any courses yet.
              </div>
            ) : (
              <div className="space-y-2">
                {enrolledCourses.map((course) => (
                  <div
                    key={course.courseId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-brand-border bg-brand-bg/60 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-brand-text">{course.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-brand-muted">
                        <Badge>{course.isManualGrant ? 'Manual Grant' : 'Purchased'}</Badge>
                        {course.grantedAt && (
                          <span>{new Date(course.grantedAt).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => handleRevokeCourse(course)}
                      className="shrink-0 border-red-500/30 text-red-400 hover:border-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
