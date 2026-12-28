import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../api';
import type { Category, Product } from '../types';

function SearchBox() {
  const [value, setValue] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api<{ items: Product[] }>(`/api/products?limit=6&q=${encodeURIComponent(value.trim())}`)
        .then((data) => setResults(data.items))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!value.trim()) return;
    setOpen(false);
    navigate(`/shop?q=${encodeURIComponent(value.trim())}`);
  };

  return (
    <div className="search" ref={boxRef}>
      <form onSubmit={submit} role="search">
        <input
          type="search"
          value={value}
          placeholder="ابحث عن قهوة أو أداة…"
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          aria-label="بحث"
        />
        <button type="submit" aria-label="ابحث">
          ⌕
        </button>
      </form>
      {open && results.length > 0 && (
        <div className="search-dropdown">
          {results.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.slug}`}
              onClick={() => {
                setOpen(false);
                setValue('');
              }}
            >
              <img src={product.imageUrl} alt="" />
              <span>{product.nameAr}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api<{ categories: Category[] }>('/api/categories')
      .then((data) => setCategories(data.categories))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="shell">
      <div className="topbar">
        <span>توصيل مجاني للطلبات فوق ٦٠٠ ج.م</span>
        <span className="dot">•</span>
        <span>تحميص طازج كل ثلاثاء من محمصتنا بالإسكندرية</span>
        <span className="dot">•</span>
        <span>الدفع آمن عبر Paymob</span>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">دلّة</span>
            <span className="brand-sub">محمصة قهوة مختصة</span>
          </Link>

          <nav className={menuOpen ? 'main-nav open' : 'main-nav'}>
            <NavLink to="/shop">المتجر</NavLink>
            {categories.slice(0, 4).map((category) => (
              <NavLink key={category.slug} to={`/shop?category=${category.slug}`}>
                {category.nameAr}
              </NavLink>
            ))}
            <NavLink to="/about">المحمصة</NavLink>
          </nav>

          <div className="header-actions">
            <SearchBox />
            <Link to="/cart" className="icon-button cart-button" aria-label="السلة">
              <span>السلة</span>
              {count > 0 && <b>{count}</b>}
            </Link>
            {user ? (
              <div className="account-menu">
                <Link to={isAdmin ? '/admin' : '/account'} className="icon-button">
                  {user.fullName.split(' ')[0]}
                </Link>
                <button type="button" className="link-button" onClick={logout}>
                  خروج
                </button>
              </div>
            ) : (
              <Link to="/login" className="icon-button">
                دخول
              </Link>
            )}
            <button
              type="button"
              className="burger"
              aria-label="القائمة"
              onClick={() => setMenuOpen((open) => !open)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <div className="brand brand-light">
              <span className="brand-mark">دلّة</span>
              <span className="brand-sub">محمصة قهوة مختصة</span>
            </div>
            <p className="footer-text">
              نحمّص حبوباً مختصة على دفعات صغيرة في الإسكندرية، ونشحنها خلال ٤٨ ساعة من التحميص. القهوة عندنا
              موسمية، لذلك تتغير القائمة كل شهر.
            </p>
          </div>
          <div>
            <h4>تسوّق</h4>
            <ul>
              {categories.slice(0, 5).map((category) => (
                <li key={category.slug}>
                  <Link to={`/shop?category=${category.slug}`}>{category.nameAr}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>حسابك</h4>
            <ul>
              <li>
                <Link to="/account">طلباتي</Link>
              </li>
              <li>
                <Link to="/login">تسجيل الدخول</Link>
              </li>
              <li>
                <Link to="/register">حساب جديد</Link>
              </li>
              <li>
                <Link to="/cart">سلة المشتريات</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>تواصل</h4>
            <ul>
              <li>٣٧ شارع سعد زغلول، الإسكندرية</li>
              <li>من السبت للخميس · ٩ص — ٦م</li>
              <li>hello@dallah.store</li>
              <li>0100 000 0000</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} دلّة — محمصة قهوة مختصة</span>
          <span>Express · PostgreSQL · React</span>
        </div>
      </footer>
    </div>
  );
}
