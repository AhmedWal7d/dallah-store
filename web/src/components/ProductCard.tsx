import { Link } from 'react-router-dom';
import { egp } from '../api';
import { useCart } from '../context/CartContext';
import type { Product } from '../types';
import { useState } from 'react';

export function Stars({ rating, reviews }: { rating: number; reviews?: number }) {
  return (
    <span className="stars" title={`${rating} من 5`}>
      <span aria-hidden>★★★★★</span>
      <span className="stars-fill" style={{ width: `${(rating / 5) * 100}%` }} aria-hidden>
        ★★★★★
      </span>
      {reviews !== undefined && <em>{reviews}</em>}
    </span>
  );
}

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const [busy, setBusy] = useState(false);
  const discount =
    product.compareAtCents && product.compareAtCents > product.priceCents
      ? Math.round(100 - (product.priceCents / product.compareAtCents) * 100)
      : 0;

  const onAdd = async () => {
    setBusy(true);
    try {
      await add(product, 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="product-card">
      <Link to={`/product/${product.slug}`} className="product-media">
        <img src={product.imageUrl} alt={product.nameAr} loading="lazy" />
        {discount > 0 && <span className="badge badge-sale">خصم {discount}٪</span>}
        {product.isFeatured && discount === 0 && <span className="badge">اختيار المحمصة</span>}
      </Link>
      <div className="product-body">
        {product.category && <span className="product-cat">{product.category.nameAr}</span>}
        <h3>
          <Link to={`/product/${product.slug}`}>{product.nameAr}</Link>
        </h3>
        <div className="product-meta">
          <Stars rating={product.rating} reviews={product.reviewCount} />
          {product.roastLevel && <span className="chip">{product.roastLevel}</span>}
        </div>
        <div className="product-foot">
          <div className="price">
            <strong>{egp(product.priceCents)}</strong>
            <span>ج.م</span>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <s>{egp(product.compareAtCents)}</s>
            )}
          </div>
          <button type="button" className="add-button" onClick={onAdd} disabled={busy || product.stock === 0}>
            {product.stock === 0 ? 'نفد' : busy ? '…' : 'أضف'}
          </button>
        </div>
      </div>
    </article>
  );
}
