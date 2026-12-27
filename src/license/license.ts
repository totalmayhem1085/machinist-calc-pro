import { GUMROAD_VERIFY_URL, PRICING, gumroadProductIds, isConfiguredProductId } from '../config/pricing'

export const LICENSE_STORAGE_KEY = 'mcp-license-v2'
export const LEGACY_LICENSE_STORAGE_KEY = 'mcp-license-v1'
export const PREVIEW_STORAGE_KEY = 'mcp-preview-pro-v1'

export type LicenseTier = 'solo' | 'shop'

export interface CachedLicense {
  licenseKey: string
  tier: LicenseTier
  buyerEmail: string | null
  verifiedAt: string
}

export interface LicenseState {
  key: string | null
  licensed: boolean
  tier: LicenseTier | null
  buyerEmail: string | null
  verifiedAt: string | null
}

export interface LicenseVerifyResult {
  ok: boolean
  message: string
  state: LicenseState
}

interface GumroadPurchase {
  email?: string
  refunded?: boolean
  chargebacked?: boolean
  variants?: string
  product_name?: string
}

interface GumroadVerifyResponse {
  success?: boolean
  message?: string
  uses?: number
  purchase?: GumroadPurchase
}

const EMPTY_STATE: LicenseState = {
  key: null,
  licensed: false,
  tier: null,
  buyerEmail: null,
  verifiedAt: null,
}

/** Local-dev only. Production builds never unlock from this key. */
export const DEV_DEMO_LICENSE_KEY = import.meta.env.DEV ? 'MCP-SHOP-DEMO-P0XN' : ''

export function normalizeLicenseKey(raw: string): string {
  return raw.trim()
}

function readCache(): CachedLicense | null {
  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CachedLicense>
    if (!parsed.licenseKey || (parsed.tier !== 'solo' && parsed.tier !== 'shop') || !parsed.verifiedAt) return null
    return {
      licenseKey: parsed.licenseKey,
      tier: parsed.tier,
      buyerEmail: parsed.buyerEmail ?? null,
      verifiedAt: parsed.verifiedAt,
    }
  } catch {
    return null
  }
}

export function loadLicenseState(): LicenseState {
  const cached = readCache()
  if (!cached) return { ...EMPTY_STATE }
  return {
    key: cached.licenseKey,
    licensed: true,
    tier: cached.tier,
    buyerEmail: cached.buyerEmail,
    verifiedAt: cached.verifiedAt,
  }
}

export function saveVerifiedLicense(cache: CachedLicense): LicenseState {
  localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(cache))
  localStorage.removeItem(LEGACY_LICENSE_STORAGE_KEY)
  localStorage.removeItem(PREVIEW_STORAGE_KEY)
  return loadLicenseState()
}

export function clearLicense(): LicenseState {
  localStorage.removeItem(LICENSE_STORAGE_KEY)
  localStorage.removeItem(LEGACY_LICENSE_STORAGE_KEY)
  localStorage.removeItem(PREVIEW_STORAGE_KEY)
  return { ...EMPTY_STATE }
}

export function isProUnlocked(state: LicenseState): boolean {
  return state.licensed
}

function tierFromPurchase(productId: string, purchase: GumroadPurchase | undefined, ids: { solo: string; shop: string }): LicenseTier {
  if (ids.shop && productId === ids.shop && ids.shop !== ids.solo) return 'shop'
  if (ids.solo && productId === ids.solo && ids.shop !== ids.solo) return 'solo'
  if ((purchase?.variants ?? '').toLowerCase().includes('shop')) return 'shop'
  return 'solo'
}

function maxDevicesFor(tier: LicenseTier): number {
  return tier === 'shop' ? PRICING.shop.maxDevices : PRICING.solo.maxDevices
}

function deviceLimitMessage(tier: LicenseTier, maxDevices: number): string {
  if (tier === 'shop') {
    return `This Shop license is limited to ${maxDevices} devices. Deactivate it on another machine, then try again.`
  }
  return `This Solo license is limited to ${maxDevices} devices, such as a shop PC and a phone. Deactivate it on another device, or upgrade to a Shop license for up to ${PRICING.shop.maxDevices} devices.`
}

async function verifyAgainstProduct(
  productId: string,
  licenseKey: string,
  incrementUses: boolean,
  fetchImpl: typeof fetch,
): Promise<GumroadVerifyResponse> {
  const body = new URLSearchParams({
    product_id: productId,
    license_key: licenseKey,
    increment_uses_count: incrementUses ? 'true' : 'false',
  })
  const response = await fetchImpl(GUMROAD_VERIFY_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  })
  try {
    return (await response.json()) as GumroadVerifyResponse
  } catch {
    return { success: false, message: 'Gumroad returned an unreadable license response.' }
  }
}

function rejectPurchase(data: GumroadVerifyResponse, tier: LicenseTier): string | null {
  if (data.success !== true) return data.message || 'That license key was not accepted.'
  if (data.purchase?.refunded) return 'That license was refunded and cannot unlock Pro.'
  if (data.purchase?.chargebacked) return 'That license was chargebacked and cannot unlock Pro.'
  const maxDevices = maxDevicesFor(tier)
  if (typeof data.uses === 'number' && data.uses > maxDevices) {
    return deviceLimitMessage(tier, maxDevices)
  }
  return null
}

export async function verifyAndActivateLicense(
  rawKey: string,
  options: { fetchImpl?: typeof fetch; incrementUses?: boolean; allowDevDemo?: boolean } = {},
): Promise<LicenseVerifyResult> {
  const licenseKey = normalizeLicenseKey(rawKey)
  if (!licenseKey) {
    return { ok: false, message: 'Enter the Gumroad license key from your receipt.', state: loadLicenseState() }
  }

  const allowDevDemo = options.allowDevDemo ?? Boolean(import.meta.env.DEV)
  if (import.meta.env.DEV && allowDevDemo && DEV_DEMO_LICENSE_KEY && licenseKey.toUpperCase() === DEV_DEMO_LICENSE_KEY) {
    const state = saveVerifiedLicense({
      licenseKey: DEV_DEMO_LICENSE_KEY,
      tier: 'shop',
      buyerEmail: null,
      verifiedAt: new Date().toISOString(),
    })
    return { ok: true, message: 'Development demo license activated.', state }
  }

  const ids = gumroadProductIds()
  if (!ids.configured) {
    return {
      ok: false,
      message:
        'Gumroad product ID is not configured yet. Add the live product_id in src/config/pricing.ts before license keys can be verified.',
      state: loadLicenseState(),
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const incrementUses = options.incrementUses ?? true
  const attempts: { productId: string; tierHint: LicenseTier }[] = []
  if (isConfiguredProductId(ids.solo)) attempts.push({ productId: ids.solo, tierHint: 'solo' })
  if (isConfiguredProductId(ids.shop) && ids.shop !== ids.solo) attempts.push({ productId: ids.shop, tierHint: 'shop' })

  let lastMessage = 'That license key was not accepted.'
  try {
    for (const attempt of attempts) {
      const data = await verifyAgainstProduct(attempt.productId, licenseKey, incrementUses, fetchImpl)
      if (data.success !== true) {
        lastMessage = data.message || lastMessage
        continue
      }
      const tier = ids.solo === ids.shop ? tierFromPurchase(attempt.productId, data.purchase, ids) : attempt.tierHint
      const rejection = rejectPurchase(data, tier)
      if (rejection) return { ok: false, message: rejection, state: loadLicenseState() }
      const state = saveVerifiedLicense({
        licenseKey,
        tier,
        buyerEmail: data.purchase?.email ?? null,
        verifiedAt: new Date().toISOString(),
      })
      return {
        ok: true,
        message: `License activated for ${tier === 'shop' ? 'Shop' : 'Solo'} Pro. This device stays unlocked offline.`,
        state,
      }
    }
  } catch {
    const cached = loadLicenseState()
    if (cached.licensed) {
      return { ok: true, message: 'No network. Using the license already verified on this device.', state: cached }
    }
    return {
      ok: false,
      message: 'Could not reach Gumroad to verify this key. Connect to the internet once to activate Pro.',
      state: cached,
    }
  }

  return { ok: false, message: lastMessage, state: loadLicenseState() }
}
