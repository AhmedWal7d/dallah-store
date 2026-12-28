import { useEffect, useState } from 'react';
import { api, egp, formatDate, statusLabel } from '../api';
import type { Order } from '../types';

const STATUSES = ['pending', 'paid', 'failed', 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    api<{ items: Order[] }>(`/api/admin/orders?${params.toString()}`, { auth: true })
      .then((data) => setOrders(data.items))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status]);

  const update = async (order: Order, next: string) => {
    await api(`/api/admin/orders/${order.id}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status: next },
    });
    setOrders((current) =>
      current.map((item) => (item.id === order.id ? { ...item, status: next as Order['status'] } : item)),
    );
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <span className="eyebrow">الطلبات</span>
          <h1>إدارة الطلبات</h1>
        </div>
        <form
          className="admin-filters"
          onSubmit={(event) => {
            event.preventDefault();
            load();
          }}
        >
          <input
            placeholder="رقم الطلب أو اسم العميل"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">كل الحالات</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel[value]}
              </option>
            ))}
          </select>
          <button type="submit" className="button button-ghost">
            بحث
          </button>
        </form>
      </header>

      {loading ? (
        <div className="page-loading">جارٍ التحميل…</div>
      ) : orders.length === 0 ? (
        <p className="muted">لا توجد طلبات مطابقة.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>الطلب</th>
              <th>العميل</th>
              <th>المنتجات</th>
              <th>الإجمالي</th>
              <th>التاريخ</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{order.reference}</strong>
                  <div className="muted small">{order.city}</div>
                </td>
                <td>
                  {order.customerName}
                  <div className="muted small">{order.customerPhone}</div>
                </td>
                <td>
                  <ul className="tiny-list">
                    {order.items.map((item, index) => (
                      <li key={index}>
                        {item.nameAr} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                </td>
                <td>{egp(order.totalCents)} ج.م</td>
                <td>{formatDate(order.createdAt)}</td>
                <td>
                  <select value={order.status} onChange={(event) => update(order, event.target.value)}>
                    {STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {statusLabel[value]}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
