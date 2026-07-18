import React, { useState, useEffect } from 'react';
import {
  DollarSign, ShoppingBag, Users, Boxes, Activity, UserPlus, Plus, Edit2, Trash2, 
  RefreshCw, Check, Truck, FileText, AlertTriangle, ShieldAlert, Sparkles, CheckCircle2,
  Trash, Save, X, PlusCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, Cell, PieChart, Pie, AreaChart, Area
} from 'recharts';
import { User, Product, Order, AnalyticsSummary } from '../types';

interface DashboardProps {
  currentUser: User | null;
  onOpenAuth: () => void;
}

export default function Dashboard({ currentUser, onOpenAuth }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'products' | 'orders'>('analytics');
  
  // States for DB data
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [autoSimulation, setAutoSimulation] = useState<boolean>(false);

  // States for CRUD actions
  // 1. Create/Edit Product
  const [isEditingProduct, setIsEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState<boolean>(false);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    image: '',
    category: 'Electronics',
    countInStock: ''
  });

  // 2. Create User Form
  const [showUserForm, setShowUserForm] = useState<boolean>(false);
  const [userForm, setUserForm] = useState({
    username: '',
    email: '',
    password: '',
    role: 'user'
  });

  // Notifications
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const fetchDashboardData = async () => {
    if (!currentUser || currentUser.role !== 'admin') {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const token = localStorage.getItem('token') || `token_${currentUser.id}`;
      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch analytics, users, products, orders in parallel
      const [analyticsRes, usersRes, productsRes, ordersRes] = await Promise.all([
        fetch('/api/analytics', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/products'),
        fetch('/api/orders', { headers })
      ]);

      if (!analyticsRes.ok || !usersRes.ok || !productsRes.ok || !ordersRes.ok) {
        throw new Error('Failed to load merchant records.');
      }

      const analyticsData = await analyticsRes.json();
      const usersData = await usersRes.json();
      const productsData = await productsRes.json();
      const ordersData = await ordersRes.json();

      setAnalytics(analyticsData);
      setUsersList(usersData);
      setProductsList(productsData);
      setOrdersList(ordersRes.ok ? ordersData : []);
    } catch (err: any) {
      triggerAlert('error', err.message || 'Connection error.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [currentUser]);

  // Automated Real-time Simulation effect
  useEffect(() => {
    let timer: any = null;
    if (autoSimulation && currentUser?.role === 'admin') {
      timer = setInterval(() => {
        handleTriggerSimulation(true);
      }, 12000); // Trigger a random sale every 12 seconds
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [autoSimulation, currentUser]);

  const triggerAlert = (type: 'success' | 'error', text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  // ----------------------------------------------------
  // REAL-TIME SIMULATOR TRIGGER
  // ----------------------------------------------------
  const handleTriggerSimulation = async (isBackground = false) => {
    if (!isBackground) setIsSimulating(true);
    try {
      const res = await fetch('/api/analytics/simulate-sale', {
        method: 'POST'
      });
      if (!res.ok) throw new Error('Simulation failed.');
      
      const newOrder = await res.json();
      
      // Instantly refresh analytics
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const headers = { 'Authorization': `Bearer ${token}` };
      const analyticsRes = await fetch('/api/analytics', { headers });
      const ordersRes = await fetch('/api/orders', { headers });
      const productsRes = await fetch('/api/products');

      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (ordersRes.ok) setOrdersList(await ordersRes.json());
      if (productsRes.ok) setProductsList(await productsRes.json());

      if (!isBackground) {
        triggerAlert('success', `Real-time Sale Simulated! ${newOrder.username} purchased ${newOrder.orderItems[0].name}.`);
      }
    } catch (err: any) {
      if (!isBackground) triggerAlert('error', err.message);
    } finally {
      if (!isBackground) setIsSimulating(false);
    }
  };

  // ----------------------------------------------------
  // USER CRUD OPERATIONS
  // ----------------------------------------------------
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create user');
      
      triggerAlert('success', `User '${data.username}' successfully created!`);
      setShowUserForm(false);
      setUserForm({ username: '', email: '', password: '', role: 'user' });
      fetchDashboardData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleToggleUserRole = async (userId: string, currentRole: 'user' | 'admin') => {
    // Avoid self demotion
    if (userId === currentUser?.id) {
      triggerAlert('error', 'You cannot change your own permission role.');
      return;
    }

    try {
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const nextRole = currentRole === 'admin' ? 'user' : 'admin';
      const res = await fetch(`/api/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: nextRole })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to update role');
      }
      
      triggerAlert('success', 'User authorization level updated!');
      fetchDashboardData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser?.id) {
      triggerAlert('error', 'You cannot delete your own admin account.');
      return;
    }

    if (!confirm('Are you absolutely sure you want to delete this user? This cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete user');

      triggerAlert('success', 'User successfully removed from server databases.');
      fetchDashboardData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  // ----------------------------------------------------
  // PRODUCT CRUD OPERATIONS
  // ----------------------------------------------------
  const handleOpenEditProduct = (prod: Product) => {
    setIsEditingProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price.toString(),
      image: prod.image,
      category: prod.category,
      countInStock: prod.countInStock.toString()
    });
    setShowProductForm(true);
  };

  const handleOpenAddProduct = () => {
    setIsEditingProduct(null);
    setProductForm({
      name: '',
      description: '',
      price: '',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
      category: 'Electronics',
      countInStock: '10'
    });
    setShowProductForm(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      image: productForm.image,
      category: productForm.category,
      countInStock: parseInt(productForm.countInStock)
    };

    if (isNaN(payload.price) || payload.price < 0) {
      triggerAlert('error', 'Please specify a valid product price.');
      return;
    }
    if (isNaN(payload.countInStock) || payload.countInStock < 0) {
      triggerAlert('error', 'Please specify a valid product inventory count.');
      return;
    }

    try {
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const endpoint = isEditingProduct ? `/api/products/${isEditingProduct.id}` : '/api/products';
      const method = isEditingProduct ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Operation failed.');

      triggerAlert('success', isEditingProduct ? 'Product details updated!' : 'New product cataloged successfully!');
      setShowProductForm(false);
      fetchDashboardData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleDeleteProduct = async (prodId: string) => {
    if (!confirm('Are you sure you want to remove this product from catalog? This will void past stock relations.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const res = await fetch(`/api/products/${prodId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete');

      triggerAlert('success', 'Product has been permanently removed.');
      fetchDashboardData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  // ----------------------------------------------------
  // ORDER FULFILLMENT STATUS UPDATE
  // ----------------------------------------------------
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: string) => {
    try {
      const token = localStorage.getItem('token') || `token_${currentUser?.id}`;
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Fulfillment update failed.');
      }

      triggerAlert('success', `Order #${orderId} marked as ${nextStatus}!`);
      fetchDashboardData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  // ----------------------------------------------------
  // VISUAL SCREENS
  // ----------------------------------------------------

  // Restrict screen for Non-Admins
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center" id="dashboard-restricted-screen">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-6 text-xl font-extrabold text-slate-950">Restricted Admin Access</h2>
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">
            The merchant dashboard incorporates powerful CRUD controls, inventory catalogs, and real-time sales charts restricted to managers.
          </p>
          <div className="mt-8 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-left">
            <p className="text-xs text-amber-900 font-bold">💡 Ready to explore the Admin interface?</p>
            <p className="text-[11px] text-amber-700 mt-1">
              Click the <strong>"(Switch)"</strong> helper in the header to change your role to <strong>ADMIN</strong> instantly! Alternatively, log out and sign in using the Merchant Admin credentials.
            </p>
          </div>
          <div className="mt-6">
            {!currentUser ? (
              <button
                onClick={onOpenAuth}
                className="w-full rounded-xl bg-slate-950 py-3 text-xs font-bold text-white shadow-md hover:bg-slate-800 cursor-pointer"
                id="btn-restricted-signin"
              >
                Sign In with Merchant Credentials
              </button>
            ) : (
              <span className="text-xs text-slate-400 font-semibold uppercase">Currently signed in as user '{currentUser.username}'</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" id="dashboard-manager-panel">
      {/* Upper header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-150 pb-6 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 flex items-center space-x-1">
            <Sparkles className="h-3 w-3 text-blue-500 animate-pulse" />
            <span>Operational Panel</span>
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
            Merchant Control Center
          </h1>
        </div>

        {/* Action Button Strip */}
        <div className="flex flex-wrap items-center gap-2" id="dashboard-action-strip">
          {alertMsg && (
            <div 
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                alertMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
              }`}
              id="alert-strip-msg"
            >
              {alertMsg.text}
            </div>
          )}

          {/* Simulate Sale */}
          <button
            onClick={() => handleTriggerSimulation(false)}
            disabled={isSimulating}
            className="flex items-center space-x-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white px-3.5 py-2 text-xs font-bold shadow-md shadow-amber-500/10 transition-all cursor-pointer"
            id="btn-simulate-sale"
            title="Simulate a live e-commerce transaction"
          >
            <Activity className={`h-4 w-4 ${isSimulating ? 'animate-bounce' : ''}`} />
            <span>Simulate Sale</span>
          </button>

          {/* Toggle Automatic Flow */}
          <button
            onClick={() => setAutoSimulation(!autoSimulation)}
            className={`flex items-center space-x-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all cursor-pointer ${
              autoSimulation 
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/10 animate-pulse' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
            id="btn-toggle-auto-sim"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${autoSimulation ? 'animate-spin' : ''}`} />
            <span>Auto Stream: {autoSimulation ? 'ON' : 'OFF'}</span>
          </button>

          {/* Manual Refresh */}
          <button
            onClick={fetchDashboardData}
            disabled={isLoading}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors cursor-pointer"
            id="btn-refresh-dashboard"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tabs list selector */}
      <div className="flex border-b border-slate-200 space-x-4 mb-8" id="dashboard-tab-selector">
        {[
          { id: 'analytics', label: 'Analytics & Trends', icon: Activity },
          { id: 'users', label: 'User Management', icon: Users },
          { id: 'products', label: 'Product Inventory', icon: Boxes },
          { id: 'orders', label: 'Fulfillment Orders', icon: ShoppingBag }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setShowProductForm(false);
                setShowUserForm(false);
              }}
              className={`flex items-center space-x-1.5 border-b-2 py-4 px-1 text-xs font-bold tracking-tight transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-400 hover:border-slate-300 hover:text-slate-600'
              }`}
              id={`tab-select-${tab.id}`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {isLoading && !analytics ? (
        <div className="flex h-96 items-center justify-center" id="dashboard-main-loader">
          <div className="flex flex-col items-center space-y-4">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"></div>
            <span className="text-xs font-semibold text-slate-500">Retrieving secure merchant records...</span>
          </div>
        </div>
      ) : (
        <div id="dashboard-tab-content">
          {/* ======================================================== */}
          {/* 1. TAB: ANALYTICS & DATA VISUALIZATIONS */}
          {/* ======================================================== */}
          {activeTab === 'analytics' && analytics && (
            <div className="space-y-8 animate-fade-in" id="analytics-tab-panel">
              {/* Core metrics counters */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" id="metrics-grid">
                {/* Revenue Card */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase">Gross Revenue</p>
                      <h4 className="mt-2 text-2xl font-black text-slate-950" id="stat-revenue">
                        ${analytics.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </h4>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <DollarSign className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-[10px] font-bold text-emerald-600">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    <span>Calculated from paid receipts</span>
                  </div>
                </div>

                {/* Orders Card */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase">Total Orders</p>
                      <h4 className="mt-2 text-2xl font-black text-slate-950" id="stat-orders">
                        {analytics.totalOrders}
                      </h4>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-[10px] font-bold text-slate-500">
                    <Activity className="h-3 w-3 mr-1" />
                    <span>Includes pending and shipped</span>
                  </div>
                </div>

                {/* Products Card */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase">Catalog Items</p>
                      <h4 className="mt-2 text-2xl font-black text-slate-950" id="stat-products">
                        {analytics.totalProducts}
                      </h4>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Boxes className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-[10px] font-bold text-slate-500">
                    <span>Grouped across 4 categories</span>
                  </div>
                </div>

                {/* Users Card */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase">Registered Customers</p>
                      <h4 className="mt-2 text-2xl font-black text-slate-950" id="stat-customers">
                        {analytics.totalUsers}
                      </h4>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Users className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-[10px] font-bold text-emerald-600">
                    <span>1 Merchant Admin active</span>
                  </div>
                </div>
              </div>

              {/* Data Visualizer Charts Panel */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2" id="charts-grid">
                {/* Line Chart: Revenue Sales Trend */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" id="chart-panel-trend">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center space-x-1">
                    <Activity className="h-4 w-4 text-slate-500" />
                    <span>Revenue Trend (Last 7 Days)</span>
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics.salesData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" style={{ fontSize: 10, fontWeight: 500 }} />
                        <YAxis stroke="#94a3b8" style={{ fontSize: 10, fontWeight: 500 }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12 }} />
                        <Legend wrapperStyle={{ fontSize: 10, fontWeight: 'bold' }} />
                        <Line type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#2563eb" strokeWidth={2.5} activeDot={{ r: 6 }} />
                        <Line type="monotone" dataKey="sales" name="Orders Count" stroke="#f59e0b" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Bar Chart: Catalog Inventory levels */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" id="chart-panel-stock">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center space-x-1">
                    <Boxes className="h-4 w-4 text-slate-500" />
                    <span>Product Stock Inventory Status</span>
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.stockLevels} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" style={{ fontSize: 8, fontWeight: 600 }} interval={0} />
                        <YAxis stroke="#94a3b8" style={{ fontSize: 10, fontWeight: 500 }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12 }} />
                        <Bar dataKey="stock" name="Stock Count">
                          {analytics.stockLevels.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.stock === 0 ? '#ef4444' : entry.stock <= 5 ? '#f59e0b' : '#2563eb'} 
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Area Chart: Category Sales volume */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" id="chart-panel-category">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center space-x-1">
                    <DollarSign className="h-4 w-4 text-slate-500" />
                    <span>Sales Revenue by Category</span>
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.categorySales} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" style={{ fontSize: 10, fontWeight: 500 }} />
                        <YAxis stroke="#94a3b8" style={{ fontSize: 10, fontWeight: 500 }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12 }} />
                        <Area type="monotone" dataKey="value" name="Revenue ($)" stroke="#2563eb" fill="#eff6ff" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Pie Chart: Fulfillment Status Distribution */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" id="chart-panel-status">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center space-x-1">
                    <ShoppingBag className="h-4 w-4 text-slate-500" />
                    <span>Fulfillment Status Breakdown</span>
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.statusDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey="value"
                          nameKey="name"
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        >
                          {analytics.statusDistribution.map((entry, index) => {
                            const colors = ['#ef4444', '#f59e0b', '#2563eb', '#10b981'];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                          })}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 10, fontWeight: 'bold' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Real-time Event Feed */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm" id="realtime-activity-feed">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center justify-between">
                  <span className="flex items-center space-x-1">
                    <Activity className="h-4 w-4 text-slate-500" />
                    <span>Live Operational Event Log</span>
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-600">
                    Real-time updates
                  </span>
                </h3>

                <div className="divide-y divide-slate-100 overflow-hidden" id="feed-list-container">
                  {analytics.recentActivities.length === 0 ? (
                    <p className="text-center text-xs text-slate-400 py-6">No recent operational logs.</p>
                  ) : (
                    analytics.recentActivities.map((act) => (
                      <div key={act.id} className="flex items-start space-x-3 py-3 text-xs" id={`activity-item-${act.id}`}>
                        <div className={`mt-0.5 rounded-md p-1.5 ${
                          act.type === 'order' ? 'bg-emerald-50 text-emerald-600' :
                          act.type === 'stock' ? 'bg-amber-50 text-amber-600' :
                          'bg-blue-50 text-blue-600'
                        }`}>
                          {act.type === 'order' ? <ShoppingBag className="h-3.5 w-3.5" /> :
                           act.type === 'stock' ? <AlertTriangle className="h-3.5 w-3.5" /> :
                           <Users className="h-3.5 w-3.5" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">{act.message}</p>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(act.time).toLocaleTimeString()} — {new Date(act.time).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 2. TAB: USER MANAGEMENT */}
          {/* ======================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-6 animate-fade-in" id="users-tab-panel">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Registered Accounts</h2>
                  <p className="text-xs text-slate-500">Query customer emails, modify system authorization tags, or create users.</p>
                </div>
                <button
                  onClick={() => setShowUserForm(!showUserForm)}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold shadow-sm transition-all cursor-pointer"
                  id="btn-trigger-add-user"
                >
                  {showUserForm ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  <span>{showUserForm ? 'Collapse Form' : 'Register User'}</span>
                </button>
              </div>

              {/* Form to Create User */}
              {showUserForm && (
                <motion.form
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onSubmit={handleCreateUser}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-5 space-y-4 max-w-xl"
                  id="form-add-user"
                >
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center space-x-1">
                    <PlusCircle className="h-4 w-4 text-slate-500" />
                    <span>Create User Account</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="form-u-name">Username</label>
                      <input
                        type="text"
                        id="form-u-name"
                        value={userForm.username}
                        onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                        placeholder="e.g. tony_stark"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="form-u-email">Email Address</label>
                      <input
                        type="email"
                        id="form-u-email"
                        value={userForm.email}
                        onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                        placeholder="tony@stark.com"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="form-u-pwd">Plain Password</label>
                      <input
                        type="password"
                        id="form-u-pwd"
                        value={userForm.password}
                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                        placeholder="••••••••"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="form-u-role">Role Auth</label>
                      <select
                        id="form-u-role"
                        value={userForm.role}
                        onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200 cursor-pointer"
                      >
                        <option value="user">User (Standard Customer)</option>
                        <option value="admin">Admin (Merchant Manager)</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer"
                    id="btn-submit-add-user"
                  >
                    Catalog User
                  </button>
                </motion.form>
              )}

              {/* Users table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white" id="users-table-container">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4">Username</th>
                      <th className="px-6 py-4">Email</th>
                      <th className="px-6 py-4">Role Badge</th>
                      <th className="px-6 py-4">Join Date</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-900" id="users-table-body">
                    {usersList.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50 transition-colors" id={`user-row-${user.id}`}>
                        <td className="px-6 py-4 font-bold">{user.username}</td>
                        <td className="px-6 py-4 text-slate-500">{user.email}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            user.role === 'admin' 
                              ? 'bg-red-50 text-red-700 border border-red-200' 
                              : 'bg-slate-100 text-slate-700'
                          }`} id={`user-badge-${user.id}`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                          {/* Toggle Permission role */}
                          <button
                            onClick={() => handleToggleUserRole(user.id, user.role)}
                            className="inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Toggle User/Admin Role"
                            id={`btn-user-toggle-role-${user.id}`}
                          >
                            Toggle Role
                          </button>
                          
                          {/* Delete account */}
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete Account permanently"
                            id={`btn-user-delete-${user.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 3. TAB: PRODUCT INVENTORY MANAGEMENT */}
          {/* ======================================================== */}
          {activeTab === 'products' && (
            <div className="space-y-6 animate-fade-in" id="products-tab-panel">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Inventory Catalog</h2>
                  <p className="text-xs text-slate-500">Add, edit details, or remove e-store listings from databases.</p>
                </div>
                <button
                  onClick={handleOpenAddProduct}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold shadow-sm transition-all cursor-pointer"
                  id="btn-trigger-add-product"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Product</span>
                </button>
              </div>

              {/* Overlay / Expandable Form */}
              {showProductForm && (
                <motion.form
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onSubmit={handleProductSubmit}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-6 space-y-4 max-w-2xl"
                  id="form-add-product"
                >
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                    <Boxes className="h-4 w-4 text-slate-500" />
                    <span>{isEditingProduct ? 'Edit Catalog Product Details' : 'Catalog New Premium Product'}</span>
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="prod-form-name">Product Name</label>
                      <input
                        type="text"
                        id="prod-form-name"
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        placeholder="e.g. Apex Runner 2.0"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="prod-form-cat">Category Group</label>
                      <select
                        id="prod-form-cat"
                        value={productForm.category}
                        onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200 cursor-pointer"
                      >
                        <option value="Footwear">Footwear</option>
                        <option value="Accessories">Accessories</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Apparel">Apparel</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="prod-form-price">Price Tag ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        id="prod-form-price"
                        value={productForm.price}
                        onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                        placeholder="149.99"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="prod-form-stock">Stock Inventory Count</label>
                      <input
                        type="number"
                        id="prod-form-stock"
                        value={productForm.countInStock}
                        onChange={(e) => setProductForm({ ...productForm, countInStock: e.target.value })}
                        placeholder="25"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="prod-form-img">Cover Image URL</label>
                    <input
                      type="url"
                      id="prod-form-img"
                      value={productForm.image}
                      onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase" htmlFor="prod-form-desc">Full Description & Details</label>
                    <textarea
                      id="prod-form-desc"
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      placeholder="Specify material specifications, warranty terms, dimensions..."
                      rows={4}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200 resize-none"
                      required
                    ></textarea>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer flex items-center space-x-1"
                      id="btn-submit-add-product"
                    >
                      <Check className="h-4 w-4" />
                      <span>{isEditingProduct ? 'Update Catalog' : 'Catalog Listing'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowProductForm(false)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
                      id="btn-cancel-add-product"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              )}

              {/* Products table list */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white" id="products-table-container">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4">Item Details</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Price Tag</th>
                      <th className="px-6 py-4">Stock Levels</th>
                      <th className="px-6 py-4">Rating Log</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-900" id="products-table-body">
                    {productsList.map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50 transition-colors" id={`product-row-${prod.id}`}>
                        <td className="px-6 py-4 flex items-center space-x-3">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-lg object-cover bg-slate-100 border"
                            id={`prod-row-img-${prod.id}`}
                          />
                          <div className="truncate max-w-[200px]">
                            <span className="font-bold text-slate-950 block">{prod.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">ID: {prod.id}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-500">{prod.category}</td>
                        <td className="px-6 py-4 font-bold text-slate-950">${prod.price.toFixed(2)}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-md px-2 py-1 text-[10px] font-bold ${
                            prod.countInStock === 0 
                              ? 'bg-red-50 text-red-700 border border-red-200' 
                              : prod.countInStock <= 5 
                              ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' 
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`} id={`prod-stock-badge-${prod.id}`}>
                            {prod.countInStock === 0 ? 'SOLD OUT' : `${prod.countInStock} left`}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-bold">⭐ {prod.rating} ({prod.numReviews})</td>
                        <td className="px-6 py-4 text-right space-x-1 whitespace-nowrap">
                          {/* Edit details */}
                          <button
                            onClick={() => handleOpenEditProduct(prod)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Edit details"
                            id={`btn-product-edit-${prod.id}`}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          
                          {/* Delete catalog item */}
                          <button
                            onClick={() => handleDeleteProduct(prod.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete permanently"
                            id={`btn-product-delete-${prod.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 4. TAB: FULFILLMENT ORDERS */}
          {/* ======================================================== */}
          {activeTab === 'orders' && (
            <div className="space-y-6 animate-fade-in" id="orders-tab-panel">
              <div>
                <h2 className="text-base font-bold text-slate-900">Purchase Invoices & Fulfillment</h2>
                <p className="text-xs text-slate-500">Track incoming invoices, review items purchased, and update courier states.</p>
              </div>

              {/* Orders List Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white" id="orders-table-container">
                {ordersList.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs">No orders placed in system yet.</div>
                ) : (
                  <table className="min-w-full divide-y divide-slate-100 text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4">Invoice ID</th>
                        <th className="px-6 py-4">Buyer Customer</th>
                        <th className="px-6 py-4">Items Summary</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Total Amount</th>
                        <th className="px-6 py-4">Fulfillment Status</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-900" id="orders-table-body">
                      {ordersList.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50 transition-colors" id={`order-row-${order.id}`}>
                          <td className="px-6 py-4 font-bold font-mono">#{order.id}</td>
                          <td className="px-6 py-4">
                            <span className="font-bold text-slate-950 block">{order.username}</span>
                            <span className="text-[10px] text-slate-400 font-medium truncate max-w-[150px] block" title={order.shippingAddress}>
                              📍 {order.shippingAddress}
                            </span>
                          </td>
                          <td className="px-6 py-4 max-w-[200px] truncate" title={order.orderItems.map(i => `${i.name} (x${i.quantity})`).join(', ')}>
                            {order.orderItems.map(i => `${i.name} (x${i.quantity})`).join(', ')}
                          </td>
                          <td className="px-6 py-4 text-slate-400">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 font-extrabold text-slate-950">${order.totalPrice.toFixed(2)}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                              order.status === 'Delivered' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              order.status === 'Shipped' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                              order.status === 'Processing' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              'bg-slate-100 text-slate-700'
                            }`} id={`order-status-badge-${order.id}`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <select
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white py-1 px-2 text-[10px] font-bold text-slate-600 outline-none focus:border-slate-900 cursor-pointer"
                              id={`select-order-status-${order.id}`}
                            >
                              <option value="Pending">Mark Pending</option>
                              <option value="Processing">Mark Processing</option>
                              <option value="Shipped">Mark Shipped</option>
                              <option value="Delivered">Mark Delivered</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
