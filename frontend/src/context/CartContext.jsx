import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { cartService } from '../services/cartService';

const GUEST_CART_KEY = 'softoria_guest_cart_ids';
const GUEST_COUPON_KEY = 'softoria_guest_coupon';

const emptySummary = {
  items: [],
  currency: 'INR',
  subtotal: 0,
  discount: 0,
  finalAmount: 0,
  appliedCoupon: null,
  couponError: null,
};

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(emptySummary);
  const [loading, setLoading] = useState(false);

  const loadGuestCart = useCallback(async () => {
    let ids = [];
    try {
      ids = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    } catch {
      ids = [];
    }
    const coupon = localStorage.getItem(GUEST_COUPON_KEY) || null;
    if (!Array.isArray(ids) || ids.length === 0) {
      setCart(emptySummary);
      return;
    }
    setLoading(true);
    try {
      const res = await cartService.validateStateless(ids, coupon);
      setCart(res.data || emptySummary);
    } catch {
      setCart(emptySummary);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) {
      await loadGuestCart();
      return;
    }
    setLoading(true);
    try {
      // Merge any guest items into authenticated cart once
      let guestIds = [];
      try {
        guestIds = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
      } catch {
        guestIds = [];
      }
      if (Array.isArray(guestIds) && guestIds.length > 0) {
        for (const id of guestIds) {
          try {
            await cartService.addItem(id);
          } catch {
            // Ignore duplicates or unavailable courses
          }
        }
        localStorage.removeItem(GUEST_CART_KEY);
        localStorage.removeItem(GUEST_COUPON_KEY);
      }

      const res = await cartService.getCart();
      setCart(res.data || emptySummary);
    } catch {
      setCart(emptySummary);
    } finally {
      setLoading(false);
    }
  }, [user, loadGuestCart]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (courseId) => {
    if (!user) {
      let ids = [];
      try {
        ids = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
      } catch {
        ids = [];
      }
      if (ids.includes(courseId)) {
        throw new Error('This course is already in your cart.');
      }
      const next = [...ids, courseId];
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      await loadGuestCart();
      return;
    }
    const res = await cartService.addItem(courseId);
    setCart(res.data || emptySummary);
  };

  const removeFromCart = async (courseId) => {
    if (!user) {
      let ids = [];
      try {
        ids = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
      } catch {
        ids = [];
      }
      const next = ids.filter((id) => String(id) !== String(courseId));
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      if (next.length === 0) localStorage.removeItem(GUEST_COUPON_KEY);
      await loadGuestCart();
      return;
    }
    const res = await cartService.removeItem(courseId);
    setCart(res.data || emptySummary);
  };

  const applyCoupon = async (code) => {
    if (!user) {
      localStorage.setItem(GUEST_COUPON_KEY, code);
      let ids = [];
      try {
        ids = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
      } catch {
        ids = [];
      }
      const res = await cartService.validateStateless(ids, code);
      if (res.data?.couponError) {
        localStorage.removeItem(GUEST_COUPON_KEY);
        throw new Error(res.data.couponError);
      }
      setCart(res.data || emptySummary);
      return;
    }
    const res = await cartService.applyCoupon(code);
    setCart(res.data || emptySummary);
  };

  const removeCoupon = async () => {
    if (!user) {
      localStorage.removeItem(GUEST_COUPON_KEY);
      await loadGuestCart();
      return;
    }
    const res = await cartService.removeCoupon();
    setCart(res.data || emptySummary);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        itemCount: cart.items?.length || 0,
        addToCart,
        removeFromCart,
        applyCoupon,
        removeCoupon,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
