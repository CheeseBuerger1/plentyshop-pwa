import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime';
import { flushPromises } from '@vue/test-utils';
import type { Cart, ShippingMethod } from '@plentymarkets/shop-api';
import { SHIPPING_CHOICE_STORAGE_KEY } from '../../utils/cartShipping';
import { SHIPPING_METHOD_LOGOS } from '../../utils/shippingLogos';
import GlasJenaShippingMethod from '../GlasJenaShippingMethod.vue';

const LOGO = 'https://cdn.example/webspace/DHLShipping/logo.png';

const { getShippingMethods, setShippingMethods, hasCheckoutAddress, checkout, shipping } = vi.hoisted(() => ({
  getShippingMethods: vi.fn(),
  setShippingMethods: vi.fn(),
  hasCheckoutAddress: { value: true },
  checkout: { shippingMethods: null as unknown },
  shipping: { selectedMethod: undefined as unknown },
}));

mockNuxtImport('useCheckoutAddress', () => () => ({ hasCheckoutAddress: computed(() => hasCheckoutAddress.value) }));

mockNuxtImport('useCartShippingMethods', () => () => ({
  selectedMethod: ref(shipping.selectedMethod),
  getShippingMethods,
  setShippingMethods,
}));

mockNuxtImport('useCheckoutPagePaymentAndShipping', () => () => ({ shippingMethods: checkout.shippingMethods }));

/* Warenpost with costs, DHL without (as the logo tests need it): Warenpost is the cheapest */
const methods = (dhlAmount?: number) =>
  [
    {
      parcelServicePresetId: 30,
      parcelServiceName: 'POST',
      parcelServicePresetName: 'Warenpost International',
      shippingAmount: 10.5,
      icon: LOGO,
    },
    {
      parcelServicePresetId: 25,
      parcelServiceName: 'DHL',
      parcelServicePresetName: 'Paketversand',
      shippingAmount: dhlAmount,
      icon: '',
    },
  ] as unknown as ShippingMethod[];

const setCart = (cart: Partial<Cart>) => {
  useCart().data.value = { ...useCart().data.value, ...cart } as Cart;
};

const setCartItems = (items: { id: number; quantity: number }[]) => setCart({ items: items as Cart['items'] });

describe('GlasJenaShippingMethod', () => {
  beforeEach(() => {
    getShippingMethods.mockClear();
    setShippingMethods.mockClear();
    shipping.selectedMethod = undefined;
    hasCheckoutAddress.value = true;
    checkout.shippingMethods = ref(methods());
    window.sessionStorage.clear();
    setCart({ shippingProfileId: 30, shippingCountryId: 12 });
    setCartItems([{ id: 12, quantity: 2 }]);
  });

  it('should show the shop its own logo of a shipping profile, otherwise the icon of PlentyONE', async () => {
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    const [plentyLogo, ownLogo] = wrapper.findAll('[data-testid="gj-shipping-method-logo"]');

    /* Profile 30 has no logo of its own: the icon of PlentyONE, named by its parcel service */
    expect(plentyLogo?.attributes('src')).toBe(LOGO);
    expect(plentyLogo?.attributes('alt')).toBe('POST');
    expect(plentyLogo?.classes()).not.toContain('gj-shipping-method-logo--card');
    /* Profile 25 (DHL - Paketversand): the card of the LTS shop instead of PlentyONE's missing icon */
    expect(ownLogo?.attributes('src')).toBe(SHIPPING_METHOD_LOGOS[25]?.src);
    expect(ownLogo?.attributes('alt')).toBe('DHL');
    expect(ownLogo?.classes()).toContain('gj-shipping-method-logo--card');
    wrapper.unmount();
  });

  it('should show tiles with the name of the shipping profile and the price on one line', async () => {
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    const tiles = wrapper.findAll('[data-testid="gj-shipping-method-tile"]');

    expect(tiles[0]?.text()).toContain('Warenpost International');
    expect(tiles[0]?.text()).not.toContain('POST -');
    expect(wrapper.get('[data-testid="gj-shipping-method-amount"]').classes()).toContain('whitespace-nowrap');
    /* The chosen one: the cart's shipping method */
    expect((wrapper.get('[data-testid="gj-shipping-method-30"]').element as HTMLInputElement).checked).toBe(true);
    wrapper.unmount();
  });

  it('should pass the chosen tile on to the checkout page', async () => {
    const wrapper = await mountSuspended(GlasJenaShippingMethod);

    await wrapper.get('[data-testid="gj-shipping-method-25"]').trigger('click');

    expect(wrapper.emitted('update:shippingMethod')).toEqual([['25']]);
    wrapper.unmount();
  });

  it('should not change the shipping method while the checkout is busy', async () => {
    const wrapper = await mountSuspended(GlasJenaShippingMethod, { props: { disabled: true } });

    await wrapper.get('[data-testid="gj-shipping-method-25"]').trigger('click');

    expect(wrapper.emitted('update:shippingMethod')).toBeUndefined();
    wrapper.unmount();
  });

  it('should fetch the shipping methods again when the articles change', async () => {
    const wrapper = await mountSuspended(GlasJenaShippingMethod);

    setCartItems([{ id: 12, quantity: 1 }]);
    await flushPromises();

    expect(getShippingMethods).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('should not fetch shipping methods without an address, like the checkout page', async () => {
    hasCheckoutAddress.value = false;
    const wrapper = await mountSuspended(GlasJenaShippingMethod);

    setCartItems([{ id: 12, quantity: 1 }]);
    await flushPromises();

    expect(getShippingMethods).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('should choose the cheapest method through the checkout page when the methods on offer are new', async () => {
    checkout.shippingMethods = ref(methods(28.1));
    setCart({ shippingProfileId: 25 });
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toEqual([['30']]);
    wrapper.unmount();
  });

  it('should keep the method the customer chose while the methods on offer stay the same', async () => {
    checkout.shippingMethods = ref(methods(28.1));
    setCart({ shippingProfileId: 25 });
    window.sessionStorage.setItem(SHIPPING_CHOICE_STORAGE_KEY, '12:25,30');
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toBeUndefined();
    wrapper.unmount();
  });

  it('should choose the cheapest method again when an address brings another country', async () => {
    checkout.shippingMethods = ref(methods(28.1));
    window.sessionStorage.setItem(SHIPPING_CHOICE_STORAGE_KEY, '1:25,30');
    setCart({ shippingProfileId: 25, shippingCountryId: 1 });
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    await flushPromises();

    setCart({ shippingCountryId: 12 });
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toEqual([['30']]);
    wrapper.unmount();
  });

  it('should choose nothing while the checkout loads or is busy, but once it is ready', async () => {
    checkout.shippingMethods = ref(methods(28.1));
    setCart({ shippingProfileId: 25 });
    const wrapper = await mountSuspended(GlasJenaShippingMethod, { props: { loading: true } });
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toBeUndefined();

    await wrapper.setProps({ loading: false });
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toEqual([['30']]);
    wrapper.unmount();
  });

  it("should take the cart's method as chosen when none is chosen, so the payment methods take clicks", async () => {
    /* Back from an address abroad: the original looked the method up in the old cart and found none on offer */
    const list = methods(28.1);
    checkout.shippingMethods = ref(list);
    setCart({ shippingProfileId: 25 });
    window.sessionStorage.setItem(SHIPPING_CHOICE_STORAGE_KEY, '12:25,30');
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    await flushPromises();

    expect(setShippingMethods).toHaveBeenCalledWith(list, 25);
    wrapper.unmount();
  });

  it('should keep a chosen method on offer, also while the cart has not caught up with it', async () => {
    const list = methods(28.1);
    checkout.shippingMethods = ref(list);
    shipping.selectedMethod = { ...list[0], shippingPrivacyInformation: [] };
    setCart({ shippingProfileId: 25 });
    window.sessionStorage.setItem(SHIPPING_CHOICE_STORAGE_KEY, '12:25,30');
    const wrapper = await mountSuspended(GlasJenaShippingMethod);
    await flushPromises();

    expect(setShippingMethods).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('should choose nothing after PayPal express while the total is the approved one, but once it differs', async () => {
    checkout.shippingMethods = ref(methods(28.1));
    setCart({ shippingProfileId: 25 });
    const wrapper = await mountSuspended(GlasJenaShippingMethod, { props: { preselect: false } });
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toBeUndefined();

    await wrapper.setProps({ preselect: true });
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toEqual([['30']]);
    wrapper.unmount();
  });

  it('should keep the choice of the customer that makes the total differ after PayPal express', async () => {
    checkout.shippingMethods = ref(methods(28.1));
    const wrapper = await mountSuspended(GlasJenaShippingMethod, { props: { preselect: false } });

    await wrapper.get('[data-testid="gj-shipping-method-25"]').trigger('click');
    setCart({ shippingProfileId: 25 });
    await wrapper.setProps({ preselect: true });
    await flushPromises();

    expect(wrapper.emitted('update:shippingMethod')).toEqual([['25']]);
    wrapper.unmount();
  });
});
