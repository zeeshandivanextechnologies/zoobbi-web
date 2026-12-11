import type { StoreOffer } from '../types';

/**
 * Returns unified and deduplicated store offers with Zoobbi cashback contribution combined.
 * Matches Android HomeFeedCards.kt:988-1033 & BusinessProfileScreen.kt:475-520
 * and iOS BusinessGroupCardView.swift:107 & BusinessProfileView.swift:121
 */
export function getUnifiedStoreOffers(
  storeOffers: StoreOffer[] | undefined,
  storeOffer: StoreOffer | undefined,
  userCashbackPercent: number = 0,
  restaurantId?: string
): StoreOffer[] {
  const baseOffers = [
    ...(storeOffers?.filter(o => o && o.isActive !== false) || []),
    ...(storeOffer && storeOffer.isActive !== false ? [storeOffer] : [])
  ];

  const uniqueOffers: StoreOffer[] = [];
  for (const o of baseOffers) {
    const oId = o.id || o._id || o.offerId;
    const exists = uniqueOffers.some(u => {
      const uId = u.id || u._id || u.offerId;
      return (uId && oId && uId === oId) ||
        (u.title === o.title && u.offerType === o.offerType && u.discountValue === o.discountValue);
    });
    if (!exists) {
      uniqueOffers.push({ ...o });
    }
  }

  const cbPercent = userCashbackPercent > 0 ? userCashbackPercent : 0;
  if (cbPercent > 0) {
    const markupStr = cbPercent % 1 === 0 ? `${Math.round(cbPercent)}%` : `${cbPercent}%`;
    const cbIdx = uniqueOffers.findIndex(o => {
      const t = (o.offerType || '').toUpperCase();
      const title = (o.title || '').toLowerCase();
      return (t === 'CASHBACK' || t === 'DISCOUNT' || title.includes('cashback')) && t !== 'DINE_IN' && t !== 'DINE-IN';
    });

    if (cbIdx >= 0) {
      const existing = uniqueOffers[cbIdx];
      const rawDisc = (existing.discountValue || '').replace(/cashback/gi, '').trim();
      const existingTitle = (existing.title || '').toLowerCase();
      const combinedTitle = (!existingTitle || existingTitle.includes('cashback') || existingTitle.includes('offer'))
        ? 'Cashback Offer'
        : existing.title;

      let combinedDisc = markupStr;
      if (rawDisc) {
        const bizNum = parseFloat(rawDisc.replace(/%/g, '').trim());
        if (!isNaN(bizNum) && rawDisc.includes('%')) {
          const total = bizNum + cbPercent;
          combinedDisc = total % 1 === 0 ? `${Math.round(total)}%` : `${total}%`;
        } else {
          combinedDisc = `${rawDisc} + ${markupStr}`;
        }
      }

      uniqueOffers[cbIdx] = {
        ...existing,
        discountValue: combinedDisc,
        title: combinedTitle
      };
    } else {
      uniqueOffers.unshift({
        _id: `zoobbi_cb_${restaurantId || 'main'}`,
        id: `zoobbi_cb_${restaurantId || 'main'}`,
        offerId: `zoobbi_cb_${restaurantId || 'main'}`,
        title: 'Cashback Offer',
        discountValue: markupStr,
        offerType: 'CASHBACK',
        description: 'Earn on every order',
        isActive: true
      } as StoreOffer);
    }
  }

  return uniqueOffers;
}

/**
 * Returns formatted cashback badge string for an item/card, e.g. "53% Cashback".
 */
export function getItemCashbackText(
  item: { zoobbiCashbackPercent?: number } | undefined,
  restaurantOffers: StoreOffer[] | undefined,
  restaurantOffer: StoreOffer | undefined,
  userCashbackPercent: number = 0,
  restaurantId?: string
): string | null {
  const effectiveAdminPct = typeof item?.zoobbiCashbackPercent === 'number'
    ? item.zoobbiCashbackPercent
    : (userCashbackPercent > 0 ? userCashbackPercent : 0);

  const unified = getUnifiedStoreOffers(restaurantOffers, restaurantOffer, effectiveAdminPct, restaurantId);
  const cbOffer = unified.find(o => {
    const t = (o.offerType || '').toUpperCase();
    const title = (o.title || '').toLowerCase();
    return (t === 'CASHBACK' || t === 'DISCOUNT') || (title.includes('cashback') && t !== 'DINE_IN' && t !== 'DINE-IN');
  });

  if (cbOffer && cbOffer.discountValue) {
    const cleanDisc = cbOffer.discountValue.replace(/cashback/gi, '').trim();
    if (cleanDisc) {
      return `${cleanDisc} Cashback`;
    }
  }

  if (effectiveAdminPct > 0) {
    const str = effectiveAdminPct % 1 === 0 ? `${Math.round(effectiveAdminPct)}%` : `${effectiveAdminPct}%`;
    return `${str} Cashback`;
  }

  return null;
}

/**
 * Checks if a deal/offer is a Limited Time Offer (exclusive / LTO).
 * Matches Android Models.kt:738 (Deal.isLtoOffer()) and iOS Models.swift:465 (Deal.isLtoOffer).
 * LTO offers belong strictly to the Exclusive/LTO Offers tab and must NOT be mixed into regular food items.
 */
export function isLtoOffer(deal: any): boolean {
  if (!deal) return false;
  const oType = (deal.offerType || '').trim().toLowerCase();
  const t = (deal.type || '').trim().toLowerCase();
  const dt = (deal.dealType || '').trim().toLowerCase();
  const cat = (deal.category || '').trim().toLowerCase();
  return oType === 'exclusive' || oType === 'lto' ||
         t === 'exclusive' || t === 'lto' ||
         dt === 'exclusive' || dt === 'lto' ||
         cat === 'exclusive' || cat === 'lto';
}


