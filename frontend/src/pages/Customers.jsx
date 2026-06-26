import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar.jsx';
import Loading from '../components/Loading.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import api from '../api/axios.js';

const INITIAL_FORM = { full_name: '', email: '', phone: '' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d\s\+\-\(\)]{7,20}$/;

function validate(form) {
  const errors = {};
  if (!form.full_name.trim()) errors.full_name = 'Full name is required';
  if (!form.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(form.email)) errors.email = 'Please enter a valid email address';
  if (form.phone && !PHONE_RE.test(form.phone)) errors.phone = 'Phone must contain 7–20 digits';
  return errors;
}

const fmtDate = (d) => {
  const date = new Date(d);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export default function Customers({ onMenu }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPanel, setShowPanel] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers');
      setCustomers(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const flash = (type, msg) => {
    if (type === 'success') { setSuccess(msg); setTimeout(() => setSuccess(''), 4000); }
    else { setError(msg); setTimeout(() => setError(''), 6000); }
  };

  const openAdd = () => {
    setEditTarget(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setShowPanel(true);
  };

  const openEdit = (customer) => {
    setEditTarget(customer);
    setForm({ full_name: customer.full_name, email: customer.email, phone: customer.phone || '' });
    setFormErrors({});
    setShowPanel(true);
  };

  const closePanel = () => { setShowPanel(false); setFormErrors({}); setEditTarget(null); };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (formErrors[e.target.name]) setFormErrors((prev) => ({ ...prev, [e.target.name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(form);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitLoading(true);
    const payload = { full_name: form.full_name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim() || null };
    try {
      if (editTarget) {
        await api.put(`/customers/${editTarget.id}`, payload);
        flash('success', `Customer "${payload.full_name}" updated successfully`);
      } else {
        await api.post('/customers/', payload);
        flash('success', `Customer "${payload.full_name}" added successfully`);
      }
      closePanel();
      fetchCustomers();
    } catch (e) {
      flash('error', e.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/customers/${deleteTarget.id}`);
      flash('success', `Customer "${deleteTarget.full_name}" deleted`);
      setDeleteTarget(null);
      fetchCustomers();
    } catch (e) {
      flash('error', e.message);
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const avatarColors = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#38bdf8', '#ec4899', '#8b5cf6'];
  const getAvatarColor = (name) => avatarColors[name.charCodeAt(0) % avatarColors.length];

  return (
    <div className="fade-in">
      <Navbar
        title="Customers"
        subtitle="Manage your customer directory"
        onMenu={onMenu}
        actions={
          <button className="btn btn-primary" onClick={openAdd}>+ Add Customer</button>
        }
      />
      <div className="page-body">
        {success && <div className="alert alert-success">{success}</div>}
        {error   && <div className="alert alert-error">{error}</div>}

        <div className="card">
          {loading ? (
            <Loading message="Loading customers..." />
          ) : customers.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-3)' }}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              </span>
              <h3>No customers yet</h3>
              <p>Add your first customer to get started</p>
              <button className="btn btn-primary mt-4" onClick={openAdd}>+ Add Customer</button>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td style={{ color: 'var(--text-3)' }}>{c.id}</td>
                      <td className="td-primary">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: 30, height: 30, borderRadius: '50%',
                            background: getAvatarColor(c.full_name),
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0
                          }}>
                            {c.full_name.charAt(0).toUpperCase()}
                          </div>
                          {c.full_name}
                        </div>
                      </td>
                      <td>{c.email}</td>
                      <td>{c.phone || <span style={{ color: 'var(--text-3)' }}>—</span>}</td>
                      <td>{fmtDate(c.created_at)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-icon btn-sm" onClick={() => openEdit(c)} title="Edit">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(c)} title="Delete">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Customer Panel */}
      {showPanel && (
        <div className="form-panel-overlay" onClick={closePanel}>
          <div className="form-panel" onClick={(e) => e.stopPropagation()}>
            <div className="form-panel-header">
              <h3>{editTarget ? 'Edit Customer' : 'New Customer'}</h3>
              <button className="close-btn" onClick={closePanel}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-panel-body">
                <div className="form-group">
                  <label htmlFor="cust-name">Full Name *</label>
                  <input id="cust-name" name="full_name" value={form.full_name} onChange={handleChange}
                    className={formErrors.full_name ? 'error' : ''} placeholder="e.g. Jane Smith" />
                  {formErrors.full_name && <span className="field-error">{formErrors.full_name}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="cust-email">Email Address *</label>
                  <input id="cust-email" name="email" type="email" value={form.email} onChange={handleChange}
                    className={formErrors.email ? 'error' : ''} placeholder="jane@example.com" />
                  {formErrors.email && <span className="field-error">{formErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="cust-phone">Phone Number (optional)</label>
                  <input id="cust-phone" name="phone" value={form.phone} onChange={handleChange}
                    className={formErrors.phone ? 'error' : ''} placeholder="+1-555-0100" />
                  {formErrors.phone && <span className="field-error">{formErrors.phone}</span>}
                </div>
              </div>

              <div className="form-panel-footer">
                <button type="button" className="btn btn-secondary" onClick={closePanel}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>
                  {submitLoading ? 'Saving...' : editTarget ? 'Save Changes' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Customer"
        message={`Are you sure you want to delete "${deleteTarget?.full_name}"? All their orders may be affected.`}
        confirmLabel="Delete"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
