import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Loading from '../components/Loading.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import api from '../api/axios.js';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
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

const statusBadge = (status) => {
  const map = { pending: 'badge-warning', completed: 'badge-success', cancelled: 'badge-danger' };
  return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status}</span>;
};

const EMPTY_ITEM = { product_id: '', quantity: 1 };

export default function Orders({ onMenu }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPanel, setShowPanel] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [completeLoading, setCompleteLoading] = useState(null);

  const [customerId, setCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ ...EMPTY_ITEM }]);
  const [formError, setFormError] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, custRes, prodRes] = await Promise.all([
        api.get('/orders'),
        api.get('/customers'),
        api.get('/products'),
      ]);
      setOrders(ordRes.data);
      setCustomers(custRes.data);
      setProducts(prodRes.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const flash = (type, msg) => {
    if (type === 'success') { setSuccess(msg); setTimeout(() => setSuccess(''), 4000); }
    else { setError(msg); setTimeout(() => setError(''), 8000); }
  };

  const openPanel = () => {
    setCustomerId('');
    setOrderItems([{ ...EMPTY_ITEM }]);
    setFormError('');
    setShowPanel(true);
  };

  const closePanel = () => setShowPanel(false);

  const orderPreview = orderItems.reduce((total, item) => {
    const prod = products.find((p) => String(p.id) === String(item.product_id));
    if (!prod || !item.quantity) return total;
    return total + prod.price * parseInt(item.quantity || 0);
  }, 0);

  const handleItemChange = (idx, field, value) => {
    setOrderItems((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const addItem = () => setOrderItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (idx) => setOrderItems((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!customerId) { setFormError('Please select a customer'); return; }
    const items = orderItems.filter((i) => i.product_id);
    if (items.length === 0) { setFormError('Please add at least one product'); return; }
    for (const item of items) {
      if (!item.quantity || parseInt(item.quantity) < 1) { setFormError('Quantity must be at least 1 for all items'); return; }
    }

    const ids = items.map((i) => i.product_id);
    if (new Set(ids).size !== ids.length) { setFormError('Each product can only be added once per order'); return; }

    setSubmitLoading(true);
    try {
      const res = await api.post('/orders/', {
        customer_id: parseInt(customerId),
        items: items.map((i) => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity) })),
      });
      flash('success', `Order #${res.data.id} created — Total: ${fmt(res.data.total_amount)}`);
      closePanel();
      fetchAll();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/orders/${deleteTarget.id}`);
      flash('success', `Order #${deleteTarget.id} cancelled and stock restored`);
      setDeleteTarget(null);
      fetchAll();
    } catch (e) {
      flash('error', e.message);
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleMarkComplete = async (order) => {
    setCompleteLoading(order.id);
    try {
      await api.patch(`/orders/${order.id}/status`, { status: 'completed' });
      flash('success', `Order #${order.id} marked as completed`);
      fetchAll();
    } catch (e) {
      flash('error', e.message);
    } finally {
      setCompleteLoading(null);
    }
  };

  const getProductById = (id) => products.find((p) => String(p.id) === String(id));

  return (
    <div className="fade-in">
      <Navbar
        title="Orders"
        subtitle="Create and manage customer orders"
        onMenu={onMenu}
        actions={
          <button className="btn btn-primary" onClick={openPanel}>+ New Order</button>
        }
      />
      <div className="page-body">
        {success && <div className="alert alert-success">{success}</div>}
        {error   && <div className="alert alert-error">{error}</div>}

        <div className="card">
          {loading ? (
            <Loading message="Loading orders..." />
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-3)' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </span>
              <h3>No orders yet</h3>
              <p>Create your first order to get started</p>
              <button className="btn btn-primary mt-4" onClick={openPanel}>+ New Order</button>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link
                          to={`/orders/${o.id}`}
                          style={{ color: 'var(--accent-hover)', textDecoration: 'none', fontWeight: 600 }}
                        >
                          #{o.id}
                        </Link>
                      </td>
                      <td className="td-primary">
                        {o.customer?.full_name || `Customer #${o.customer_id}`}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{o.items?.length || 0} items</span>
                      </td>
                      <td style={{ color: 'var(--green)', fontWeight: 600 }}>{fmt(o.total_amount)}</td>
                      <td>{statusBadge(o.status)}</td>
                      <td>{fmtDate(o.created_at)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <Link to={`/orders/${o.id}`} className="btn btn-icon btn-sm" title="View details">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          </Link>
                          {o.status === 'pending' && (
                            <button
                              className="btn btn-sm"
                              style={{ background: 'var(--green)', color: '#fff', opacity: completeLoading === o.id ? 0.6 : 1 }}
                              onClick={() => handleMarkComplete(o)}
                              disabled={completeLoading === o.id}
                              title="Mark as completed"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(o)} title="Cancel order">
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

      {/* New Order Panel */}
      {showPanel && (
        <div className="form-panel-overlay" onClick={closePanel}>
          <div className="form-panel" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
            <div className="form-panel-header">
              <h3>New Order</h3>
              <button className="close-btn" onClick={closePanel}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-panel-body">
                {formError && <div className="alert alert-error">{formError}</div>}

                <div className="form-group">
                  <label htmlFor="order-customer">Select Customer *</label>
                  <select
                    id="order-customer"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className={!customerId && formError ? 'error' : ''}
                  >
                    <option value="">— Choose a customer —</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
                    ))}
                  </select>
                </div>

                <div className="divider" />

                <div className="section-title">
                  Order Items
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addItem} style={{ marginLeft: 'auto' }}>
                    + Add Item
                  </button>
                </div>

                {orderItems.map((item, idx) => {
                  const prod = getProductById(item.product_id);
                  return (
                    <div key={idx} className="order-item-row">
                      <div className="form-group" style={{ margin: 0 }}>
                        <select
                          value={item.product_id}
                          onChange={(e) => handleItemChange(idx, 'product_id', e.target.value)}
                          style={{ margin: 0 }}
                        >
                          <option value="">— Select product —</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id} disabled={p.quantity_in_stock === 0}>
                              {p.name} ({p.sku}) — {p.quantity_in_stock} left
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group" style={{ margin: 0 }}>
                        <input
                          type="number"
                          min="1"
                          max={prod?.quantity_in_stock || 9999}
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          placeholder="Qty"
                          style={{ margin: 0 }}
                        />
                      </div>

                      <div style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600, textAlign: 'right' }}>
                        {prod ? fmt(prod.price * parseInt(item.quantity || 0)) : '—'}
                      </div>

                      {orderItems.length > 1 && (
                        <button type="button" className="close-btn" onClick={() => removeItem(idx)}>✕</button>
                      )}
                    </div>
                  );
                })}

                {orderPreview > 0 && (
                  <div className="order-summary-box">
                    <div className="total-line">
                      <span>Estimated Total:</span>
                      <span>{fmt(orderPreview)}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                      Final total is calculated server-side
                    </div>
                  </div>
                )}
              </div>

              <div className="form-panel-footer">
                <button type="button" className="btn btn-secondary" onClick={closePanel}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>
                  {submitLoading ? 'Placing Order...' : 'Place Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Cancel Order"
        message={`Cancel Order #${deleteTarget?.id}? Stock will be restored for all items in this order.`}
        confirmLabel="Cancel Order"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
