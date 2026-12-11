import type { MenuItem } from '../types';

/**
 * Checks if a menu item has any customizations, variants, toppings, or combo choices
 * that require the user to configure on the detail page before adding to the cart.
 */
export function hasCustomizations(item?: MenuItem | null): boolean {
  if (!item) return false;

  // Check if item has customization groups with options
  const hasCustomGroups = Array.isArray(item.customizations) && item.customizations.some(
    g => (Array.isArray(g.options) && g.options.length > 0) || Boolean(g.name || g.groupName)
  );

  // Check if item has price variants
  const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;

  // Check if item has toppings/extras
  const hasToppings = Array.isArray(item.toppings) && item.toppings.length > 0;

  // Check if item is a combo meal with slots
  const hasCombo = item.itemType === 'combo' && Array.isArray(item.comboContents) && item.comboContents.length > 0;

  return Boolean(hasCustomGroups || hasVariants || hasToppings || hasCombo);
}
