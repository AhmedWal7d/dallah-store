export type Category = {
  id: number;
  slug: string;
  nameAr: string;
  descriptionAr?: string | null;
  imageUrl?: string | null;
  productCount: number;
};

export type Product = {
  id: number;
  sku: string;
  slug: string;
  nameAr: string;
  descriptionAr: string;
  priceCents: number;
  compareAtCents: number | null;
  currency: string;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  roastLevel: string | null;
  origin: string | null;
  weightGrams: number | null;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  category: { id: number; slug: string; nameAr: string } | null;
};

export type ProductList = {
  items: Product[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type Facets = {
  priceRange: { minCents: number; maxCents: number };
  categories: { slug: string; nameAr: string; productCount: number }[];
  roasts: { value: string; productCount: number }[];
};

export type User = {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: 'customer' | 'admin';
};

export type CartItem = {
  productId: number;
  slug: string;
  nameAr: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
  stock: number;
  isActive: boolean;
  lineTotalCents: number;
};

export type Cart = {
  items: CartItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingOverCents: number;
};

export type OrderItem = {
  productId: number | null;
  nameAr: string;
  unitPriceCents: number;
  quantity: number;
};

export type Order = {
  id: number;
  reference: string;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  notes: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItem[];
};
