/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PRICING } from '../config/pricing'
import {
  clearLicense,
  DEV_DEMO_LICENSE_KEY,
  isProUnlocked,
  LICENSE_STORAGE_KEY,
  loadLicenseState,
  saveVerifiedLicense,
  verifyAndActivateLicense,
} from './license'

const originalProductId = PRICING.gumroadProductId
const originalSolo = PRICING.gumroadSoloProductId
const originalShop = PRICING.gumroadShopProductId

function setProductIds(shared: string, solo = '', shop = '') {
  ;(PRICING as { gumroadProductId: string }).gumroadProductId = shared
  ;(PRICING as { gumroadSoloProductId: string }).gumroadSoloProductId = solo
  ;(PRICING as { gumroadShopProductId: string }).gumroadShopProductId = shop
}

function gumroadResponse(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as Response
}

afterEach(() => {
  setProductIds(originalProductId, originalSolo, originalShop)
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('Gumroad license verification', () => {
  it('activates a valid Solo key and caches it for offline unlock', async () => {
    setProductIds('shared-product')
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = String(init?.body)
      expect(body).toContain('product_id=shared-product')
      expect(body).toContain('license_key=SOLO-KEY')
      expect(body).toContain('increment_uses_count=true')
      return gumroadResponse({
        success: true,
        uses: 1,
        purchase: { email: 'solo@shop.test', refunded: false, chargebacked: false, variants: 'Solo Machinist' },
      })
    })

    const result = await verifyAndActivateLicense('SOLO-KEY', { fetchImpl: fetchImpl as unknown as typeof fetch, allowDevDemo: false })
    expect(result.ok).toBe(true)
    expect(result.state.tier).toBe('solo')
    expect(result.state.buyerEmail).toBe('solo@shop.test')
    expect(isProUnlocked(loadLicenseState())).toBe(true)

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      }),
    )
    expect(isProUnlocked(loadLicenseState())).toBe(true)
    expect(loadLicenseState().key).toBe('SOLO-KEY')
  })

  it('activates a valid Shop key from the shared product variants', async () => {
    setProductIds('shared-product')
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = String(init?.body)
      expect(body).toContain('product_id=shared-product')
      return gumroadResponse({
        success: true,
        uses: 2,
        purchase: { email: 'shop@floor.test', refunded: false, chargebacked: false, variants: 'Shop License' },
      })
    })

    const result = await verifyAndActivateLicense('SHOP-KEY', { fetchImpl: fetchImpl as unknown as typeof fetch, allowDevDemo: false })
    expect(result.ok).toBe(true)
    expect(result.state.tier).toBe('shop')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('rejects refunded, chargebacked, and invalid keys', async () => {
    setProductIds('shared-product')
    const refunded = await verifyAndActivateLicense('REFUND-KEY', {
      allowDevDemo: false,
      fetchImpl: (async () =>
        gumroadResponse({
          success: true,
          purchase: { refunded: true, chargebacked: false },
        })) as unknown as typeof fetch,
    })
    expect(refunded.ok).toBe(false)
    expect(refunded.message).toMatch(/refunded/i)

    const chargebacked = await verifyAndActivateLicense('CHARGE-KEY', {
      allowDevDemo: false,
      fetchImpl: (async () =>
        gumroadResponse({
          success: true,
          purchase: { refunded: false, chargebacked: true },
        })) as unknown as typeof fetch,
    })
    expect(chargebacked.ok).toBe(false)
    expect(chargebacked.message).toMatch(/chargebacked/i)

    const invalid = await verifyAndActivateLicense('BAD-KEY', {
      allowDevDemo: false,
      fetchImpl: (async () => gumroadResponse({ success: false, message: 'That license does not exist for the provided product.' })) as unknown as typeof fetch,
    })
    expect(invalid.ok).toBe(false)
    expect(isProUnlocked(loadLicenseState())).toBe(false)
  })

  it('does not unlock Pro when the Gumroad product ID is still a placeholder', async () => {
    setProductIds('YOUR_PRODUCT_ID')
    const fetchImpl = vi.fn()
    const result = await verifyAndActivateLicense('ANY-KEY', { fetchImpl: fetchImpl as unknown as typeof fetch, allowDevDemo: false })
    expect(result.ok).toBe(false)
    expect(result.message).toMatch(/not configured/i)
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(isProUnlocked(loadLicenseState())).toBe(false)
  })

  it('keeps a cached license unlocked offline and clears Pro on deactivation', () => {
    saveVerifiedLicense({
      licenseKey: 'CACHED-KEY',
      tier: 'shop',
      buyerEmail: 'buyer@shop.test',
      verifiedAt: '2026-12-27T00:00:00.000Z',
    })
    expect(localStorage.getItem(LICENSE_STORAGE_KEY)).toContain('CACHED-KEY')
    expect(isProUnlocked(loadLicenseState())).toBe(true)
    clearLicense()
    expect(isProUnlocked(loadLicenseState())).toBe(false)
    expect(loadLicenseState().key).toBeNull()
  })

  it('rejects a Solo license that is over the 2-device limit', async () => {
    setProductIds('shared-product')
    const result = await verifyAndActivateLicense('SOLO-OVER', {
      allowDevDemo: false,
      fetchImpl: (async () =>
        gumroadResponse({
          success: true,
          uses: 3,
          purchase: { refunded: false, chargebacked: false, variants: 'Solo Machinist' },
        })) as unknown as typeof fetch,
    })
    expect(result.ok).toBe(false)
    expect(result.message).toMatch(/Solo license is limited to 2 devices/i)
    expect(isProUnlocked(loadLicenseState())).toBe(false)
  })

  it('rejects a Shop license that is over the 5-device limit', async () => {
    setProductIds('shared-product')
    const result = await verifyAndActivateLicense('SHOP-OVER', {
      allowDevDemo: false,
      fetchImpl: (async () =>
        gumroadResponse({
          success: true,
          uses: 6,
          purchase: { refunded: false, chargebacked: false, variants: 'Shop' },
        })) as unknown as typeof fetch,
    })
    expect(result.ok).toBe(false)
    expect(result.message).toMatch(/Shop license is limited to 5 devices/i)
    expect(isProUnlocked(loadLicenseState())).toBe(false)
  })

  it('does not treat the development demo key as a production unlock', async () => {
    setProductIds('shared-product')
    const result = await verifyAndActivateLicense(DEV_DEMO_LICENSE_KEY, {
      allowDevDemo: false,
      fetchImpl: (async () => gumroadResponse({ success: false, message: 'That license does not exist for the provided product.' })) as unknown as typeof fetch,
    })
    expect(result.ok).toBe(false)
    expect(isProUnlocked(loadLicenseState())).toBe(false)
  })
})
