import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      navigate(next, { replace: true });
    } catch (err: any) {
      setError(err.message || 'تعذّر إنشاء الحساب');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-media">
        <img src="/img/cups.jpg" alt="" />
        <div className="auth-media-copy">
          <h2>انضم لمحمصة دلّة</h2>
          <p>احفظ عنوانك، تابع طلباتك، واحصل على عروض الاشتراك الشهري.</p>
        </div>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">حساب جديد</span>
        <h1>إنشاء حساب</h1>

        <div className="field">
          <label htmlFor="fullName">الاسم بالكامل</label>
          <input
            id="fullName"
            required
            minLength={3}
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="reg-email">البريد الإلكتروني</label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="phone">رقم الهاتف (اختياري)</label>
          <input
            id="phone"
            inputMode="tel"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="reg-password">كلمة المرور</label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <small className="muted">٨ أحرف على الأقل.</small>
        </div>

        {error && <p className="error-note">{error}</p>}

        <button type="submit" className="button button-primary full" disabled={busy}>
          {busy ? 'جارٍ الإنشاء…' : 'إنشاء الحساب'}
        </button>

        <p className="auth-switch">
          لديك حساب؟ <Link to={`/login?next=${encodeURIComponent(next)}`}>سجّل الدخول</Link>
        </p>
      </form>
    </div>
  );
}
