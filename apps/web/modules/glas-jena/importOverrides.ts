/**
 * Auto-imports of the shop that the module replaces by its own file of the same export name (`file`: the original,
 * with or without its extension):
 * - `defaults`: wraps the original, 100 instead of 50 articles per page, see utils/shopDefaults.ts
 * - `useSearchSuggestions`: copy of the original; suggested search terms without fragments, categories of the search
 *   preview with their path, see utils/searchPreview.ts
 * - `useStructuredData`: wraps the original; the Product JSON-LD takes the meta description, see utils/seo.ts
 * - `useGooglePay`: wraps the original; Google Pay runs live when PayPal does, see utils/googlePay.ts
 * - `usePayPal`: wraps the original; notes declined payments for the order confirmation, see useGlasJenaPayPal.ts
 * - `useCheckout`: wraps the original; marks an address that is not saved yet, see useGlasJenaCheckout.ts
 */
export const IMPORT_OVERRIDES = [
  {
    name: 'defaults',
    file: /\/app\/composables\/defaults(\.ts)?$/,
    replacement: './runtime/utils/shopDefaults',
  },
  {
    name: 'useSearchSuggestions',
    file: /\/app\/composables\/useSearch\/useSearchSuggestions(\.ts)?$/,
    replacement: './runtime/composables/useGlasJenaSearchSuggestions',
  },
  {
    name: 'useStructuredData',
    file: /\/app\/composables\/useStructuredData\/useStructuredData(\.ts)?$/,
    replacement: './runtime/composables/useGlasJenaStructuredData',
  },
  {
    name: 'useGooglePay',
    file: /\/app\/composables\/useGooglePay\/useGooglePay(\.ts)?$/,
    replacement: './runtime/composables/useGlasJenaGooglePay',
  },
  {
    name: 'usePayPal',
    file: /\/modules\/paypal\/runtime\/composables\/usePayPal\/usePayPal(\.ts)?$/,
    replacement: './runtime/composables/useGlasJenaPayPal',
  },
  {
    name: 'useCheckout',
    file: /\/app\/composables\/useCheckout\/useCheckout(\.ts)?$/,
    replacement: './runtime/composables/useGlasJenaCheckout',
  },
];
