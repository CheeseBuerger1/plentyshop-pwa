import { markUnsavedAddress, UNSAVED_ADDRESS_ATTRIBUTE } from '../unsavedAddress';

const HEADER_HEIGHT = 90;

/** An address section with its form at `top`, the save button `buttonOffset` below the top of the section. */
const addSection = (id: string, { name = 'Kunde', buttonOffset = 600 } = {}) => {
  const section = document.createElement('div');
  section.id = id;
  const form = document.createElement('form');
  const field = document.createElement('input');
  field.setAttribute('aria-required', 'true');
  field.value = name;
  const optional = document.createElement('input');
  const button = document.createElement('button');
  button.type = 'submit';
  form.append(field, optional, button);
  section.append(form);
  document.body.append(section);
  section.getBoundingClientRect = () => ({ top: 50 }) as DOMRect;
  button.getBoundingClientRect = () => ({ bottom: 50 + buttonOffset }) as DOMRect;
  button.scrollIntoView = vi.fn();
  return { form, button };
};

describe('markUnsavedAddress', () => {
  beforeEach(() => {
    document.body.replaceChildren();
    const header = document.createElement('header');
    Object.defineProperty(header, 'offsetHeight', { value: HEADER_HEIGHT });
    document.body.append(header);
    vi.stubGlobal('innerHeight', 800);
    vi.stubGlobal('scrollTo', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should mark the form and leave the page when the save button is in view', () => {
    const { form, button } = addSection('shipping-address');
    markUnsavedAddress();
    expect(form.hasAttribute(UNSAVED_ADDRESS_ATTRIBUTE)).toBe(true);
    expect(button.scrollIntoView).not.toHaveBeenCalled();
  });

  it('should bring the save button into view when everything is filled in', () => {
    const { button } = addSection('shipping-address', { buttonOffset: 900 });
    markUnsavedAddress();
    /* Ends the scrolling of the original first */
    expect(window.scrollTo).toHaveBeenCalledWith({ top: window.scrollY, behavior: 'instant' });
    expect(button.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
  });

  it('should stay at the top of the form while a required field is empty', () => {
    const { form, button } = addSection('shipping-address', { name: ' ', buttonOffset: 900 });
    markUnsavedAddress();
    expect(form.hasAttribute(UNSAVED_ADDRESS_ATTRIBUTE)).toBe(true);
    expect(button.scrollIntoView).not.toHaveBeenCalled();
  });

  it('should mark the shipping address first, the billing address when only that is open', () => {
    const shipping = addSection('shipping-address');
    const billing = addSection('billing-address');
    markUnsavedAddress();
    expect(shipping.form.hasAttribute(UNSAVED_ADDRESS_ATTRIBUTE)).toBe(true);
    expect(billing.form.hasAttribute(UNSAVED_ADDRESS_ATTRIBUTE)).toBe(false);

    shipping.form.remove();
    markUnsavedAddress();
    expect(billing.form.hasAttribute(UNSAVED_ADDRESS_ATTRIBUTE)).toBe(true);
  });

  it('should do nothing without an open form', () => {
    expect(() => markUnsavedAddress()).not.toThrow();
  });
});
