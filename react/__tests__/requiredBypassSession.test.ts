import {
  persistRequiredBypass,
  readRequiredBypass,
} from '../modules/requiredBypassSession'

const KEY = 'vtex:delivery-promise:requiredBypass'

describe('requiredBypassSession', () => {
  afterEach(() => {
    jest.restoreAllMocks()
    sessionStorage.clear()
  })

  it('is false until persisted', () => {
    expect(readRequiredBypass()).toBe(false)

    persistRequiredBypass()

    expect(sessionStorage.getItem(KEY)).toBe('1')
    expect(readRequiredBypass()).toBe(true)
  })

  it('does not throw when sessionStorage is unavailable', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(() => persistRequiredBypass()).not.toThrow()
    expect(readRequiredBypass()).toBe(false)
  })
})
