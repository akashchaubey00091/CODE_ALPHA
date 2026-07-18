import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, Star, AlertTriangle, Eye, ShoppingCart, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { Product } from '../types';

interface StorefrontProps {
  products: Product[];
  isLoading: boolean;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onRefresh: () => void;
}

export default function Storefront({
  products,
  isLoading,
  onSelectProduct,
  onAddToCart,
  onRefresh
}: StorefrontProps) {
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [sort, setSort] = useState<string>('default');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

  // Local filtering & sorting logic matching server capabilities for instant client response
  useEffect(() => {
    let result = [...products];

    // Filter category
    if (category !== 'All') {
      result = result.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sort === 'price-low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === 'price-high') {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sort === 'stock') {
      result.sort((a, b) => a.countInStock - b.countInStock);
    }

    setFilteredProducts(result);
  }, [products, category, search, sort]);

  const categories = ['All', 'Electronics', 'Footwear', 'Accessories', 'Apparel'];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" id="storefront-container">
      {/* Hero Banner Section */}
      <div className="relative mb-10 overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16" id="store-hero">
        <div className="absolute inset-0 bg-radial-gradient from-slate-800 to-slate-950 opacity-90"></div>
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300 ring-1 ring-inset ring-slate-700">
            Summer Season Sale 2026
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Premium Gear for Elevated Lifestyles.
          </h2>
          <p className="mt-4 text-base text-slate-300">
            Discover our curated collection of luxury timekeepers, performance footwear, state-of-the-art acoustics, and high-performance activewear.
          </p>
        </div>
      </div>

      {/* Control bar: Search, Filter, Sort */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between" id="store-control-bar">
        {/* Categories Scroller */}
        <div className="flex overflow-x-auto pb-2 scrollbar-none md:pb-0 space-x-2" id="store-category-filters">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                category === cat
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                  : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50 hover:text-slate-900'
              }`}
              id={`cat-filter-${cat.toLowerCase()}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search & Sort Panel */}
        <div className="flex flex-col sm:flex-row gap-2.5" id="store-search-sort-panel">
          {/* Search bar */}
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search premium products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200/80 bg-white py-2.5 pr-4 pl-10 text-xs text-slate-950 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
              id="input-product-search"
            />
          </div>

          {/* Sort Selector */}
          <div className="relative sm:w-48">
            <SlidersHorizontal className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full appearance-none rounded-xl border border-slate-200/80 bg-white py-2.5 pr-10 pl-10 text-xs text-slate-950 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200 cursor-pointer"
              id="select-product-sort"
            >
              <option value="default">Sort: Default</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Rating: Highest First</option>
              <option value="stock">Stock: Lowest First</option>
            </select>
          </div>

          {/* Refresh Button */}
          <button 
            onClick={onRefresh}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200/80 transition-colors cursor-pointer"
            title="Refresh Catalog"
            id="btn-refresh-catalog"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Catalog Grid */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center" id="catalog-loader">
          <div className="flex flex-col items-center space-y-4">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900"></div>
            <span className="text-xs font-semibold text-slate-500">Loading fine selections...</span>
          </div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-16 text-center" id="catalog-empty">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <SlidersHorizontal className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">No products found</h3>
          <p className="mt-2 text-xs text-slate-500">
            We couldn't find any premium items matching "{search || category}". Try refining your criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" id="products-grid">
          {filteredProducts.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.05, 0.4) }}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:shadow-lg"
              id={`product-card-${product.id}`}
            >
              {/* Image & Badges */}
              <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  id={`product-img-${product.id}`}
                />
                
                {/* Category Pill */}
                <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-xs px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-900 shadow-sm">
                  {product.category}
                </span>

                {/* Stock Warning Badge */}
                {product.countInStock === 0 ? (
                  <span className="absolute top-3 right-3 rounded-md bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm" id={`stock-out-${product.id}`}>
                    OUT OF STOCK
                  </span>
                ) : product.countInStock <= 5 ? (
                  <span className="absolute top-3 right-3 flex items-center space-x-1 rounded-md bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm" id={`stock-low-${product.id}`}>
                    <AlertTriangle className="h-3 w-3" />
                    <span>ONLY {product.countInStock} LEFT</span>
                  </span>
                ) : null}

                {/* Quick overlay controls */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 bg-slate-950/20 backdrop-blur-xs transition-opacity duration-300 group-hover:opacity-100">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onSelectProduct(product)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg hover:bg-slate-100 hover:text-blue-600 transition-all hover:scale-110 cursor-pointer"
                      title="View Details"
                      id={`btn-view-details-${product.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {product.countInStock > 0 && (
                      <button
                        onClick={() => onAddToCart(product)}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 transition-all hover:scale-110 cursor-pointer"
                        title="Add to Cart"
                        id={`btn-quick-add-${product.id}`}
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Card info */}
              <div className="flex flex-1 flex-col p-4">
                <div className="flex-1">
                  {/* Rating summary */}
                  <div className="flex items-center space-x-1">
                    <div className="flex items-center text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-current" />
                    </div>
                    <span className="text-xs font-semibold text-slate-900">{product.rating}</span>
                    <span className="text-[10px] text-slate-400">({product.numReviews} reviews)</span>
                  </div>

                  {/* Title */}
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-1">
                    <button onClick={() => onSelectProduct(product)} className="text-left outline-none cursor-pointer" id={`btn-title-detail-${product.id}`}>
                      {product.name}
                    </button>
                  </h3>

                  {/* Short Description */}
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {product.description}
                  </p>
                </div>

                {/* Footer: Price and CTA */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-base font-extrabold text-slate-950">
                    ${product.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  
                  {product.countInStock > 0 ? (
                    <button
                      onClick={() => onAddToCart(product)}
                      className="inline-flex items-center space-x-1 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-3.5 py-2 text-xs font-bold transition-all duration-200 cursor-pointer"
                      id={`btn-add-cart-footer-${product.id}`}
                    >
                      <span>Add to Cart</span>
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-400" id={`out-of-stock-text-${product.id}`}>
                      Out of Stock
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
