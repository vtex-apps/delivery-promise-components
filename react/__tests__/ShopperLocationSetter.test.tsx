import React from 'react'
import { render, act } from '@vtex/test-tools/react'

import ShopperLocationSetter from '../ShopperLocationSetter'

const REQUIRED_BYPASS_KEY = 'vtex:delivery-promise:requiredBypass'

const mockDispatch = jest.fn()
const mockUseDeliveryPromiseState = jest.fn()

jest.mock('../context', () => ({
  useDeliveryPromiseState: () => mockUseDeliveryPromiseState(),
  useDeliveryPromiseDispatch: () => mockDispatch,
}))

let lastControlProps: { callToAction?: string; autoOpenPopover?: boolean } = {}
let lastModalProps: { isOpen?: boolean; nonDismissibleModal?: boolean } = {}

jest.mock('../components/ShopperLocationSetter', () => ({
  __esModule: true,
  default: (props: { callToAction?: string; autoOpenPopover?: boolean }) => {
    lastControlProps = props

    return <div data-testid="shopper-location-control" />
  },
}))

jest.mock('../components/ShopperLocationModal', () => ({
  __esModule: true,
  default: (props: { isOpen?: boolean; nonDismissibleModal?: boolean }) => {
    lastModalProps = props

    return <div data-testid="shopper-location-modal" />
  },
}))

let mockPixelHandler: (() => void) | undefined

jest.mock('vtex.pixel-manager', () => ({
  usePixelEventCallback: ({ handler }: { handler: () => void }) => {
    mockPixelHandler = handler
  },
}))

let mockRuntimeQuery: Record<string, unknown> = {}

jest.mock('vtex.render-runtime', () => ({
  useRuntime: () => ({ query: mockRuntimeQuery }),
}))

const setRuntimeQuery = (query: Record<string, unknown>) => {
  mockRuntimeQuery = query
}

const baseState = {
  zipcode: undefined as string | undefined,
  isLoading: false,
  addressLabel: undefined,
  submitErrorMessage: undefined,
  areThereUnavailableCartItems: false,
  uiRegistry: {},
  deliveryPromiseMethod: undefined,
}

const googleRule = [{ key: 'utm_source', value: 'google' }]

const registeredRequired = () =>
  mockDispatch.mock.calls
    .map(([action]) => action)
    .filter((action) => action.type === 'REGISTER_SHOPPER_LOCATION_BLOCK')
    .map((action) => action.args.required)

describe('ShopperLocationSetter', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    sessionStorage.clear()
    lastControlProps = {}
    lastModalProps = {}
    mockPixelHandler = undefined
    mockUseDeliveryPromiseState.mockReturnValue({ ...baseState })
  })

  it('opens the blocking modal when required and no postal code (no prop)', () => {
    setRuntimeQuery({ utm_source: 'google' })

    render(<ShopperLocationSetter required />)

    expect(lastControlProps.callToAction).toBe('modal')
    expect(lastModalProps.isOpen).toBe(true)
    expect(lastModalProps.nonDismissibleModal).toBe(true)
    expect(registeredRequired()).toEqual([true])
    expect(sessionStorage.getItem(REQUIRED_BYPASS_KEY)).toBeNull()
  })

  it('behaves as not required when the URL matches a rule', () => {
    setRuntimeQuery({ utm_source: 'google' })

    render(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastControlProps.callToAction).toBe('popover-input')
    expect(lastModalProps.isOpen).toBe(false)
    expect(registeredRequired()).not.toContain(true)
    expect(lastControlProps.autoOpenPopover).toBe(false)
    expect(sessionStorage.getItem(REQUIRED_BYPASS_KEY)).toBe('1')
  })

  it('keeps the modal when the URL does not match any rule', () => {
    setRuntimeQuery({ utm_source: 'newsletter' })

    render(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastControlProps.callToAction).toBe('modal')
    expect(lastModalProps.isOpen).toBe(true)
    expect(sessionStorage.getItem(REQUIRED_BYPASS_KEY)).toBeNull()
  })

  it('keeps the bypass on later pages of the same tab session', () => {
    sessionStorage.setItem(REQUIRED_BYPASS_KEY, '1')
    setRuntimeQuery({})

    render(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastControlProps.callToAction).toBe('popover-input')
    expect(lastModalProps.isOpen).toBe(false)
    expect(registeredRequired()[registeredRequired().length - 1]).toBe(false)
    expect(lastControlProps.autoOpenPopover).toBe(false)
  })

  it('does not open the modal on SPA navigation away from the campaign URL', () => {
    setRuntimeQuery({ utm_source: 'google' })

    const { rerender } = render(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastModalProps.isOpen).toBe(false)

    setRuntimeQuery({})
    rerender(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastControlProps.callToAction).toBe('popover-input')
    expect(lastModalProps.isOpen).toBe(false)
  })

  it('ignores a stored flag when the prop is not configured', () => {
    sessionStorage.setItem(REQUIRED_BYPASS_KEY, '1')
    setRuntimeQuery({})

    render(<ShopperLocationSetter required />)

    expect(lastControlProps.callToAction).toBe('modal')
    expect(lastModalProps.isOpen).toBe(true)
  })

  it('opens the modal in a new tab session without the UTM', () => {
    setRuntimeQuery({})

    render(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastModalProps.isOpen).toBe(true)
  })

  it('still opens the modal through the pixel event while bypassed', () => {
    setRuntimeQuery({ utm_source: 'google' })

    render(
      <ShopperLocationSetter required requiredBypassQueryParams={googleRule} />
    )

    expect(lastModalProps.isOpen).toBe(false)

    act(() => {
      mockPixelHandler?.()
    })

    expect(lastModalProps.isOpen).toBe(true)
  })

  it('does not persist the flag when required is false', () => {
    setRuntimeQuery({ utm_source: 'google' })

    render(<ShopperLocationSetter requiredBypassQueryParams={googleRule} />)

    expect(lastControlProps.callToAction).toBe('popover-input')
    expect(sessionStorage.getItem(REQUIRED_BYPASS_KEY)).toBeNull()
    expect(lastControlProps.autoOpenPopover).toBe(true)
  })
})
