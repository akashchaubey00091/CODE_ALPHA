import React, { useState } from 'react';
import { ArrowLeft, Star, ShoppingCart, MessageSquare, AlertTriangle, User, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { Product } from '../types';

interface ProductDetailProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onSubmitReview: (productId: string, name: string, rating: number, comment: string) => Promise<void>;
  isSubmittingReview: boolean;
}

export default function ProductDetail({
  product,
  onBack,
  onAddToCart,
  onSubmitReview,
  isSubmittingReview
}: ProductDetailProps) {
  const [qty, setQty] = useState<number>(1);
  const [reviewName, setReviewName] = useState<string>('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) {
      setReviewError('Please fill in all review fields.');
      return;
    }

    try {
      setReviewError(null);
      await onSubmitReview(product.id, reviewName, reviewRating, reviewComment);
      setReviewSuccess('Your review has been successfully submitted! Rating recalculated.');
      setReviewName('');
      setReviewRating(5);
      setReviewComment('');
      
      // Clear success alert after 3 seconds
      setTimeout(() => {
        setReviewSuccess(null);
      }, 4000);
    } catch (err: any) {
      setReviewError(err.message || 'Failed to submit review. Try again.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" id="product-detail-container">
      {/* Back to Products CTA */}
      <button
        onClick={onBack}
        className="mb-8 inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-slate-950 transition-colors cursor-pointer"
        id="btn-back-to-store"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Catalog</span>
      </button>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 gap-y-10 lg:grid-cols-2 lg:gap-x-12 xl:gap-x-16" id="product-detail-main">
        {/* Left Column: Product Image */}
        <div className="flex flex-col" id="detail-image-column">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-sm"
          >
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center max-h-[500px] w-full"
              id="detail-main-img"
            />
          </motion.div>
        </div>

        {/* Right Column: Descriptions & Order panel */}
        <div className="flex flex-col justify-between" id="detail-info-column">
          <div>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
              {product.category}
            </span>

            <h1 className="mt-4 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl" id="detail-title">
              {product.name}
            </h1>

            {/* Rating Stars Summary */}
            <div className="mt-4 flex items-center space-x-2">
              <div className="flex items-center text-amber-500">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(product.rating)
                        ? 'fill-current text-amber-500'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-slate-900">{product.rating}</span>
              <span className="text-xs text-slate-400">({product.numReviews} custom user reviews)</span>
            </div>

            {/* Price tag */}
            <div className="mt-6 flex items-baseline">
              <span className="text-3xl font-extrabold text-slate-950" id="detail-price">
                ${product.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* Product description */}
            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">Description</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed" id="detail-desc">
                {product.description}
              </p>
            </div>

            {/* Extra Specifications */}
            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">Details & Specifications</h3>
              <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <div className="border-b border-slate-50 pb-2">
                  <dt className="text-xs font-medium text-slate-400">Warranty</dt>
                  <dd className="mt-1 text-xs font-bold text-slate-900">2-Year Limited Global</dd>
                </div>
                <div className="border-b border-slate-50 pb-2">
                  <dt className="text-xs font-medium text-slate-400">Shipping Mode</dt>
                  <dd className="mt-1 text-xs font-bold text-slate-900">Free Courier Above $100</dd>
                </div>
                <div className="border-b border-slate-50 pb-2">
                  <dt className="text-xs font-medium text-slate-400">Inventory Status</dt>
                  <dd className="mt-1 text-xs font-bold text-slate-900">
                    {product.countInStock > 5 ? (
                      <span className="text-emerald-600">In Stock ({product.countInStock} items)</span>
                    ) : product.countInStock > 0 ? (
                      <span className="text-amber-600">Low Stock ({product.countInStock} remaining)</span>
                    ) : (
                      <span className="text-red-600">Sold Out</span>
                    )}
                  </dd>
                </div>
                <div className="border-b border-slate-50 pb-2">
                  <dt className="text-xs font-medium text-slate-400">Material Finish</dt>
                  <dd className="mt-1 text-xs font-bold text-slate-900">Premium Eco-Friendly Materials</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Add to Cart Control Card */}
          <div className="mt-8 rounded-3xl border border-slate-200/80 bg-slate-50 p-4 sm:p-6" id="detail-cart-control-card">
            {product.countInStock > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600 uppercase">Select Quantity</span>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      disabled={qty <= 1}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      id="btn-qty-minus"
                    >
                      -
                    </button>
                    <span className="w-10 text-center text-xs font-bold text-slate-900" id="text-qty-display">
                      {qty}
                    </span>
                    <button
                      onClick={() => setQty(Math.min(product.countInStock, qty + 1))}
                      disabled={qty >= product.countInStock}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      id="btn-qty-plus"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => onAddToCart(product, qty)}
                  className="flex w-full items-center justify-center space-x-2 rounded-xl bg-blue-600 py-3.5 text-xs font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer"
                  id="btn-add-to-cart-detail"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>Add to Cart — ${(product.price * qty).toFixed(2)}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800" id="out-of-stock-alert">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span>Currently out of stock. Check back soon for restock notifications.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <div className="mt-16 border-t border-slate-200 pt-12" id="reviews-section">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center space-x-2">
          <MessageSquare className="h-5 w-5 text-slate-600" />
          <span>Customer Reviews</span>
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-y-10 lg:grid-cols-3 lg:gap-x-8" id="reviews-grid">
          {/* Review Posting Form */}
          <div className="lg:col-span-1" id="review-form-column">
            <h3 className="text-sm font-semibold text-slate-900">Share your experience</h3>
            <p className="mt-1 text-xs text-slate-500">
              Have you purchased this premium gear? Let others know what you think.
            </p>

            <form onSubmit={handleReviewSubmit} className="mt-6 space-y-4" id="form-post-review">
              {reviewSuccess && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800" id="review-success-msg">
                  {reviewSuccess}
                </div>
              )}
              {reviewError && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800" id="review-error-msg">
                  {reviewError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="review-name">Your Name</label>
                <input
                  type="text"
                  id="review-name"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder="e.g. Tony Stark"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="review-rating">Overall Rating</label>
                <select
                  id="review-rating"
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200 cursor-pointer"
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (5 Stars)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 Stars)</option>
                  <option value={3}>⭐⭐⭐ (3 Stars)</option>
                  <option value={2}>⭐⭐ (2 Stars)</option>
                  <option value={1}>⭐ (1 Star)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="review-comment">Review Comment</label>
                <textarea
                  id="review-comment"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="What did you like or dislike?"
                  rows={4}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200 resize-none"
                  required
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="w-full rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer disabled:opacity-50"
                id="btn-submit-review"
              >
                {isSubmittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          </div>

          {/* Review List */}
          <div className="lg:col-span-2" id="review-list-column">
            {product.reviews.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center" id="reviews-empty">
                <p className="text-xs text-slate-400">No customer reviews yet. Be the first to share feedback!</p>
              </div>
            ) : (
              <div className="space-y-6" id="reviews-list-wrapper">
                {product.reviews.map((rev) => (
                  <div key={rev.id} className="border-b border-slate-100 pb-6" id={`review-item-${rev.id}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900" id={`review-author-${rev.id}`}>{rev.name}</h4>
                          <div className="flex items-center text-amber-500 mt-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3 w-3 ${
                                  star <= rev.rating ? 'fill-current' : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="flex items-center space-x-1 text-[10px] text-slate-400">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-slate-600 leading-relaxed pl-11" id={`review-comment-${rev.id}`}>
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
