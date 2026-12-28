import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { api, egp } from '../api';
import type { Facets, ProductList } from '../types';

const SORTS = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'price-asc', label: 'السعر: من الأقل' },
  { value: 'price-desc', label: 'السعر: من الأعلى' },
  { value: 'rating', label: 'الأعلى تقييماً' },
  { value: 'discount', label: 'أكبر خصم' },
];

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<ProductList | null>(null);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [loading, setLoading] = useState(true);

  const category = params.get('category') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page') || 1);
  const roast = params.get('roast') || '';
  const minRating = params.get('minRating') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';

  const query = useMemo(() => {
    const search = new URLSearchParams();
    if (category) search.set('category', category);
    if (q) search.set('q', q);
    if (sort) search.set('sort', sort);
    if (roast) search.set('roast', roast);
    if (minRating) search.set('minRating', minRating);
    if (minPrice) search.set('minPrice', minPrice);
    if (maxPrice) search.set('maxPrice', maxPrice);
    search.set('page', String(page));
    search.set('limit', '9');
    return search.toString();
  }, [category, q, sort, roast, minRating, minPrice, maxPrice, page]);

  useEffect(() => {
    api<Facets>('/api/products/facets')
      .then(setFacets)
      .catch(() => setFacets(null));
  }, []);

  useEffect(() => {
    setLoading(true);
    api<ProductList>(`/api/products?${query}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [query]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const activeCategory = facets?.categories.find((item) => item.slug === category);

  return (
    <div className="shop">
      <header className="shop-head">
        <div>
          <span className="eyebrow">{q ? 'نتائج البحث' : activeCategory ? 'قسم' : 'كل المتجر'}</span>
          <h1>{q ? `«${q}»` : activeCategory ? activeCategory.nameAr : 'متجر دلّة'}</h1>
          <p className="muted">
            {data ? `${data.total} منتج` : 'جارٍ التحميل…'}
            {minPrice && ` · من ${minPrice} ج.م`}
            {maxPrice && ` إلى ${maxPrice} ج.م`}
          </p>
        </div>
        <label className="sort-control">
          ترتيب
          <select value={sort} onChange={(event) => update('sort', event.target.value)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="shop-body">
        <aside className="filters">
          <div className="filter-group">
            <h3>الأقسام</h3>
            <button
              type="button"
              className={!category ? 'filter-item active' : 'filter-item'}
              onClick={() => update('category', '')}
            >
              كل المنتجات
            </button>
            {facets?.categories.map((item) => (
              <button
                key={item.slug}
                type="button"
                className={category === item.slug ? 'filter-item active' : 'filter-item'}
                onClick={() => update('category', item.slug)}
              >
                {item.nameAr}
                <span>{item.productCount}</span>
              </button>
            ))}
          </div>

          {facets && facets.roasts.length > 0 && (
            <div className="filter-group">
              <h3>درجة التحميص</h3>
              <div className="chip-row">
                <button
                  type="button"
                  className={!roast ? 'chip chip-button active' : 'chip chip-button'}
                  onClick={() => update('roast', '')}
                >
                  الكل
                </button>
                {facets.roasts.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={roast === item.value ? 'chip chip-button active' : 'chip chip-button'}
                    onClick={() => update('roast', item.value)}
                  >
                    {item.value}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="filter-group">
            <h3>السعر (ج.م)</h3>
            <div className="price-inputs">
              <input
                type="number"
                inputMode="numeric"
                placeholder="من"
                defaultValue={minPrice}
                onBlur={(event) => update('minPrice', event.target.value)}
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder="إلى"
                defaultValue={maxPrice}
                onBlur={(event) => update('maxPrice', event.target.value)}
              />
            </div>
            {facets && (
              <p className="muted small">
                المتاح من {egp(facets.priceRange.minCents)} إلى {egp(facets.priceRange.maxCents)} ج.م
              </p>
            )}
          </div>

          <div className="filter-group">
            <h3>التقييم</h3>
            {[4.5, 4, 3].map((value) => (
              <label key={value} className="radio-row">
                <input
                  type="radio"
                  name="rating"
                  checked={minRating === String(value)}
                  onChange={() => update('minRating', String(value))}
                />
                <span>{value} نجوم وأعلى</span>
              </label>
            ))}
            {minRating && (
              <button type="button" className="link-button" onClick={() => update('minRating', '')}>
                إزالة
              </button>
            )}
          </div>
        </aside>

        <div className="shop-results">
          {loading && <div className="page-loading">جارٍ تحميل المنتجات…</div>}
          {!loading && data && data.items.length === 0 && (
            <div className="empty-state">
              <h3>لا توجد منتجات مطابقة</h3>
              <p>جرّب تعديل الفلاتر أو البحث باسم آخر.</p>
            </div>
          )}
          {!loading && data && data.items.length > 0 && (
            <>
              <div className="product-grid">
                {data.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {data.totalPages > 1 && (
                <nav className="pagination">
                  {Array.from({ length: data.totalPages }, (_, index) => index + 1).map((number) => (
                    <button
                      key={number}
                      type="button"
                      className={number === data.page ? 'page-button active' : 'page-button'}
                      onClick={() => update('page', String(number))}
                    >
                      {number}
                    </button>
                  ))}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
