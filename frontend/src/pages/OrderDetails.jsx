import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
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

  const timeOpts = { hour: 'numeric', minute: '2-digit' };
  if (date.toDateString() === today.toDateString()) {
    return 'Today at ' + date.toLocaleTimeString('en-US', timeOpts);
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday at ' + date.toLocaleTimeString('en-US', timeOpts);
  }
  return date.toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const statusBadge = (status) => {
  const map = { pending: 'badge-warning', completed: 'badge-success', cancelled: 'badge-danger' };
  return <span className={`badge ${map[status] || 'badge-neutral'}`} style={{ fontSize: 12, padding: '4px 12px' }}>{status?.toUpperCase()}</span>;
};

export default function OrderDetails({ onMenu }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/orders/${id}`);
      navigate('/orders', { state: { message: `Order #${id} cancelled and stock restored.` } });
    } catch (e) {
      setError(e.message);
      setShowConfirm(false);
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) return <div className="fade-in"><Navbar title="Order Details" onMenu={onMenu} /><Loading message="Loading order details..." /></div>;
  if (error) return (
    <div className="fade-in">
      <Navbar title="Order Details" onMenu={onMenu} />
      <div className="page-body">
        <div className="alert alert-error">{error}</div>
        <Link to="/orders" className="btn btn-secondary">← Back to Orders</Link>
      </div>
    </div>
  );

  const avatarColors = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#38bdf8', '#ec4899', '#8b5cf6'];
  const custName = order.customer?.full_name || '';
  const avatarColor = custName ? avatarColors[custName.charCodeAt(0) % avatarColors.length] : '#6366f1';

  return (
    <div className="fade-in">
      <Navbar
        title={`Order #${order.id}`}
        subtitle={`Created ${fmtDate(order.created_at)}`}
        onMenu={onMenu}
        actions={
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link to="/orders" className="btn btn-secondary">← Back</Link>
            <button className="btn btn-danger" onClick={() => setShowConfirm(true)}>Cancel Order</button>
          </div>
        }
      />
      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
          {/* Left Column — Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="card">
              <div className="card-header">
                <h3>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent)' }}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                  Order Items
                </h3>
                <span className="badge badge-neutral">{order.items?.length || 0} products</span>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Unit Price</th>
                      <th>Qty</th>
                      <th>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="td-primary">{item.product?.name || `Product #${item.product_id}`}</td>
                        <td>
                          <code style={{ background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: 'var(--text-3)' }}>
                            {item.product?.sku || '—'}
                          </code>
                        </td>
                        <td>{fmt(item.unit_price)}</td>
                        <td>
                          <span className="badge badge-info">×{item.quantity}</span>
                        </td>
                        <td style={{ color: 'var(--green)', fontWeight: 600 }}>{fmt(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 20 }}>
                <span style={{ color: 'var(--text-3)', fontSize: 13 }}>Order Total</span>
                <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{fmt(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Right Column — Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="card">
              <div className="card-header"><h3>Order Info</h3></div>
              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Status</div>
                  {statusBadge(order.status)}
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Order ID</div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-1)' }}>#{order.id}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Created</div>
                  <div style={{ color: 'var(--text-2)', fontSize: 14 }}>{fmtDate(order.created_at)}</div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3>Customer</h3></div>
              <div style={{ padding: 20 }}>
                {order.customer ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: '50%',
                        background: avatarColor,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 15, fontWeight: 700, color: '#fff',
                      }}>
                        {order.customer.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-1)', fontSize: 14 }}>{order.customer.full_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-3)' }}>ID #{order.customer.id}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        {order.customer.email}
                      </div>
                      {order.customer.phone && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                          {order.customer.phone}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-3)', fontSize: 14 }}>Customer #{order.customer_id}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showConfirm}
        title="Cancel Order"
        message={`Cancel Order #${order.id}? Stock will be restored for all ${order.items?.length} item(s).`}
        confirmLabel="Yes, Cancel Order"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  );
}
