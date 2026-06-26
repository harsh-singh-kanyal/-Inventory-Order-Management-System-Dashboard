import { Link } from 'react-router-dom';

export default function StatCard({ icon, value, label, color = '#4f46e5', iconBg = 'rgba(79,70,229,0.08)', to }) {
  const content = (
    <>
      <div className="stat-icon" style={{ background: iconBg, color }}>
        {icon}
      </div>
      <div className="stat-info">
        <h3>{value ?? '—'}</h3>
        <p>{label}</p>
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="stat-card" style={{ textDecoration: 'none' }}>
        {content}
      </Link>
    );
  }

  return (
    <div className="stat-card">
      {content}
    </div>
  );
}
