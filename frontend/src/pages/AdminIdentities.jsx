import { useCallback, useEffect, useState } from 'react';
import { api, fmtDay } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';

const LIMIT = 20;

export default function AdminIdentities() {
  const [filters, setFilters] = useState({ status: 'pending', q: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [remarks, setRemarks] = useState('');

  const load = useCallback(() => {
    const p = new URLSearchParams({ page, limit: LIMIT });
    Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
    api(`/api/citizen/admin/identities?${p}`).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
  }, [filters, page]);
  useEffect(() => { load(); }, [load]);

  const decide = async (i, status) => {
    setError('');
    try {
      await api(`/api/citizen/admin/identities/${i.id}/status`, { method: 'PATCH', body: { status, remarks } });
      setRejecting(null); setRemarks(''); load();
    } catch (err) { setError(err.message); }
  };
  const change = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };
  const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <>
      <h2>Identity verification</h2>
      <div className="card row filters">
        <input className="grow" placeholder="Search name, CNIC or reference" value={filters.q} onChange={change('q')} />
        <select value={filters.status} onChange={change('status')}>
          <option value="">All</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option>
        </select>
      </div>
      {error && <div className="alert error">{error}</div>}
      {!data && !error && <p className="muted">Loading...</p>}
      {data && data.items.length === 0 && <p className="muted">No identity records found.</p>}
      {data && data.items.map((i) => (
        <div className="card" key={i.id}>
          <div className="row between"><h3>{i.fullName}</h3><StatusBadge status={i.status} /></div>
          <p className="muted small-text">{i.referenceNo} &middot; CNIC {i.cnic.replace(/^(\d{5})(\d{7})(\d)$/, '$1-$2-$3')} &middot; born {fmtDay(i.dateOfBirth)} &middot; {i.gender}, {i.maritalStatus}</p>
          <p>Father: {i.fatherName} &middot; {i.address}, {i.district}</p>
          {i.remarks && <p className="muted small-text">Remarks: {i.remarks}</p>}
          {i.status === 'pending' && (rejecting === i.id ? (
            <div className="row">
              <input className="grow" placeholder="Reason for rejection (required)" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              <button className="btn small" onClick={() => decide(i, 'rejected')}>Confirm reject</button>
              <button className="btn secondary small" onClick={() => { setRejecting(null); setRemarks(''); }}>Cancel</button>
            </div>
          ) : (
            <div className="row">
              <button className="btn small" onClick={() => decide(i, 'verified')}>Verify</button>
              <button className="btn secondary small" onClick={() => { setRejecting(i.id); setRemarks(''); }}>Reject</button>
            </div>
          ))}
        </div>
      ))}
      {data && (
        <div className="row between">
          <span className="muted">{data.total} record(s)</span>
          <div className="row">
            <button className="btn secondary small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">Page {page} of {pages}</span>
            <button className="btn secondary small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}
    </>
  );
}
