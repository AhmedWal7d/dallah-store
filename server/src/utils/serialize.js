export const toProduct = (row) => ({
  id: Number(row.id),
  sku: row.sku,
  slug: row.slug,
  nameAr: row.name_ar,
  descriptionAr: row.description_ar,
  priceCents: row.price_cents,
  compareAtCents: row.compare_at_cents,
  currency: row.currency,
  imageUrl: row.image_url,
  rating: Number(row.rating),
  reviewCount: row.review_count,
  roastLevel: row.roast_level,
  origin: row.origin,
  weightGrams: row.weight_grams,
  stock: row.stock,
  isFeatured: row.is_featured,
  isActive: row.is_active,
  category: row.category_slug
    ? { id: Number(row.category_id), slug: row.category_slug, nameAr: row.category_name }
    : null,
});

export const toUser = (row) => ({
  id: Number(row.id),
  email: row.email,
  fullName: row.full_name,
  phone: row.phone,
  role: row.role,
  createdAt: row.created_at,
});

export const toOrder = (row, items = []) => ({
  id: Number(row.id),
  reference: row.reference,
  status: row.status,
  subtotalCents: row.subtotal_cents,
  shippingCents: row.shipping_cents,
  totalCents: row.total_cents,
  currency: row.currency,
  customerName: row.customer_name,
  customerPhone: row.customer_phone,
  addressLine: row.address_line,
  city: row.city,
  notes: row.notes,
  paymentProvider: row.payment_provider,
  paidAt: row.paid_at,
  createdAt: row.created_at,
  items: items.map((item) => ({
    productId: item.product_id ? Number(item.product_id) : null,
    nameAr: item.name_ar,
    unitPriceCents: item.unit_price_cents,
    quantity: item.quantity,
  })),
});

export const PRODUCT_SELECT = `
  SELECT p.*, c.slug AS category_slug, c.name_ar AS category_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;
