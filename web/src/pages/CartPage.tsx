import { Link, useNavigate } from 'react-router-dom';
import { egp } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function CartPage() {
  const { lines, subtotalCents, shippingCents, totalCents, freeShippingOverCents, setQty, remove, clear } =
    useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (lines.length === 0) {
    return (
      <div className="empty-state">
        <h2>سلتك فارغة</h2>
        <p>ابدأ من قسم القهوة أو أدوات التحضير.</p>
        <Link to="/shop" className="button button-primary">
          تسوّق الآن
        </Link>
      </div>
    );
  }

  const remaining = Math.max(0, freeShippingOverCents - subtotalCents);

  return (
    <div className="cart-page">
      <header className="shop-head">
        <div>
          <span className="eyebrow">سلة المشتريات</span>
          <h1>مراجعة الطلب</h1>
        </div>
        <button type="button" className="link-button" onClick={clear}>
          إفراغ السلة
        </button>
      </header>

      <div className="cart-layout">
        <div className="cart-lines">
          {lines.map((line) => (
            <article key={line.productId} className="cart-line">
              <img src={line.imageUrl} alt="" />
              <div className="cart-line-body">
                <Link to={`/product/${line.slug}`}>{line.nameAr}</Link>
                <span className="muted small">{egp(line.priceCents)} ج.م للقطعة</span>
              </div>
              <div className="qty-stepper">
                <button type="button" onClick={() => setQty(line.productId, Math.max(0, line.quantity - 1))}>
                  −
                </button>
                <span>{line.quantity}</span>
                <button
                  type="button"
                  onClick={() => setQty(line.productId, Math.min(line.stock || 99, line.quantity + 1))}
                >
                  +
                </button>
              </div>
              <strong className="cart-line-total">{egp(line.lineTotalCents)} ج.م</strong>
              <button type="button" className="link-button" onClick={() => remove(line.productId)}>
                حذف
              </button>
            </article>
          ))}
        </div>

        <aside className="cart-summary">
          <h3>ملخص الطلب</h3>
          <div className="summary-row">
            <span>المجموع الفرعي</span>
            <span>{egp(subtotalCents)} ج.م</span>
          </div>
          <div className="summary-row">
            <span>الشحن</span>
            <span>{shippingCents === 0 ? 'مجاني' : `${egp(shippingCents)} ج.م`}</span>
          </div>
          {remaining > 0 && <p className="muted small">أضف {egp(remaining)} ج.م للحصول على شحن مجاني.</p>}
          <div className="summary-row total">
            <span>الإجمالي</span>
            <strong>{egp(totalCents)} ج.م</strong>
          </div>
          <button
            type="button"
            className="button button-primary full"
            onClick={() => navigate(user ? '/checkout' : '/login?next=/checkout')}
          >
            {user ? 'إتمام الشراء' : 'سجّل الدخول للمتابعة'}
          </button>
          <p className="muted small">الدفع بالبطاقة عبر Paymob (وضع تجريبي).</p>
        </aside>
      </div>
    </div>
  );
}
