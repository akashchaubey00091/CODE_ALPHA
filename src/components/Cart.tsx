import React, { useState } from 'react';
import { Trash2, ShoppingBag, MapPin, CreditCard, ChevronRight, CheckCircle2, ShoppingCart, RefreshCw, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { OrderItem, User } from '../types';

interface CartProps {
  cartItems: OrderItem[];
  currentUser: User | null;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: (shippingAddress: string, paymentMethod: string) => Promise<any>;
  onClearCart: () => void;
  setView: (view: 'store' | 'cart' | 'dashboard' | 'orders') => void;
  onOpenAuth: () => void;
}

export default function Cart({
  cartItems,
  currentUser,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onClearCart,
  setView,
  onOpenAuth
}: CartProps) {
  const [address, setAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Credit Card');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [completedOrder, setCompletedOrder] = useState<any | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Math conversions
  const itemsPrice = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingPrice = itemsPrice === 0 || itemsPrice > 150 ? 0 : 9.99;
  const taxPrice = Number((itemsPrice * 0.08).toFixed(2));
  const totalPrice = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    if (!address.trim()) {
      setCheckoutError('Please provide a valid shipping address.');
      return;
    }

    try {
      setIsSubmitting(true);
      setCheckoutError(null);
      const newOrder = await onCheckout(address, paymentMethod);
      setCompletedOrder(newOrder);
      onClearCart();
    } catch (err: any) {
      setCheckoutError(err.message || 'An error occurred during order processing.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Success confirmation screen
  if (completedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center" id="checkout-success-screen">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl sm:p-12"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h2 className="mt-6 text-2xl font-black text-slate-950" id="success-heading">Order Placed Successfully!</h2>
          <p className="mt-2 text-xs text-slate-500">
            Thank you for shopping with us. Your invoice has been processed and sent to your email.
          </p>

          <div className="mt-8 rounded-2xl bg-slate-50 p-4 text-left border border-slate-100 space-y-3" id="success-receipt">
            <div className="flex justify-between border-b border-slate-200 pb-2 text-xs">
              <span className="font-bold text-slate-500">Order ID:</span>
              <span className="font-mono font-bold text-slate-900" id="success-order-id">#{completedOrder.id}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="font-bold text-slate-500">Payment Method:</span>
              <span className="font-semibold text-slate-900">{completedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="font-bold text-slate-500">Shipping To:</span>
              <span className="font-semibold text-slate-900 max-w-[200px] text-right truncate" title={completedOrder.shippingAddress}>
                {completedOrder.shippingAddress}
              </span>
            </div>
            <div className="flex justify-between text-xs border-t border-slate-200 pt-2 font-bold">
              <span className="text-slate-900">Total Charged:</span>
              <span className="text-slate-950" id="success-total-price">${completedOrder.totalPrice.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button
              onClick={() => setView('store')}
              className="flex w-full items-center justify-center space-x-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer"
              id="btn-success-continue-shopping"
            >
              <span>Continue Shopping</span>
            </button>
            <button
              onClick={() => {
                setView('dashboard');
                // Auto switch tabs inside dashboard can be done
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline cursor-pointer"
              id="btn-success-view-orders"
            >
              View Order in Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // 2. Empty cart layout
  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 text-center" id="cart-empty-screen">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-sm font-bold text-slate-900">Your shopping cart is empty</h3>
        <p className="mt-2 text-xs text-slate-500 max-w-sm mx-auto">
          Explore our selections of premium footwear, watches, acoustics, and athletic gear to add items.
        </p>
        <div className="mt-6">
          <button
            onClick={() => setView('store')}
            className="inline-flex items-center space-x-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/15 hover:bg-blue-700 transition-all cursor-pointer"
            id="btn-empty-shop-now"
          >
            <span>Browse Products</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" id="cart-screen-container">
      <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl mb-8 flex items-center space-x-2">
        <ShoppingCart className="h-5 w-5 text-slate-700" />
        <span>Your Shopping Cart</span>
      </h1>

      <div className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-12" id="cart-grid-main">
        {/* Left Panel: Items List */}
        <div className="lg:col-span-7 space-y-4" id="cart-items-panel">
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center space-x-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-xs transition-shadow"
              id={`cart-item-${item.id}`}
            >
              <img
                src={item.image}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-lg object-cover bg-slate-50 border border-slate-100"
                id={`cart-item-img-${item.id}`}
              />
              
              <div className="flex-1 min-w-0">
                <h3 className="text-xs font-bold text-slate-900 truncate" id={`cart-item-name-${item.id}`}>
                  {item.name}
                </h3>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">
                  Price: ${item.price.toFixed(2)}
                </span>
                
                {/* Remove button */}
                <button
                  onClick={() => onRemoveItem(item.id)}
                  className="mt-2 text-[10px] font-bold text-red-500 hover:text-red-700 inline-flex items-center space-x-1 cursor-pointer"
                  id={`btn-cart-remove-${item.id}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>

              {/* Quantity Controls */}
              <div className="flex flex-col items-end space-y-1">
                <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                  <button
                    onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
                    className="flex h-6 w-6 items-center justify-center rounded bg-white text-xs font-bold text-slate-600 shadow-2xs hover:bg-slate-100 cursor-pointer"
                    id={`btn-cart-minus-${item.id}`}
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-xs font-bold text-slate-900" id={`text-cart-qty-${item.id}`}>
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded bg-white text-xs font-bold text-slate-600 shadow-2xs hover:bg-slate-100 cursor-pointer"
                    id={`btn-cart-plus-${item.id}`}
                  >
                    +
                  </button>
                </div>
                <span className="text-xs font-extrabold text-slate-950" id={`text-cart-item-total-${item.id}`}>
                  ${(item.price * item.quantity).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Panel: Order calculations & checkout form */}
        <div className="lg:col-span-5" id="cart-summary-panel">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 uppercase tracking-wide">
              Order Summary
            </h2>

            {/* Calculations */}
            <div className="mt-4 space-y-3.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal ({cartItems.reduce((sum, i) => sum + i.quantity, 0)} items)</span>
                <span className="font-bold text-slate-950" id="text-subtotal">${itemsPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Cost</span>
                <span className="font-bold text-slate-950" id="text-shipping">
                  {shippingPrice === 0 ? (
                    <span className="text-emerald-600">FREE</span>
                  ) : (
                    `$${shippingPrice.toFixed(2)}`
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Taxes (8%)</span>
                <span className="font-bold text-slate-950" id="text-tax">${taxPrice.toFixed(2)}</span>
              </div>
              
              {/* Shipping incentive banner */}
              {itemsPrice < 150 && (
                <div className="bg-slate-50 border border-slate-150 rounded-xl p-2.5 text-[10px] text-slate-500">
                  💡 Add <strong className="text-slate-900">${(150 - itemsPrice).toFixed(2)}</strong> more to unlock <strong>FREE SHIPPING</strong>.
                </div>
              )}

              <div className="flex justify-between border-t border-slate-150 pt-4 text-sm font-extrabold text-slate-950">
                <span>Total Amount</span>
                <span className="text-base" id="text-total">${totalPrice.toFixed(2)}</span>
              </div>
            </div>

            {/* Checkout Form */}
            <form onSubmit={handlePlaceOrder} className="mt-6 border-t border-slate-100 pt-6 space-y-4" id="form-checkout">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-1.5">
                <MapPin className="h-4 w-4 text-slate-500" />
                <span>Shipping Details</span>
              </h3>

              {checkoutError && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800" id="checkout-error-msg">
                  {checkoutError}
                </div>
              )}

              {currentUser ? (
                <>
                  <div>
                    <label htmlFor="shipping-address" className="sr-only">Shipping Address</label>
                    <textarea
                      id="shipping-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street Address, City, State, ZIP Code"
                      rows={2}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                      required
                    ></textarea>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                      <CreditCard className="h-4 w-4 text-slate-500" />
                      <span>Payment Method</span>
                    </span>
                    <div className="grid grid-cols-2 gap-2" id="payment-options">
                      {['Credit Card', 'PayPal'].map((method) => (
                        <label
                          key={method}
                          className={`flex items-center justify-center space-x-2 rounded-xl border py-2.5 px-3 text-xs font-semibold cursor-pointer transition-all duration-200 ${
                            paymentMethod === method
                              ? 'border-blue-600 bg-blue-50/55 text-blue-600'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                          id={`pay-method-label-${method.toLowerCase().replace(' ', '-')}`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={method}
                            checked={paymentMethod === method}
                            onChange={() => setPaymentMethod(method)}
                            className="sr-only"
                          />
                          <span>{method}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center space-x-1.5 rounded-xl bg-blue-600 py-3.5 text-xs font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer disabled:opacity-50"
                    id="btn-place-order"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Authorizing Payment...</span>
                      </>
                    ) : (
                      <>
                        <span>Place Order — ${totalPrice.toFixed(2)}</span>
                        <ChevronRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 text-xs font-semibold text-blue-800" id="checkout-auth-warning">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                    <div>
                      <span>Authentication Required</span>
                      <p className="mt-1 text-[11px] text-blue-700/80 font-normal">
                        You must be signed in to complete checkout, track orders, and process invoices.
                      </p>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="mt-3.5 inline-flex items-center rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 cursor-pointer transition-all"
                        id="btn-checkout-login-trigger"
                      >
                        Sign In or Sign Up
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
