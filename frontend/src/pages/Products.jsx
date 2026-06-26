import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar.jsx';
import Loading from '../components/Loading.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import api from '../api/axios.js';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

const INITIAL_FORM = { name: '', sku: '', price: '', quantity_in_stock: '' };

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Product name is required';
  if (!form.sku.trim()) errors.sku = 'SKU is required';
  if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0)
    errors.price = 'Price must be a number greater than 0';
  if (form.quantity_in_stock === '' || isNaN(Number(form.quantity_in_stock)) || Number(form.quantity_in_stock) < 0)
    errors.quantity_in_stock = 'Stock quantity must be 0 or more';
  return errors;
}

export default function Products({ onMenu }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPanel, setShowPanel] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const flash = (type, msg) => {
    if (type === 'success') { setSuccess(msg); setTimeout(() => setSuccess(''), 4000); }
    else { setError(msg); setTimeout(() => setError(''), 6000); }
  };

  const openAdd = () => {
    setEditProduct(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setShowPanel(true);
  };

  const openEdit = (p) => {
    setEditProduct(p);
    setForm({ name: p.name, sku: p.sku, price: String(p.price), quantity_in_stock: String(p.quantity_in_stock) });
    setFormErrors({});
    setShowPanel(true);
  };

  const closePanel = () => { setShowPanel(false); setEditProduct(null); setFormErrors({}); };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (formErrors[e.target.name]) setFormErrors((prev) => ({ ...prev, [e.target.name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(form);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitLoading(true);
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      price: parseFloat(form.price),
      quantity_in_stock: parseInt(form.quantity_in_stock, 10),
    };

    try {
      if (editProduct) {
        await api.put(`/products/${editProduct.id}`, payload);
        flash('success', `Product "${payload.name}" updated successfully`);
      } else {
        await api.post('/products/', payload);
        flash('success', `Product "${payload.name}" created successfully`);
      }
      closePanel();
      fetchProducts();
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
      await api.delete(`/products/${deleteTarget.id}`);
      flash('success', `Product "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (e) {
      flash('error', e.message);
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <Navbar
        title="Products"
        subtitle="Manage your product catalog and inventory"
        onMenu={onMenu}
        actions={
          <button className="btn btn-primary" onClick={openAdd}>
            + Add Product
          </button>
        }
      />
      <div className="page-body">
        {success && <div className="alert alert-success">{success}</div>}
        {error   && <div className="alert alert-error">{error}</div>}

        <div className="card">
          {loading ? (
            <Loading message="Loading products..." />
          ) : products.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-3)' }}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
              </span>
              <h3>No products yet</h3>
              <p>Add your first product to get started</p>
              <button className="btn btn-primary mt-4" onClick={openAdd}>+ Add Product</button>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>SKU</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--text-3)' }}>{p.id}</td>
                      <td className="td-primary">{p.name}</td>
                      <td>
                        <code style={{ background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: '4px', fontSize: '12px', color: 'var(--text-3)' }}>
                          {p.sku}
                        </code>
                      </td>
                      <td style={{ color: 'var(--green)', fontWeight: 600 }}>{fmt(p.price)}</td>
                      <td>
                        {p.quantity_in_stock <= 10 ? (
                          <span className={`badge ${p.quantity_in_stock === 0 ? 'badge-danger' : 'badge-warning'}`}>
                            {p.quantity_in_stock === 0 ? 'Out of stock' : `Low: ${p.quantity_in_stock}`}
                          </span>
                        ) : (
                          <span className="badge badge-success">{p.quantity_in_stock} in stock</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-icon btn-sm" onClick={() => openEdit(p)} title="Edit">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(p)} title="Delete">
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

      {/* Add / Edit Panel */}
      {showPanel && (
        <div className="form-panel-overlay" onClick={closePanel}>
          <div className="form-panel" onClick={(e) => e.stopPropagation()}>
            <div className="form-panel-header">
              <h3>{editProduct ? 'Edit Product' : 'New Product'}</h3>
              <button className="close-btn" onClick={closePanel}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-panel-body">
                <div className="form-group">
                  <label htmlFor="prod-name">Product Name *</label>
                  <input id="prod-name" name="name" value={form.name} onChange={handleChange}
                    className={formErrors.name ? 'error' : ''} placeholder="e.g. Wireless Headphones" />
                  {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="prod-sku">SKU *</label>
                  <input id="prod-sku" name="sku" value={form.sku} onChange={handleChange}
                    className={formErrors.sku ? 'error' : ''} placeholder="e.g. ELEC-001" />
                  {formErrors.sku && <span className="field-error">{formErrors.sku}</span>}
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="prod-price">Price (USD) *</label>
                    <input id="prod-price" name="price" type="number" step="0.01" min="0.01"
                      value={form.price} onChange={handleChange}
                      className={formErrors.price ? 'error' : ''} placeholder="0.00" />
                    {formErrors.price && <span className="field-error">{formErrors.price}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="prod-qty">Stock Quantity *</label>
                    <input id="prod-qty" name="quantity_in_stock" type="number" min="0"
                      value={form.quantity_in_stock} onChange={handleChange}
                      className={formErrors.quantity_in_stock ? 'error' : ''} placeholder="0" />
                    {formErrors.quantity_in_stock && <span className="field-error">{formErrors.quantity_in_stock}</span>}
                  </div>
                </div>
              </div>

              <div className="form-panel-footer">
                <button type="button" className="btn btn-secondary" onClick={closePanel}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>
                  {submitLoading ? 'Saving...' : editProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
