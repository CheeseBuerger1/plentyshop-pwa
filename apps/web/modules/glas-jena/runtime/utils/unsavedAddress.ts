/** Marks an address form of the checkout whose entries are not saved yet; glas-jena.css frames its save button red. */
export const UNSAVED_ADDRESS_ATTRIBUTE = 'data-gj-unsaved';

const isFilled = (form: HTMLFormElement) =>
  [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(':is(input, select)[aria-required="true"]')].every(
    (field) => field.value.trim() !== '',
  );

/**
 * Marks the open address form of the checkout (shipping before billing, as the original scrolls) and brings its save
 * button into view if the customer has filled in everything and only the button is missing; with empty fields the
 * page stays at the top of the form. The mark goes with the form when the address is saved or the form is closed.
 */
export const markUnsavedAddress = () => {
  const form = document.querySelector<HTMLFormElement>(':is(#shipping-address, #billing-address) form');
  const section = form?.closest('#shipping-address, #billing-address');
  const saveButton = form?.querySelector('button[type="submit"]');
  if (!form || !section || !saveButton) {
    return;
  }
  form.setAttribute(UNSAVED_ADDRESS_ATTRIBUTE, '');

  /* The original scrolls the section to the lower edge of the header */
  const headerHeight = document.querySelector('header')?.offsetHeight ?? 0;
  const buttonBottom = headerHeight + saveButton.getBoundingClientRect().bottom - section.getBoundingClientRect().top;
  if (buttonBottom > window.innerHeight && isFilled(form)) {
    /* Ends the scrolling of the original, which would go on if the button is already where it should be */
    window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    saveButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};
