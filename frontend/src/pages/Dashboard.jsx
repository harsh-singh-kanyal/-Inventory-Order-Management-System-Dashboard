import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import StatCard from '../components/StatCard.jsx';
import Loading from '../components/Loading.jsx';
import api from '../api/axios.js';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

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

const StockBar = ({ stock, max = 50 }) => {
  const pct = Math.min((stock / max) * 100, 100);
  const isZero = stock === 0;
  const isLow = stock > 0 && stock <= 10;

  let color = 'var(--sky)';
  if (isZero) color = 'var(--red)';
  else if (isLow) color = 'var(--amber)';

  return (
    <div style={{ minWidth: '90px' }}>
      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '4px' }}>
        {isZero ? 'Out of stock' : `${stock} left`}
      </div>
      <div className="progress-bar-container">
        <div className="progress-bar-fill" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
};

const StockLevelBadge = ({ level }) => {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const badgeRef = useRef(null);

  const handleMouseEnter = () => {
    if (badgeRef.current) {
      const rect = badgeRef.current.getBoundingClientRect();
      setPos({
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
    }
    setShow(true);
  };

  return (
    <div
      className="stock-level-badge"
      ref={badgeRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setShow(false)}
      style={{ '--level-color': level.color }}
    >
      <span className="stock-level-dot" style={{ backgroundColor: level.color }} />
      <span className="stock-level-label">{level.level}</span>
      <span className="stock-level-count">{level.count}</span>

      {show && level.products?.length > 0 && createPortal(
        <div
          className="stock-tooltip"
          style={{
            position: 'fixed',
            left: `${pos.x}px`,
            top: `${pos.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="stock-tooltip-arrow" />
          <div className="stock-tooltip-header" style={{ borderLeftColor: level.color }}>
            <span className="stock-tooltip-title">{level.level}</span>
            <span className="stock-tooltip-badge" style={{ backgroundColor: level.color }}>
              {level.count} {level.count === 1 ? 'product' : 'products'}
            </span>
          </div>
          <div className="stock-tooltip-body">
            {level.products.map((p, i) => (
              <div className="stock-tooltip-product" key={i}>
                <div className="stock-tooltip-product-info">
                  <span className="stock-tooltip-product-dot" style={{ backgroundColor: level.color }} />
                  <span className="stock-tooltip-product-name">{p.name}</span>
                </div>
                <span className="stock-tooltip-product-stock">
                  {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                </span>
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default function Dashboard({ onMenu }) {
  const [data, setData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/analytics'),
      api.get('/dashboard/summary')
    ])
      .then(([analyticsRes, summaryRes]) => {
        setData(analyticsRes.data);
        setSummaryData(summaryRes.data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Dynamic time-based greeting removed in favor of professional static title

  // Revenue Timeline Chart
  const lineChartData = {
    labels: data?.revenue_timeline?.map(d => new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) || [],
    datasets: [
      {
        label: 'Revenue',
        data: data?.revenue_timeline?.map(d => d.amount) || [],
        fill: true,
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        borderColor: '#4f46e5',
        tension: 0.4,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#4f46e5',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1a1d2e',
        titleFont: { size: 13, family: 'Inter' },
        bodyFont: { size: 14, family: 'Inter', weight: 'bold' },
        padding: 12,
        callbacks: {
          label: (ctx) => fmt(ctx.raw),
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#eceef5', drawBorder: false },
        ticks: { color: '#8c91a8', font: { family: 'Inter', size: 11 }, callback: (val) => '$' + val }
      },
      x: {
        grid: { display: false, drawBorder: false },
        ticks: { color: '#8c91a8', font: { family: 'Inter', size: 11 }, maxTicksLimit: 7 }
      }
    }
  };

  // Order Status Donut Chart
  const orderStatusColors = {
    completed: '#16a34a',
    pending: '#d97706',
    cancelled: '#dc2626'
  };
  const donutData = {
    labels: data?.order_status_distribution?.map(d => d.status.charAt(0).toUpperCase() + d.status.slice(1)) || [],
    datasets: [
      {
        data: data?.order_status_distribution?.map(d => d.count) || [],
        backgroundColor: data?.order_status_distribution?.map(d => orderStatusColors[d.status] || '#8c91a8') || [],
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '75%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { family: 'Inter', size: 12 }, padding: 20 } },
      tooltip: { backgroundColor: '#1a1d2e', padding: 12, bodyFont: { family: 'Inter', size: 13 } }
    }
  };

  // Category Bar Chart
  const categoryBarData = {
    labels: data?.category_breakdown?.map(c => c.category) || [],
    datasets: [
      {
        label: 'Inventory Value',
        data: data?.category_breakdown?.map(c => c.inventory_value) || [],
        backgroundColor: 'rgba(2, 132, 199, 0.8)',
        borderRadius: 4,
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    layout: {
      padding: { left: 10 }
    },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#1a1d2e', callbacks: { label: (ctx) => fmt(ctx.raw) } }
    },
    scales: {
      x: { grid: { color: '#eceef5', drawBorder: false }, ticks: { color: '#8c91a8', font: { family: 'Inter', size: 11 }, callback: (val) => '$' + val } },
      y: { grid: { display: false, drawBorder: false }, ticks: { color: '#5a5f7a', font: { family: 'Inter', size: 12, weight: '500' }, padding: 8 } }
    }
  };

  // Top Products Bar Chart
  const topProductsData = {
    labels: data?.top_products?.map(p => p.name) || [],
    datasets: [
      {
        label: 'Revenue',
        data: data?.top_products?.map(p => p.revenue) || [],
        backgroundColor: 'rgba(79, 70, 229, 0.8)',
        borderRadius: 4,
      }
    ]
  };

  const topProductsOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'x',
    layout: {
      padding: { bottom: 30 }
    },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#1a1d2e', callbacks: { label: (ctx) => fmt(ctx.raw) } }
    },
    scales: {
      x: {
        grid: { display: false, drawBorder: false },
        ticks: {
          color: '#5a5f7a',
          font: { family: 'Inter', size: 9, weight: '500' },
          padding: 4,
          autoSkip: false,
          maxRotation: 45,
          minRotation: 45
        }
      },
      y: { 
        grid: { color: '#eceef5', drawBorder: false }, 
        ticks: { color: '#8c91a8', font: { family: 'Inter', size: 11 }, callback: (val) => '$' + val } 
      }
    }
  };

  // Stock Health Gauge
  const stockGaugeData = {
    labels: data?.stock_distribution?.map(d => d.level) || [],
    datasets: [
      {
        data: data?.stock_distribution?.map(d => d.count) || [],
        backgroundColor: data?.stock_distribution?.map(d => d.color) || [],
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };

  const stockGaugeOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '75%',
    rotation: -90,
    circumference: 180,
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { family: 'Inter', size: 12 }, padding: 10 } },
      tooltip: { backgroundColor: '#1a1d2e', padding: 12 }
    }
  };

  return (
    <div className="fade-in">
      <Navbar
        title="Dashboard"
        subtitle="Overview of your store"
        onMenu={onMenu}
      />
      <div className="page-body">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="dashboard-welcome">
          <h1>Welcome to the Inventory &amp; Order Management System Dashboard</h1>
          <p>Here's a detailed overview of your business metrics.</p>
        </div>

        {loading ? (
          <Loading message="Loading analytics..." />
        ) : (data && summaryData) ? (
          <>
            <div className="stats-grid-6">
              {/* 1. Products (clickable) */}
              <Link to="/products" className="stat-card-link">
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.08)', color: '#8b5cf6' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>
                  </div>
                  <div className="stat-info">
                    <h3>{summaryData.total_products}</h3>
                    <p>Products</p>
                  </div>
                </div>
              </Link>

              {/* 2. Customers (clickable) */}
              <Link to="/customers" className="stat-card-link">
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.08)', color: '#f59e0b' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                  </div>
                  <div className="stat-info">
                    <h3>{summaryData.total_customers}</h3>
                    <p>Customers</p>
                  </div>
                </div>
              </Link>

              {/* 3. Total Orders (clickable) */}
              <Link to="/orders" className="stat-card-link">
                <div className="stat-card">
                  <div className="stat-icon" style={{ background: 'rgba(2,132,199,0.08)', color: '#0284c7' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                  </div>
                  <div className="stat-info">
                    <h3>{data.total_orders}</h3>
                    <p>Total Orders</p>
                  </div>
                </div>
              </Link>

              {/* 4. Total Revenue */}
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'rgba(79,70,229,0.08)', color: '#4f46e5' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                </div>
                <div className="stat-info">
                  <h3>{fmt(data.total_revenue)}</h3>
                  <p>Total Revenue</p>
                </div>
              </div>

              {/* 5. Avg Order Value */}
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'rgba(22,163,74,0.08)', color: '#16a34a' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></svg>
                </div>
                <div className="stat-info">
                  <h3>{fmt(data.avg_order_value)}</h3>
                  <p>Avg Order Value</p>
                </div>
              </div>

              {/* 6. Inventory Value */}
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'rgba(236,72,153,0.08)', color: '#ec4899' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
                </div>
                <div className="stat-info">
                  <h3>{fmt(data.total_inventory_value)}</h3>
                  <p>Inventory Value</p>
                </div>
              </div>
            </div>

            <div className="charts-grid top-charts">
              <div className="chart-card span-2">
                <div className="chart-header">
                  <h3>Revenue Trend</h3>
                </div>
                <div className="chart-body">
                  <Line data={lineChartData} options={lineChartOptions} />
                </div>
              </div>

              <div className="chart-card">
                <div className="chart-header">
                  <h3>Order Status</h3>
                </div>
                <div className="chart-body" style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ position: 'relative', width: '100%', flex: 1 }}>
                    <Doughnut data={donutData} options={donutOptions} />
                    <div className="donut-center-text">
                      <span className="count">{data.total_orders}</span>
                      <span className="label">Orders</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="charts-grid bottom-charts">
              <div className="chart-card">
                <div className="chart-header">
                  <h3>Inventory by Category</h3>
                </div>
                <div className="chart-body">
                  <Bar data={categoryBarData} options={barOptions} />
                </div>
              </div>

              <div className="chart-card">
                <div className="chart-header">
                  <h3>Top Products (Revenue)</h3>
                </div>
                <div className="chart-body">
                  <Bar data={topProductsData} options={topProductsOptions} />
                </div>
              </div>

              <div className="chart-card">
                <div className="chart-header">
                  <h3>Stock Health</h3>
                </div>
                <div className="chart-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ height: '180px', width: '100%', position: 'relative' }}>
                    <Doughnut data={stockGaugeData} options={stockGaugeOptions} />
                    <div className="gauge-center-text">
                      <span className="count">{summaryData.total_products}</span>
                      <span className="label">Total items</span>
                    </div>
                  </div>
                  {/* Stock detail badges with hover tooltips */}
                  <div className="stock-level-badges">
                    {data.stock_distribution?.filter(d => d.count > 0).map((level) => (
                      <StockLevelBadge key={level.level} level={level} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="dashboard-grid mt-4">
              {/* Recent Orders */}
              <div className="card">
                <div className="card-header">
                  <h3>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent)' }}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                    Recent Orders
                  </h3>
                  <Link to="/orders" className="btn btn-secondary btn-sm">View All</Link>
                </div>
                {summaryData.recent_orders.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">📋</span>
                    <p>No orders yet</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Customer</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summaryData.recent_orders.map((order) => (
                          <tr key={order.id}>
                            <td>
                              <Link
                                to={`/orders/${order.id}`}
                                style={{ color: 'var(--accent-hover)', textDecoration: 'none', fontWeight: 600 }}
                              >
                                #{order.id}
                              </Link>
                            </td>
                            <td className="td-primary">{order.customer_name || `Customer #${order.customer_id}`}</td>
                            <td style={{ color: 'var(--green)', fontWeight: 600 }}>{fmt(order.total_amount)}</td>
                            <td>{statusBadge(order.status)}</td>
                            <td>{fmtDate(order.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Low Stock */}
              <div className="card">
                <div className="card-header">
                  <h3>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--red)' }}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                    Low Stock Alert
                  </h3>
                  <Link to="/products" className="btn btn-secondary btn-sm">Manage</Link>
                </div>
                {summaryData.low_stock_products.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">✓</span>
                    <h3>All stocked up</h3>
                    <p>No products running low</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>SKU</th>
                          <th>Stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summaryData.low_stock_products.map((p) => (
                          <tr key={p.id}>
                            <td className="td-primary">{p.name}</td>
                            <td>
                              <code style={{ background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: '4px', fontSize: '12px', color: 'var(--text-3)' }}>
                                {p.sku}
                              </code>
                            </td>
                            <td>
                              <StockBar stock={p.quantity_in_stock} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

