import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';
import { Link } from 'react-router-dom';
import { APP_STATUSES, STATUSES, STATUS_LABELS } from '../constants.js';

export default function AdminDashboard() {
  const [d, setD] = useState(null);
  const [sys, setSys] = useState(null);
  const [error, setError] = useState('');

  const loadSystem = () => api('/api/admin/system').then(setSys).catch((e) => setError(e.message));
  useEffect(() => {
    api('/api/admin/dashboard').then(setD).catch((e) => setError(e.message));
    loadSystem();
  }, []);

  if (error && !d) return <div className="alert error">{error}</div>;
  if (!d) return <p className="muted">Loading...</p>;
  const max = Math.max(1, ...d.complaints.byCategory.map((c) => c.count));

  return (
    <>
      <h2>Administration overview</h2>
      <div className="stats">
        <div className="stat"><b>{d.complaints.total}</b><span>Total complaints</span></div>
        <div className="stat"><b>{d.complaints.last7days}</b><span>Last 7 days</span></div>
        <div className="stat"><b>{d.complaints.resolutionRate}%</b><span>Resolution rate</span></div>
        <div className="stat"><b>{d.users.citizens}</b><span>Citizens</span></div>
      </div>

      {d.applications && (
        <>
          <h3 className="section-title">Citizen applications</h3>
          <div className="stats">
            <div className="stat"><b>{d.applications.total}</b><span>Applications</span></div>
            <div className="stat"><b>{d.applications.byStatus.submitted + d.applications.byStatus.under_review}</b><span>Awaiting decision</span></div>
            <div className="stat"><Link to="/admin/identities"><b>{d.applications.identities.pending}</b></Link><span>Identities to verify</span></div>
            <div className="stat"><b>{d.applications.identities.verified}</b><span>Verified identities</span></div>
          </div>
          <div className="grid2">
            <div className="card">
              <h3>Applications by status</h3>
              {APP_STATUSES.map((s) => (<div className="bar-row" key={s}><span>{STATUS_LABELS[s]}</span><b>{d.applications.byStatus[s]}</b></div>))}
            </div>
            <div className="card">
              <h3>Applications by service</h3>
              {d.applications.byType.length === 0 && <p className="muted">No data yet.</p>}
              {d.applications.byType.map((t) => (<div className="bar-row" key={t.type}><span className="wide-label">{t.title}</span><b>{t.count}</b></div>))}
            </div>
          </div>
        </>
      )}

      <h3 className="section-title">Complaints</h3>
      <div className="grid2">
        <div className="card">
          <h3>By status</h3>
          {STATUSES.map((s) => (
            <div className="bar-row" key={s}><span>{STATUS_LABELS[s]}</span><b>{d.complaints.byStatus[s]}</b></div>
          ))}
        </div>
        <div className="card">
          <h3>By category</h3>
          {d.complaints.byCategory.length === 0 && <p className="muted">No data yet.</p>}
          {d.complaints.byCategory.map((c) => (
            <div key={c.category} className="bar-row">
              <span>{c.category}</span>
              <div className="bar"><div style={{ width: `${(c.count / max) * 100}%` }} /></div>
              <b>{c.count}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row between">
          <h3>Service health</h3>
          <button className="btn secondary small" onClick={loadSystem}>Refresh</button>
        </div>
        {!sys && <p className="muted">Checking...</p>}
        {sys && (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Service</th><th>Status</th><th>Latency</th></tr></thead>
                <tbody>
                  {sys.services.map((s) => (
                    <tr key={s.service}>
                      <td>{s.service}</td>
                      <td><span className={`badge ${s.status === 'up' ? 'badge-resolved' : 'badge-rejected'}`}>{s.status}</span></td>
                      <td>{s.latencyMs === null ? '-' : `${s.latencyMs} ms`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small-text">Checked {fmtDate(sys.checkedAt)}</p>
          </>
        )}
      </div>
    </>
  );
}
