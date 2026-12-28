import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import type { Cart, Product } from '../types';
import { useAuth } from './AuthContext';

const GUEST_KEY = 'dallah.cart';

type GuestLine = {
  productId: number;
  quantity: number;
  nameAr: string;
  priceCents: number;
  imageUrl: string;
  slug: string;
  stock: number;
};

export type DisplayLine = GuestLine & { lineTotalCents: number };

type CartValue = {
  lines: DisplayLine[];
  count: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingOverCents: number;
  add: (product: Product, quantity?: number) => Promise<void>;
  setQty: (productId: number, quantity: number) => Promise<void>;
  remove: (productId: number) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartValue | null>(null);

const readGuest = (): GuestLine[] => {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    return raw ? (JSON.parse(raw) as GuestLine[]) : [];
  } catch {
    return [];
  }
};

const writeGuest = (lines: GuestLine[]) => localStorage.setItem(GUEST_KEY, JSON.stringify(lines));

const FREE_SHIPPING = 60000;
const FLAT_SHIPPING = 4000;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [guestLines, setGuestLines] = useState<GuestLine[]>(readGuest);
  const [serverCart, setServerCart] = useState<Cart | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setServerCart(null);
      return;
    }
    const cart = await api<Cart>('/api/cart', { auth: true });
    setServerCart(cart);
  }, [user]);

  // On sign-in: push the guest cart to the server, then drop the local copy.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) {
        setServerCart(null);
        return;
      }
      const pending = readGuest();
      try {
        if (pending.length > 0) {
          const merged = await api<Cart>('/api/cart/merge', {
            method: 'POST',
            auth: true,
            body: { items: pending.map((line) => ({ productId: line.productId, quantity: line.quantity })) },
          });
          writeGuest([]);
          setGuestLines([]);
          if (!cancelled) setServerCart(merged);
          return;
        }
        const cart = await api<Cart>('/api/cart', { auth: true });
        if (!cancelled) setServerCart(cart);
      } catch {
        /* keep the local cart if the merge fails */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const add = useCallback(
    async (product: Product, quantity = 1) => {
      if (user) {
        const cart = await api<Cart>('/api/cart/items', {
          method: 'POST',
          auth: true,
          body: { productId: product.id, quantity },
        });
        setServerCart(cart);
        return;
      }
      setGuestLines((current) => {
        const existing = current.find((line) => line.productId === product.id);
        const next = existing
          ? current.map((line) =>
              line.productId === product.id
                ? { ...line, quantity: Math.min(99, line.quantity + quantity) }
                : line,
            )
          : [
              ...current,
              {
                productId: product.id,
                quantity,
                nameAr: product.nameAr,
                priceCents: product.priceCents,
                imageUrl: product.imageUrl,
                slug: product.slug,
                stock: product.stock,
              },
            ];
        writeGuest(next);
        return next;
      });
    },
    [user],
  );

  const setQty = useCallback(
    async (productId: number, quantity: number) => {
      if (user) {
        const cart = await api<Cart>(`/api/cart/items/${productId}`, {
          method: 'PATCH',
          auth: true,
          body: { quantity },
        });
        setServerCart(cart);
        return;
      }
      setGuestLines((current) => {
        const next = current
          .map((line) => (line.productId === productId ? { ...line, quantity } : line))
          .filter((line) => line.quantity > 0);
        writeGuest(next);
        return next;
      });
    },
    [user],
  );

  const remove = useCallback(
    async (productId: number) => {
      if (user) {
        const cart = await api<Cart>(`/api/cart/items/${productId}`, { method: 'DELETE', auth: true });
        setServerCart(cart);
        return;
      }
      setGuestLines((current) => {
        const next = current.filter((line) => line.productId !== productId);
        writeGuest(next);
        return next;
      });
    },
    [user],
  );

  const clear = useCallback(async () => {
    if (user) {
      const cart = await api<Cart>('/api/cart', { method: 'DELETE', auth: true });
      setServerCart(cart);
      return;
    }
    writeGuest([]);
    setGuestLines([]);
  }, [user]);

  const lines: DisplayLine[] = useMemo(() => {
    if (user && serverCart) {
      return serverCart.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        nameAr: item.nameAr,
        priceCents: item.priceCents,
        imageUrl: item.imageUrl,
        slug: item.slug,
        stock: item.stock,
        lineTotalCents: item.lineTotalCents,
      }));
    }
    return guestLines.map((line) => ({ ...line, lineTotalCents: line.priceCents * line.quantity }));
  }, [user, serverCart, guestLines]);

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const shippingCents = user && serverCart
    ? serverCart.shippingCents
    : subtotalCents === 0 || subtotalCents >= FREE_SHIPPING
      ? 0
      : FLAT_SHIPPING;

  const value: CartValue = {
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingOverCents: user && serverCart ? serverCart.freeShippingOverCents : FREE_SHIPPING,
    add,
    setQty,
    remove,
    clear,
    refresh,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
