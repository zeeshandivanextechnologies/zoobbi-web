import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft, Plus, Trash2, ShoppingBag, ShoppingCart, ArrowRight, CheckCircle2, Lock,
  Clock, PackageCheck, ChevronRight, ChevronDown, ReceiptText, MapPin, Phone, RefreshCw,
  CreditCard, Navigation, Timer, AlertCircle, Zap, Check, Wallet, Star, Truck
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { InlineStripeCheckout } from '../components/StripeCheckoutForm';
import { API_BASE_URL, getDynamicImageUrl } from '../utils/imageUtils';
import { getUnifiedStoreOffers } from '../utils/cashbackUtils';
import type { CartItem } from '../types';

/* ─── Types ─── */
type OrderStatus = 'Pending' | 'Preparing' | 'Ready' | 'Picked Up' | 'Delivered' | 'Cancelled';
type FlowStep = 'cart-list' | 'order-options' | 'checkout' | 'order-confirmed';

interface OrderItem {
  name: string;
  qty: number;
  price: number;
  image?: string | null;
  selectedOptions?: string;
  specialInstructions?: string;
  toppings?: string;
}

interface PastOrder {
  id: string;
  restaurantId?: string;
  restaurantName: string;
  restaurantLogo: string | null;
  restaurantAddress?: string;
  restaurantPhone?: string;
  items: OrderItem[];
  total: number;
  subtotal?: number;
  tax?: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
  paymentMethod?: string;
  orderNumber?: string;
  pickupType?: string;
  orderType?: string;
  pickupTime?: string;
  note?: string;
}

/* ─── Status helpers ─── */
const STATUS_COLOR: Record<string, string> = {
  Pending:   'text-amber-500 bg-amber-50',
  Preparing: 'text-blue-500 bg-blue-50',
  Ready:     'text-emerald-600 bg-emerald-50',
  'Ready for Pickup': 'text-emerald-600 bg-emerald-50',
  'Picked Up': 'text-gray-500 bg-gray-100',
  Delivered: 'text-gray-500 bg-gray-100',
  Cancelled: 'text-red-400 bg-red-50',
};

const STATUS_ICON: Record<string, React.FC<{ className?: string }>> = {
  Pending:   Clock,
  Preparing: Clock,
  Ready:     PackageCheck,
  'Ready for Pickup': PackageCheck,
  'Picked Up': PackageCheck,
  Delivered: PackageCheck,
  Cancelled: Trash2,
};

const STATUS_STEPS = ['Pending', 'Preparing', 'Ready', 'Picked Up'];

function formatRelativeTime(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Today, ${new Date(isoDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  if (hrs < 48) return `Yesterday, ${new Date(isoDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/* ─────────────── ORDER DETAIL VIEW ─────────────── */
const OrderDetailView: React.FC<{ order: PastOrder; onBack: () => void }> = ({ order, onBack }) => {
  const normalizedStatus = (order.status === 'Delivered' || order.status === 'Picked Up') ? 'Picked Up' : order.status;
  const StatusIcon = STATUS_ICON[order.status] || STATUS_ICON[normalizedStatus] || Clock;
  const stepIndex = STATUS_STEPS.indexOf(normalizedStatus);

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 animate-fade-in text-gray-800">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#f8fafb] px-5 pt-5 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-white border border-gray-100 flex items-center justify-center shadow-xs cursor-pointer hover:bg-gray-50 active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-[#002124]">Order Details</h1>
            {order.orderNumber && (
              <p className="text-[11px] text-gray-400 font-medium">#{order.orderNumber}</p>
            )}
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 space-y-4">
        {/* Status Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] text-gray-400 font-semibold">{order.restaurantName}</p>
              <p className="text-sm font-extrabold text-gray-900 mt-0.5">
                {order.items.map(i => i.name).join(', ')}
              </p>
            </div>
            <span className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${STATUS_COLOR[order.status] || 'text-gray-600 bg-gray-50'}`}>
              <StatusIcon className="w-3.5 h-3.5" />
              {order.status === 'Delivered' ? 'Picked Up' : order.status}
            </span>
          </div>

          {/* Progress stepper: Pending -> Preparing -> Ready -> Picked Up */}
          {order.status !== 'Cancelled' && (
            <div className="relative flex items-center justify-between mt-2">
              <div className="absolute left-0 right-0 top-3.5 h-0.5 bg-gray-100 -z-0" />
              <div
                className="absolute left-0 top-3.5 h-0.5 bg-[#0e373b] -z-0 transition-all duration-500"
                style={{ width: `${Math.min((Math.max(stepIndex, 0) / (STATUS_STEPS.length - 1)) * 100, 100)}%` }}
              />
              {STATUS_STEPS.map((step, i) => {
                const done = i <= stepIndex;
                return (
                  <div key={step} className="flex flex-col items-center gap-1.5 z-10">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                        done
                          ? 'bg-[#0e373b] border-[#0e373b]'
                          : 'bg-white border-gray-200'
                      }`}
                    >
                      {done
                        ? <CheckCircle2 className="w-4 h-4 text-white" />
                        : <div className="w-2 h-2 rounded-full bg-gray-300" />}
                    </div>
                    <span className={`text-[9px] font-bold text-center ${done ? 'text-[#0e373b]' : 'text-gray-400'}`}>
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Estimated Pickup Card */}
        {order.status !== 'Cancelled' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4 space-y-3">
            <div className="flex items-center gap-4">
              <Clock className="w-7 h-7 text-[#5A6B7C] shrink-0" />
              <div className="w-[1px] h-9 bg-gray-200" />
              <div>
                <p className="text-xs font-medium text-gray-500">Estimated Pickup</p>
                <p className="text-base font-black text-[#0e373b]">
                  {(() => {
                    const raw = (order.pickupTime || '').trim();
                    if (raw && (raw.toUpperCase().includes('AM') || raw.toUpperCase().includes('PM'))) {
                      return raw;
                    }
                    const digits = raw.replace(/\D/g, '');
                    const mins = digits ? parseInt(digits, 10) : 15;
                    const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
                    const estDate = new Date(orderDate.getTime() + mins * 60 * 1000);
                    return estDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                  })()}
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
              <span className="text-gray-500 font-medium">Order Option</span>
              {(order.orderType || '').toLowerCase().includes('here') ? (
                <span className="font-extrabold text-[#0e373b] bg-[#e8f5f0] px-2.5 py-1 rounded-full">
                  🍽️ For Here (Eat at restaurant)
                </span>
              ) : (order.orderType || '').toLowerCase().includes('skip') ? (
                <span className="font-extrabold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                  ⚡ Skip the line (Priority • In-Store)
                </span>
              ) : (
                <span className="font-extrabold text-[#0e373b] bg-[#e8f0f1] px-2.5 py-1 rounded-full">
                  🛍️ Takeout Order
                </span>
              )}
            </div>
          </div>
        )}

        {/* Restaurant Info & Actions */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4 space-y-3.5">
          <h2 className="text-xs font-extrabold text-gray-900 uppercase tracking-wide">Restaurant</h2>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
              <ImageWithFallback
                src={order.restaurantLogo}
                alt={order.restaurantName}
                className="w-full h-full object-cover"
                fallbackType="logo"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-extrabold text-gray-900 truncate">{order.restaurantName}</p>
              <p className="text-xs text-gray-500 font-medium flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#0e373b] shrink-0" />
                <span className="truncate">{order.restaurantAddress || '123 Main Street, Toronto, ON'}</span>
              </p>
            </div>
          </div>

          {/* Action Buttons: Call & Directions */}
          <div className="flex items-center gap-2.5 pt-1">
            <a
              href={`tel:${order.restaurantPhone || '+14165550101'}`}
              className="flex-1 flex items-center justify-center gap-2 text-xs font-bold text-[#0e373b] bg-[#0e373b]/8 hover:bg-[#0e373b]/15 py-2.5 px-3 rounded-xl cursor-pointer transition-all border border-[#0e373b]/10 truncate"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span className="truncate">{order.restaurantPhone || 'Call Restaurant'}</span>
            </a>

            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.restaurantAddress || order.restaurantName)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 text-xs font-bold text-white bg-[#0e373b] hover:bg-[#144b50] py-2.5 px-3 rounded-xl cursor-pointer transition-all shadow-xs"
            >
              <Navigation className="w-4 h-4 shrink-0" />
              <span>Directions</span>
            </a>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4">
          <h2 className="text-xs font-extrabold text-gray-900 mb-3 uppercase tracking-wide">Order Items</h2>
          <div className="space-y-3 divide-y divide-gray-50">
            {order.items.map((item, idx) => (
              <div key={idx} className="pt-2.5 first:pt-0 flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 mt-0.5">
                  <ImageWithFallback
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    fallbackType="food"
                    itemName={item.name}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-extrabold text-gray-900 leading-tight">{item.name}</p>
                  <p className="text-[11px] text-gray-400 font-semibold mt-0.5">Qty: {item.qty}</p>
                  {(item.selectedOptions || item.toppings) && (
                    <div className="mt-1.5 bg-[#f2f4f5] px-2.5 py-1.5 rounded-xl border border-gray-100">
                      <p className="text-[11px] text-[#0e373b] font-medium leading-relaxed">
                        <span className="font-bold">Customizations:</span> {item.selectedOptions || item.toppings}
                      </p>
                    </div>
                  )}
                  {item.specialInstructions && (
                    <p className="text-[10px] text-gray-500 italic mt-1">
                      Note: {item.specialInstructions}
                    </p>
                  )}
                </div>
                <p className="text-sm font-extrabold text-gray-900 shrink-0 font-mono">
                  ${(item.price).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Summary */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4">
          <h2 className="text-xs font-extrabold text-gray-900 mb-3 uppercase tracking-wide">Payment Summary</h2>
          <div className="space-y-2 text-xs">
            {order.subtotal !== undefined && (
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span className="font-bold text-gray-800">${order.subtotal.toFixed(2)}</span>
              </div>
            )}
            {order.tax !== undefined && (
              <div className="flex justify-between text-gray-500">
                <span>Tax & Fees</span>
                <span className="font-bold text-gray-800">${order.tax.toFixed(2)}</span>
              </div>
            )}
            {order.paymentMethod && (
              <div className="flex justify-between text-gray-500">
                <span>Payment</span>
                <span className="font-bold text-gray-800">{order.paymentMethod}</span>
              </div>
            )}
            <div className="border-t border-gray-100 pt-2 flex justify-between items-center">
              <span className="text-sm font-extrabold text-gray-900">Total</span>
              <span className="text-base font-black text-[#0e373b]">${order.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Cancel & Refund Order Button if Pending */}
        {order.status === 'Pending' && (
          <div className="pt-2">
            <button
              type="button"
              onClick={async () => {
                if (window.confirm('Cancel this order and request a refund?')) {
                  const res = await (window as any).__cancelAndRefundOrder?.(order.id);
                  if (res?.success) {
                    onBack();
                  }
                }
              }}
              className="w-full py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-600 font-extrabold text-xs transition-colors cursor-pointer border border-red-200"
            >
              Cancel & Refund Order
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ─────────────── MY ORDERS TAB ─────────────── */
const MyOrdersTab: React.FC<{ onSelectOrder: (order: PastOrder) => void }> = ({ onSelectOrder }) => {
  const { user, isLoggedIn, token, setShowAuthModal, restaurants } = useApp();
  const [orders, setOrders] = useState<PastOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    if (!isLoggedIn || !token) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const endpoints = [
        `${API_BASE_URL}/payments/purchases`,
        `${API_BASE_URL}/orders?userId=${user?._id || ''}`,
        `${API_BASE_URL}/orders/user/${user?._id || 'guest'}`,
      ];

      let fetched: PastOrder[] = [];

      for (const endpoint of endpoints) {
        try {
          const res = await fetch(endpoint, {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
          });

          if (res.ok) {
            const data = await res.json();
            const raw: any[] = data.purchases || data.orders || data.data || (Array.isArray(data) ? data : []);

            if (Array.isArray(raw) && raw.length > 0) {
              fetched = raw.map((o: any) => {
                const biz = o.deal?.business || o.business;
                const rest = restaurants.find(r => r.id === o.restaurantId || (biz && r.id === (biz._id || biz.id)));
                const logoRaw = biz?.logo || o.restaurantLogo || rest?.logo || null;
                const bizName = biz?.businessName || o.restaurantName || rest?.name || 'Restaurant';
                const bizAddress = biz?.formattedAddress || o.restaurantAddress || rest?.address;
                const bizPhone = biz?.phone || o.restaurantPhone || rest?.phone;

                const rawItems: any[] = o.items || o.orderItems || [];
                let items: OrderItem[] = [];
                if (rawItems.length > 0) {
                  items = rawItems.map((i: any) => ({
                    name: i.name || i.menuItemName || i.itemName || 'Item',
                    qty: i.quantity || i.qty || 1,
                    price: parseFloat(String(i.price || i.unitPrice || (i.total ? i.total / (i.quantity || 1) : 0))),
                    image: i.image || i.menuItem?.image || (o.deal?.images && o.deal.images[0]) || null,
                  }));
                } else if (o.deal) {
                  items = [{
                    name: o.deal.title || 'Special Deal',
                    qty: 1,
                    price: parseFloat(String(o.amount || o.deal.value || o.deal.price || 0)),
                    image: (o.deal.images && o.deal.images[0]) || null,
                  }];
                } else {
                  items = [{
                    name: o.itemName || 'Order Item',
                    qty: 1,
                    price: parseFloat(String(o.amount || o.total || 0)),
                    image: null,
                  }];
                }

                // Normalize status
                const rawStatus = (o.orderStatus || o.status || 'Pending').toLowerCase();
                let status: OrderStatus = 'Pending';
                if (rawStatus.includes('preparing')) status = 'Preparing';
                else if (rawStatus.includes('ready')) status = 'Ready';
                else if (rawStatus.includes('picked') || rawStatus.includes('deliver') || rawStatus.includes('complete') || rawStatus.includes('succeeded') || rawStatus.includes('paid')) status = 'Picked Up';
                else if (rawStatus.includes('cancel')) status = 'Cancelled';

                const totalVal = parseFloat(String(o.amount || o.totalAmount || o.total || o.grandTotal || 0));

                return {
                  id: o._id || o.id || String(Math.random()),
                  restaurantId: biz?._id || biz?.id || o.restaurantId || rest?.id,
                  restaurantName: bizName,
                  restaurantLogo: logoRaw ? getDynamicImageUrl(logoRaw) : null,
                  restaurantAddress: bizAddress,
                  restaurantPhone: bizPhone,
                  items,
                  total: totalVal > 0 ? totalVal : items.reduce((acc, it) => acc + it.price * it.qty, 0),
                  subtotal: o.subtotal ? parseFloat(String(o.subtotal)) : undefined,
                  tax: o.tax ? parseFloat(String(o.tax)) : undefined,
                  status,
                  createdAt: o.createdAt || new Date().toISOString(),
                  updatedAt: o.updatedAt,
                  paymentMethod: o.paymentMethod || 'Credit Card',
                  orderNumber: o.orderId || o.orderNumber || o._id?.slice(-6).toUpperCase(),
                  pickupType: o.pickupType || 'Standard',
                  orderType: o.orderType || 'Takeout',
                  pickupTime: o.pickupTime,
                  note: o.specialInstructions || o.note,
                } as PastOrder;
              });
              break;
            }
          }
        } catch {
          // ignore endpoint failure
        }
      }

      setOrders(fetched);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user, token, isLoggedIn]);

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-[#0e373b]/10 text-[#0e373b] flex items-center justify-center mb-4 shadow-xs">
          <ReceiptText className="w-8 h-8" />
        </div>
        <h3 className="font-extrabold text-base text-gray-900 mb-1.5">Sign In to View Orders</h3>
        <p className="text-xs text-gray-500 max-w-[240px] mb-5 leading-relaxed">
          Log in to your account to view your past orders, receipts, and live pickup status.
        </p>
        <button
          onClick={() => setShowAuthModal(true)}
          className="bg-[#0e373b] hover:bg-[#144b50] text-white px-6 py-3 rounded-2xl font-extrabold text-xs shadow-md transition-all active:scale-98 cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <RefreshCw className="w-6 h-6 text-[#0e373b] animate-spin" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4 text-gray-400">
          <ReceiptText className="w-8 h-8" />
        </div>
        <h3 className="font-extrabold text-base text-gray-900 mb-1">No Orders Yet</h3>
        <p className="text-xs text-gray-400 max-w-[240px]">
          When you place an order, you will be able to track its live status here.
        </p>
      </div>
    );
  }

  return (
    <div className="px-5 pt-3 space-y-3.5">
      {orders.map(order => {
        const StatusIcon = STATUS_ICON[order.status] || STATUS_ICON['Picked Up'] || Clock;
        return (
          <div
            key={order.id}
            onClick={() => onSelectOrder(order)}
            className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                  <ImageWithFallback
                    src={order.restaurantLogo}
                    alt={order.restaurantName}
                    className="w-full h-full object-cover"
                    fallbackType="logo"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm text-gray-900 leading-tight truncate">
                    {order.restaurantName}
                  </h4>
                  {order.restaurantAddress && (
                    <p className="text-[11px] text-gray-500 font-medium flex items-center gap-1 mt-0.5 truncate max-w-[190px]">
                      <MapPin className="w-3 h-3 text-[#0e373b] shrink-0" />
                      <span className="truncate">{order.restaurantAddress}</span>
                    </p>
                  )}
                  <span className="text-[10px] text-gray-400 font-medium block mt-0.5">
                    {formatRelativeTime(order.createdAt)}
                  </span>
                </div>
              </div>
              <span className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_COLOR[order.status] || 'text-gray-500 bg-gray-100'}`}>
                <StatusIcon className="w-3 h-3" />
                {order.status === 'Delivered' ? 'Picked Up' : order.status}
              </span>
            </div>

            <div className="border-t border-gray-50 pt-2.5 flex items-center justify-between">
              <div className="text-xs text-gray-500 font-medium truncate max-w-[200px]">
                {order.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
              </div>
              <div className="flex items-center gap-1">
                <span className="font-extrabold text-sm text-[#0e373b]">
                  ${order.total.toFixed(2)}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ─────────────── MAIN CART & BOOKING FLOW ─────────────── */
export const CartCheckoutView: React.FC = () => {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCartForRestaurant,
    setCurrentView,
    selectedRestaurant,
    setSelectedRestaurantId,
    requireAuth,
    restaurants,
    user,
    token,
    showToast,
    cashbackBalance,
    updateCashbackBalance,
    userCashbackPercent,
    cancelAndRefundOrder,
    targetCartRestaurantId,
    setTargetCartRestaurantId,
    itemDetailOriginView,
  } = useApp();

  React.useEffect(() => {
    (window as any).__cancelAndRefundOrder = cancelAndRefundOrder;
    return () => {
      delete (window as any).__cancelAndRefundOrder;
    };
  }, [cancelAndRefundOrder]);

  const [activeTab, setActiveTab] = useState<'cart' | 'orders'>('cart');
  const [flowStep, setFlowStep] = useState<FlowStep>('cart-list');
  const [selectedCartRestaurantId, setSelectedCartRestaurantId] = useState<string | null>(() => {
    return targetCartRestaurantId || null;
  });
  const [selectedOrder, setSelectedOrder] = useState<PastOrder | null>(null);

  // Sync selectedCartRestaurantId when targetCartRestaurantId changes (e.g. user clicked View Cart from a specific restaurant)
  useEffect(() => {
    if (targetCartRestaurantId) {
      setSelectedCartRestaurantId(targetCartRestaurantId);
    }
  }, [targetCartRestaurantId]);

  // Booking Flow State
  const [selectedOption, setSelectedOption] = useState<'Standard' | 'Schedule'>('Standard');
  const [orderType, setOrderType] = useState<'Takeout' | 'For Here'>('Takeout');
  const [selectedDateIndex, setSelectedDateIndex] = useState<number>(0);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('11:00 AM');
  const [showTimeDropdown, setShowTimeDropdown] = useState<boolean>(false);
  const [specialInstructions, setSpecialInstructions] = useState<string>('');
  const [receiptEmail, setReceiptEmail] = useState<string>(user?.email || '');
  const [receiptPhone, setReceiptPhone] = useState<string>(user?.mobile || (user as any)?.phone || '');
  const [confirmedOrderId, setConfirmedOrderId] = useState<string>('');
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [showCutoffModal, setShowCutoffModal] = useState<boolean>(false);
  const [cutoffModalMessage, setCutoffModalMessage] = useState<string>('');
  const [useCashback, setUseCashback] = useState<boolean>(false);
  const [confirmedOrderData, setConfirmedOrderData] = useState<{
    orderId: string;
    items: { name: string; quantity: number; selectedOptions?: string; price: number }[];
    restaurantName: string;
    restaurantAddress?: string;
    formattedPickupTime: string;
    orderType?: string;
    specialInstructions?: string;
    orderTotal: number;
    totalPaid: number;
    paymentMethod: string;
    cashbackEarned?: number;
    cashbackUsed?: number;
  } | null>(null);

  // Refresh live cashback wallet balance when entering checkout (matching iOS & Android)
  useEffect(() => {
    if (flowStep === 'checkout' && token) {
      fetch(`${API_BASE_URL}/users/cashback-wallet`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (data && typeof data.cashbackBalance === 'number') {
            updateCashbackBalance(data.cashbackBalance);
          }
        })
        .catch(() => {});
    }
  }, [flowStep, token]);

  const restFallback = selectedRestaurant || restaurants[0];

  // Group cart items by restaurantId
  const cartGroupedByRestaurant: { [restId: string]: { restaurantName: string; items: CartItem[] } } = useMemo(() => {
    const grouped: { [restId: string]: { restaurantName: string; items: CartItem[] } } = {};
    cart.forEach(item => {
      const rId = item.restaurantId || restFallback?.id || 'res-1';
      const rName = item.restaurantName || restFallback?.name || 'Restaurant';
      if (!grouped[rId]) {
        grouped[rId] = { restaurantName: rName, items: [] };
      }
      grouped[rId].items.push(item);
    });
    return grouped;
  }, [cart, restFallback]);

  const restaurantIds = Object.keys(cartGroupedByRestaurant);

  // Reset selectedCartRestaurantId if that restaurant is no longer in the cart
  useEffect(() => {
    if (selectedCartRestaurantId && !cartGroupedByRestaurant[selectedCartRestaurantId]) {
      setSelectedCartRestaurantId(null);
      if (targetCartRestaurantId) {
        setTargetCartRestaurantId(null);
      }
    }
  }, [selectedCartRestaurantId, cartGroupedByRestaurant, targetCartRestaurantId, setTargetCartRestaurantId]);

  // Active restaurant cart group for booking
  const activeRestaurantId = selectedCartRestaurantId || restaurantIds[0] || restFallback?.id || 'res-1';
  const activeCartGroup = cartGroupedByRestaurant[activeRestaurantId] || {
    restaurantName: restFallback?.name || 'Restaurant',
    items: cart,
  };

  const itemSubtotal = useMemo(() => {
    return activeCartGroup.items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
  }, [activeCartGroup.items]);

  // Active restaurant for dynamic hours & settings
  const activeRestaurant = useMemo(() => {
    return restaurants.find(r => r.id === activeRestaurantId) || selectedRestaurant || restaurants[0];
  }, [restaurants, activeRestaurantId, selectedRestaurant]);

  const fallbackGstRate = activeRestaurant?.defaultTaxPercentage ?? 13.0;
  const fallbackPstRate = activeRestaurant?.defaultPstPercentage ?? 0.0;

  const { gstAmount, pstAmount, effectiveGstRate, effectivePstRate, taxAmount } = useMemo(() => {
    if (!activeCartGroup.items.length || itemSubtotal <= 0) {
      return { gstAmount: 0, pstAmount: 0, effectiveGstRate: fallbackGstRate, effectivePstRate: fallbackPstRate, taxAmount: 0 };
    }
    let sumGst = 0;
    let sumPst = 0;
    for (const item of activeCartGroup.items) {
      const lineTotal = item.unitPrice * item.quantity;
      const itemGst = typeof item.menuItem.taxPercentage === 'number' ? item.menuItem.taxPercentage : fallbackGstRate;
      const itemPst = typeof item.menuItem.pstPercentage === 'number' ? item.menuItem.pstPercentage : fallbackPstRate;
      sumGst += lineTotal * (itemGst / 100);
      sumPst += lineTotal * (itemPst / 100);
    }
    const roundedGst = Math.round(sumGst * 100) / 100;
    const roundedPst = Math.round(sumPst * 100) / 100;
    const effGst = itemSubtotal > 0 ? Math.round((roundedGst / itemSubtotal) * 10000) / 100 : fallbackGstRate;
    const effPst = itemSubtotal > 0 ? Math.round((roundedPst / itemSubtotal) * 10000) / 100 : fallbackPstRate;
    return {
      gstAmount: roundedGst,
      pstAmount: roundedPst,
      effectiveGstRate: effGst,
      effectivePstRate: effPst,
      taxAmount: Math.round((roundedGst + roundedPst) * 100) / 100
    };
  }, [activeCartGroup.items, itemSubtotal, fallbackGstRate, fallbackPstRate]);

  const finalTotal = Math.round((itemSubtotal + taxAmount) * 100) / 100;

  // Active business store cashback offer (excluding DINE_IN)
  const businessCashbackOffer = useMemo(() => {
    if (!activeRestaurant) return null;
    const allOffers = [
      ...(activeRestaurant.storeOffers?.filter(o => o && o.isActive !== false) || []),
      ...(activeRestaurant.storeOffer && activeRestaurant.storeOffer.isActive !== false
        ? [activeRestaurant.storeOffer]
        : []),
    ];
    return (
      allOffers.find(o => {
        const t = (o.offerType || '').toUpperCase();
        const title = (o.title || '').toLowerCase();
        return (
          (t === 'CASHBACK' || t === 'DISCOUNT' || title.includes('cashback')) &&
          t !== 'DINE_IN' &&
          t !== 'DINE-IN'
        );
      }) || null
    );
  }, [activeRestaurant]);

  // Unified cashback offer label for display (matching User Apps)
  const activeCashbackOffer = useMemo(() => {
    if (!activeRestaurant) return null;
    const unified = getUnifiedStoreOffers(
      activeRestaurant.storeOffers,
      activeRestaurant.storeOffer,
      userCashbackPercent,
      activeRestaurant.id
    );
    return (
      unified.find(o => {
        const t = (o.offerType || '').toUpperCase();
        const title = (o.title || '').toLowerCase();
        return (
          o.isActive !== false &&
          (t === 'DISCOUNT' || t === 'CASHBACK' || title.includes('cashback')) &&
          t !== 'DINE_IN' &&
          t !== 'DINE-IN'
        );
      }) || null
    );
  }, [activeRestaurant, userCashbackPercent]);

  const minSpendVal = useMemo(() => {
    if (!businessCashbackOffer?.minSpend) return 0.0;
    const clean = parseFloat(String(businessCashbackOffer.minSpend).replace(/[^0-9.]/g, ''));
    return isNaN(clean) ? 0.0 : clean;
  }, [businessCashbackOffer]);

  // Exact Cashback Earned calculation matching iOS DealCheckoutView & Android DealCheckoutScreen:
  // 1. Zoobbi platform cashback applies to all non-LTO items with NO minSpend requirement.
  // 2. Business store cashback applies when item eligibility + minSpend are met.
  const potentialEarnedCashback = useMemo(() => {
    if (itemSubtotal <= 0) return 0.0;

    // 1. Zoobbi Cashback (no minSpend)
    const firstItem = activeCartGroup.items[0]?.menuItem;
    const zoobbiPct =
      typeof (firstItem as any)?.zoobbiCashbackPercent === 'number'
        ? (firstItem as any).zoobbiCashbackPercent
        : userCashbackPercent > 0
          ? userCashbackPercent
          : 0;
    const potentialZoobbiCashback =
      zoobbiPct > 0 ? Math.round(itemSubtotal * (zoobbiPct / 100) * 100) / 100 : 0.0;

    // 2. Business Store Cashback (checks item eligibility + minSpend)
    let potentialBusinessCashback = 0.0;
    if (businessCashbackOffer && itemSubtotal >= minSpendVal) {
      const selId = (businessCashbackOffer as any).selectedItemId;
      const selName = (businessCashbackOffer as any).selectedItemName;
      let isEligible = true;
      if (selId || selName) {
        isEligible = activeCartGroup.items.some(ci => {
          const matchId = selId && ci.menuItem.id === selId;
          const matchName =
            selName &&
            ci.menuItem.name.trim().toLowerCase() === String(selName).trim().toLowerCase();
          return Boolean(matchId || matchName);
        });
      }
      if (isEligible) {
        const valStr = String(businessCashbackOffer.discountValue || '').trim();
        if (valStr) {
          if (valStr.includes('%')) {
            const pctClean = parseFloat(valStr.replace(/[^0-9.]/g, '')) || 0;
            potentialBusinessCashback = Math.round(itemSubtotal * (pctClean / 100) * 100) / 100;
          } else {
            const fixedClean = parseFloat(valStr.replace(/[^0-9.]/g, '')) || 0;
            potentialBusinessCashback = Math.min(fixedClean, itemSubtotal);
          }
        }
      }
    }

    return Math.round((potentialZoobbiCashback + potentialBusinessCashback) * 100) / 100;
  }, [activeCartGroup.items, itemSubtotal, userCashbackPercent, businessCashbackOffer, minSpendVal]);

  const appliedCashback = useMemo(() => {
    if (useCashback && cashbackBalance > 0) {
      return Math.round(Math.min(cashbackBalance, finalTotal) * 100) / 100;
    }
    return 0.0;
  }, [useCashback, cashbackBalance, finalTotal]);

  const payableTotal = useMemo(() => {
    return Math.max(0, Math.round((finalTotal - appliedCashback) * 100) / 100);
  }, [finalTotal, appliedCashback]);

  // Last order buffer minutes (e.g. 10 mins before closing)
  const bufferMins = useMemo(() => {
    return (
      activeRestaurant?.pickupSettings?.lastOrderBufferMinutes ??
      (activeRestaurant as any)?.lastOrderBufferMinutes ??
      10
    );
  }, [activeRestaurant]);

  const parseTimeToMinutes = (str: string): number => {
    const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 600; // 10:00 AM
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  };

  const formatMinutesToTime = (totalMinutes: number): string => {
    let m = totalMinutes % 60;
    let h = Math.floor(totalMinutes / 60) % 24;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    const displayM = m < 10 ? `0${m}` : `${m}`;
    return `${displayH}:${displayM} ${ampm}`;
  };

  // 7-day schedule list matching mobile app
  const daysList = useMemo(() => {
    const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const fullDayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const label = i === 0 ? 'TODAY' : dayNames[d.getDay()];
      const number = String(d.getDate());
      const full = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const dayKey = fullDayNames[d.getDay()];
      return { label, number, full, dayKey, date: d };
    });
  }, []);

  // Dynamic Time slots matching mobile app logic with buffer & closing hours
  const timeSlots = useMemo(() => {
    const bizHours = activeRestaurant?.businessHours;
    const pickupSettings = activeRestaurant?.pickupSettings;
    const selectedDayObj = daysList[selectedDateIndex] || daysList[0];
    const selectedDayKey = selectedDayObj.dayKey;

    let openTimeStr = '10:00 AM';
    let closeTimeStr = '10:00 PM';
    let isClosed = false;

    if (bizHours && typeof bizHours === 'object') {
      const matchingKey = Object.keys(bizHours).find(key =>
        key.toLowerCase() === selectedDayKey || key.toLowerCase().slice(0, 3) === selectedDayKey.slice(0, 3)
      );
      if (matchingKey && bizHours[matchingKey]) {
        const dayHours = bizHours[matchingKey];
        if (dayHours.isClosed) {
          isClosed = true;
        }
        if (dayHours.open && dayHours.close) {
          openTimeStr = dayHours.open;
          closeTimeStr = dayHours.close;
        }
      }
    } else if (pickupSettings) {
      if (pickupSettings.openingTime) openTimeStr = pickupSettings.openingTime;
      if (pickupSettings.closingTime) closeTimeStr = pickupSettings.closingTime;
    }

    if (isClosed) {
      return [];
    }

    const interval = pickupSettings?.slotIntervalMins || 20;
    const openMins = parseTimeToMinutes(openTimeStr);
    const closeMins = parseTimeToMinutes(closeTimeStr);
    const effectiveCloseMins = closeMins - bufferMins;

    let startTotalMins = openMins;

    // If TODAY, filter slots that have already passed (+ 20 min prep buffer)
    if (selectedDateIndex === 0) {
      const now = new Date();
      const prepMins = 20;
      const currentTotalMins = now.getHours() * 60 + now.getMinutes() + prepMins;
      if (currentTotalMins > startTotalMins) {
        startTotalMins = Math.ceil(currentTotalMins / interval) * interval;
      }
    }

    const slots: string[] = [];
    for (let m = startTotalMins; m <= effectiveCloseMins; m += interval) {
      slots.push(formatMinutesToTime(m));
    }

    return slots;
  }, [activeRestaurant, daysList, selectedDateIndex, bufferMins]);

  // Keep selectedTimeSlot synchronized if timeSlots changes
  useEffect(() => {
    if (timeSlots.length > 0 && !timeSlots.includes(selectedTimeSlot)) {
      setSelectedTimeSlot(timeSlots[0]);
    }
  }, [timeSlots, selectedTimeSlot]);

  // Last order info text badge matching mobile app
  const lastOrderInfoText = useMemo(() => {
    const bizHours = activeRestaurant?.businessHours;
    const pickupSettings = activeRestaurant?.pickupSettings;
    const selectedDayObj = daysList[selectedDateIndex] || daysList[0];
    const selectedDayKey = selectedDayObj.dayKey;

    let closeTimeStr = '10:00 PM';
    if (bizHours && typeof bizHours === 'object') {
      const matchingKey = Object.keys(bizHours).find(key =>
        key.toLowerCase() === selectedDayKey || key.toLowerCase().slice(0, 3) === selectedDayKey.slice(0, 3)
      );
      if (matchingKey && bizHours[matchingKey]?.close) {
        closeTimeStr = bizHours[matchingKey].close;
      }
    } else if (pickupSettings?.closingTime) {
      closeTimeStr = pickupSettings.closingTime;
    }

    const closeMins = parseTimeToMinutes(closeTimeStr);
    const effectiveCloseMins = closeMins - bufferMins;
    const effectiveStr = formatMinutesToTime(effectiveCloseMins);
    const dayLabel = selectedDayObj.label;

    return `Last order for ${dayLabel}: ${effectiveStr} (${bufferMins} min before closing)`;
  }, [activeRestaurant, daysList, selectedDateIndex, bufferMins]);

  // Last order info text badge specifically for TODAY (for standard ASAP orders)
  const todayLastOrderInfoText = useMemo(() => {
    const bizHours = activeRestaurant?.businessHours;
    const pickupSettings = activeRestaurant?.pickupSettings;
    const todayObj = daysList[0];
    const todayKey = todayObj.dayKey;

    let closeTimeStr = '10:00 PM';
    if (bizHours && typeof bizHours === 'object') {
      const matchingKey = Object.keys(bizHours).find(key =>
        key.toLowerCase() === todayKey || key.toLowerCase().slice(0, 3) === todayKey.slice(0, 3)
      );
      if (matchingKey && bizHours[matchingKey]?.close) {
        closeTimeStr = bizHours[matchingKey].close;
      }
    } else if (pickupSettings?.closingTime) {
      closeTimeStr = pickupSettings.closingTime;
    }

    const closeMins = parseTimeToMinutes(closeTimeStr);
    const effectiveCloseMins = closeMins - bufferMins;
    const effectiveStr = formatMinutesToTime(effectiveCloseMins);

    return `Last order for TODAY: ${effectiveStr} (${bufferMins} min before closing)`;
  }, [activeRestaurant, daysList, bufferMins]);

  const standardPrepTime = activeRestaurant?.pickupSettings?.standardPrepTime || '15-20 mins';

  const formattedPickupTime = useMemo(() => {
    if (selectedOption === 'Standard') {
      return 'ASAP (Standard)';
    }
    const day = daysList[selectedDateIndex] || daysList[0];
    const slot = timeSlots.includes(selectedTimeSlot) ? selectedTimeSlot : (timeSlots[0] || '11:00 AM');
    return `${day.label} ${day.number}, ${slot}`;
  }, [selectedOption, selectedDateIndex, selectedTimeSlot, timeSlots, daysList]);

  // Unified items payload matching iOS & Android (`title`, `toppings` with Note, `unitPrice`, `taxPercentage`, `pstPercentage`)
  const checkoutItemsPayload = useMemo(() => {
    const trimmedOrderNote = specialInstructions.trim();
    return activeCartGroup.items.map(item => {
      const noteText = (item.specialInstructions || trimmedOrderNote || '').trim();
      let finalToppings = (item.selectedOptions || '').trim();
      if (noteText) {
        finalToppings = finalToppings ? `${finalToppings} | Note: ${noteText}` : `Note: ${noteText}`;
      }
      return {
        deal: item.menuItem.id,
        id: item.menuItem.id,
        title: item.menuItem.name,
        name: item.menuItem.name,
        quantity: item.quantity,
        price: item.unitPrice,
        unitPrice: item.unitPrice,
        taxPercentage: typeof item.menuItem.taxPercentage === 'number' ? item.menuItem.taxPercentage : fallbackGstRate,
        pstPercentage: typeof item.menuItem.pstPercentage === 'number' ? item.menuItem.pstPercentage : fallbackPstRate,
        toppings: finalToppings,
        selectedOptions: item.selectedOptions || '',
        specialInstructions: noteText,
        businessId: activeRestaurant?.id || activeRestaurantId,
      };
    });
  }, [activeCartGroup.items, specialInstructions, fallbackGstRate, fallbackPstRate, activeRestaurant, activeRestaurantId]);

  const checkCanPlaceOrder = (): boolean => {
    const now = new Date();
    const currentTotalMins = now.getHours() * 60 + now.getMinutes();

    const todayObj = daysList[0];
    const todayKey = todayObj.dayKey;
    const bizHours = activeRestaurant?.businessHours;
    let isTodayClosed = false;
    let openTimeStr = '10:00 AM';
    let closeTimeStr = '10:00 PM';

    if (bizHours && typeof bizHours === 'object') {
      const matchingKey = Object.keys(bizHours).find(key =>
        key.toLowerCase() === todayKey || key.toLowerCase().slice(0, 3) === todayKey.slice(0, 3)
      );
      if (matchingKey && bizHours[matchingKey]) {
        isTodayClosed = !!bizHours[matchingKey].isClosed;
        if (bizHours[matchingKey].open) openTimeStr = bizHours[matchingKey].open;
        if (bizHours[matchingKey].close) closeTimeStr = bizHours[matchingKey].close;
      }
    } else if (activeRestaurant?.pickupSettings) {
      if (activeRestaurant.pickupSettings.openingTime) openTimeStr = activeRestaurant.pickupSettings.openingTime;
      if (activeRestaurant.pickupSettings.closingTime) closeTimeStr = activeRestaurant.pickupSettings.closingTime;
    }

    const openMins = parseTimeToMinutes(openTimeStr);
    const closeMins = parseTimeToMinutes(closeTimeStr);
    const cutoffMins = closeMins - bufferMins;
    const isCurrentlyOpenToday = !isTodayClosed && currentTotalMins >= openMins && currentTotalMins < cutoffMins;

    if (selectedOption === 'Standard') {
      if (!isCurrentlyOpenToday) {
        setCutoffModalMessage(
          `This store is not accepting standard (ASAP) orders right now. The last order cutoff is ${bufferMins} minutes before closing (${formatMinutesToTime(cutoffMins)}). You can easily schedule an order to pick up on another day or time!`
        );
        setShowCutoffModal(true);
        setSelectedOption('Schedule');
        if (timeSlots.length === 0) {
          setSelectedDateIndex(1); // switch to tomorrow
        }
        return false;
      }
    } else if (selectedOption === 'Schedule') {
      if (timeSlots.length === 0) {
        showToast('No pickup slots available for this day. Please select another date above.');
        return false;
      }
    }
    return true;
  };

  const handleFullCashbackPayment = async () => {
    if (!requireAuth()) return;
    setIsPlacingOrder(true);
    try {
      const firstDealId = activeCartGroup.items[0]?.menuItem?.id || activeCartGroup.items[0]?.id;
      const targetBizId = activeRestaurant?.id || activeRestaurantId;
      const finalOrderType = selectedOption === 'Standard' ? orderType : 'Takeout';

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Call create-intent first (matching iOS & Android full-cashback flow)
      const intentRes = await fetch(`${API_BASE_URL}/payments/create-intent`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          dealId: firstDealId,
          businessId: targetBizId,
          amount: Number(itemSubtotal.toFixed(2)),
          cashbackToUse: Number(appliedCashback.toFixed(2)),
          receiptEmail: receiptEmail || user?.email || '',
          orderType: finalOrderType,
          items: checkoutItemsPayload,
          currency: 'cad',
        }),
      });
      const intentData = await intentRes.json().catch(() => ({}));
      if (!intentRes.ok || intentData.clientSecret !== 'CASHBACK_FULL_PAYMENT') {
        showToast(intentData.message || 'Cashback balance could not cover the full order.');
        setIsPlacingOrder(false);
        return;
      }

      await handleVerifyAndPlaceOrder('CASHBACK_FULL_PAYMENT');
    } catch (err: any) {
      showToast(err?.message || 'Failed to process cashback payment');
      setIsPlacingOrder(false);
    }
  };

  const handleVerifyAndPlaceOrder = async (paymentIntentId: string) => {
    setIsPlacingOrder(true);
    try {
      const firstDealId = activeCartGroup.items[0]?.menuItem?.id || activeCartGroup.items[0]?.id;
      const targetBizId = activeRestaurant?.id || activeRestaurantId;
      const finalOrderType = selectedOption === 'Standard' ? orderType : 'Takeout';

      const isFullCb = paymentIntentId === 'CASHBACK_FULL_PAYMENT';
      const paymentMethodVal = isFullCb
        ? 'Cashback'
        : appliedCashback > 0
          ? 'Card + Cashback'
          : 'Card';
      const displayPaymentMethod = isFullCb
        ? 'Cashback Wallet'
        : appliedCashback > 0
          ? 'Card + Cashback'
          : 'Credit Card';

      const verifyBody = {
        dealId: firstDealId,
        businessId: targetBizId,
        clientSecret: paymentIntentId,
        paymentMethod: paymentMethodVal,
        receiptEmail: receiptEmail || user?.email || '',
        pickupType: selectedOption,
        orderType: finalOrderType,
        pickupTime: formattedPickupTime,
        specialInstructions: specialInstructions,
        // Backend expects pre-tax subtotal as `amount` (matching iOS & Android)
        amount: Number(itemSubtotal.toFixed(2)),
        cashbackUsed: Number(appliedCashback.toFixed(2)),
        items: checkoutItemsPayload,
      };

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/payments/verify`, {
        method: 'POST',
        headers,
        body: JSON.stringify(verifyBody),
      });

      const data = await res.json();

      if (res.ok && (data.success || data.orderId || data.purchase)) {
        const orderCode =
          data.orderId || data.purchase?.orderId || `ORD${Math.floor(100000 + Math.random() * 900000)}`;
        const backendCashbackEarned =
          typeof data.purchase?.cashbackEarned === 'number'
            ? data.purchase.cashbackEarned
            : potentialEarnedCashback;
        const backendCashbackUsed =
          typeof data.purchase?.cashbackUsed === 'number'
            ? data.purchase.cashbackUsed
            : appliedCashback;
        const backendTotal =
          typeof data.purchase?.totalAmount === 'number' && data.purchase.totalAmount > 0
            ? data.purchase.totalAmount
            : finalTotal;

        setConfirmedOrderId(orderCode);
        setConfirmedOrderData({
          orderId: orderCode,
          items: activeCartGroup.items.map(i => ({
            name: i.menuItem.name,
            quantity: i.quantity,
            selectedOptions: i.selectedOptions,
            price: i.unitPrice * i.quantity,
          })),
          restaurantName: activeCartGroup.restaurantName,
          restaurantAddress: activeRestaurant?.address || restFallback?.address,
          formattedPickupTime: formattedPickupTime,
          orderType: finalOrderType,
          specialInstructions: specialInstructions,
          orderTotal: backendTotal,
          totalPaid: isFullCb ? 0 : payableTotal,
          paymentMethod: displayPaymentMethod,
          cashbackEarned: backendCashbackEarned,
          cashbackUsed: backendCashbackUsed,
        });

        // Update local cashback balance (deduct used cashback; earned is credited on completion)
        if (backendCashbackUsed > 0) {
          const newBal = Math.max(0, Math.round((cashbackBalance - backendCashbackUsed) * 100) / 100);
          updateCashbackBalance(newBal);
        }

        setFlowStep('order-confirmed');
        clearCartForRestaurant(activeRestaurantId);
        showToast('Order placed successfully!');
      } else {
        showToast(data.message || 'Payment verification failed');
      }
    } catch (err: any) {
      console.error('Error placing order:', err);
      showToast(err.message || 'Failed to place order');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  /* ── Order detail view ── */
  if (selectedOrder) {
    return <OrderDetailView order={selectedOrder} onBack={() => setSelectedOrder(null)} />;
  }

  /* ─────────────────────────────────────────────────────────────
     STAGE 4: ORDER CONFIRMED (Matching Mobile App DealCheckoutView)
  ───────────────────────────────────────────────────────────── */
  if (flowStep === 'order-confirmed') {
    const orderData = confirmedOrderData || {
      orderId: confirmedOrderId || 'ORD900571',
      items: activeCartGroup.items.map(i => ({
        name: i.menuItem.name,
        quantity: i.quantity,
        selectedOptions: i.selectedOptions,
        price: i.unitPrice * i.quantity
      })),
      restaurantName: activeCartGroup.restaurantName,
      restaurantAddress: activeRestaurant?.address || restFallback?.address,
      formattedPickupTime: formattedPickupTime,
      orderType: selectedOption === 'Standard' ? orderType : 'Takeout',
      specialInstructions: specialInstructions,
      orderTotal: finalTotal,
      totalPaid: payableTotal,
      paymentMethod: payableTotal === 0 ? 'Cashback Wallet' : appliedCashback > 0 ? 'Card + Cashback' : 'Credit Card',
      cashbackEarned: potentialEarnedCashback,
      cashbackUsed: appliedCashback,
    };

    return (
      <div className="min-h-screen bg-[#f8fafb] pb-28 text-gray-800 animate-fade-in flex flex-col justify-between">
        <div className="px-5 pt-10 text-center">
          {/* Green Checkmark Circle */}
          <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5 shadow-xs">
            <CheckCircle2 className="w-12 h-12 stroke-[2.5] animate-bounce" />
          </div>

          <h2 className="text-2xl font-extrabold text-gray-900 mb-1 tracking-tight">
            Payment Successful!
          </h2>
          <p className="text-xs text-gray-500 mb-6">
            Your order has been confirmed and sent to the merchant.
          </p>

          {/* Order Confirmation Card matching iOS DealCheckoutView */}
          <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-soft text-left space-y-3.5 mb-6">
            <div className="flex justify-between items-start text-xs">
              <span className="text-gray-400 font-medium">Items</span>
              <div className="text-right max-w-[220px] space-y-1">
                {orderData.items.map((i, idx) => (
                  <div key={idx} className="text-right">
                    <span className="font-bold text-gray-900 block">
                      {i.quantity}x {i.name}
                    </span>
                    {i.selectedOptions && (
                      <span className="text-[10px] text-emerald-700 font-medium block">
                        {i.selectedOptions}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-medium">Merchant</span>
              <div className="text-right">
                <span className="font-bold text-gray-900 block">
                  {orderData.restaurantName}
                </span>
                {orderData.restaurantAddress && (
                  <span className="text-[10px] text-gray-500 font-medium block">
                    {orderData.restaurantAddress}
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-medium">Order ID</span>
              <span className="font-bold text-[#0e373b]">
                {orderData.orderId}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-medium">Pickup Time</span>
              <span className="font-bold text-gray-900">
                {orderData.formattedPickupTime}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-medium">Order Option</span>
              {(orderData.orderType || '').toLowerCase().includes('here') ? (
                <span className="font-extrabold text-[#0e373b] bg-[#e8f5f0] px-2.5 py-0.5 rounded-full">
                  🍽️ For Here (Eat at restaurant)
                </span>
              ) : (orderData.orderType || '').toLowerCase().includes('skip') ? (
                <span className="font-extrabold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  ⚡ Skip the line (Priority • In-Store)
                </span>
              ) : (
                <span className="font-extrabold text-[#0e373b] bg-[#e8f0f1] px-2.5 py-0.5 rounded-full">
                  🛍️ Takeout
                </span>
              )}
            </div>

            {orderData.specialInstructions && (
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-medium">Note</span>
                <span className="font-bold text-gray-700 truncate max-w-[200px]">
                  {orderData.specialInstructions}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-medium">Order Total</span>
              <span className="font-bold text-gray-900">
                ${(orderData.orderTotal ?? orderData.totalPaid).toFixed(2)}
              </span>
            </div>

            {orderData.cashbackUsed && orderData.cashbackUsed > 0 ? (
              <div className="flex justify-between items-center text-xs">
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" />
                  Cashback Applied
                </span>
                <span className="font-bold text-emerald-700">
                  -${orderData.cashbackUsed.toFixed(2)}
                </span>
              </div>
            ) : null}

            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-medium">Payment Method</span>
              <span className="font-bold text-gray-900">
                {orderData.paymentMethod || 'Credit Card'}
              </span>
            </div>

            <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
              <span className="text-sm font-bold text-gray-900">Total Paid</span>
              <span className="text-lg font-extrabold text-emerald-600">
                {orderData.totalPaid === 0 ? '$0.00 (Cashback)' : `$${orderData.totalPaid.toFixed(2)}`}
              </span>
            </div>
          </div>

          {/* Dedicated Cashback Pending Card (matching iOS DealCheckoutView & Android DealCheckoutScreen) */}
          {orderData.cashbackEarned && orderData.cashbackEarned > 0 ? (
            <div className="bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100/60 border border-emerald-200 rounded-3xl p-4 text-left mb-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Zap className="w-5 h-5 fill-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-emerald-950">Cashback Pending</h3>
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Credited once your order is completed
                    </p>
                  </div>
                </div>
                <span className="text-xs font-black text-emerald-800 bg-white px-3 py-1 rounded-full border border-emerald-200 shadow-2xs shrink-0">
                  +${orderData.cashbackEarned.toFixed(2)} Pending
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFlowStep('cart-list');
                  setCurrentView('cashback-wallet');
                }}
                className="w-full bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl py-2.5 px-4 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>View Cashback Wallet</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Action Buttons */}
        <div className="px-5 space-y-3">
          <button
            onClick={() => {
              setFlowStep('cart-list');
              setActiveTab('orders');
            }}
            className="w-full bg-[#0e373b] hover:bg-[#144b50] text-white rounded-2xl py-3.5 font-extrabold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
          >
            Track Order Status
          </button>
          <button
            onClick={() => {
              setFlowStep('cart-list');
              setCurrentView('home');
            }}
            className="w-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 rounded-2xl py-3.5 font-bold text-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            Back to Food Feed
          </button>
        </div>
      </div>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     STAGE 3: CHECKOUT SCREEN (Matching iOS DealCheckoutView)
  ───────────────────────────────────────────────────────────── */
  if (flowStep === 'checkout') {
    return (
      <div className="min-h-screen bg-[#f8fafb] pb-[160px] text-gray-800 animate-fade-in">
        {/* Header */}
        <div className="sticky top-0 z-20 bg-[#f8fafb] px-5 pt-4 pb-3 border-b border-gray-100/80">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setFlowStep('order-options')}
              className="w-10 h-10 rounded-full bg-[#0e373b]/10 text-[#0e373b] hover:bg-[#0e373b]/20 flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              aria-label="Back to order options"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </button>
            <h1 className="text-xl font-extrabold text-[#0e373b] tracking-tight">Checkout</h1>
            <div className="w-10 h-10" />
          </div>
        </div>

        <div className="px-5 pt-4 space-y-4">
          {/* Pickup Details Card */}
          <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-[#0e373b]/10 text-[#0e373b] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-extrabold text-sm text-gray-900 truncate">
                  {activeCartGroup.restaurantName}
                </h3>
                <p className="text-xs text-gray-400 font-medium truncate">
                  {restFallback?.address || '123 Food St, Toronto, ON'}
                </p>
              </div>
            </div>

            <div className="bg-[#f8fafb] rounded-2xl p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-gray-600 font-medium">
                <Clock className="w-4 h-4 text-[#0e373b]" />
                <span>Pickup:</span>
              </div>
              <span className="font-extrabold text-[#0e373b] truncate max-w-[200px]">
                {formattedPickupTime}
              </span>
            </div>

            {/* Order Option Badge */}
            <div className="mt-2.5 flex items-center justify-between bg-[#f8fafb] rounded-2xl px-3 py-2.5 text-xs">
              <span className="text-gray-600 font-medium">Order Option:</span>
              {selectedOption === 'Standard' && orderType === 'For Here' ? (
                <span className="font-extrabold text-[#0e373b] bg-[#e8f5f0] border border-[#0e373b]/20 px-2.5 py-1 rounded-full">
                  🍽️ For Here (Eat at restaurant)
                </span>
              ) : (
                <span className="font-extrabold text-[#0e373b] bg-[#e8f0f1] px-2.5 py-1 rounded-full">
                  🛍️ Takeout (Pick up at restaurant)
                </span>
              )}
            </div>

            {specialInstructions && (
              <p className="text-[11px] text-gray-500 bg-[#f8fafb] rounded-xl p-2.5 mt-2 font-medium">
                <strong className="text-gray-700">Note:</strong> {specialInstructions}
              </p>
            )}
          </div>

          {/* Contact Information */}
          <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs space-y-3">
            <h2 className="font-extrabold text-sm text-gray-900">Contact Details</h2>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Receipt Email</label>
              <input
                type="email"
                value={receiptEmail}
                onChange={e => setReceiptEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="w-full bg-[#f2f4f5] border-0 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Phone Number</label>
              <input
                type="tel"
                value={receiptPhone}
                onChange={e => setReceiptPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full bg-[#f2f4f5] border-0 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
              />
            </div>
          </div>

          {/* Cashback Offer Banner (shown when potentialEarnedCashback > 0, matching User Apps) */}
          {potentialEarnedCashback > 0 && (
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200/80 rounded-3xl p-4 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Zap className="w-5 h-5 fill-white" />
                </div>
                <div>
                  <p className="text-xs font-black text-emerald-950">
                    {activeCashbackOffer?.discountValue ? `${activeCashbackOffer.discountValue} Cashback Offer` : 'Cashback Offer'}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    You'll earn ${potentialEarnedCashback.toFixed(2)} cashback on this order!
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-emerald-700 bg-white/90 px-3 py-1 rounded-full border border-emerald-200 shadow-xs shrink-0">
                +${potentialEarnedCashback.toFixed(2)}
              </span>
            </div>
          )}

          {/* Payment Summary */}
          <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs space-y-2.5 text-xs">
            <h2 className="font-extrabold text-sm text-gray-900 mb-3">Payment Summary</h2>
            <div className="flex justify-between text-gray-500">
              <span>Item Subtotal</span>
              <span className="font-bold text-gray-800">${itemSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>{effectivePstRate > 0 ? `Estimated GST (${effectiveGstRate % 1 === 0 ? effectiveGstRate : effectiveGstRate.toFixed(1)}%)` : `Estimated Tax (${effectiveGstRate % 1 === 0 ? effectiveGstRate : effectiveGstRate.toFixed(1)}%)`}</span>
              <span className="font-bold text-gray-800">${gstAmount.toFixed(2)}</span>
            </div>
            {(effectivePstRate > 0 || pstAmount > 0) && (
              <div className="flex justify-between text-gray-500">
                <span>Estimated PST ({effectivePstRate % 1 === 0 ? effectivePstRate : effectivePstRate.toFixed(1)}%)</span>
                <span className="font-bold text-gray-800">${pstAmount.toFixed(2)}</span>
              </div>
            )}

            {/* Unified Cashback Line */}
            {potentialEarnedCashback > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50/60 p-2.5 rounded-2xl border border-emerald-100/80">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                  Cashback{activeCashbackOffer?.discountValue ? ` (${activeCashbackOffer.discountValue})` : ''}
                </span>
                <span className="font-extrabold">+${potentialEarnedCashback.toFixed(2)}</span>
              </div>
            )}

            {/* Cashback Balance Toggle */}
            {cashbackBalance > 0 && (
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

            {/* Cashback Applied Line */}
            {appliedCashback > 0 && (
              <div className="flex justify-between text-emerald-700 font-extrabold">
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Cashback Applied
                </span>
                <span>-${appliedCashback.toFixed(2)}</span>
              </div>
            )}

            <div className="border-t border-gray-100 pt-2.5 flex justify-between items-center text-sm font-extrabold text-gray-900">
              <span>Total Payable</span>
              <span className="text-[#0e373b] text-base font-black">${payableTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Method Section */}
          {payableTotal === 0 ? (
            <div className="bg-white rounded-3xl p-5 border border-emerald-200 shadow-xs text-center space-y-2.5">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">100% Covered by Cashback!</h3>
                <p className="text-xs text-gray-500 mt-0.5">Your cashback balance covers this entire order. No card needed.</p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs">
              <h2 className="font-extrabold text-sm text-gray-900 mb-3 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#0e373b]" />
                Payment Method
              </h2>

              <InlineStripeCheckout
                amount={payableTotal}
                subtotalAmount={itemSubtotal}
                cashbackToUse={appliedCashback}
                dealId={activeCartGroup.items[0]?.menuItem?.id || activeCartGroup.items[0]?.id}
                businessId={activeRestaurant?.id || activeRestaurantId}
                orderType={selectedOption === 'Standard' ? orderType : 'Takeout'}
                receiptEmail={receiptEmail || user?.email || ''}
                items={checkoutItemsPayload}
                token={token}
                dishName={activeCartGroup.items.map(i => i.menuItem.name).join(', ')}
                onSuccess={handleVerifyAndPlaceOrder}
                onProcessingChange={setIsPlacingOrder}
              />
            </div>
          )}
        </div>

        {/* Pinned Pay Button */}
        <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white p-4 border-t border-gray-100 z-40 shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-500">Total Payable</span>
            <span className="text-base font-black text-gray-900">${payableTotal.toFixed(2)}</span>
          </div>
          <button
            disabled={isPlacingOrder}
            onClick={() => {
              if (!requireAuth()) return;
              if (payableTotal === 0) {
                handleFullCashbackPayment();
              } else {
                const btn = document.getElementById('stripe-pay-btn') as HTMLButtonElement | null;
                btn?.click();
              }
            }}
            className={`w-full disabled:opacity-60 text-white rounded-2xl py-3.5 px-6 flex items-center justify-center gap-2 font-extrabold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer ${
              payableTotal === 0
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-[#0e373b] hover:bg-[#144b50]'
            }`}
          >
            {isPlacingOrder ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Processing Order...</span>
              </>
            ) : payableTotal === 0 ? (
              <>
                <Wallet className="w-4 h-4" />
                <span>Pay with Cashback</span>
              </>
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
  }

  /* ─────────────────────────────────────────────────────────────
     STAGE 2: ORDER OPTIONS SCREEN (Matching iOS OrderOptionsView)
  ───────────────────────────────────────────────────────────── */
  if (flowStep === 'order-options') {
    return (
      <div className="min-h-screen bg-[#f8fafb] pb-[200px] text-gray-800 animate-fade-in">
        {/* Header */}
        <div className="sticky top-0 z-20 bg-[#f8fafb] px-5 pt-4 pb-3 border-b border-gray-100/80">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setFlowStep('cart-list')}
              className="w-10 h-10 rounded-full bg-[#0e373b]/10 text-[#0e373b] hover:bg-[#0e373b]/20 flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              aria-label="Back to cart"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </button>
            <h1 className="text-xl font-extrabold text-[#0e373b] tracking-tight">Order Options</h1>
            <div className="w-10 h-10" />
          </div>
        </div>

        <div className="px-5 pt-4 space-y-6">
          {/* Restaurant Banner with Address */}
          <div className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
              <ImageWithFallback
                src={activeRestaurant?.logo}
                alt={activeCartGroup.restaurantName}
                className="w-full h-full object-cover"
                fallbackType="logo"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-extrabold text-sm text-gray-900 truncate">
                {activeCartGroup.restaurantName}
              </h3>
              <p className="text-xs text-gray-500 font-medium flex items-center gap-1 mt-0.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#0e373b] shrink-0" />
                <span className="truncate">{activeRestaurant?.address || '123 Main Street, Toronto, ON'}</span>
              </p>
            </div>
          </div>

          {/* Pickup Time Section */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-gray-900">Pickup time</h2>

            {/* Segmented Toggle: Standard vs Schedule */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedOption('Standard')}
                className={`flex-1 py-3 px-4 rounded-2xl font-extrabold text-sm transition-all cursor-pointer ${
                  selectedOption === 'Standard'
                    ? 'bg-[#0e373b] text-white shadow-xs'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setSelectedOption('Schedule')}
                className={`flex-1 py-3 px-4 rounded-2xl font-extrabold text-sm transition-all cursor-pointer ${
                  selectedOption === 'Schedule'
                    ? 'bg-[#0e373b] text-white shadow-xs'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                Schedule
              </button>
            </div>

            {selectedOption === 'Standard' ? (
              /* Standard Info Card, Last Order Cutoff Info & Choose Order Option */
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#0e373b]/10 text-[#0e373b] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-gray-800">
                    As soon as possible (approx. {standardPrepTime})
                  </p>
                </div>

                {/* Last Order Before Closing Info Badge for Standard orders */}
                <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[#e8f5f0] text-[#0e373b] rounded-2xl text-xs font-semibold">
                  <Timer className="w-4 h-4 shrink-0 text-[#0e373b]" />
                  <span>{todayLastOrderInfoText}</span>
                </div>

                {/* Choose Order Option: 1. Takeout vs 2. Skip the line */}
                <div className="pt-1 space-y-3">
                  <h2 className="text-base font-bold text-gray-900">Choose Order Option</h2>
                  <div className="grid grid-cols-2 gap-3">
                    {/* 1. Takeout Card */}
                    <button
                      type="button"
                      onClick={() => setOrderType('Takeout')}
                      className={`text-left rounded-2xl p-3.5 transition-all cursor-pointer flex flex-col justify-between min-h-[156px] ${
                        orderType === 'Takeout'
                          ? 'bg-[#eff5f6] border-[1.5px] border-[#0e373b] shadow-2xs'
                          : 'bg-white border border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-full">
                        {/* Radio indicator top-left */}
                        <div className="flex justify-start">
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-colors ${
                              orderType === 'Takeout'
                                ? 'border-[#0e373b] bg-[#0e373b]'
                                : 'border-gray-300 bg-white'
                            }`}
                          >
                            {orderType === 'Takeout' && (
                              <div className="w-2 h-2 rounded-full bg-white" />
                            )}
                          </div>
                        </div>

                        {/* Centered Takeout Bag + Fork/Knife Icon */}
                        <div className="flex justify-center my-2 text-[#0e373b]">
                          <svg className="w-10 h-10" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M11 15H33L35 37H9L11 15Z" stroke="#0e373b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M16 15V12C16 8.68629 18.6863 6 22 6C25.3137 6 28 8.68629 28 12V15" stroke="#0e373b" strokeWidth="2.2" strokeLinecap="round"/>
                            <path d="M19 21V31M17 21V25C17 26.1 17.9 27 19 27C20.1 27 21 26.1 21 25V21" stroke="#0e373b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M26 21V31M26 21C24.5 21 24 23 24 25.5C24 27 25 27.5 26 27.5" stroke="#0e373b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      </div>

                      <div>
                        <p className="font-extrabold text-sm text-gray-900 mb-1">1. Takeout</p>
                        <p className="text-xs text-gray-500 font-medium leading-snug">
                          Pick up your order at the restaurant.
                        </p>
                      </div>
                    </button>

                    {/* 2. For Here Card */}
                    <button
                      type="button"
                      onClick={() => setOrderType('For Here')}
                      className={`text-left rounded-2xl p-3.5 transition-all cursor-pointer flex flex-col justify-between min-h-[156px] ${
                        orderType === 'For Here'
                          ? 'bg-[#eff5f6] border-[1.5px] border-[#0e373b] shadow-2xs'
                          : 'bg-white border border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-full">
                        {/* Radio indicator top-left */}
                        <div className="flex justify-start">
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-colors ${
                              orderType === 'For Here'
                                ? 'border-[#0e373b] bg-[#0e373b]'
                                : 'border-gray-300 bg-white'
                            }`}
                          >
                            {orderType === 'For Here' && (
                              <div className="w-2 h-2 rounded-full bg-white" />
                            )}
                          </div>
                        </div>

                        {/* Centered Restaurant / Fork & Knife Icon */}
                        <div className="flex justify-center my-2 text-[#0e373b]">
                          <svg className="w-10 h-10" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M16 9V19C16 21.2 14.2 23 12 23M12 9V19M12 23V35M8 9V19C8 21.2 9.8 23 12 23" stroke="#0e373b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M29 9V35M29 9C32.5 9 35 12.5 35 17.5C35 21 32.5 23.5 29 23.5" stroke="#0e373b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      </div>

                      <div>
                        <p className="font-extrabold text-sm text-gray-900 mb-1">2. For Here</p>
                        <p className="text-xs text-gray-500 font-medium leading-snug">
                          Eat at restaurant.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Schedule Day & Time Selector matching iOS */
              <div className="space-y-3">
                {/* 7-day selector */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
                  {daysList.map((day, idx) => {
                    const isSelected = idx === selectedDateIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedDateIndex(idx)}
                        className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shrink-0 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#0e373b] text-white shadow-sm scale-102'
                            : 'bg-white text-gray-900 border border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <span className={`text-[10px] font-bold ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>
                          {day.label}
                        </span>
                        <span className="text-base font-extrabold">
                          {day.number}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Time slot dropdown or empty state */}
                {timeSlots.length === 0 ? (
                  <div className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-semibold">
                    <Clock className="w-4 h-4 shrink-0 text-red-500" />
                    <span>No more pickup slots available for {daysList[selectedDateIndex]?.label || 'this day'}. Please select another date above.</span>
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowTimeDropdown(!showTimeDropdown)}
                      className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-3 flex items-center justify-between text-sm font-bold text-gray-900 shadow-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-[#0e373b]" />
                        <span>{selectedTimeSlot}</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showTimeDropdown ? 'rotate-180' : ''}`} />
                    </button>

                    {showTimeDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-2xl shadow-xl z-30 max-h-48 overflow-y-auto p-1 space-y-1">
                        {timeSlots.map(slot => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => {
                              setSelectedTimeSlot(slot);
                              setShowTimeDropdown(false);
                            }}
                            className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              selectedTimeSlot === slot
                                ? 'bg-[#0e373b] text-white'
                                : 'text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Last Order Before Closing Info Badge matching iOS & Android */}
                <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[#e8f5f0] text-[#0e373b] rounded-2xl text-xs font-semibold">
                  <Timer className="w-4 h-4 shrink-0 text-[#0e373b]" />
                  <span>{lastOrderInfoText}</span>
                </div>
              </div>
            )}
          </div>

          {/* Note / Special Instructions Section */}
          <div className="space-y-2">
            <h2 className="text-base font-bold text-gray-900">Note</h2>
            <textarea
              rows={2}
              value={specialInstructions}
              onChange={e => setSpecialInstructions(e.target.value)}
              placeholder="Any allergies or special requests for your order?"
              className="w-full bg-[#f2f4f5] border-0 rounded-2xl p-3.5 text-xs text-gray-800 font-medium placeholder:text-gray-400 focus:ring-2 focus:ring-[#0e373b] outline-none resize-none"
            />
          </div>

          {/* Order Summary Card */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-gray-900">Order Summary</h2>
            <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs space-y-3">
              {activeCartGroup.items.map(item => {
                const isSoldOut = item.menuItem.isActive === false;
                return (
                  <div key={item.id} className="flex items-center justify-between text-xs py-1">
                    <div className="flex-1 min-w-0 pr-3">
                      <p className={`font-extrabold truncate ${isSoldOut ? 'text-gray-400' : 'text-gray-900'}`}>
                        {item.quantity}x {item.menuItem.name} {isSoldOut && <span className="text-red-500 font-bold ml-1">(Sold Out - Please remove)</span>}
                      </p>
                      {item.selectedOptions && (
                        <p className="text-[10px] text-gray-400 font-medium truncate">
                          {item.selectedOptions}
                        </p>
                      )}
                    </div>
                    <span className={`font-extrabold shrink-0 ${isSoldOut ? 'text-gray-400' : 'text-gray-900'}`}>
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                );
              })}

              <div className="border-t border-gray-100 pt-3 flex justify-between items-center text-sm font-extrabold text-gray-900">
                <span>Subtotal</span>
                <span>${itemSubtotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Confirm Booking Button */}
        <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white p-4 border-t border-gray-100 z-40 shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
          {(() => {
            const hasSoldOut = activeCartGroup.items.some(i => i.menuItem.isActive === false);
            return (
              <button
                onClick={() => {
                  if (hasSoldOut) {
                    activeCartGroup.items
                      .filter(i => i.menuItem.isActive === false)
                      .forEach(i => removeFromCart(i.id));
                    showToast('Removed sold out items from cart');
                    return;
                  }
                  if (requireAuth() && checkCanPlaceOrder()) {
                    setFlowStep('checkout');
                  }
                }}
                className={`w-full text-white rounded-2xl py-3.5 px-6 flex items-center justify-between font-extrabold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer ${
                  hasSoldOut ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#0e373b] hover:bg-[#144b50]'
                }`}
              >
                <span>{hasSoldOut ? 'Remove Sold Out Items' : 'Go to Checkout'}</span>
                <span>${itemSubtotal.toFixed(2)}</span>
              </button>
            );
          })()}
        </div>

        {/* Cutoff / Closed Store Modal */}
        {showCutoffModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center">
              <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-gray-900 mb-2">
                Store Currently Closed
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed mb-6">
                {cutoffModalMessage}
              </p>
              <button
                type="button"
                onClick={() => setShowCutoffModal(false)}
                className="w-full bg-[#0e373b] hover:bg-[#144b50] text-white rounded-2xl py-3 font-extrabold text-xs shadow-md transition-all active:scale-98 cursor-pointer"
              >
                Schedule for Later
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     STAGE 1A: SPECIFIC BUSINESS CART VIEW (Matching Mobile App businessCartDetailView)
  ───────────────────────────────────────────────────────────── */
  if (selectedCartRestaurantId && cartGroupedByRestaurant[selectedCartRestaurantId]) {
    const group = cartGroupedByRestaurant[selectedCartRestaurantId];
    const groupSubtotal = group.items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
    const hasSoldOut = group.items.some(i => i.menuItem.isActive === false);
    const currentRest = restaurants.find(r => r.id === selectedCartRestaurantId) || (selectedRestaurant?.id === selectedCartRestaurantId ? selectedRestaurant : null);

    const handleCartBack = () => {
      if (targetCartRestaurantId) {
        setTargetCartRestaurantId(null);
        const returnView = itemDetailOriginView || (selectedRestaurant ? 'restaurant-profile' : 'home');
        setCurrentView(returnView);
      } else {
        setSelectedCartRestaurantId(null);
      }
    };

    const handleAddMore = () => {
      if (selectedCartRestaurantId) {
        setSelectedRestaurantId(selectedCartRestaurantId);
      }
      setCurrentView('restaurant-profile');
    };

    return (
      <div className="min-h-screen bg-[#f8fafb] pb-32 text-gray-800 animate-fade-in">
        {/* Top Navigation Bar (Back, Business Name, Add More) */}
        <div className="sticky top-0 z-20 px-5 pt-4 pb-3 bg-[#f8fafb]/95 backdrop-blur-md border-b border-gray-100 shadow-2xs flex items-center justify-between gap-3">
          <button
            onClick={handleCartBack}
            className="w-10 h-10 rounded-full bg-[#0e373b]/10 text-[#0e373b] hover:bg-[#0e373b]/20 flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>

          <div className="flex-1 text-center min-w-0 px-2">
            <h1 className="text-base font-black text-[#002124] tracking-tight truncate">
              {currentRest?.name || group.restaurantName}
            </h1>
            {currentRest?.address && (
              <p className="text-[11px] text-gray-500 font-medium flex items-center justify-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#0e373b] shrink-0" />
                <span className="truncate">{currentRest.address}</span>
              </p>
            )}
          </div>

          <button
            onClick={handleAddMore}
            className="bg-[#e0f2f1] text-[#0e373b] font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1 cursor-pointer hover:bg-[#b2dfdb] transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>Add More</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 pt-4 space-y-4">
          {/* Items Card */}
          <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 text-xs font-bold text-gray-500">
              <span>Items ({group.items.length})</span>
              <span>Price</span>
            </div>

            <div className="space-y-3 divide-y divide-gray-50">
              {group.items.map(item => {
                const isSoldOut = item.menuItem.isActive === false;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 pt-2 first:pt-0"
                  >
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-gray-50">
                      <ImageWithFallback
                        alt={item.menuItem.name}
                        className="w-full h-full object-cover"
                        src={item.menuItem.image}
                        fallbackType="food"
                        itemName={item.menuItem.name}
                        category={item.menuItem.category}
                      />
                      {isSoldOut && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <span className="text-[9px] font-black text-white text-center leading-tight">
                            SOLD<br />OUT
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className={`font-extrabold text-sm truncate ${isSoldOut ? 'text-gray-400' : 'text-gray-900'}`}>
                        {item.menuItem.name}
                      </h4>
                      {isSoldOut ? (
                        <p className="text-[11px] text-red-500 font-bold mt-0.5">
                          Item currently unavailable
                        </p>
                      ) : item.selectedOptions ? (
                        <p className="text-[10px] text-gray-400 font-medium truncate mb-1">
                          {item.selectedOptions}
                        </p>
                      ) : null}

                      {!isSoldOut && (
                        <div className="inline-flex items-center space-x-3 bg-[#f2f4f5] px-2.5 py-0.5 rounded-full text-xs mt-1">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="text-gray-600 font-extrabold hover:text-gray-900 cursor-pointer"
                          >
                            –
                          </button>
                          <span className="font-extrabold text-xs text-gray-900 min-w-[12px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="text-gray-600 font-extrabold hover:text-gray-900 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end justify-between h-16 shrink-0">
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-red-400 hover:text-red-600 p-1 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <span className={`font-extrabold text-sm ${isSoldOut ? 'text-gray-400' : 'text-gray-900'}`}>
                        ${(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cashback Progress Card matching iOS CartView & Android CartScreen */}
          {(() => {
            const rawOffers = [
              ...(currentRest?.storeOffers?.filter((o: any) => o && o.isActive !== false) || []),
              ...(currentRest?.storeOffer && currentRest.storeOffer.isActive !== false ? [currentRest.storeOffer] : []),
            ];
            const bizCbOffer = rawOffers.find((o: any) => {
              const t = (o.offerType || '').toUpperCase();
              const title = (o.title || '').toLowerCase();
              return (t === 'CASHBACK' || t === 'DISCOUNT' || title.includes('cashback')) && t !== 'DINE_IN' && t !== 'DINE-IN';
            });
            const groupMinSpend = bizCbOffer?.minSpend
              ? parseFloat(String(bizCbOffer.minSpend).replace(/[^0-9.]/g, '')) || 0
              : 0;
            if (!bizCbOffer || groupMinSpend <= 0) return null;

            const unifiedOffers = getUnifiedStoreOffers(
              currentRest?.storeOffers,
              currentRest?.storeOffer,
              userCashbackPercent,
              currentRest?.id
            );
            const unifiedCb = unifiedOffers.find((o: any) => {
              const t = (o.offerType || '').toUpperCase();
              const title = (o.title || '').toLowerCase();
              return o.isActive !== false && (t === 'DISCOUNT' || t === 'CASHBACK' || title.includes('cashback')) && t !== 'DINE_IN' && t !== 'DINE-IN';
            });
            const rawDisc = (unifiedCb?.discountValue || bizCbOffer.discountValue || '').trim();
            if (!rawDisc) return null;
            const pctVal = rawDisc.includes('%') || rawDisc.startsWith('$') ? rawDisc : `${rawDisc}%`;

            const diff = groupMinSpend - groupSubtotal;
            const groupUnlocked = diff <= 0.001;
            const totalQty = group.items.reduce((acc, i) => acc + i.quantity, 0);
            const avgPrice = totalQty > 0 ? groupSubtotal / totalQty : 10;
            const itemsNeeded = Math.max(1, Math.ceil(diff / (avgPrice > 0 ? avgPrice : 10)));
            const groupProgress = Math.min(100, (groupSubtotal / groupMinSpend) * 100);

            return (
              <div
                className={`rounded-2xl p-3.5 border space-y-2 ${
                  groupUnlocked
                    ? 'bg-[#e8f8ee] border-[#b7ebc9]'
                    : 'bg-[#fffbeb] border-[#fde68a]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-sm ${
                        groupUnlocked ? 'bg-[#d1fae5]' : 'bg-[#fef3c7]'
                      }`}
                    >
                      {groupUnlocked ? '🎉' : '🎁'}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-black ${groupUnlocked ? 'text-emerald-950' : 'text-amber-950'}`}>
                        {groupUnlocked ? `${pctVal} Cashback Unlocked!` : `Unlock ${pctVal} Cashback`}
                      </p>
                      <p className={`text-[11px] font-medium ${groupUnlocked ? 'text-emerald-700' : 'text-amber-800'}`}>
                        {groupUnlocked
                          ? `You'll earn ${pctVal} cashback on this order!`
                          : `Add ${itemsNeeded} more item${itemsNeeded > 1 ? 's' : ''} ($${diff.toFixed(2)} more) to unlock ${pctVal} cashback`}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                      groupUnlocked
                        ? 'text-emerald-700 bg-white/90 border-emerald-200'
                        : 'text-amber-800 bg-white/90 border-amber-200'
                    }`}
                  >
                    {groupUnlocked ? 'Unlocked' : `$${groupSubtotal.toFixed(2)} / $${groupMinSpend.toFixed(2)}`}
                  </span>
                </div>
                {!groupUnlocked && (
                  <div className="w-full bg-amber-200/60 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${groupProgress}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* Payment Summary Card */}
          <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs space-y-3">
            <h3 className="font-extrabold text-sm text-gray-900">Payment Summary</h3>
            <div className="flex justify-between items-center text-xs text-gray-600">
              <span>Subtotal</span>
              <span className="font-bold text-gray-900">${groupSubtotal.toFixed(2)}</span>
            </div>
            <div className="border-t border-gray-100 pt-2 flex justify-between items-center text-sm font-black text-[#0e373b]">
              <span>Total Amount</span>
              <span>${groupSubtotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Proceed to Checkout Button */}
        <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white p-4 border-t border-gray-100 z-40 shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
          {hasSoldOut ? (
            <button
              onClick={() => {
                group.items
                  .filter(i => i.menuItem.isActive === false)
                  .forEach(i => removeFromCart(i.id));
                showToast('Removed sold out items from cart');
              }}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-2xl py-3.5 px-4 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-98 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Remove Sold Out Items</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setFlowStep('order-options');
              }}
              className="w-full bg-[#0e373b] hover:bg-[#144b50] text-white rounded-2xl py-3.5 px-4 font-extrabold text-sm flex items-center justify-between shadow-lg transition-all active:scale-98 cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <div className="flex items-center gap-1.5">
                <span>${groupSubtotal.toFixed(2)}</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </div>
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     STAGE 1: CART LIST VIEW (Matching iOS CartView & Android CartScreen)
  ───────────────────────────────────────────────────────────── */
  const totalCartQuantity = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 text-gray-800">
      {/* Sticky Header matching iOS CartView & Android CartScreen */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-100 shadow-2xs">
        <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCurrentView('home')}
              className="w-9 h-9 rounded-full bg-[#e8f0f1] text-[#0e373b] hover:bg-[#dce8ea] flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            </button>
            <h1 className="text-[21px] font-black text-[#0e373b] tracking-tight">Cart & Orders</h1>
          </div>

          <div className="w-9 h-9 rounded-full bg-[#e8f0f1] text-[#0e373b] flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
        </div>

        {/* Underline Segmented Tab Bar: My Cart | My Orders (matching iOS & Android) */}
        <div className="flex px-4">
          <button
            onClick={() => setActiveTab('cart')}
            className="flex-1 flex flex-col items-center gap-2 pt-1 cursor-pointer"
          >
            <div
              className={`flex items-center gap-1.5 text-sm font-bold transition-colors ${
                activeTab === 'cart' ? 'text-[#10b981]' : 'text-[#64748b]'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>My Cart</span>
              {totalCartQuantity > 0 && (
                <span className="text-[10px] font-extrabold bg-[#10b981]/15 text-[#059669] px-1.5 py-0.5 rounded-full">
                  {totalCartQuantity}
                </span>
              )}
            </div>
            <div
              className={`w-full h-[3px] rounded-full transition-colors ${
                activeTab === 'cart' ? 'bg-[#10b981]' : 'bg-transparent'
              }`}
            />
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className="flex-1 flex flex-col items-center gap-2 pt-1 cursor-pointer"
          >
            <div
              className={`flex items-center gap-1.5 text-sm font-bold transition-colors ${
                activeTab === 'orders' ? 'text-[#10b981]' : 'text-[#64748b]'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>My Orders</span>
            </div>
            <div
              className={`w-full h-[3px] rounded-full transition-colors ${
                activeTab === 'orders' ? 'bg-[#10b981]' : 'bg-transparent'
              }`}
            />
          </button>
        </div>
      </div>

      {activeTab === 'orders' ? (
        <MyOrdersTab onSelectOrder={setSelectedOrder} />
      ) : (
        /* Compact Business Cart Summary Cards (Page 1, matching iOS CartView & Android CartScreen) */
        <div className="px-4 pt-3.5 space-y-3.5">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
              <div className="w-22 h-22 rounded-full bg-[#e8f0f1] flex items-center justify-center mb-4 text-[#0e373b]">
                <ShoppingCart className="w-10 h-10" />
              </div>
              <h3 className="font-extrabold text-lg text-[#112222] mb-1">Your Cart is Empty</h3>
              <p className="text-xs text-gray-500 mb-6 max-w-[240px]">
                Looks like you haven't added any delicious items yet.
              </p>
              <button
                onClick={() => setCurrentView('home')}
                className="bg-[#0e373b] text-white px-7 py-3 rounded-full font-bold text-sm hover:bg-[#144b50] transition-colors cursor-pointer shadow-sm"
              >
                Explore Deals
              </button>
            </div>
          ) : (
            restaurantIds.map(restId => {
              const group = cartGroupedByRestaurant[restId];
              const totalCount = group.items.reduce((acc, i) => acc + i.quantity, 0);
              const groupSubtotal = group.items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
              const currentRest = restaurants.find(r => r.id === restId) || (selectedRestaurant?.id === restId ? selectedRestaurant : null);
              const ratingVal = currentRest?.rating && currentRest.rating > 0 ? currentRest.rating : 4.7;

              return (
                <div
                  key={restId}
                  className="bg-white rounded-[18px] p-4 border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.04)] space-y-3"
                >
                  {/* Top Row: N Items in Cart + Clear Cart */}
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-bold text-[#111827]">
                      {totalCount} Item{totalCount > 1 ? 's' : ''} in Cart
                    </span>
                    <button
                      type="button"
                      onClick={() => clearCartForRestaurant(restId)}
                      className="flex items-center gap-1 text-[#ef4444] hover:text-red-600 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Cart</span>
                    </button>
                  </div>

                  <div className="border-t border-[#f0f2f5]" />

                  {/* Business Row: Logo + Name + Rating & Summary + Add More */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#e8f1ec] shrink-0 border border-gray-100">
                      <ImageWithFallback
                        src={currentRest?.logo || currentRest?.heroImage}
                        alt={group.restaurantName}
                        className="w-full h-full object-cover"
                        fallbackType="logo"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-[15px] text-[#111827] leading-tight truncate">
                        {currentRest?.name || group.restaurantName}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#92400e] text-[11px] font-bold">
                          <Star className="w-2.5 h-2.5 fill-[#f59e0b] text-[#f59e0b]" />
                          {ratingVal.toFixed(1)}
                        </span>
                        <span className="text-xs font-medium text-[#64748b] truncate">
                          {totalCount} items • ${groupSubtotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRestaurantId(restId);
                        setCurrentView('restaurant-profile');
                      }}
                      className="border-[1.5px] border-[#10b981] text-[#10b981] hover:bg-[#10b981]/10 font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      <Plus className="w-3 h-3 stroke-[3]" />
                      <span>Add More</span>
                    </button>
                  </div>

                  {/* Horizontal Item Thumbnails Strip (up to 4 + overflow count) */}
                  <div className="flex items-center gap-2 py-0.5">
                    {group.items.slice(0, 4).map(item => (
                      <div
                        key={item.id}
                        className="w-11 h-11 rounded-[10px] overflow-hidden bg-[#f1f5f9] shrink-0 border border-gray-100"
                      >
                        <ImageWithFallback
                          src={item.menuItem.image}
                          alt={item.menuItem.name}
                          className="w-full h-full object-cover"
                          fallbackType="food"
                          itemName={item.menuItem.name}
                          category={item.menuItem.category}
                        />
                      </div>
                    ))}
                    {group.items.length > 4 && (
                      <span className="text-[11px] font-bold text-[#0e373b] pl-1">
                        +{group.items.length - 4} more
                      </span>
                    )}
                  </div>

                  <div className="border-t border-[#f0f2f5]" />

                  {/* Bottom Row: Total + View Cart & Checkout pill */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-medium text-[#64748b] block">Total</span>
                      <span className="text-xl font-black text-[#10b981] leading-tight">
                        ${groupSubtotal.toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedCartRestaurantId(restId)}
                      className="bg-[#0e373b] hover:bg-[#144b50] text-white px-4.5 py-3 rounded-full font-bold text-[13px] flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                    >
                      <span>View Cart & Checkout</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
