/* eslint-disable no-restricted-globals */
import React, { useEffect, useRef, useState } from 'react'
import { usePixelEventCallback } from 'vtex.pixel-manager'
import { useRuntime } from 'vtex.render-runtime'
import { useIntl } from 'react-intl'

import { useDeliveryPromiseState, useDeliveryPromiseDispatch } from './context'
import { SHOPPER_LOCATION_MODAL_PIXEL_EVENT_ID } from './constants'
import ShopperLocationModal from './components/ShopperLocationModal'
import ShopperLocationSetterControl from './components/ShopperLocationSetter'
import messages from './messages'
import ShopperLocationPinIcon from './components/ShopperLocationPinIcon'
import { matchesQueryParamRules } from './utils/queryParamRules'
import type { QueryParamRule } from './utils/queryParamRules'
import {
  persistRequiredBypass,
  readRequiredBypass,
} from './modules/requiredBypassSession'

interface Props {
  required?: boolean
  mode?: Mode
  showLocationDetectorButton?: boolean
  /**
   * When the page URL matches any of these rules, the block behaves as
   * `required: false` for the rest of the browser tab session.
   */
  requiredBypassQueryParams?: QueryParamRule[]
}

function ShopperLocationSetter({
  required = false,
  mode = 'default',
  showLocationDetectorButton = false,
  requiredBypassQueryParams,
}: Props) {
  const { query } = useRuntime()
  const bypassEnabled =
    required &&
    Array.isArray(requiredBypassQueryParams) &&
    requiredBypassQueryParams.length > 0

  // Read from the runtime query so SSR and the first client render agree.
  const bypassedByQuery =
    bypassEnabled && matchesQueryParamRules(query, requiredBypassQueryParams)

  // sessionStorage only exists on the client: read it after mount and hold
  // the automatic modal until it has been checked.
  const [bypassedByStorage, setBypassedByStorage] = useState<boolean>(false)
  const [bypassStorageChecked, setBypassStorageChecked] = useState<boolean>(
    !bypassEnabled
  )

  useEffect(() => {
    if (!bypassEnabled) {
      setBypassStorageChecked(true)

      return
    }

    if (bypassedByQuery) {
      persistRequiredBypass()
      // Keep it in memory too, so an SPA navigation to a page without the
      // params never renders a single frame as required.
      setBypassedByStorage(true)
    } else {
      setBypassedByStorage(readRequiredBypass())
    }

    setBypassStorageChecked(true)
  }, [bypassEnabled, bypassedByQuery])

  const isRequiredBypassed =
    bypassEnabled && (bypassedByQuery || bypassedByStorage)

  const effectiveRequired = required && !isRequiredBypassed

  const callToAction: CallToAction = effectiveRequired
    ? 'modal'
    : 'popover-input'

  const dismissible = !effectiveRequired
  const intl = useIntl()
  const [isShopperLocationModalOpen, setIsShopperLocationModalOpen] =
    useState<boolean>(false)

  const [
    wasShopperLocationModalOpenedByPixel,
    setWasShopperLocationModalOpenedByPixel,
  ] = useState<boolean>(false)

  const [awaitingPostZipSubmit, setAwaitingPostZipSubmit] =
    useState<boolean>(false)

  const {
    zipcode: selectedZipcode,
    isLoading,
    addressLabel,
    submitErrorMessage,
    areThereUnavailableCartItems,
    uiRegistry,
    deliveryPromiseMethod,
  } = useDeliveryPromiseState()

  const dispatch = useDeliveryPromiseDispatch()
  const lastZipHandledForShippingModalRef = useRef<string | undefined>()

  const onSubmit = (zipcode: string, reload?: boolean) => {
    dispatch({
      type: 'UPDATE_ZIPCODE',
      args: { zipcode, reload },
    })
  }

  const onClearZipcode = () => {
    dispatch({ type: 'CLEAR_ZIPCODE' })
  }

  useEffect(() => {
    dispatch({
      type: 'REGISTER_SHOPPER_LOCATION_BLOCK',
      args: { required: effectiveRequired },
    })

    return () => {
      dispatch({ type: 'UNREGISTER_SHOPPER_LOCATION_BLOCK' })
    }
  }, [dispatch, effectiveRequired])

  useEffect(() => {
    if (
      isLoading ||
      !selectedZipcode ||
      !effectiveRequired ||
      !uiRegistry.shippingMethod?.required ||
      deliveryPromiseMethod
    ) {
      return
    }

    if (lastZipHandledForShippingModalRef.current === selectedZipcode) {
      return
    }

    lastZipHandledForShippingModalRef.current = selectedZipcode
    dispatch({ type: 'REQUEST_OPEN_SHIPPING_METHOD_MODAL' })
    setIsShopperLocationModalOpen(false)
  }, [
    deliveryPromiseMethod,
    dispatch,
    effectiveRequired,
    isLoading,
    selectedZipcode,
    uiRegistry.shippingMethod?.required,
  ])

  usePixelEventCallback({
    eventId: SHOPPER_LOCATION_MODAL_PIXEL_EVENT_ID,
    handler: () => {
      setWasShopperLocationModalOpenedByPixel(true)
      setIsShopperLocationModalOpen(true)
    },
  })

  useEffect(() => {
    if (!isShopperLocationModalOpen) {
      setAwaitingPostZipSubmit(false)
    }
  }, [isShopperLocationModalOpen])

  useEffect(() => {
    if (submitErrorMessage) {
      setAwaitingPostZipSubmit(false)
    }
  }, [submitErrorMessage])

  useEffect(() => {
    const isModalOpen =
      bypassStorageChecked &&
      !isLoading &&
      !selectedZipcode &&
      callToAction === 'modal'

    if (isModalOpen) {
      setIsShopperLocationModalOpen(true)
    }
  }, [bypassStorageChecked, callToAction, selectedZipcode, isLoading])

  return (
    <>
      <ShopperLocationSetterControl
        onClick={() => {
          setWasShopperLocationModalOpenedByPixel(false)
          setIsShopperLocationModalOpen(true)
        }}
        showLocationDetectorButton={showLocationDetectorButton}
        loading={isLoading}
        value={addressLabel}
        placeholder={intl.formatMessage(
          messages.shopperLocationButtonPlaceholder
        )}
        selectedZipcode={selectedZipcode}
        onClearZipcode={onClearZipcode}
        onSubmit={(zipCode: string) => {
          setWasShopperLocationModalOpenedByPixel(true)
          if (effectiveRequired) {
            setAwaitingPostZipSubmit(true)
          }

          onSubmit(zipCode, true)
        }}
        inputErrorMessage={submitErrorMessage?.message}
        callToAction={callToAction}
        // Campaign traffic: no automatic modal and no automatic popover.
        autoOpenPopover={!isRequiredBypassed}
        mode={mode}
        icon={<ShopperLocationPinIcon filled={false} width={20} height={20} />}
      />

      <ShopperLocationModal
        isOpen={isShopperLocationModalOpen && !areThereUnavailableCartItems}
        onClose={() => setIsShopperLocationModalOpen(false)}
        showLocationDetectorButton={showLocationDetectorButton}
        onSubmit={async (zipcode: string) => {
          if (effectiveRequired) {
            setAwaitingPostZipSubmit(true)
          }

          onSubmit(zipcode, true)
        }}
        isLoading={isLoading}
        inputErrorMessage={submitErrorMessage}
        selectedZipcode={selectedZipcode}
        nonDismissibleModal={
          (!dismissible && !selectedZipcode) ||
          (wasShopperLocationModalOpenedByPixel && !selectedZipcode) ||
          (effectiveRequired && awaitingPostZipSubmit)
        }
      />
    </>
  )
}

export default ShopperLocationSetter
