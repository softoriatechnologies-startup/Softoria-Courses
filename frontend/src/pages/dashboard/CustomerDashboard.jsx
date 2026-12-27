import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Download, LayoutDashboard, Lock, LogOut, ShoppingBag, User } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { customerService } from '../../services/customerService';
import { authService } from '../../services/authService';
import { downloadService } from '../../services/downloadService';

const tabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', icon: BookOpen },
  { id: 'orders', label: 'My Orders', icon: ShoppingBag },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'password', label: 'Change Password', icon: Lock },
];

export default function CustomerDashboard() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [courses, setCourses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdMsg, setPwdMsg] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [downloadFeedback, setDownloadFeedback] = useState({ type: '', text: '' });

  const handleDownloadPdf = async (course, pdfItem = null) => {
    const key = pdfItem ? `${course._id}:${pdfItem._id}` : course._id;
    if (downloadingId) return;
    setDownloadingId(key);
    setDownloadFeedback({ type: '', text: '' });
    try {
      if (pdfItem) {
        await downloadService.downloadCoursePdfItem(course._id, pdfItem._id, course.slug, pdfItem.title);
        setDownloadFeedback({ type: 'success', text: `Downloaded "${pdfItem.title}".` });
      } else {
        await downloadService.downloadCoursePdf(course._id, course.slug);
        setDownloadFeedback({ type: 'success', text: `Downloaded "${course.title}" PDF.` });
      }
    } catch (err) {
      let msg = 'Unable to download PDF right now.';
      if (err.response?.status === 401) {
        msg = 'Your session expired. Please sign in again.';
      } else if (err.response?.data instanceof Blob) {
        try {
          const parsed = JSON.parse(await err.response.data.text());
          msg = parsed.message || msg;
        } catch {
          // Keep fallback message
        }
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }
      setDownloadFeedback({ type: 'error', text: msg });
    } finally {
      setDownloadingId('');
    }
  };

  useEffect(() => {
    setNameInput(user?.name || '');
  }, [user]);

  useEffect(() => {
    if (activeTab === 'overview') {
      customerService.getOverview().then((r) => setOverview(r.data)).catch(() => {});
    } else if (activeTab === 'courses') {
      customerService.getMyCourses().then((r) => setCourses(r.data || [])).catch(() => {});
    } else if (activeTab === 'orders') {
      customerService.getMyOrders().then((r) => setOrders(r.data || [])).catch(() => {});
    } else if (activeTab === 'downloads') {
      customerService.getMyDownloads().then((r) => setDownloads(r.data || [])).catch(() => {});
    }
  }, [activeTab]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await customerService.updateProfile(nameInput);
      await refreshUser();
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileMsg(err.response?.data?.message || 'Unable to update profile.');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    try {
      const res = await authService.changePassword(pwdForm);
      setPwdMsg(res.message);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwdMsg(err.response?.data?.message || 'Unable to change password.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="space-y-2">
          <Card className="p-4">
            <p className="text-xs text-brand-muted">Signed in as</p>
            <p className="font-bold text-brand-text truncate">{user?.name}</p>
            <p className="text-xs text-brand-gold truncate">{user?.email}</p>
          </Card>

          <Card className="p-2 space-y-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    activeTab === t.id
                      ? 'bg-brand-gold text-brand-bg'
                      : 'text-brand-text hover:bg-brand-bg'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-brand-bg"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </Card>
        </aside>

        <section className="lg:col-span-3">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-extrabold text-brand-text">Dashboard Overview</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card>
                  <p className="text-xs text-brand-muted">Purchased Courses</p>
                  <p className="mt-1 text-2xl font-extrabold text-brand-gold">
                    {overview?.totalCourses ?? 0}
                  </p>
                </Card>
                <Card>
                  <p className="text-xs text-brand-muted">Recent Orders</p>
                  <p className="mt-1 text-2xl font-extrabold text-brand-text">
                    {overview?.recentOrders?.length ?? 0}
                  </p>
                </Card>
                <Card>
                  <p className="text-xs text-brand-muted">Recent Downloads</p>
                  <p className="mt-1 text-2xl font-extrabold text-brand-text">
                    {overview?.recentDownloads?.length ?? 0}
                  </p>
                </Card>
              </div>
              <Card>
                <h2 className="mb-2 text-base font-bold text-brand-text">Account Information</h2>
                <p className="text-sm text-brand-muted">Name: {user?.name}</p>
                <p className="text-sm text-brand-muted">Email: {user?.email}</p>
              </Card>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-text">My Courses</h1>
              {downloadFeedback.text && (
                <p className={`text-sm ${downloadFeedback.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                  {downloadFeedback.text}
                </p>
              )}
              {courses.length === 0 ? (
                <Card className="space-y-3 text-sm text-brand-muted">
                  <p>You have not purchased any courses yet.</p>
                  <Link to="/courses"><Button variant="primary">Explore Courses</Button></Link>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {courses.map((c) => {
                    const multiPdfs = Array.isArray(c.pdfFiles) ? c.pdfFiles : [];
                    const showLegacyButton = c.hasLegacyPdf || multiPdfs.length === 0;
                    return (
                      <Card key={c._id} className="space-y-3">
                        <h3 className="font-bold text-brand-text">{c.title}</h3>
                        <p className="text-xs text-brand-muted">{c.shortDescription}</p>
                        <div className="flex flex-wrap gap-2">
                          {showLegacyButton && (
                            <Button
                              variant="primary"
                              className="text-xs"
                              disabled={downloadingId === c._id}
                              onClick={() => handleDownloadPdf(c)}
                            >
                              <Download className="h-3.5 w-3.5" />
                              {downloadingId === c._id ? 'Downloading...' : 'Download PDF'}
                            </Button>
                          )}
                          {multiPdfs.map((pdf) => {
                            const itemKey = `${c._id}:${pdf._id}`;
                            return (
                              <Button
                                key={pdf._id}
                                variant="primary"
                                className="text-xs"
                                disabled={downloadingId === itemKey}
                                onClick={() => handleDownloadPdf(c, pdf)}
                              >
                                <Download className="h-3.5 w-3.5" />
                                {downloadingId === itemKey ? 'Downloading...' : pdf.title}
                              </Button>
                            );
                          })}
                          <Link to={`/courses/${c.slug}`}>
                            <Button variant="secondary" className="text-xs">View Details</Button>
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-text">My Orders</h1>
              {orders.length === 0 ? (
                <Card className="text-sm text-brand-muted">No orders found.</Card>
              ) : (
                orders.map((o) => (
                  <Card key={o._id} className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-brand-text">Order #{o._id.slice(-6).toUpperCase()}</p>
                      <p className="text-xs text-brand-muted">{new Date(o.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-brand-gold">&#8377;{o.totalAmount}</p>
                      <p className="text-xs uppercase text-brand-muted">{o.paymentStatus}</p>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === 'downloads' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-brand-text">Download History</h1>
              {downloads.length === 0 ? (
                <Card className="text-sm text-brand-muted">No downloads recorded yet.</Card>
              ) : (
                downloads.map((d) => (
                  <Card key={d._id} className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-brand-text">
                      {d.course?.title || 'Course PDF'}
                      {d.pdfTitle ? ` — ${d.pdfTitle}` : ''}
                    </span>
                    <span className="text-xs text-brand-muted">{new Date(d.downloadedAt).toLocaleString()}</span>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <Card className="max-w-lg space-y-4">
              <h1 className="text-xl font-extrabold text-brand-text">My Profile</h1>
              <form onSubmit={handleProfileSave} className="space-y-4">
                <Input id="p-name" label="Full Name" value={nameInput} onChange={(e) => setNameInput(e.target.value)} required />
                <Input id="p-email" label="Email Address" value={user?.email || ''} disabled />
                {profileMsg && <p className="text-sm text-brand-gold">{profileMsg}</p>}
                <Button type="submit">Save Profile</Button>
              </form>
            </Card>
          )}

          {activeTab === 'password' && (
            <Card className="max-w-lg space-y-4">
              <h1 className="text-xl font-extrabold text-brand-text">Change Password</h1>
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <Input
                  id="cur-pwd"
                  type="password"
                  label="Current Password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  required
                />
                <Input
                  id="new-pwd"
                  type="password"
                  label="New Password"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  required
                />
                <Input
                  id="cnf-pwd"
                  type="password"
                  label="Confirm New Password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  required
                />
                {pwdMsg && <p className="text-sm text-brand-gold">{pwdMsg}</p>}
                <Button type="submit">Update Password</Button>
              </form>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}
