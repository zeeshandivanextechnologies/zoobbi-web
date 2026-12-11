import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, CheckCircle2, Lock, RefreshCw, Wallet, Check } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { InlineStripeCheckout } from '../components/StripeCheckoutForm';
import { API_BASE_URL } from '../utils/imageUtils';


function parseMoney(value: string): number {
  const parsed = parseFloat(String(value).replace(/[^0-9.]/g, ''));
  return isNaN(parsed) ? 0 : parsed;
}

export const LTOCheckoutView: React.FC = () => {
  const {
    selectedLtoDeal,
    setCurrentView,
    purchaseLtoDeal,
    user,
    showToast,
    requireAuth,
    token,
    cashbackBalance,
    updateCashbackBalance,
  } = useApp();

  const [email, setEmail] = useState<string>(user?.email || '');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [useCashback, setUseCashback] = useState<boolean>(false);
  const [confirmedLtoOrder, setConfirmedLtoOrder] = useState<{
    orderId: string;
    title: string;
    merchantName: string;
    totalPaid: number;
    cashbackUsed?: number;
    qrCode?: string;
  } | null>(null);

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

  const originalPrice = parseMoney(offer.originalPrice);
  const offerPrice = parseMoney(offer.offerPrice);
  const discount = Math.max(originalPrice - offerPrice, 0);
  const gstRate = typeof offer.taxPercentage === 'number' ? offer.taxPercentage : 13.0;
  const pstRate = typeof offer.pstPercentage === 'number' ? offer.pstPercentage : 0.0;
  const gst = offerPrice * (gstRate / 100);
  const pst = offerPrice * (pstRate / 100);
  const total = offerPrice + gst + pst;
  const isFree = total <= 0;

  const appliedCashback = useCashback && cashbackBalance > 0 ? Math.min(cashbackBalance, total) : 0;
  const payableTotal = Math.max(0, Math.round((total - appliedCashback) * 100) / 100);

  const handleClaimFreeLto = async () => {
    if (!requireAuth()) return;
    setIsProcessing(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/payments/claim-lto`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ dealId: offer.id })
      });
      const data = await res.json();
      if (res.ok && (data.success || data.orderId || data.purchase)) {
        const confirmedId = data.orderId || data.purchase?.orderId || `ORD${Math.floor(100000 + Math.random() * 900000)}`;
        setOrderId(confirmedId);
        purchaseLtoDeal(offer.id);
        setConfirmedLtoOrder({
          orderId: confirmedId,
          title: offer.title,
          merchantName: offer.merchantName,
          totalPaid: 0,
          qrCode: data.purchase?.qrCode || data.qrCode
        });
        showToast('Offer claimed successfully!');
      } else {
        showToast(data.message || 'Failed to claim offer');
      }
    } catch (e: any) {
      showToast(e.message || 'Network error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaymentSuccess = async (paymentIntentId: string) => {
    setIsProcessing(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/payments/verify`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          dealId: offer.id,
          businessId: offer.businessId,
          clientSecret: paymentIntentId,
          paymentMethod: paymentIntentId === 'CASHBACK_FULL_PAYMENT' ? 'Cashback' : 'Card',
          receiptEmail: email || user?.email || '',
          pickupType: 'Standard',
          pickupTime: 'Standard (approx. 15-20 mins)',
          amount: payableTotal,
          cashbackUsed: appliedCashback
        })
      });
      const data = await res.json();
      if (res.ok && (data.success || data.orderId || data.purchase)) {
        const confirmedId = data.orderId || data.purchase?.orderId || `ORD${Math.floor(100000 + Math.random() * 900000)}`;
        setOrderId(confirmedId);
        purchaseLtoDeal(offer.id);
        setConfirmedLtoOrder({
          orderId: confirmedId,
          title: offer.title,
          merchantName: offer.merchantName,
          totalPaid: payableTotal,
          cashbackUsed: appliedCashback,
          qrCode: data.purchase?.qrCode || data.qrCode
        });

        if (appliedCashback > 0) {
          const newBal = Math.max(0, Math.round((cashbackBalance - appliedCashback) * 100) / 100);
          updateCashbackBalance(newBal);
        }

        showToast('Payment successful!');
      } else {
        showToast(data.message || 'Payment verification failed');
      }
    } catch (e: any) {
      showToast(e.message || 'Network error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayClick = () => {
    if (!requireAuth()) return;
    if (isFree) {
      handleClaimFreeLto();
      return;
    }
    if (payableTotal === 0) {
      handlePaymentSuccess('CASHBACK_FULL_PAYMENT');
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      showToast('Please enter a valid email address');
      return;
    }
    // Trigger the hidden submit button inside the inline form
    const btn = document.getElementById('stripe-pay-btn') as HTMLButtonElement | null;
    if (btn) btn.click();
  };

  // Payment success screen
  if (orderId) {
    const successData = confirmedLtoOrder || {
      orderId: orderId,
      title: offer.title,
      merchantName: offer.merchantName,
      totalPaid: payableTotal,
      cashbackUsed: appliedCashback
    };

    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 pb-28 animate-fade-in text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mb-5">
          <CheckCircle2 className="w-11 h-11 text-emerald-500" />
        </div>

        <h1 className="text-xl font-extrabold text-gray-900">
          {isFree ? 'Offer Claimed!' : 'Payment Successful!'}
        </h1>
        <p className="text-xs text-gray-500 mt-1.5 max-w-[260px]">
          Your offer has been {isFree ? 'claimed' : 'purchased'}. Show the QR code at the merchant to redeem it.
        </p>

        <div className="w-full bg-white rounded-3xl border border-gray-100 shadow-soft p-4 mt-6 space-y-3 text-left">
          <div className="flex justify-between items-start gap-3">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Item</span>
            <span className="text-xs font-extrabold text-gray-900 text-right">{successData.title}</span>
          </div>
          <div className="flex justify-between items-center gap-3">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Merchant</span>
            <span className="text-xs font-extrabold text-gray-900 text-right">{successData.merchantName}</span>
          </div>
          <div className="flex justify-between items-center gap-3">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Order ID</span>
            <span className="text-[11px] font-mono font-bold text-gray-700 text-right truncate">{successData.orderId}</span>
          </div>
          {successData.cashbackUsed && successData.cashbackUsed > 0 ? (
            <div className="flex justify-between items-center gap-3">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Cashback Used</span>
              <span className="text-xs font-extrabold text-emerald-700 text-right">-${successData.cashbackUsed.toFixed(2)}</span>
            </div>
          ) : null}
          <div className="h-px bg-gray-100" />
          <div className="flex justify-between items-center gap-3">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Total Paid</span>
            <span className="text-base font-black text-[#0e373b]">${successData.totalPaid.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCurrentView('lto-qr')}
          className="w-full bg-[#0e373b] hover:bg-[#155e63] text-white font-extrabold text-sm py-3.5 rounded-2xl mt-6 transition-all active:scale-98 shadow-md cursor-pointer"
        >
          View Redeem QR
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-[140px]">
      <div className="animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-5 pb-4">
          <button
            type="button"
            onClick={() => setCurrentView('lto-detail')}
            aria-label="Go back"
            className="w-9 h-9 rounded-full bg-white border border-gray-100 text-gray-900 flex items-center justify-center shadow-sm cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg font-extrabold text-gray-900">Checkout</h1>
        </div>

        <div className="px-5 space-y-4">
          {/* Deal info card */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl overflow-hidden bg-gray-100 shrink-0">
              <ImageWithFallback
                src={offer.logoUrl}
                alt={offer.merchantName}
                className="w-full h-full object-cover"
                fallbackType="logo"
              />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm text-gray-900 truncate">{offer.merchantName}</p>
              <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{offer.title}</p>
            </div>
          </div>

          {/* Offer summary */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4">
            <h2 className="font-extrabold text-sm text-gray-900 mb-3">Offer Summary</h2>
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-medium">Item Subtotal</span>
                <span className="text-gray-900 font-semibold">${originalPrice.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 font-medium">Discount</span>
                  <span className="text-emerald-600 font-bold">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-medium">{pstRate > 0 ? `GST/HST (${gstRate % 1 === 0 ? gstRate : gstRate.toFixed(1)}%)` : `Tax (${gstRate % 1 === 0 ? gstRate : gstRate.toFixed(1)}%)`}</span>
                <span className="text-gray-900 font-bold">${gst.toFixed(2)}</span>
              </div>
              {(pstRate > 0 || pst > 0) && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 font-medium">PST ({pstRate % 1 === 0 ? pstRate : pstRate.toFixed(1)}%)</span>
                  <span className="text-gray-900 font-bold">${pst.toFixed(2)}</span>
                </div>
              )}

              {/* Cashback Balance Option */}
              {cashbackBalance > 0 && !isFree && (
                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between bg-[#f8fafb] p-3 rounded-2xl border border-gray-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Wallet className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-gray-900">Use Cashback Balance</p>
                        <p className="text-[10px] text-gray-500 font-medium">
                          Available: <span className="font-bold text-emerald-600">${cashbackBalance.toFixed(2)}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUseCashback(!useCashback)}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer ${
                        useCashback ? 'bg-emerald-500' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full shadow-xs transition-transform duration-200 ${
                          useCashback ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* Applied Cashback Row */}
              {appliedCashback > 0 && (
                <div className="flex justify-between text-xs text-emerald-700 font-extrabold">
                  <span className="flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    Cashback Applied
                  </span>
                  <span>-${appliedCashback.toFixed(2)}</span>
                </div>
              )}

              <div className="h-px bg-gray-100 my-1" />
              <div className="flex justify-between items-center">
                <span className="text-sm font-extrabold text-gray-900">Total Price</span>
                <span className="text-lg font-black text-[#0e373b]">${payableTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Billing info */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4">
            <h2 className="font-extrabold text-sm text-gray-900 mb-3">Billing Information</h2>
            <label htmlFor="lto-billing-email" className="block text-[11px] font-bold text-gray-500 mb-1.5">
              Email Address
            </label>
            <input
              id="lto-billing-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#0e373b] focus:ring-1 focus:ring-[#0e373b] transition-all"
            />
            <p className="text-[10px] text-gray-400 mt-2">Your receipt and QR code will be sent to this email.</p>
          </div>

          {/* Payment Method / Inline payment form */}
          {!isFree && (
            payableTotal === 0 ? (
              <div className="bg-white rounded-3xl p-5 border border-emerald-200 shadow-xs text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-gray-900">Fully Covered by Cashback!</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Your cashback balance covers this deal completely.</p>
                </div>
                <button
                  id="stripe-pay-btn"
                  type="button"
                  onClick={() => handlePaymentSuccess('CASHBACK_FULL_PAYMENT')}
                  disabled={isProcessing}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl py-3.5 font-black text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Processing Payment...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Pay $0.00 with Cashback</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <InlineStripeCheckout
                amount={payableTotal}
                cashbackToUse={appliedCashback}
                dishName={offer.title}
                dealId={offer.id}
                receiptEmail={email || user?.email || ''}
                token={token}
                onSuccess={handlePaymentSuccess}
              />
            )
          )}
        </div>
      </div>

      {/* Pinned pay button */}
      <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white border-t border-gray-100 px-5 py-3.5 z-20 shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-gray-500">Total</span>
          <span className="text-base font-black text-gray-900">${payableTotal.toFixed(2)}</span>
        </div>
        <button
          type="button"
          disabled={isProcessing}
          onClick={handlePayClick}
          className="w-full bg-[#0e373b] hover:bg-[#155e63] disabled:opacity-60 text-white font-extrabold text-sm py-3.5 rounded-2xl transition-all active:scale-98 shadow-md cursor-pointer flex items-center justify-center gap-2"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>{isFree ? 'Claiming Offer...' : 'Processing Payment...'}</span>
            </>
          ) : isFree ? (
            <span>Claim Offer (Free)</span>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Pay ${payableTotal.toFixed(2)}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
