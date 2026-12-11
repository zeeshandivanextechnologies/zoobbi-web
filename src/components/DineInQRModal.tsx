import React, { useState } from 'react';
import type { DineInClaim, Restaurant } from '../types';
import { Copy, MapPin, Phone, Navigation, CheckCircle } from 'lucide-react';
import { ImageWithFallback } from './ImageWithFallback';

interface DineInQRModalProps {
  claim: DineInClaim;
  restaurant?: Restaurant;
  onClose: () => void;
  onWriteReviewClick?: () => void;
}

export const DineInQRModal: React.FC<DineInQRModalProps> = ({
  claim,
  restaurant,
  onClose,
  onWriteReviewClick,
}) => {
  const [copied, setCopied] = useState(false);

  const phone = restaurant?.phone || claim.restaurantPhone || '+1 (555) 019-2831';
  const address = restaurant?.address || claim.restaurantAddress || 'Main Street, Food City';
  const name = restaurant?.name || claim.restaurantName || 'Zoobbi Restaurant';
  const logo = restaurant?.logo || (claim as any)?.restaurantLogo;

  const cleanDiscount = (claim.discountValue || '10%').replace(/\$/g, '').trim();

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=0&data=${encodeURIComponent(
    claim.qrCode
  )}&color=0E373B`;

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(claim.orderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCallStore = () => {
    window.location.href = `tel:${phone.replace(/[^0-9+]/g, '')}`;
  };

  const handleGetDirections = () => {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${name} ${address}`
    )}`;
    window.open(mapsUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-[#F8F9FA] w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header matching mobile */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 bg-transparent">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#E8F5EE] text-[#0E373B] flex items-center justify-center text-lg font-bold hover:bg-[#d8efe2] active:scale-95 transition-all cursor-pointer"
          >
            ×
          </button>
          <h3 className="font-bold text-gray-900 text-lg">Offer QR Code</h3>
          <div className="w-9" />
        </div>

        {/* Scrollable Content */}
        <div className="px-5 pb-5 overflow-y-auto space-y-3.5 flex-1">
          <p className="text-[13px] text-gray-500 font-normal text-center">
            Show this QR code at the store to redeem the offer
          </p>

          {/* 1. Main QR Card */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 space-y-3">
            <div className="text-center pt-1">
              <h4 className="text-[20px] font-bold text-gray-900 leading-tight">
                {claim.offerTitle || 'Dine-in Offer'}
              </h4>
              <p className="text-[13px] text-gray-400 font-normal mt-0.5">
                Special Offer
              </p>
            </div>

            {/* QR Code Container with Viewfinder corner brackets */}
            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative w-[216px] h-[216px] flex items-center justify-center p-3">
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 216 216"
                  fill="none"
                >
                  <path
                    d="M 12 36 L 12 22 A 10 10 0 0 1 22 12 L 36 12"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 180 12 L 194 12 A 10 10 0 0 1 204 22 L 204 36"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 12 180 L 12 194 A 10 10 0 0 0 22 204 L 36 204"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 180 204 L 194 204 A 10 10 0 0 0 204 194 L 204 180"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>

                <img
                  src={qrImageUrl}
                  alt="Dine-in QR Code"
                  className="w-[180px] h-[180px] object-contain rounded-xl"
                />
              </div>

              <p className="text-[12px] text-gray-400 font-normal text-center mt-3 mb-1">
                Present this code to your server when paying your bill.
              </p>
            </div>

            {/* Restaurant & Discount Row */}
            <div className="flex items-center justify-between pt-3 pb-1 border-t border-gray-100">
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-[#0E373B] shrink-0 border border-gray-100 flex items-center justify-center shadow-2xs">
                  {logo ? (
                    <ImageWithFallback
                      src={logo}
                      alt={name}
                      className="w-full h-full object-cover"
                      fallbackType="logo"
                    />
                  ) : (
                    <span className="text-white text-xs font-black tracking-tight">zoobbi</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold text-gray-900 leading-tight truncate">{name}</h3>
                  <span className="text-[12px] text-gray-400 font-normal block leading-tight mt-0.5">Zoobbi Partner</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[12px] text-[#049C54] font-medium block leading-tight">You Saved</span>
                <span className="text-[16px] font-bold text-[#049C54] block leading-tight mt-0.5">{cleanDiscount} Dine-in</span>
              </div>
            </div>
          </div>

          {/* 2. Order ID Box */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs px-4 py-3.5 flex items-center justify-between">
            <span className="text-[15px] font-medium text-gray-900">Order ID</span>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-gray-600 tracking-wide">
                {claim.orderId}
              </span>
              <button
                type="button"
                onClick={handleCopyOrderId}
                className="w-7 h-7 rounded-lg bg-[#F0F0F0] hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
                title="Copy Order ID"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              {copied && (
                <span className="text-[11px] font-bold text-emerald-600">Copied!</span>
              )}
            </div>
          </div>

          {/* 3. Claimed Status Banner */}
          <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3 flex items-center gap-2.5 text-emerald-800">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-xs font-bold">Coupon Claimed • Ready to redeem at store</span>
          </div>

          {/* 4. Store Details & Directions */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs text-gray-700">
              <MapPin className="w-4 h-4 text-[#0E373B] shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-gray-900">{name}</span>
                <span className="text-gray-500 block leading-relaxed">{address}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCallStore}
                className="w-full py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-[#0E373B] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Store</span>
              </button>
              <button
                type="button"
                onClick={handleGetDirections}
                className="w-full py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-[#0E373B] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Directions</span>
              </button>
            </div>
          </div>

          {/* 5. Write a Review */}
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                if (onWriteReviewClick) onWriteReviewClick();
                onClose();
              }}
              className="text-sm font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
            >
              Write a review
            </button>
          </div>

          <p className="text-[11px] text-gray-400 text-center font-medium pt-0.5">
            Note: This QR can be used only once
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 rounded-2xl bg-[#0E373B] hover:bg-[#144b50] text-white font-bold text-sm shadow-md transition-colors cursor-pointer active:scale-98"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
