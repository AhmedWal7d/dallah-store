import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, egp, formatDate, statusLabel } from '../api';
import type { Order } from '../types';

type Stats = {
  orders: { total: number; paid: number; pending: number };
  revenueCents: number;
  customers: number;
  products: { total: number; lowStock: number };
  recentOrders: Order[];
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<Stats>('/api/admin/stats', { auth: true })
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  if (!stats) return <div className="page-loading">جارٍ التحميل…</div>;

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <span className="eyebrow">نظرة عامة</span>
          <h1>لوحة تحكم دلّة</h1>
        </div>
        <Link to="/admin/products" className="button button-primary">
          إدارة المنتجات
        </Link>
      </header>

      <div className="stat-grid">
        <div className="stat-card">
          <span>إجمالي الإيرادات</span>
          <strong>{egp(stats.revenueCents)} ج.م</strong>
          <small>من الطلبات المدفوعة</small>
        </div>
        <div className="stat-card">
          <span>الطلبات</span>
          <strong>{stats.orders.total}</strong>
          <small>
            {stats.orders.paid} مدفوع · {stats.orders.pending} بانتظار الدفع
          </small>
        </div>
        <div className="stat-card">
          <span>العملاء</span>
          <strong>{stats.customers}</strong>
          <small>حسابات مسجّلة</small>
        </div>
        <div className="stat-card">
          <span>المنتجات</span>
          <strong>{stats.products.total}</strong>
          <small>{stats.products.lowStock} منتج مخزونه منخفض</small>
        </div>
      </div>

      <section className="admin-section">
        <header className="section-head">
          <h2>آخر الطلبات</h2>
          <Link to="/admin/orders" className="text-link">
            كل الطلبات ←
          </Link>
        </header>
        {stats.recentOrders.length === 0 ? (
          <p className="muted">لا توجد طلبات بعد.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>الطلب</th>
                <th>العميل</th>
                <th>الإجمالي</th>
                <th>الحالة</th>
                <th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map((order) => (
                <tr key={order.id}>
                  <td>{order.reference}</td>
                  <td>{order.customerName}</td>
                  <td>{egp(order.totalCents)} ج.م</td>
                  <td>
                    <span className={`status-chip status-${order.status}`}>{statusLabel[order.status]}</span>
                  </td>
                  <td>{formatDate(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
