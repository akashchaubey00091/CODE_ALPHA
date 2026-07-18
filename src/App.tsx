import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Storefront from './components/Storefront';
import ProductDetail from './components/ProductDetail';
import Cart from './components/Cart';
import AuthModal from './components/AuthModal';
import Dashboard from './components/Dashboard';
import { User, Product, OrderItem } from './types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [cartItems, setCartItems] = useState<OrderItem[]>(() => {
    try {
      const saved = localStorage.getItem('cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentView, setView] = useState<'store' | 'cart' | 'dashboard' | 'orders'>('store');
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [globalNotification, setGlobalNotification] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);

  // Sync cart to local storage
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Fetch session & products on mount
  useEffect(() => {
    const initApp = async () => {
      setIsLoading(true);
      
      // 1. Fetch Session
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const userData = await res.json();
            setCurrentUser(userData);
          } else {
            // Token expired or invalid
            localStorage.removeItem('token');
          }
        } catch (err) {
          console.error("Session fetch error:", err);
        }
      }

      // 2. Fetch Catalog Products
      await fetchProducts();
      setIsLoading(false);
    };

    initApp();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        
        // Keep selected product reference updated in real-time if open
        if (selectedProduct) {
          const updated = data.find((p: Product) => p.id === selectedProduct.id);
          if (updated) setSelectedProduct(updated);
        }
      }
    } catch (err) {
      console.error('Error loading products:', err);
    }
  };

  const triggerNotification = (type: 'success' | 'error' | 'info', text: string) => {
    setGlobalNotification({ type, text });
    setTimeout(() => setGlobalNotification(null), 4000);
  };

  // ----------------------------------------------------
  // CART ACTIONS
  // ----------------------------------------------------
  const handleAddToCart = (product: Product, quantity = 1) => {
    if (product.countInStock === 0) {
      triggerNotification('error', `Sorry, '${product.name}' is currently out of stock.`);
      return;
    }

    setCartItems(prev => {
      const existingIdx = prev.findIndex(item => item.id === product.id);
      if (existingIdx > -1) {
        const nextQty = prev[existingIdx].quantity + quantity;
        if (nextQty > product.countInStock) {
          triggerNotification('info', `Maximum available stock reached for ${product.name} (${product.countInStock} items).`);
          const updated = [...prev];
          updated[existingIdx].quantity = product.countInStock;
          return updated;
        }
        
        triggerNotification('success', `Updated quantity for '${product.name}' in your cart!`);
        const updated = [...prev];
        updated[existingIdx].quantity = nextQty;
        return updated;
      } else {
        triggerNotification('success', `Added '${product.name}' to your cart.`);
        return [...prev, {
          id: product.id,
          name: product.name,
          quantity,
          price: product.price,
          image: product.image
        }];
      }
    });
  };

  const handleUpdateQty = (productId: string, quantity: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (quantity > product.countInStock) {
      triggerNotification('info', `Only ${product.countInStock} units remaining for this product.`);
      quantity = product.countInStock;
    }

    setCartItems(prev =>
      prev.map(item => (item.id === productId ? { ...item, quantity } : item))
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems(prev => prev.filter(item => item.id !== productId));
    triggerNotification('info', 'Item removed from shopping cart.');
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  // ----------------------------------------------------
  // CHECKOUT & REVIEW ACTIONS
  // ----------------------------------------------------
  const handleCheckout = async (shippingAddress: string, paymentMethod: string) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      throw new Error('Please sign in to place orders.');
    }

    const token = localStorage.getItem('token') || `token_${currentUser.id}`;
    
    // Subtotals math
    const itemsPrice = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shippingPrice = itemsPrice > 150 ? 0 : 9.99;
    const taxPrice = Number((itemsPrice * 0.08).toFixed(2));
    const totalPrice = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));

    const payload = {
      orderItems: cartItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice
    };

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Checkout failed.');
    }

    // Refresh products catalog state so stock count updates reactively on client
    await fetchProducts();
    triggerNotification('success', 'Order processed successfully!');
    return data;
  };

  const handleSubmitReview = async (productId: string, name: string, rating: number, comment: string) => {
    setIsSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, rating, comment })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit review');
      }

      // Refresh product list and update selection
      await fetchProducts();
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // ----------------------------------------------------
  // AUTH SESSIONS
  // ----------------------------------------------------
  const handleLoginSuccess = (userData: any) => {
    setCurrentUser(userData);
    localStorage.setItem('token', userData.token);
    triggerNotification('success', `Welcome, ${userData.username}!`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('token');
    triggerNotification('info', 'Logged out successfully. Secure session terminated.');
    setView('store');
  };

  // ----------------------------------------------------
  // DEMO ROLE SWAP ASSIST
  // ----------------------------------------------------
  const handleToggleRole = async () => {
    setIsLoading(true);
    try {
      const nextRole = currentUser?.role === 'admin' ? 'user' : 'admin';
      const mockEmail = nextRole === 'admin' ? 'admin@store.com' : 'demo@user.com';
      const mockPassword = nextRole === 'admin' ? 'admin123' : 'demo123';

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mockEmail, password: mockPassword })
      });

      const data = await res.json();
      if (res.ok) {
        handleLoginSuccess(data);
        if (nextRole === 'admin') {
          setView('dashboard');
        } else {
          setView('store');
        }
      } else {
        triggerNotification('error', 'Mock user role swap failed.');
      }
    } catch (err) {
      console.error(err);
      triggerNotification('error', 'Connection timed out.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans" id="app-root-layout">
      {/* Universal Sticky Header Navigation */}
      <Navbar
        currentUser={currentUser}
        cartCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
        currentView={currentView}
        setView={(v) => {
          setView(v);
          setSelectedProduct(null); // Clear selection on tab navigation
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        toggleRole={handleToggleRole}
      />

      {/* Global Notifications Toast Panel */}
      {globalNotification && (
        <div 
          className={`fixed bottom-5 right-5 z-50 flex items-center rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xl transition-all animate-bounce ${
            globalNotification.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
            globalNotification.type === 'error' ? 'bg-red-50 text-red-800 border-red-200' :
            'bg-slate-900 text-white border-slate-950'
          }`}
          id="global-toast-notification"
        >
          <span>{globalNotification.text}</span>
        </div>
      )}

      {/* Main Core View Area */}
      <main className="flex-grow" id="app-main-content">
        {isLoading && products.length === 0 ? (
          <div className="flex h-[80vh] items-center justify-center" id="global-page-loader">
            <div className="flex flex-col items-center space-y-4">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900"></div>
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">Synchronizing Nexus Stores...</span>
            </div>
          </div>
        ) : selectedProduct ? (
          <ProductDetail
            product={selectedProduct}
            onBack={() => setSelectedProduct(null)}
            onAddToCart={handleAddToCart}
            onSubmitReview={handleSubmitReview}
            isSubmittingReview={isSubmittingReview}
          />
        ) : (
          <>
            {currentView === 'store' && (
              <Storefront
                products={products}
                isLoading={isLoading}
                onSelectProduct={setSelectedProduct}
                onAddToCart={handleAddToCart}
                onRefresh={fetchProducts}
              />
            )}
            
            {currentView === 'cart' && (
              <Cart
                cartItems={cartItems}
                currentUser={currentUser}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onCheckout={handleCheckout}
                onClearCart={handleClearCart}
                setView={setView}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {currentView === 'dashboard' && (
              <Dashboard
                currentUser={currentUser}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Simplified humble visual credit line */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-[10px] font-medium text-slate-400" id="app-footer">
        <div>&copy; {new Date().getFullYear()} Nexus Storefront & Merchant Operations Center. All Rights Reserved.</div>
      </footer>

      {/* Global Authentication Dialog Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
