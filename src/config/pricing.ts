/** Single source of truth for Machinist Calc Pro pricing, checkout, and Gumroad license setup. */

export const PRODUCT_NAME = 'Machinist Calc Pro'
export const PRODUCT_SHORT = 'MCP'

/**
 * Solo and Shop are Versions on one Gumroad product and share this product_id.
 * Change solo.price / shop.price here if launch pricing moves.
 */
export const PRICING = {
  currency: 'USD',
  solo: {
    id: 'solo',
    name: 'Solo Machinist',
    price: 39,
    period: 'one-time',
    blurb: 'One machinist. Up to 2 devices, such as a shop PC and a phone.',
    maxDevices: 2,
  },
  shop: {
    id: 'shop',
    name: 'Shop License',
    price: 129,
    period: 'one-time',
    blurb: 'One shop floor. Up to 5 seats or devices.',
    maxDevices: 5,
  },
  legacyRange: '$150–$300 desktop thread software',
  gumroadProductId: 'YByM6rCJ1ByR4WK0JHh5Tg==',
  gumroadSoloProductId: '',
  gumroadShopProductId: '',
  storeUrl: 'https://ariadigital1.gumroad.com/l/machinist-calc-pro',
  soloCheckoutUrl: 'https://ariadigital1.gumroad.com/l/machinist-calc-pro?option=j0I_SacnpRTp0Jdxt0UVzA%3D%3D',
  shopCheckoutUrl: 'https://ariadigital1.gumroad.com/l/machinist-calc-pro?option=YTcaYtnqkIgGVLMNd8YVgA%3D%3D',
} as const

export const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify'

export function isConfiguredProductId(value: string): boolean {
  const id = value.trim()
  if (!id) return false
  return !/placeholder|replace|your[_-]?|todo|changeme|example|product_id/i.test(id)
}

export function gumroadProductIds(): { solo: string; shop: string; configured: boolean } {
  const shared = PRICING.gumroadProductId.trim()
  const solo = PRICING.gumroadSoloProductId.trim() || shared
  const shop = PRICING.gumroadShopProductId.trim() || shared
  return {
    solo,
    shop,
    configured: isConfiguredProductId(solo) || isConfiguredProductId(shop),
  }
}

export const FREE_THREAD_FAMILIES = ['UNC', 'UNF', 'UNEF', 'UN', 'M-COARSE', 'M-FINE'] as const

export const FREE_SPEED_MATERIALS = [
  'al-6061',
  'al-7075',
  'steel-mild',
  'brass',
  'cast-iron',
  'delrin',
  'acrylic',
] as const

export const PRO_FEATURES = [
  'Specialty thread forms: UNJ, UNR, MJ, NPT/NPTF, ACME, Stub ACME, Tr, Whitworth, Buttress, Worm, custom flanks',
  'Mold shrink engine with 2B mold-core OD grind and 3-wire MOW',
  'Live thread profile, flank runout, and wheel contact',
  'Ex-Cell-O Model 35 change gears and sine-bar lead control',
  'Classic DOS Mode terminal',
  'Saved Job Library with JSON backup',
  'Custom shop-sheet branding',
  'Exotic and tool-steel speeds & feeds presets',
  'Radial chip-thinning compensation',
] as const

export const FREE_FEATURES = [
  'Unified UNC / UNF / UNEF / UN and ISO Metric M threads',
  'External and internal classes, editable diameters, 3-wire MOW',
  'Optical comparator / thread plug gage callout for standard internal threads',
  'Printable 1-page shop sheet',
  'Common-material milling, turning, drilling, tap drill, and wheel SFPM',
] as const
