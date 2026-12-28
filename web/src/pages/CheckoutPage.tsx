import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, egp } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function CheckoutPage() {
  const { lines, subtotalCents, shippingCents, totalCents, refresh } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    customerName: user?.fullName || '',
    customerPhone: user?.phone || '',
    addressLine: '',
    city: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api<{ checkoutUrl: string; order: { reference: string } }>('/api/checkout', {
        method: 'POST',
        auth: true,
        body: form,
      });
      if (data.checkoutUrl) window.location.href = data.checkoutUrl;
      else navigate(`/checkout/result?ref=${data.order.reference}`);
    } catch (err: any) {
      setError(err.message || 'تعذّر بدء الدفع');
      setBusy(false);
    }
  };

  if (lines.length === 0) {
    return (
      <div className="empty-state">
        <h2>لا يوجد ما يمكن شراؤه</h2>
        <Link to="/shop" className="button button-primary">
          عودة للمتجر
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <header className="shop-head">
        <div>
          <span className="eyebrow">الخطوة الأخيرة</span>
          <h1>بيانات الشحن والدفع</h1>
        </div>
      </header>

      <div className="cart-layout">
        <form className="checkout-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="customerName">الاسم بالكامل</label>
            <input
              id="customerName"
              required
              value={form.customerName}
              onChange={(event) => setForm({ ...form, customerName: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="customerPhone">رقم الهاتف</label>
            <input
              id="customerPhone"
              required
              inputMode="tel"
              placeholder="01xxxxxxxxx"
              value={form.customerPhone}
              onChange={(event) => setForm({ ...form, customerPhone: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="addressLine">العنوان</label>
            <input
              id="addressLine"
              required
              placeholder="الشارع، رقم العمارة، الدور"
              value={form.addressLine}
              onChange={(event) => setForm({ ...form, addressLine: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="city">المدينة / المحافظة</label>
            <input
              id="city"
              required
              value={form.city}
              onChange={(event) => setForm({ ...form, city: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="notes">ملاحظات (اختياري)</label>
            <textarea
              id="notes"
              rows={3}
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
            />
          </div>

          <div className="payment-note">
            <strong>الدفع بالبطاقة</strong>
            <p>
              عند الضغط على «ادفع الآن» ستُوجَّه إلى صفحة دفع Paymob الآمنة لإدخال بيانات البطاقة. المتجر لا
              يحتفظ ببيانات البطاقة. هذا المتجر يعمل ببيانات Paymob التجريبية.
            </p>
          </div>

          {error && <p className="error-note">{error}</p>}

          <button type="submit" className="button button-primary full" disabled={busy}>
            {busy ? 'جارٍ التحويل إلى بوابة الدفع…' : `ادفع ${egp(totalCents)} ج.م`}
          </button>
        </form>

        <aside className="cart-summary">
          <h3>طلبك</h3>
          {lines.map((line) => (
            <div key={line.productId} className="summary-line">
              <img src={line.imageUrl} alt="" />
              <div>
                <span>{line.nameAr}</span>
                <span className="muted small">
                  {line.quantity} × {egp(line.priceCents)} ج.م
                </span>
              </div>
              <strong>{egp(line.lineTotalCents)}</strong>
            </div>
          ))}
          <div className="summary-row">
            <span>المجموع الفرعي</span>
            <span>{egp(subtotalCents)} ج.م</span>
          </div>
          <div className="summary-row">
            <span>الشحن</span>
            <span>{shippingCents === 0 ? 'مجاني' : `${egp(shippingCents)} ج.م`}</span>
          </div>
          <div className="summary-row total">
            <span>الإجمالي</span>
            <strong>{egp(totalCents)} ج.م</strong>
          </div>
        </aside>
      </div>
    </div>
  );
}
