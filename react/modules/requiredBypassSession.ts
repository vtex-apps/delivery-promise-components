const REQUIRED_BYPASS_SESSION_KEY = 'vtex:delivery-promise:requiredBypass'

/**
 * Tab-scoped flag set when the shopper landed through a URL matching
 * `shopper-location-setter`'s `requiredBypassQueryParams`. Stores only '1',
 * never the matched query values.
 */
export function readRequiredBypass(): boolean {
  if (typeof sessionStorage === 'undefined') {
    return false
  }

  try {
    return sessionStorage.getItem(REQUIRED_BYPASS_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function persistRequiredBypass(): void {
  if (typeof sessionStorage === 'undefined') {
    return
  }

  try {
    sessionStorage.setItem(REQUIRED_BYPASS_SESSION_KEY, '1')
  } catch {
    /* private mode / disabled storage */
  }
}
