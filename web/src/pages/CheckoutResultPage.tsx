import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, egp, formatDate, statusLabel } from '../api';
import type { Order } from '../types';

const COPY: Record<string, { title: string; body: string; tone: string }> = {
  paid: {
    title: 'تم الدفع بنجاح',
    body: 'وصلنا تأكيد الدفع من Paymob. سنحمّص طلبك ونشحنه خلال ٢–٤ أيام عمل.',
    tone: 'success',
  },
  failed: {
    title: 'لم تكتمل عملية الدفع',
    body: 'رفضت البوابة العملية أو لم تُكمل. سلتك ما زالت محفوظة ويمكنك المحاولة مرة أخرى.',
    tone: 'error',
  },
  pending: {
    title: 'بانتظار تأكيد الدفع',
    body: 'لم يصلنا تأكيد البوابة بعد. حدّث الصفحة بعد دقيقة، أو راجع طلباتك لاحقاً.',
    tone: 'warn',
  },
  unverified: {
    title: 'لم نتحقق من الدفع',
    body: 'عادت الصفحة بدون توقيع صحيح من البوابة، لذلك لم نعتبر الطلب مدفوعاً.',
    tone: 'warn',
  },
};

export default function CheckoutResultPage() {
  const [params] = useSearchParams();
  const reference = params.get('ref') || '';
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    api<{ order: Order }>(`/api/orders/${reference}`, { auth: true })
      .then((data) => {
        if (cancelled) return;
        setOrder(data.order);
        if (data.order.status === 'pending' && tries < 4) {
          setTimeout(() => setTries((value) => value + 1), 3000);
        }
      })
      .catch(() => setError('لم نجد هذا الطلب في حسابك'));
    return () => {
      cancelled = true;
    };
  }, [reference, tries]);

  if (error) {
    return (
      <div className="empty-state">
        <h2>{error}</h2>
        <Link to="/account" className="button button-primary">
          طلباتي
        </Link>
      </div>
    );
  }

  if (!order) return <div className="page-loading">جارٍ التحقق من الدفع…</div>;

  const state = COPY[order.status] || COPY.pending;

  return (
    <div className="result-page">
      <div className={`result-card ${state.tone}`}>
        <span className="result-icon">{order.status === 'paid' ? '✓' : order.status === 'failed' ? '!' : '…'}</span>
        <h1>{state.title}</h1>
        <p>{state.body}</p>
        <div className="result-meta">
          <div>
            <span>رقم الطلب</span>
            <strong>{order.reference}</strong>
          </div>
          <div>
            <span>الحالة</span>
            <strong>{statusLabel[order.status]}</strong>
          </div>
          <div>
            <span>الإجمالي</span>
            <strong>{egp(order.totalCents)} ج.م</strong>
          </div>
          <div>
            <span>التاريخ</span>
            <strong>{formatDate(order.createdAt)}</strong>
          </div>
        </div>
      </div>

      <div className="order-detail">
        <h3>تفاصيل الطلب</h3>
        {order.items.map((item, index) => (
          <div key={index} className="summary-row">
            <span>
              {item.nameAr} × {item.quantity}
            </span>
            <span>{egp(item.unitPriceCents * item.quantity)} ج.م</span>
          </div>
        ))}
        <div className="summary-row">
          <span>الشحن</span>
          <span>{order.shippingCents === 0 ? 'مجاني' : `${egp(order.shippingCents)} ج.م`}</span>
        </div>
        <div className="summary-row total">
          <span>الإجمالي</span>
          <strong>{egp(order.totalCents)} ج.م</strong>
        </div>
        <p className="muted small">
          الشحن إلى: {order.customerName} · {order.customerPhone} · {order.addressLine}، {order.city}
        </p>
      </div>

      <div className="result-actions">
        <Link to="/shop" className="button button-ghost">
          متابعة التسوق
        </Link>
        <Link to="/account" className="button button-primary">
          طلباتي
        </Link>
      </div>
    </div>
  );
}
