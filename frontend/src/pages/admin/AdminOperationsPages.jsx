import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { adminService } from '../../services/adminService';

export function AdminDownloads() {
  const [downloads, setDownloads] = useState([]);
  useEffect(() => {
    adminService.listDownloads().then((r) => setDownloads(r.data || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">Download Monitoring</h1>
      {downloads.length === 0 ? (
        <Card className="text-sm text-brand-muted">No downloads recorded yet.</Card>
      ) : (
        <div className="space-y-3">
          {downloads.map((d) => (
            <Card key={d._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold text-brand-text">{d.course?.title || 'Course'}</p>
                <p className="text-xs text-brand-muted">{d.user?.email} • {new Date(d.downloadedAt).toLocaleString()}</p>
              </div>
              <Badge>{d.downloadStatus}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const load = () => {
    adminService.listMessages().then((r) => setMessages(r.data || [])).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handleStatus = async (id, status) => {
    await adminService.updateMessageStatus(id, status);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">Contact Messages</h1>
      {messages.length === 0 ? (
        <Card className="text-sm text-brand-muted">No contact messages yet.</Card>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <Card key={m._id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-brand-text">{m.subject} — {m.name} ({m.email})</p>
                <Badge>{m.status}</Badge>
              </div>
              <p className="text-sm text-brand-muted">{m.message}</p>
              <div className="flex gap-2 pt-1">
                <Button variant="secondary" className="px-3 py-1 text-xs" onClick={() => handleStatus(m._id, 'read')}>Mark Read</Button>
                <Button variant="primary" className="px-3 py-1 text-xs" onClick={() => handleStatus(m._id, 'resolved')}>Mark Resolved</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminActivity() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    adminService.listActivity().then((r) => setLogs(r.data || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-text">Admin Activity Logs</h1>
      {logs.length === 0 ? (
        <Card className="text-sm text-brand-muted">No activity logs yet.</Card>
      ) : (
        <div className="space-y-2">
          {logs.map((l) => (
            <Card key={l._id} className="flex flex-wrap items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-bold text-brand-gold">{l.action} • {l.resourceType}</p>
                <p className="text-xs text-brand-muted">By {l.admin?.email || 'Admin'} • ID: {l.resourceId}</p>
              </div>
              <span className="text-xs text-brand-muted">{new Date(l.createdAt).toLocaleString()}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
