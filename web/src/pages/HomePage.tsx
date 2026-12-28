import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { api, egp } from '../api';
import type { Category, Product } from '../types';

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);

  useEffect(() => {
    api<{ categories: Category[] }>('/api/categories')
      .then((data) => setCategories(data.categories))
      .catch(() => setCategories([]));
    api<{ items: Product[] }>('/api/products?featured=true&limit=8')
      .then((data) => setFeatured(data.items))
      .catch(() => setFeatured([]));
    api<{ items: Product[] }>('/api/products?sort=rating&limit=4')
      .then((data) => setBestsellers(data.items))
      .catch(() => setBestsellers([]));
  }, []);

  const heroProduct = featured[0];

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">محمصة مختصة · الإسكندرية · تحميص أسبوعي</span>
          <h1>
            القهوة عندنا
            <br />
            تبدأ من الحبّة
          </h1>
          <p>
            نختار حبوباً موسمية من مزارع صغيرة، نحمّصها على دفعات في محمصتنا، ونشحنها إليك خلال ٤٨ ساعة من
            التحميص. جرّب قهوة تعرف تاريخ تحميصها.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="button button-primary">
              تسوّق القهوة
            </Link>
            <Link to="/shop?category=brewers" className="button button-ghost">
              أدوات التحضير
            </Link>
          </div>
          <dl className="hero-stats">
            <div>
              <dt>٤٨ ساعة</dt>
              <dd>من التحميص إلى بابك</dd>
            </div>
            <div>
              <dt>٨ أقسام</dt>
              <dd>قهوة وأدوات وهدايا</dd>
            </div>
            <div>
              <dt>دفع آمن</dt>
              <dd>بطاقات عبر Paymob</dd>
            </div>
          </dl>
        </div>

        <div className="hero-visual">
          <div className="hero-arch">
            <img src="/img/hero.jpg" alt="كوب قهوة في محمصة دلّة" />
          </div>
          {heroProduct && (
            <Link to={`/product/${heroProduct.slug}`} className="hero-card">
              <span className="hero-card-label">الأكثر طلباً هذا الأسبوع</span>
              <strong>{heroProduct.nameAr}</strong>
              <span className="hero-card-price">{egp(heroProduct.priceCents)} ج.م</span>
            </Link>
          )}
          <div className="hero-stamp">محمصة صغيرة · دفعات محدودة</div>
        </div>
      </section>

      <section className="category-strip">
        {categories.slice(0, 4).map((category) => (
          <Link key={category.slug} to={`/shop?category=${category.slug}`} className="category-tile">
            <span className="category-image">
              {category.imageUrl && <img src={category.imageUrl} alt="" loading="lazy" />}
            </span>
            <span className="category-name">{category.nameAr}</span>
            <span className="category-count">{category.productCount} منتج</span>
          </Link>
        ))}
      </section>

      <section className="section">
        <header className="section-head">
          <div>
            <span className="eyebrow">مختارات المحمصة</span>
            <h2>قهوة نرشّحها لك</h2>
          </div>
          <Link to="/shop" className="text-link">
            كل المنتجات ←
          </Link>
        </header>
        <div className="product-grid">
          {featured.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="brew-guide">
        <div className="brew-step">
          <span>٠١</span>
          <h3>اختر حبّتك</h3>
          <p>فاتح للفواكه والزهور، متوسط للتوازن، غامق للشوكولاتة والحليب.</p>
        </div>
        <div className="brew-step">
          <span>٠٢</span>
          <h3>اطحن طازجاً</h3>
          <p>الطحن قبل التحضير بدقائق هو الفرق الأكبر في الكوب. عندنا مطاحن يدوية وكهربائية.</p>
        </div>
        <div className="brew-step">
          <span>٠٣</span>
          <h3>حضّر بوصفة</h3>
          <p>كل كيس عليه وصفة مقترحة: نسبة القهوة للماء، درجة الطحن، وزمن التحضير.</p>
        </div>
      </section>

      <section className="story-band">
        <div className="story-media">
          <img src="/img/roastery.jpg" alt="محمصة القهوة" />
        </div>
        <div className="story-copy">
          <span className="eyebrow eyebrow-light">من المحمصة</span>
          <h2>نحمّص كل ثلاثاء… ونبيع حتى ننتهي</h2>
          <p>
            محمصتنا في الإسكندرية تعمل على دفعات صغيرة. نحمّص، نترك الحبوب ترتاح يومين، ثم نشحن. لا مخزون قديم
            ولا تواريخ تحميص غامضة: تاريخ التحميص مطبوع على كل كيس.
          </p>
          <ul className="story-list">
            <li>حبوب موسمية من إثيوبيا وكولومبيا والبرازيل وكينيا</li>
            <li>تحميص حسب الطلب للطلبات الكبيرة</li>
            <li>تغليف بصمام أحادي الاتجاه يحفظ النكهة</li>
          </ul>
          <Link to="/about" className="button button-light">
            اقرأ قصتنا
          </Link>
        </div>
      </section>

      <section className="section">
        <header className="section-head">
          <div>
            <span className="eyebrow">الأعلى تقييماً</span>
            <h2>يحبه عملاؤنا</h2>
          </div>
          <Link to="/shop?sort=rating" className="text-link">
            المزيد ←
          </Link>
        </header>
        <div className="product-grid">
          {bestsellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="subscribe-band">
        <div>
          <span className="eyebrow">اشتراك دلّة</span>
          <h2>قهوتك تصلك كل أسبوع</h2>
          <p>اختر تحميصك المفضل، ونرسل لك كيساً طازجاً كل أسبوع. يمكنك تغيير التحميص أو الإلغاء في أي وقت.</p>
        </div>
        <Link to="/product/subscription-monthly" className="button button-primary">
          اشترك الآن
        </Link>
      </section>
    </div>
  );
}
