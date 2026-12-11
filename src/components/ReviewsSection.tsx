import React, { useState, useEffect, useCallback } from 'react';
import { Star, X, MessageSquare, CornerDownRight, Edit2, Trash2, Flag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { API_BASE_URL, getDynamicImageUrl } from '../utils/imageUtils';

export interface ReviewItem {
  _id: string;
  user?: {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    profileImage?: string;
  };
  rating: number;
  comment: string;
  reply?: string;
  deal?: string;
  createdAt?: string;
}

interface StarBreakdown {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

interface ReviewsSectionProps {
  businessId: string;
  businessName?: string;
  dealId?: string;
  title?: string;
  className?: string;
  onStatsChange?: (stats: { rating: number; numReviews: number }) => void;
}

function formatTimeAgo(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (isNaN(diffMs) || diffMs < 0) return 'Recently';
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);

    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffWeeks === 1) return '1 week ago';
    if (diffWeeks < 4) return `${diffWeeks} weeks ago`;
    if (diffMonths === 1) return '1 month ago';
    if (diffMonths < 12) return `${diffMonths} months ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return 'Recently';
  }
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  businessId,
  businessName = 'Business',
  dealId,
  title = 'Reviews',
  className = '',
  onStatsChange,
}) => {
  const { token, isLoggedIn, user, requireAuth, showToast, refreshReviewsForRestaurant } = useApp();

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [starBreakdown, setStarBreakdown] = useState<StarBreakdown>({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showAllReviews, setShowAllReviews] = useState<boolean>(false);

  // Write/Edit Review Modal
  const [isWriteModalOpen, setIsWriteModalOpen] = useState<boolean>(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [writeRating, setWriteRating] = useState<number>(5);
  const [writeComment, setWriteComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Report Review Modal
  const [reportReviewId, setReportReviewId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>('Inappropriate Content');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isReporting, setIsReporting] = useState<boolean>(false);

  const fetchReviews = useCallback(async () => {
    if (!businessId) return;
    setIsLoading(true);
    try {
      // Fetch reviews for business (and deal if specified)
      const url = `${API_BASE_URL}/business/${businessId}/reviews${dealId ? `?dealId=${dealId}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const rawReviews: ReviewItem[] = Array.isArray(data) ? data : (data.reviews || []);
        
        // If a dealId was specified and deal reviews are few, also fetch full business reviews if needed
        let finalReviews = rawReviews;
        let finalTotal = typeof data.totalReviews === 'number' ? data.totalReviews : rawReviews.length;
        let finalAvg = typeof data.averageRating === 'number' ? data.averageRating : 0;
        let finalBreakdown = data.starBreakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

        if (dealId && rawReviews.length === 0) {
          // Fallback to all business reviews like mobile DealDetailsScreen
          const bRes = await fetch(`${API_BASE_URL}/business/${businessId}/reviews`);
          if (bRes.ok) {
            const bData = await bRes.json();
            finalReviews = Array.isArray(bData) ? bData : (bData.reviews || []);
            finalTotal = typeof bData.totalReviews === 'number' ? bData.totalReviews : finalReviews.length;
            finalAvg = typeof bData.averageRating === 'number' ? bData.averageRating : 0;
            finalBreakdown = bData.starBreakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
          }
        }

        setReviews(finalReviews);
        setTotalReviews(finalTotal);
        setAverageRating(finalAvg);
        setStarBreakdown(finalBreakdown);

        if (onStatsChange) {
          onStatsChange({ rating: finalAvg, numReviews: finalTotal });
        }
      }
    } catch (e) {
      console.error('Failed to fetch reviews:', e);
    } finally {
      setIsLoading(false);
    }
  }, [businessId, dealId, onStatsChange]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleOpenWriteReview = () => {
    if (!isLoggedIn) {
      requireAuth();
      showToast('Please log in to write a review');
      return;
    }
    setEditingReviewId(null);
    setWriteRating(5);
    setWriteComment('');
    setIsWriteModalOpen(true);
  };

  const handleEditReview = (rev: ReviewItem) => {
    setEditingReviewId(rev._id);
    setWriteRating(rev.rating);
    setWriteComment(rev.comment);
    setIsWriteModalOpen(true);
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!token) return;
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/business/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        showToast('Review deleted successfully');
        await fetchReviews();
        refreshReviewsForRestaurant(businessId);
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.message || 'Failed to delete review');
      }
    } catch {
      showToast('Error deleting review');
    }
  };

  const handleReportReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReviewId) return;
    setIsReporting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/business/reviews/${reportReviewId}/report`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ reason: reportReason, details: reportDetails.trim() })
      });
      const data = await res.json().catch(() => ({}));
      showToast(data.message || 'Review reported to moderation team');
      setReportReviewId(null);
      setReportDetails('');
    } catch {
      showToast('Review reported to moderation team');
      setReportReviewId(null);
    } finally {
      setIsReporting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeComment.trim()) {
      showToast('Please enter your review comment');
      return;
    }

    setIsSubmitting(true);
    try {
      const method = editingReviewId ? 'PUT' : 'POST';
      const endpoint = editingReviewId
        ? `${API_BASE_URL}/business/reviews/${editingReviewId}`
        : `${API_BASE_URL}/business/${businessId}/reviews`;

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rating: writeRating,
          comment: writeComment.trim(),
          ...(dealId ? { dealId } : {}),
        }),
      });

      if (res.ok) {
        showToast(editingReviewId ? 'Your review has been updated.' : 'Thank you! Your review has been submitted.');
        setIsWriteModalOpen(false);
        setEditingReviewId(null);
        setWriteComment('');
        await fetchReviews();
        refreshReviewsForRestaurant(businessId);
      } else {
        const errorData = await res.json().catch(() => ({}));
        showToast(errorData.message || 'Failed to submit review');
      }
    } catch (err) {
      console.error('Failed to submit review:', err);
      showToast('Error submitting review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedReviews = showAllReviews ? reviews : reviews.slice(0, 3);

  return (
    <div className={`mt-6 ${className}`}>
      {/* Header matching mobile DealDetails / Reviews screen */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-gray-900 tracking-tight">{title}</h3>
        <button
          type="button"
          onClick={handleOpenWriteReview}
          className="text-xs font-bold text-[#049C54] hover:text-[#038346] hover:underline cursor-pointer transition-colors"
        >
          Write a review
        </button>
      </div>

      {/* Rating Breakdown Card matching mobile screenshot 1 & 2 */}
      <div className="bg-[#F9FAFB] rounded-2xl border border-gray-100 p-4 mb-4 shadow-2xs">
        <div className="flex items-center gap-5">
          {/* Left Column: Big Score, Stars, Reviews count */}
          <div className="flex flex-col items-center justify-center shrink-0 w-28 text-center">
            <span className="text-4xl font-extrabold text-gray-900 leading-none">
              {averageRating > 0 ? averageRating.toFixed(1) : (totalReviews > 0 ? '5.0' : '0.0')}
            </span>
            <div className="flex gap-0.5 my-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 ${
                    star <= Math.round(averageRating || (totalReviews > 0 ? 5 : 0))
                      ? 'fill-[#049C54] text-[#049C54]'
                      : 'fill-gray-200 text-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-gray-500 font-medium leading-tight">
              {totalReviews > 0 ? `Based on ${totalReviews} reviews` : 'No reviews yet'}
            </span>
          </div>

          {/* Vertical subtle divider */}
          <div className="w-px h-18 bg-gray-200/70 shrink-0" />

          {/* Right Column: 5 Progress Rows matching mobile */}
          <div className="flex-1 space-y-1.5">
            {[5, 4, 3, 2, 1].map((starNum) => {
              const count = starBreakdown[starNum as keyof StarBreakdown] || 0;
              const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={starNum} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-right font-semibold text-gray-500 text-[11px]">
                    {starNum}
                  </span>
                  <div className="flex-1 h-2 bg-[#EEEEEE] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#049C54] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reviews List matching mobile screenshot 1 */}
      {isLoading ? (
        <div className="py-8 text-center">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-[#049C54] border-t-transparent" />
          <p className="text-xs text-gray-400 mt-2 font-medium">Loading reviews...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center space-y-1.5 shadow-2xs">
          <MessageSquare className="w-8 h-8 text-gray-300 mx-auto" />
          <p className="text-sm font-bold text-gray-800">No reviews yet</p>
          <p className="text-xs text-gray-500">
            Be the first to share your experience with this place!
          </p>
          <button
            type="button"
            onClick={handleOpenWriteReview}
            className="mt-3 inline-block px-4 py-2 bg-[#0E373B] text-white text-xs font-bold rounded-xl hover:bg-[#144B50] cursor-pointer shadow-xs transition-colors"
          >
            Write a Review
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedReviews.map((rev) => {
            const userName = rev.user?.name || 'Verified Customer';
            const initials = getInitials(userName);
            const avatarUrl = rev.user?.profileImage ? getDynamicImageUrl(rev.user.profileImage) : null;
            const timeAgoStr = formatTimeAgo(rev.createdAt);

            return (
              <div
                key={rev._id}
                className="bg-white rounded-2xl border border-[#E5E8E9] p-4 shadow-3xs transition-shadow hover:shadow-2xs"
              >
                {/* Header: Avatar, Name, Rating & Timestamp */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* User Avatar Circle */}
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-[#E2F4E9] text-[#049C54] font-bold text-sm flex items-center justify-center shrink-0 border border-emerald-100">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={userName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // fallback to initials on error
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-gray-900 leading-tight truncate">
                        {userName}
                      </h4>
                      {/* 5 Green Stars below Name matching mobile */}
                      <div className="flex items-center gap-0.5 mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? 'fill-[#049C54] text-[#049C54]'
                                : 'fill-gray-200 text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-gray-400 font-normal">
                      {timeAgoStr}
                    </span>
                    {user && (rev.user?._id === user._id || rev.user?.id === user._id) ? (
                      <div className="flex items-center gap-1 ml-1">
                        <button
                          type="button"
                          onClick={() => handleEditReview(rev)}
                          className="p-1 text-gray-400 hover:text-[#0e373b] cursor-pointer rounded-full hover:bg-gray-100 transition-colors"
                          title="Edit review"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev._id)}
                          className="p-1 text-gray-400 hover:text-red-500 cursor-pointer rounded-full hover:bg-red-50 transition-colors"
                          title="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setReportReviewId(rev._id);
                          setReportReason('Inappropriate Content');
                          setReportDetails('');
                        }}
                        className="p-1 text-gray-300 hover:text-amber-600 cursor-pointer rounded-full hover:bg-amber-50 transition-colors ml-1"
                        title="Report review"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Review Comment Text */}
                <p className="text-[13px] text-gray-700 font-normal leading-relaxed mt-2.5 whitespace-pre-line pl-1">
                  {rev.comment}
                </p>

                {/* Business Reply Block (if present) */}
                {rev.reply && rev.reply.trim().length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100 pl-3 bg-gray-50/70 rounded-xl p-2.5">
                    <div className="flex items-center gap-2 mb-1">
                      <CornerDownRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <div className="w-6 h-6 rounded-full bg-[#FFEAEA] text-[#DD1021] font-bold text-[10px] flex items-center justify-center shrink-0">
                        {getInitials(businessName)}
                      </div>
                      <span className="text-xs font-bold text-gray-900 leading-tight truncate">
                        {businessName}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        • Reply from business
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed pl-5 whitespace-pre-line">
                      {rev.reply}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          {/* View All / View Less button */}
          {reviews.length > 3 && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllReviews(!showAllReviews)}
                className="text-xs font-bold text-[#0E373B] hover:underline bg-[#0E373B]/5 hover:bg-[#0E373B]/10 px-4 py-2 rounded-full cursor-pointer transition-all"
              >
                {showAllReviews ? 'View Less' : `View All (${reviews.length}) Reviews`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Write a Review Modal */}
      {isWriteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-scale-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h4 className="text-base font-bold text-gray-900">{editingReviewId ? 'Edit Review' : 'Write a Review'}</h4>
              <button
                type="button"
                onClick={() => {
                  setIsWriteModalOpen(false);
                  setEditingReviewId(null);
                }}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitReview} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                  Your Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setWriteRating(star)}
                      className="p-1 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= writeRating
                            ? 'fill-[#049C54] text-[#049C54]'
                            : 'fill-gray-200 text-gray-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-gray-600 ml-2">
                    {writeRating} Star{writeRating > 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Review Details
                </label>
                <textarea
                  value={writeComment}
                  onChange={(e) => setWriteComment(e.target.value)}
                  placeholder="Share details of your own experience at this place..."
                  rows={4}
                  required
                  className="w-full p-3.5 rounded-xl border border-gray-200 focus:border-[#049C54] focus:ring-1 focus:ring-[#049C54] outline-none text-xs text-gray-800 resize-none transition-all"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsWriteModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !writeComment.trim()}
                  className="flex-1 py-3 rounded-xl bg-[#0E373B] hover:bg-[#144B50] disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-md transition-all active:scale-98 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  ) : (
                    <span>{editingReviewId ? 'Update Review' : 'Submit Review'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Review Modal */}
      {reportReviewId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h4 className="text-base font-bold text-gray-900">Report Review</h4>
              <button
                type="button"
                onClick={() => setReportReviewId(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleReportReviewSubmit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-800 bg-white"
                >
                  <option value="Inappropriate Content">Inappropriate Content</option>
                  <option value="Spam or Misleading">Spam or Misleading</option>
                  <option value="Harassment or Hate Speech">Harassment or Hate Speech</option>
                  <option value="Fake Review">Fake Review</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Additional Details
                </label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide any details to help moderation..."
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs text-gray-800 resize-none outline-none"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportReviewId(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReporting}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white shadow-sm"
                >
                  {isReporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
