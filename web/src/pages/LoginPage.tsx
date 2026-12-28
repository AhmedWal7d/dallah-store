import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate(next, { replace: true });
    } catch (err: any) {
      setError(err.message || 'تعذّر تسجيل الدخول');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-media">
        <img src="/img/latte.jpg" alt="" />
        <div className="auth-media-copy">
          <h2>قهوة تحمل تاريخ تحميصها</h2>
          <p>سجّل دخولك لمتابعة طلباتك وحفظ سلتك بين الأجهزة.</p>
        </div>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">أهلاً بعودتك</span>
        <h1>تسجيل الدخول</h1>

        <div className="field">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">كلمة المرور</label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {error && <p className="error-note">{error}</p>}

        <button type="submit" className="button button-primary full" disabled={busy}>
          {busy ? 'جارٍ الدخول…' : 'دخول'}
        </button>

        <p className="auth-switch">
          ليس لديك حساب؟ <Link to={`/register?next=${encodeURIComponent(next)}`}>أنشئ حساباً</Link>
        </p>

        <div className="demo-box">
          <strong>حسابات تجريبية</strong>
          <span>عميل: demo@dallah.store / Demo12345</span>
          <span>إدارة: admin@dallah.store / DallahAdmin!2026</span>
        </div>
      </form>
    </div>
  );
}
