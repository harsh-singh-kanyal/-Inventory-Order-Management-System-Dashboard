import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';

import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Customers from './pages/Customers.jsx';
import Orders from './pages/Orders.jsx';
import OrderDetails from './pages/OrderDetails.jsx';

const NAV_ITEMS = [
  { to: '/',          label: 'Dashboard',  icon: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
  )},
  { to: '/products',  label: 'Products',   icon: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
  )},
  { to: '/customers', label: 'Customers',  icon: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
  )},
  { to: '/orders',    label: 'Orders',     icon: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
  )},
];

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <BrowserRouter>
      <div className="app-layout">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.3)' }}
            onClick={closeSidebar}
          />
        )}

        {/* Sidebar */}
        <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
          <div className="sidebar-logo">
            <h1 style={{ display: 'flex', alignItems: 'center', gap: '8px', lineHeight: '1' }}>
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
                <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#new_logo_grad)" stroke="#a78bfa" strokeWidth="1" />
                <path d="M12 21 L18 27 L30 13" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 13 L30 13 L30 21" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12 30 l4 -2 l4 2 v4 l-4 2 l-4 -2 z" stroke="white" fill="none" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M16 32 v4" stroke="white" strokeWidth="1.5" />
                <path d="M12 30 l4 2 l4 -2" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M20 28 l4.5 -2.25 l4.5 2.25 v4.5 l-4.5 2.25 l-4.5 -2.25 z" stroke="white" fill="none" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M24.5 30.25 v4.5" stroke="white" strokeWidth="1.5" />
                <path d="M20 28 l4.5 2.25 l4.5 -2.25" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                <defs>
                  <linearGradient id="new_logo_grad" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#4c1d95" />
                    <stop offset="1" stopColor="#312e81" />
                  </linearGradient>
                </defs>
              </svg>
              InvTrack
            </h1>
            <p>Inventory &amp; Order Management</p>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-section-title">Main Menu</div>
            {NAV_ITEMS.map(({ to, icon, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                onClick={closeSidebar}
              >
                <span className="nav-icon">{icon}</span>
                {label}
              </NavLink>
            ))}
          </nav>

          <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', marginTop: 'auto' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>
              v1.0.0 · Production Ready
            </div>
          </div>
        </aside>

        {/* Main content area */}
        <main className="main-content">
          <Routes>
            <Route path="/"              element={<Dashboard   onMenu={() => setSidebarOpen(true)} />} />
            <Route path="/products"      element={<Products    onMenu={() => setSidebarOpen(true)} />} />
            <Route path="/customers"     element={<Customers   onMenu={() => setSidebarOpen(true)} />} />
            <Route path="/orders"        element={<Orders      onMenu={() => setSidebarOpen(true)} />} />
            <Route path="/orders/:id"    element={<OrderDetails onMenu={() => setSidebarOpen(true)} />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
