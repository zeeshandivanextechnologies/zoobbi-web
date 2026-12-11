import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft, Heart, Share2, Star, MapPin, Copy, Phone,
  Navigation, CalendarCheck, Ticket, Flag, X
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { ReviewsSection } from '../components/ReviewsSection';

export const LTOOfferDetailView: React.FC = () => {
  const {
    selectedLtoDeal,
    setCurrentView,
    favoriteItemIds,
    toggleFavoriteItem,
    showToast,
    requireAuth,
    reportDeal,
    claimLtoDeal,
    isLtoPurchased,
    getLtoPurchase,
    setActiveLtoPurchase,
  } = useApp();

  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>('Inaccurate Information');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isReporting, setIsReporting] = useState<boolean>(false);

  const offer = selectedLtoDeal;

  if (!offer) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm font-bold text-gray-900">No offer selected</p>
        <button
          type="button"
          onClick={() => setCurrentView('lto')}
          className="mt-4 bg-[#0e373b] text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
        >
          Back to Offers
        </button>
      </div>
    );
  }

  const isFavorite = favoriteItemIds.includes(offer.id);

  React.useEffect(() => {
    if (offer) {
      const bId = (offer as any).merchantId || (offer as any).businessId || (offer as any).business?._id;
      if (bId) {
        fetch(`/api/business/${bId}/engagement`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'lto_view', dealId: offer.id })
        }).catch(() => {});
      }
    }
  }, [offer?.id]);

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(offer.address);
    showToast('Address copied to clipboard');
  };

  const handleShare = async () => {
    const shareData = {
      title: offer.title,
      text: `${offer.title} at ${offer.merchantName} — ${offer.discountText}`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        showToast('Offer link copied to clipboard');
      }
    } catch {
      // User dismissed the share sheet — nothing to do.
    }
  };

  const handleCall = () => {
    if (offer.phone) {
      window.location.href = `tel:${offer.phone}`;
    } else {
      showToast('Phone number not available');
    }
  };

  const handleDirections = () => {
    const query = encodeURIComponent(offer.address || offer.merchantName);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-surface pb-28">
      <div className="animate-fade-in">
      {/* Hero */}
      <div className="relative h-64 w-full">
        <ImageWithFallback
          src={offer.imageUrl}
          alt={offer.title}
          className="w-full h-full object-cover"
          fallbackType="food"
          itemName={offer.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/30" />

        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCurrentView('lto')}
            aria-label="Go back"
            className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm text-gray-900 flex items-center justify-center shadow-md cursor-pointer hover:bg-white transition-colors"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => toggleFavoriteItem(offer.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md cursor-pointer hover:bg-white transition-colors"
            >
              <Heart className={`w-4.5 h-4.5 ${isFavorite ? 'text-red-500 fill-red-500' : 'text-gray-900'}`} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share offer"
              className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm text-gray-900 flex items-center justify-center shadow-md cursor-pointer hover:bg-white transition-colors"
            >
              <Share2 className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              aria-label="Report deal"
              className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm text-gray-700 hover:text-red-600 flex items-center justify-center shadow-md cursor-pointer hover:bg-white transition-colors"
              title="Report deal"
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="absolute bottom-4 left-4 flex items-center gap-2 flex-wrap">
          <span className="bg-red-500 text-white font-extrabold text-xs px-3 py-1.5 rounded-full shadow-md">
            {offer.discountText}
          </span>
          {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') && (
            <span className="bg-[#FFF3E0] text-[#E65100] border border-[#FFE0B2] font-black text-xs px-3 py-1 rounded-full shadow-md">
              🎂 Birthday Special
            </span>
          )}
        </div>
      </div>

      <div className="px-5 pt-5">
        {/* Merchant row */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
            <ImageWithFallback
              src={offer.logoUrl}
              alt={offer.merchantName}
              className="w-full h-full object-cover"
              fallbackType="logo"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-extrabold text-base text-gray-900 truncate">{offer.merchantName}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
                <MapPin className="w-3 h-3" />
                {offer.distance}
              </span>
              {offer.rating > 0 && (
                <span className="flex items-center gap-0.5 text-[11px] text-gray-500 font-medium">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  {offer.rating.toFixed(1)} ({offer.numReviews})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Address */}
        {offer.address && (
          <div className="flex items-start gap-2 mt-4 bg-white rounded-2xl border border-gray-100 p-3.5 shadow-2xs">
            <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="flex-1 text-xs text-gray-600 font-medium leading-relaxed">{offer.address}</p>
            <button
              type="button"
              onClick={handleCopyAddress}
              aria-label="Copy address"
              className="text-gray-400 hover:text-primary transition-colors cursor-pointer shrink-0"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Call & Directions */}
        <div className="grid grid-cols-2 gap-3 mt-3">
          <button
            type="button"
            onClick={handleCall}
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 hover:border-primary text-gray-800 font-bold text-xs py-3 rounded-2xl transition-colors cursor-pointer shadow-2xs"
          >
            <Phone className="w-4 h-4 text-primary" />
            Call
          </button>
          <button
            type="button"
            onClick={handleDirections}
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 hover:border-primary text-gray-800 font-bold text-xs py-3 rounded-2xl transition-colors cursor-pointer shadow-2xs"
          >
            <Navigation className="w-4 h-4 text-primary" />
            Direction
          </button>
        </div>

        <div className="h-px bg-gray-200 my-5" />

        {/* Offer details */}
        <h1 className="font-extrabold text-lg text-gray-900 leading-snug">{offer.title}</h1>
        {offer.description && (
          <p className="text-xs text-gray-600 leading-relaxed mt-2">{offer.description}</p>
        )}

        <div className="flex flex-wrap gap-2 mt-3">
          <span className="bg-red-50 text-red-600 text-[10px] font-extrabold px-3 py-1.5 rounded-full">
            {offer.discountText}
          </span>
          {!(offer.isBirthdayOffer || offer.targetAudience === 'birthday') && offer.dealsCount !== undefined && (
            <span className="flex items-center gap-1 bg-primary/10 text-primary text-[10px] font-extrabold px-3 py-1.5 rounded-full">
              <Ticket className="w-3 h-3" />
              {offer.dealsCount} coupons remaining
            </span>
          )}
        </div>

        {/* Pricing */}
        {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mt-4 flex items-center justify-center">
            <p className="text-xl font-black text-[#E65100]">
              {offer.discountText}
            </p>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mt-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-extrabold text-amber-700/70 uppercase tracking-wider">Original Price</p>
              <p className="text-base font-bold text-gray-500 line-through mt-0.5">{offer.originalPrice}</p>
            </div>
            <div className="w-px h-10 bg-amber-200" />
            <div className="text-right">
              <p className="text-[10px] font-extrabold text-amber-700/70 uppercase tracking-wider">Offer Price</p>
              <p className="text-xl font-black text-[#0e373b] mt-0.5">{offer.offerPrice}</p>
            </div>
          </div>
        )}

        {/* Expiry banner */}
        {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') ? (
          <div className="flex items-center justify-center bg-[#FFF3E0] border border-[#E65100]/30 rounded-2xl py-3 px-4 mt-3">
            <p className="text-sm font-bold text-[#E65100]">
              🎂 Birthday Special • {offer.daysLeftCount > 1 ? `${offer.daysLeftCount} days left to claim` : offer.daysLeftCount === 1 ? '1 day left to claim' : '7 Days to Claim'}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-center bg-[#E8F1EC] border border-[#0e373b]/30 rounded-2xl py-3 px-4 mt-3">
            <p className="text-sm font-semibold text-[#0e373b]">
              {offer.noExpiry
                ? 'No Expiry • Celebrate Your Special Deal'
                : offer.daysLeftCount > 1
                ? `${offer.daysLeftCount} days left to claim`
                : offer.daysLeftCount === 1
                ? '1 day left to claim'
                : 'Claim expires today'}
            </p>
          </div>
        )}

        {/* Redemption period */}
        <div className="mt-5">
          <h3 className="font-extrabold text-sm text-gray-900 mb-2">Redemption Period</h3>
          <div className="flex items-center gap-2 bg-white border border-gray-100 rounded-2xl p-3.5 shadow-2xs">
            <CalendarCheck className="w-4 h-4 text-primary shrink-0" />
            <p className="text-xs text-gray-600 font-medium">
              {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') ? 'Redemption Validity: ' : 'Redeem Before: '}
              <span className="font-extrabold text-gray-900">
                {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') ? '60 Days after Claim' : offer.redemptionDate}
              </span>
            </p>
          </div>
        </div>

        {/* Report Deal Button */}
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="text-xs font-bold text-gray-400 hover:text-red-500 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Report this Deal</span>
          </button>
        </div>

        {/* Reviews */}
        {(() => {
          const bId = (offer as any).businessId || (offer as any).merchantId || (offer as any).business?._id || '';
          return bId ? (
            <ReviewsSection
              businessId={bId}
              businessName={offer.merchantName}
              dealId={offer.id}
            />
          ) : null;
        })()}
      </div>

      </div>

      {/* Pinned bottom action matching mobile user app */}
      <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white border-t border-gray-100 px-5 py-3.5 z-20 shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          disabled={isClaiming}
          onClick={async () => {
            if (!requireAuth()) {
              showToast('Please log in to claim this offer');
              return;
            }
            const isPurchased = isLtoPurchased(offer.id);
            if (isPurchased) {
              const existingP = getLtoPurchase(offer.id);
              if (existingP) {
                setActiveLtoPurchase(existingP);
              }
              setCurrentView('lto-qr');
            } else {
              setIsClaiming(true);
              try {
                const res = await claimLtoDeal(offer.id);
                if (res.success && res.purchase) {
                  setActiveLtoPurchase(res.purchase);
                  showToast(res.message || 'Offer claimed successfully!');
                  setCurrentView('lto-qr');
                } else {
                  showToast(res.message || 'Could not claim coupon. Please try again.');
                }
              } catch (e: any) {
                showToast(e?.message || 'Failed to claim coupon.');
              } finally {
                setIsClaiming(false);
              }
            }
          }}
          className="w-full bg-[#0e373b] hover:bg-[#144b50] text-[#73d92e] font-extrabold text-lg py-3.5 rounded-full transition-all active:scale-98 shadow-md cursor-pointer flex items-center justify-center gap-2 disabled:opacity-75"
        >
          {isClaiming ? (
            <div className="w-5 h-5 border-2 border-[#73d92e] border-t-transparent rounded-full animate-spin" />
          ) : (
            isLtoPurchased(offer.id) ? 'Redeem Coupon' : 'Claim Coupon'
          )}
        </button>
      </div>

      {/* Report Deal Modal */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h4 className="text-base font-bold text-gray-900">Report Deal</h4>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsReporting(true);
                try {
                  await reportDeal(offer.id, reportReason, reportDetails);
                  setIsReportModalOpen(false);
                  setReportDetails('');
                } finally {
                  setIsReporting(false);
                }
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Reason for Reporting
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-800 bg-white"
                >
                  <option value="Inaccurate Information">Inaccurate Information</option>
                  <option value="Expired or Not Honored">Expired or Not Honored</option>
                  <option value="Inappropriate Content">Inappropriate Content</option>
                  <option value="Suspected Scam or Fraud">Suspected Scam or Fraud</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Details (Optional)
                </label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide additional details..."
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs text-gray-800 resize-none outline-none"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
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
