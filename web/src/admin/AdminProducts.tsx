import { useEffect, useState } from 'react';
import { api, egp } from '../api';
import type { Category, Product } from '../types';

const IMAGE_CHOICES = [
  '/img/beans.jpg',
  '/img/beans2.jpg',
  '/img/beans3.jpg',
  '/img/espresso.jpg',
  '/img/pourover.jpg',
  '/img/grinder.jpg',
  '/img/cups.jpg',
  '/img/ceramic.jpg',
  '/img/moka.jpg',
  '/img/coldbrew.jpg',
  '/img/frenchpress.jpg',
  '/img/gift.jpg',
  '/img/latte.jpg',
  '/img/scale.jpg',
];

type FormState = {
  id?: number;
  sku: string;
  slug: string;
  nameAr: string;
  descriptionAr: string;
  price: string;
  compareAt: string;
  imageUrl: string;
  rating: string;
  reviewCount: string;
  roastLevel: string;
  origin: string;
  weightGrams: string;
  stock: string;
  categoryId: string;
  isFeatured: boolean;
  isActive: boolean;
};

const emptyForm = (): FormState => ({
  sku: `DL-${Math.floor(Math.random() * 900 + 100)}`,
  slug: `new-product-${Date.now().toString(36)}`,
  nameAr: '',
  descriptionAr: '',
  price: '',
  compareAt: '',
  imageUrl: '/img/beans.jpg',
  rating: '4.5',
  reviewCount: '0',
  roastLevel: '',
  origin: '',
  weightGrams: '',
  stock: '10',
  categoryId: '',
  isFeatured: false,
  isActive: true,
});

const toForm = (product: Product): FormState => ({
  id: product.id,
  sku: product.sku,
  slug: product.slug,
  nameAr: product.nameAr,
  descriptionAr: product.descriptionAr,
  price: String(product.priceCents / 100),
  compareAt: product.compareAtCents ? String(product.compareAtCents / 100) : '',
  imageUrl: product.imageUrl,
  rating: String(product.rating),
  reviewCount: String(product.reviewCount),
  roastLevel: product.roastLevel || '',
  origin: product.origin || '',
  weightGrams: product.weightGrams ? String(product.weightGrams) : '',
  stock: String(product.stock),
  categoryId: product.category ? String(product.category.id) : '',
  isFeatured: product.isFeatured,
  isActive: product.isActive,
});

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    api<{ items: Product[] }>(`/api/admin/products?q=${encodeURIComponent(search)}`, { auth: true })
      .then((data) => setProducts(data.items))
      .catch(() => setProducts([]));
    api<{ items: Category[] }>('/api/admin/categories', { auth: true })
      .then((data) => setCategories(data.items))
      .catch(() => setCategories([]));
  };

  useEffect(load, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError('');
    const body = {
      sku: form.sku,
      slug: form.slug,
      nameAr: form.nameAr,
      descriptionAr: form.descriptionAr,
      priceCents: Math.round(Number(form.price) * 100),
      compareAtCents: form.compareAt ? Math.round(Number(form.compareAt) * 100) : null,
      imageUrl: form.imageUrl,
      rating: Number(form.rating),
      reviewCount: Number(form.reviewCount),
      roastLevel: form.roastLevel || null,
      origin: form.origin || null,
      weightGrams: form.weightGrams ? Number(form.weightGrams) : null,
      stock: Number(form.stock),
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
    };
    try {
      if (form.id) {
        await api(`/api/admin/products/${form.id}`, { method: 'PUT', auth: true, body });
      } else {
        await api('/api/admin/products', { method: 'POST', auth: true, body });
      }
      setForm(null);
      load();
    } catch (err: any) {
      setError(err.message || 'تعذّر الحفظ');
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (product: Product) => {
    if (!window.confirm(`إخفاء «${product.nameAr}» من المتجر؟`)) return;
    await api(`/api/admin/products/${product.id}`, { method: 'DELETE', auth: true });
    load();
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <span className="eyebrow">الكتالوج</span>
          <h1>إدارة المنتجات</h1>
        </div>
        <div className="admin-filters">
          <input
            placeholder="ابحث بالاسم أو الكود"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && load()}
          />
          <button type="button" className="button button-ghost" onClick={load}>
            بحث
          </button>
          <button type="button" className="button button-primary" onClick={() => setForm(emptyForm())}>
            منتج جديد
          </button>
        </div>
      </header>

      <table className="admin-table">
        <thead>
          <tr>
            <th>المنتج</th>
            <th>القسم</th>
            <th>السعر</th>
            <th>المخزون</th>
            <th>الحالة</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>
                <div className="admin-product-cell">
                  <img src={product.imageUrl} alt="" />
                  <div>
                    <strong>{product.nameAr}</strong>
                    <div className="muted small">{product.sku}</div>
                  </div>
                </div>
              </td>
              <td>{product.category?.nameAr || '—'}</td>
              <td>{egp(product.priceCents)} ج.م</td>
              <td>{product.stock}</td>
              <td>
                <span className={product.isActive ? 'status-chip status-paid' : 'status-chip status-failed'}>
                  {product.isActive ? 'ظاهر' : 'مخفي'}
                </span>
              </td>
              <td className="row-actions">
                <button type="button" className="link-button" onClick={() => setForm(toForm(product))}>
                  تعديل
                </button>
                {product.isActive && (
                  <button type="button" className="link-button" onClick={() => deactivate(product)}>
                    إخفاء
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {form && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal" onSubmit={save}>
            <header>
              <h2>{form.id ? 'تعديل منتج' : 'منتج جديد'}</h2>
              <button type="button" className="link-button" onClick={() => setForm(null)}>
                إغلاق
              </button>
            </header>

            <div className="modal-grid">
              <div className="field">
                <label>اسم المنتج</label>
                <input
                  required
                  value={form.nameAr}
                  onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
                />
              </div>
              <div className="field">
                <label>القسم</label>
                <select
                  value={form.categoryId}
                  onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                >
                  <option value="">بدون قسم</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.nameAr}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>السعر (ج.م)</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                />
              </div>
              <div className="field">
                <label>السعر قبل الخصم (اختياري)</label>
                <input
                  type="number"
                  min="0"
                  value={form.compareAt}
                  onChange={(event) => setForm({ ...form, compareAt: event.target.value })}
                />
              </div>
              <div className="field">
                <label>المخزون</label>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(event) => setForm({ ...form, stock: event.target.value })}
                />
              </div>
              <div className="field">
                <label>الكود (SKU)</label>
                <input value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} />
              </div>
              <div className="field">
                <label>الرابط (slug)</label>
                <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
              </div>
              <div className="field">
                <label>درجة التحميص</label>
                <input
                  value={form.roastLevel}
                  placeholder="فاتح / متوسط / غامق"
                  onChange={(event) => setForm({ ...form, roastLevel: event.target.value })}
                />
              </div>
              <div className="field">
                <label>المصدر</label>
                <input
                  value={form.origin}
                  placeholder="إثيوبيا — يرقاتشيف"
                  onChange={(event) => setForm({ ...form, origin: event.target.value })}
                />
              </div>
              <div className="field">
                <label>الوزن (جم)</label>
                <input
                  type="number"
                  min="0"
                  value={form.weightGrams}
                  onChange={(event) => setForm({ ...form, weightGrams: event.target.value })}
                />
              </div>
              <div className="field">
                <label>التقييم</label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={form.rating}
                  onChange={(event) => setForm({ ...form, rating: event.target.value })}
                />
              </div>
              <div className="field">
                <label>عدد التقييمات</label>
                <input
                  type="number"
                  min="0"
                  value={form.reviewCount}
                  onChange={(event) => setForm({ ...form, reviewCount: event.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>الوصف</label>
              <textarea
                required
                rows={4}
                value={form.descriptionAr}
                onChange={(event) => setForm({ ...form, descriptionAr: event.target.value })}
              />
            </div>

            <div className="field">
              <label>صورة المنتج</label>
              <input
                value={form.imageUrl}
                onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
              />
              <div className="image-picker">
                {IMAGE_CHOICES.map((image) => (
                  <button
                    key={image}
                    type="button"
                    className={form.imageUrl === image ? 'image-choice active' : 'image-choice'}
                    onClick={() => setForm({ ...form, imageUrl: image })}
                  >
                    <img src={image} alt="" />
                  </button>
                ))}
              </div>
            </div>

            <div className="check-row">
              <label>
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })}
                />
                يظهر في «مختارات المحمصة»
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                />
                ظاهر في المتجر
              </label>
            </div>

            {error && <p className="error-note">{error}</p>}

            <footer>
              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? 'جارٍ الحفظ…' : 'حفظ'}
              </button>
              <button type="button" className="button button-ghost" onClick={() => setForm(null)}>
                إلغاء
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
