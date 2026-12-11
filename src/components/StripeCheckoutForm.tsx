import React, { useState, useEffect } from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { 
  Elements, 
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe, 
  useElements,
  PaymentRequestButtonElement
} from '@stripe/react-stripe-js';
import { Lock, ShieldCheck, AlertCircle } from 'lucide-react';
import { API_BASE_URL } from '../utils/imageUtils';

let cachedStripePromise: Promise<Stripe | null> | null = null;
const getStripePromise = (): Promise<Stripe | null> => {
  if (!cachedStripePromise) {
    cachedStripePromise = fetch(`${API_BASE_URL}/admin/settings/public`)
      .then((res) => res.json())
      .then((data) => {
        const key = data?.stripePublishableKey;
        if (!key) {
          console.error('Stripe publishable key not returned by backend');
          cachedStripePromise = null;
          return null;
        }
        return loadStripe(key);
      })
      .catch((err) => {
        console.error('Failed to fetch Stripe publishable key from backend:', err);
        cachedStripePromise = null;
        return null;
      });
  }
  return cachedStripePromise;
};

const CARD_ELEMENT_STYLE = {
  style: {
    base: {
      fontSize: '14px',
      color: '#111827',
      fontFamily: 'Inter, system-ui, sans-serif',
      '::placeholder': { color: '#9CA3AF' },
    },
    invalid: { color: '#EF4444' },
  },
};

interface StripeFormContentProps {
  amount: number;
  subtotalAmount?: number;
  cashbackToUse?: number;
  dishName?: string;
  dealId?: string;
  businessId?: string;
  orderType?: string;
  discountAmount?: number;
  appliedOffer?: any;
  receiptEmail?: string;
  items?: any[];
  token?: string | null;
  onSuccess: (paymentIntentId: string) => void;
  onCancel?: () => void;
  onProcessingChange?: (processing: boolean) => void;
  showCancel?: boolean;
}

export const StripeFormContent: React.FC<StripeFormContentProps> = ({
  amount,
  subtotalAmount,
  cashbackToUse,
  dishName,
  dealId,
  businessId,
  orderType,
  discountAmount,
  appliedOffer,
  receiptEmail,
  items,
  token,
  onSuccess,
  onCancel,
  onProcessingChange,
  showCancel = false,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentRequest, setPaymentRequest] = useState<any>(null);

  const setProcessing = (val: boolean) => {
    setIsProcessing(val);
    onProcessingChange?.(val);
  };

  const createBackendIntent = async (): Promise<{ clientSecret: string; paymentIntentId: string }> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Backend expects pre-tax, pre-cashback subtotal as `amount` (mirrors iOS & Android)
    const intentAmount = typeof subtotalAmount === 'number' && subtotalAmount > 0 ? subtotalAmount : amount;

    const payload: Record<string, any> = {
      dealId: dealId || undefined,
      businessId: businessId || undefined,
      amount: Number(intentAmount.toFixed(2)),
      cashbackToUse: cashbackToUse && cashbackToUse > 0 ? Number(cashbackToUse.toFixed(2)) : undefined,
      receiptEmail: receiptEmail || undefined,
      items: items || undefined,
      orderType: orderType || undefined,
      discountAmount: discountAmount && discountAmount > 0 ? Number(discountAmount.toFixed(2)) : undefined,
      appliedOffer: appliedOffer || undefined,
      currency: 'cad',
    };

    const response = await fetch(`${API_BASE_URL}/payments/create-intent`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.clientSecret) {
      throw new Error(data.message || 'Unable to initialize payment. Please try again.');
    }

    const clientSecret: string = data.clientSecret;
    const paymentIntentId =
      clientSecret === 'CASHBACK_FULL_PAYMENT'
        ? 'CASHBACK_FULL_PAYMENT'
        : clientSecret.includes('_secret_')
          ? clientSecret.split('_secret_')[0]
          : clientSecret;

    return { clientSecret, paymentIntentId };
  };

  useEffect(() => {
    if (!stripe || amount <= 0) return;

    const pr = stripe.paymentRequest({
      country: 'CA',
      currency: 'cad',
      total: { label: dishName || 'Food Order', amount: Math.round(amount * 100) },
      requestPayerName: true,
      requestPayerEmail: true,
    });

    pr.canMakePayment().then((result) => {
      if (result) setPaymentRequest(pr);
    });

    pr.on('paymentmethod', async (ev) => {
      setProcessing(true);
      setErrorMessage(null);
      try {
        const { clientSecret, paymentIntentId } = await createBackendIntent();
        if (clientSecret === 'CASHBACK_FULL_PAYMENT') {
          ev.complete('success');
          setProcessing(false);
          onSuccess('CASHBACK_FULL_PAYMENT');
          return;
        }
        const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
          clientSecret,
          { payment_method: ev.paymentMethod.id },
          { handleActions: false }
        );
        if (confirmError) {
          ev.complete('fail');
          setErrorMessage(confirmError.message || 'Apple Pay confirmation failed.');
          setProcessing(false);
          return;
        }
        ev.complete('success');
        if (paymentIntent?.status === 'requires_action') {
          const { error: actionError } = await stripe.confirmCardPayment(clientSecret);
          if (actionError) {
            setErrorMessage(actionError.message || 'Authentication failed.');
            setProcessing(false);
            return;
          }
        }
        setProcessing(false);
        onSuccess(paymentIntent?.id || paymentIntentId);
      } catch (err: any) {
        ev.complete('fail');
        setErrorMessage(err?.message || 'Payment failed.');
        setProcessing(false);
      }
    });
  }, [stripe, amount, dishName]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) {
      setErrorMessage('Card Element failed to load.');
      return;
    }

    setProcessing(true);
    setErrorMessage(null);

    try {
      const { clientSecret, paymentIntentId } = await createBackendIntent();

      if (clientSecret === 'CASHBACK_FULL_PAYMENT') {
        setProcessing(false);
        onSuccess('CASHBACK_FULL_PAYMENT');
        return;
      }

      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardNumberElement,
      });

      if (error || !paymentMethod) {
        setErrorMessage(error?.message || 'Please check your card details.');
        setProcessing(false);
        return;
      }

      const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethod.id,
      });

      if (confirmError) {
        setErrorMessage(confirmError.message || 'Card confirmation failed.');
        setProcessing(false);
        return;
      }

      setProcessing(false);
      onSuccess(paymentIntent?.id || paymentIntentId);
    } catch (err: any) {
      setErrorMessage(err?.message || 'An unexpected error occurred.');
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Payment Method Section */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-sm text-gray-900">Payment Method</h2>
          <div className="flex items-center gap-1 text-[10px] text-gray-400 font-medium">
            <Lock className="w-3 h-3" />
            <span>Secured by Stripe</span>
          </div>
        </div>

        {/* Apple Pay / Google Pay (only shown when supported by browser/device) */}
        {paymentRequest && (
          <>
            <PaymentRequestButtonElement options={{ paymentRequest }} />
            <div className="flex items-center my-4">
              <div className="flex-grow border-t border-gray-200" />
              <span className="mx-3 text-[10px] text-gray-400 font-bold uppercase tracking-widest">or pay with card</span>
              <div className="flex-grow border-t border-gray-200" />
            </div>
          </>
        )}

        {/* Card Number */}
        <div className="mb-3">
          <label className="block text-[11px] font-bold text-gray-500 mb-1.5">Card Number</label>
          <div className="border border-gray-200 rounded-xl px-3.5 py-3.5 bg-gray-50 focus-within:border-[#0e373b] focus-within:ring-1 focus-within:ring-[#0e373b] transition-all">
            <CardNumberElement options={CARD_ELEMENT_STYLE} />
          </div>
        </div>

        {/* Expiry + CVC Row */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 mb-1.5">Expires</label>
            <div className="border border-gray-200 rounded-xl px-3.5 py-3.5 bg-gray-50 focus-within:border-[#0e373b] focus-within:ring-1 focus-within:ring-[#0e373b] transition-all">
              <CardExpiryElement options={CARD_ELEMENT_STYLE} />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-500 mb-1.5">CVC / CVV</label>
            <div className="border border-gray-200 rounded-xl px-3.5 py-3.5 bg-gray-50 focus-within:border-[#0e373b] focus-within:ring-1 focus-within:ring-[#0e373b] transition-all">
              <CardCvcElement options={CARD_ELEMENT_STYLE} />
            </div>
          </div>
        </div>
      </div>

      {/* Submit button (for inline use) */}
      <button
        type="submit"
        id="stripe-pay-btn"
        disabled={!stripe || isProcessing}
        className="hidden"
        aria-hidden="true"
      />

      {/* Visible Pay button shown when showCancel is true (modal mode) */}
      {showCancel && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs py-3.5 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!stripe || isProcessing}
            className="flex-2 bg-[#0e373b] hover:bg-[#155e63] text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Processing...</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Pay ${amount.toFixed(2)}</span>
              </span>
            )}
          </button>
        </div>
      )}

      <div className="text-center text-[10px] text-gray-400 font-medium flex items-center justify-center gap-1 pb-1">
        <ShieldCheck className="w-3 h-3 text-emerald-600" />
        <span>Secured by Stripe</span>
      </div>
    </form>
  );
};

/* ─── Inline checkout wrapper (used by LTO & Cart checkout views) ─── */
export const InlineStripeCheckout: React.FC<{
  amount: number;
  subtotalAmount?: number;
  cashbackToUse?: number;
  dishName?: string;
  dealId?: string;
  businessId?: string;
  orderType?: string;
  discountAmount?: number;
  appliedOffer?: any;
  receiptEmail?: string;
  items?: any[];
  token?: string | null;
  onSuccess: (paymentIntentId: string) => void;
  onProcessingChange?: (processing: boolean) => void;
}> = ({
  amount,
  subtotalAmount,
  cashbackToUse,
  dishName,
  dealId,
  businessId,
  orderType,
  discountAmount,
  appliedOffer,
  receiptEmail,
  items,
  token,
  onSuccess,
  onProcessingChange,
}) => (
  <Elements stripe={getStripePromise()}>
    <StripeFormContent
      amount={amount}
      subtotalAmount={subtotalAmount}
      cashbackToUse={cashbackToUse}
      dishName={dishName}
      dealId={dealId}
      businessId={businessId}
      orderType={orderType}
      discountAmount={discountAmount}
      appliedOffer={appliedOffer}
      receiptEmail={receiptEmail}
      items={items}
      token={token}
      onSuccess={onSuccess}
      onProcessingChange={onProcessingChange}
    />
  </Elements>
);

/* ─── Legacy modal wrapper (kept for backward compat) ─── */
export const StripeCheckoutFormModal: React.FC<{
  isOpen: boolean;
  amount: number;
  restaurantName?: string;
  dishName?: string;
  onSuccess: (paymentIntentId: string) => void;
  onClose: () => void;
}> = ({ isOpen, amount, restaurantName, dishName, onSuccess, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-black/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-3">
      <div className="bg-white w-full rounded-[2rem] p-5 shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center pb-3.5 mb-4 border-b border-gray-100">
          <div>
            <p className="text-xs font-bold text-gray-500">{restaurantName}</p>
            {dishName && <p className="text-[11px] text-gray-400 truncate max-w-[200px]">{dishName}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <Elements stripe={getStripePromise()}>
          <StripeFormContent
            amount={amount}
            dishName={dishName}
            onSuccess={onSuccess}
            onCancel={onClose}
            showCancel={true}
          />
        </Elements>
      </div>
    </div>
  );
};
