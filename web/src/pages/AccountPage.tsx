import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, egp, formatDate, statusLabel } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types';

export default function AccountPage() {
  const { user, logout, isAdmin } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ orders: Order[] }>('/api/orders', { auth: true })
      .then((data) => setOrders(data.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="account-page">
      <header className="shop-head">
        <div>
          <span className="eyebrow">حسابي</span>
          <h1>أهلاً {user?.fullName}</h1>
          <p className="muted">{user?.email}</p>
        </div>
        <div className="account-actions">
          {isAdmin && (
            <Link to="/admin" className="button button-ghost">
              لوحة التحكم
            </Link>
          )}
          <button type="button" className="link-button" onClick={logout}>
            تسجيل الخروج
          </button>
        </div>
      </header>

      <section className="section">
        <header className="section-head">
          <div>
            <span className="eyebrow">سجل الطلبات</span>
            <h2>طلباتي</h2>
          </div>
        </header>

        {loading && <div className="page-loading">جارٍ التحميل…</div>}
        {!loading && orders.length === 0 && (
          <div className="empty-state">
            <h3>لا توجد طلبات بعد</h3>
            <Link to="/shop" className="button button-primary">
              ابدأ التسوق
            </Link>
          </div>
        )}

        {orders.length > 0 && (
          <div className="orders-table">
            {orders.map((order) => (
              <article key={order.id} className="order-card">
                <header>
                  <strong>{order.reference}</strong>
                  <span className={`status-chip status-${order.status}`}>{statusLabel[order.status]}</span>
                </header>
                <div className="order-card-body">
                  <ul>
                    {order.items.map((item, index) => (
                      <li key={index}>
                        {item.nameAr} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                  <div className="order-card-side">
                    <span className="muted small">{formatDate(order.createdAt)}</span>
                    <strong>{egp(order.totalCents)} ج.م</strong>
                    <Link to={`/checkout/result?ref=${order.reference}`} className="text-link">
                      تفاصيل
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
