import React from 'react'
import { render } from '@vtex/test-tools/react'
import type { PopoverStore } from '@ariakit/react'

import ShopperLocationPopover from '../components/ShopperLocationPopover'

jest.mock('@ariakit/react', () => ({
  Popover: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="popover">{children}</div>
  ),
  PopoverArrow: () => null,
}))

jest.mock('../components/PostalCodeInput', () => ({
  __esModule: true,
  default: () => <input data-testid="postal-code-input" />,
}))

jest.mock('../components/PostalCodeHelpLink', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('../components/ShopperLocationDetectorButton', () => ({
  __esModule: true,
  default: () => null,
}))

const makeStore = () =>
  ({
    setOpen: jest.fn(),
    setAnchorElement: jest.fn(),
  } as unknown as PopoverStore & { setOpen: jest.Mock })

describe('ShopperLocationPopover auto-open', () => {
  it('opens on its own when there is no postal code (default)', () => {
    const store = makeStore()

    render(
      <ShopperLocationPopover
        onClick={jest.fn()}
        onSubmit={jest.fn()}
        popoverStore={store}
      />
    )

    expect(store.setOpen).toHaveBeenCalledWith(true)
  })

  it('does not open on its own when autoOpen is false', () => {
    const store = makeStore()

    render(
      <ShopperLocationPopover
        onClick={jest.fn()}
        onSubmit={jest.fn()}
        popoverStore={store}
        autoOpen={false}
      />
    )

    expect(store.setOpen).not.toHaveBeenCalledWith(true)
  })

  it('does not open on its own when a postal code is already set', () => {
    const store = makeStore()

    render(
      <ShopperLocationPopover
        onClick={jest.fn()}
        onSubmit={jest.fn()}
        popoverStore={store}
        selectedZipcode="01310-100"
      />
    )

    expect(store.setOpen).not.toHaveBeenCalledWith(true)
  })
})
