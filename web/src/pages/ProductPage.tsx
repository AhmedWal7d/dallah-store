import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Stars } from '../components/ProductCard';
import ProductCard from '../components/ProductCard';
import { api, egp } from '../api';
import { useCart } from '../context/CartContext';
import type { Product } from '../types';

export default function ProductPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setProduct(null);
    setQuantity(1);
    api<{ product: Product; related: Product[] }>(`/api/products/${slug}`)
      .then((data) => {
        setProduct(data.product);
        setRelated(data.related);
      })
      .catch(() => setError('لم نجد هذا المنتج'));
  }, [slug]);

  if (error) {
    return (
      <div className="empty-state">
        <h3>{error}</h3>
        <Link to="/shop" className="button button-primary">
          عودة للمتجر
        </Link>
      </div>
    );
  }

  if (!product) return <div className="page-loading">جارٍ التحميل…</div>;

  const discount =
    product.compareAtCents && product.compareAtCents > product.priceCents
      ? Math.round(100 - (product.priceCents / product.compareAtCents) * 100)
      : 0;

  const onAdd = async (goToCart = false) => {
    setBusy(true);
    setError('');
    try {
      await add(product, quantity);
      setAdded(true);
      if (goToCart) navigate('/cart');
    } catch (err: any) {
      setError(err.message || 'تعذّر الإضافة للسلة');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="product-page">
      <nav className="breadcrumb">
        <Link to="/shop">المتجر</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.slug}`}>{product.category.nameAr}</Link>
          </>
        )}
        <span>/</span>
        <span>{product.nameAr}</span>
      </nav>

      <div className="product-detail">
        <div className="product-gallery">
          <img src={product.imageUrl} alt={product.nameAr} />
          {discount > 0 && <span className="badge badge-sale">خصم {discount}٪</span>}
        </div>

        <div className="product-info">
          {product.category && <span className="eyebrow">{product.category.nameAr}</span>}
          <h1>{product.nameAr}</h1>
          <div className="product-rating">
            <Stars rating={product.rating} reviews={product.reviewCount} />
            <span className="muted small">({product.reviewCount} تقييم)</span>
          </div>

          <div className="price-block">
            <strong>{egp(product.priceCents)} ج.م</strong>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <s>{egp(product.compareAtCents)} ج.م</s>
            )}
            {discount > 0 && <span className="badge badge-sale">وفّر {discount}٪</span>}
          </div>

          <p className="product-description">{product.descriptionAr}</p>

          <dl className="spec-table">
            {product.origin && (
              <div>
                <dt>المصدر</dt>
                <dd>{product.origin}</dd>
              </div>
            )}
            {product.roastLevel && (
              <div>
                <dt>التحميص</dt>
                <dd>{product.roastLevel}</dd>
              </div>
            )}
            {product.weightGrams && (
              <div>
                <dt>الوزن</dt>
                <dd>{product.weightGrams} جم</dd>
              </div>
            )}
            <div>
              <dt>التوفر</dt>
              <dd>{product.stock > 0 ? `${product.stock} في المخزون` : 'غير متوفر حالياً'}</dd>
            </div>
          </dl>

          <div className="buy-row">
            <div className="qty-stepper">
              <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))}>
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(product.stock || 1, value + 1))}
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => onAdd(false)}
              disabled={busy || product.stock === 0}
            >
              {product.stock === 0 ? 'غير متوفر' : busy ? 'جارٍ الإضافة…' : 'أضف إلى السلة'}
            </button>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => onAdd(true)}
              disabled={busy || product.stock === 0}
            >
              اشترِ الآن
            </button>
          </div>

          {added && !error && <p className="success-note">تمت الإضافة إلى السلة ✓</p>}
          {error && <p className="error-note">{error}</p>}

          <ul className="perks">
            <li>توصيل خلال ٢–٤ أيام عمل داخل مصر</li>
            <li>شحن مجاني للطلبات فوق ٦٠٠ ج.م</li>
            <li>تاريخ التحميص مطبوع على الكيس</li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <header className="section-head">
            <div>
              <span className="eyebrow">قد يعجبك أيضاً</span>
              <h2>من نفس القسم</h2>
            </div>
          </header>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
