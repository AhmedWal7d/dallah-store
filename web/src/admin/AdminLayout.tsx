import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span>دلّة</span>
          <small>لوحة التحكم</small>
        </Link>
        <nav>
          <NavLink to="/admin" end>
            نظرة عامة
          </NavLink>
          <NavLink to="/admin/products">المنتجات</NavLink>
          <NavLink to="/admin/orders">الطلبات</NavLink>
        </nav>
        <div className="admin-sidebar-foot">
          <span>{user?.fullName}</span>
          <button type="button" className="link-button" onClick={logout}>
            خروج
          </button>
          <Link to="/" className="link-button">
            المتجر ↗
          </Link>
        </div>
      </aside>
      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
