/**
 * Upstream contract of the category page.
 *
 * Part of the upstream contract of the glas-jena module, see upstreamContract.spec.ts; in its own file because that
 * one has reached the maximum length of a file (ESLint `max-lines`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* Vitest runs in apps/web (the Nuxt test environment gives no file URL for this module) */
const readApp = (path: string) => readFileSync(join(process.cwd(), 'app', path), 'utf8');

describe('upstream contract of the glas-jena module: category page', () => {
  it('should find the category page parts that the module copy GlasJenaCategoryPage builds on', () => {
    const page = readApp('pages/[...slug].vue');
    /* The copy shows the subcategories as tiles instead of EditableBlocks, the rest is the original */
    for (const part of [
      '<EditableBlocks',
      ':prevent-blocks-request="productsCatalog.category?.type === \'item\'"',
      "middleware: ['category-guard']",
      "type: 'category'",
      'isBlockified: true',
      'const { data: productsCatalog, loading } = useProducts();',
      "const isItemCategoryPage = computed(() => productsCatalog.value.category?.type === 'item');",
      'setCategoriesPageMeta(productsCatalog.value, getFacetsFromURL(), canonicalDb);',
      "setBlocksListContext(isItemCategoryPage.value ? 'productCategory' : 'content');",
      'setItemListMetaData(productsCatalog.value.products || []);',
      "route.meta.identifier = productsCatalog.value.category?.type === 'content'",
    ]) {
      expect(page).toContain(part);
    }
  });

  it('should find the category tree data and the editor state that the tiles rely on', () => {
    expect(readApp('composables/useCategoryTree/useCategoryTree.ts')).toContain('data');
    expect(readApp('composables/useEditorState/useEditorState.ts')).toContain(
      'const isEditMode = computed(() => !!$isEditor && disableActions.value);',
    );
    /* Image path as in the category data block: `<domain>/documents/<imagePath>` */
    expect(readApp('components/blocks/CategoryData/CategoryData.vue')).toContain(
      '`${runtimeConfig.public.domain}/documents/${imagePath.value}`',
    );
  });

  it('should find the category filter of the "Sort and filter" block that GlasJenaCategoryTree replaces', () => {
    /* The block renders CategoryTree in its filter column; the module shows the LTS category list there instead */
    const sortFilter = readApp('components/blocks/SortFilter/SortFilter.vue');
    expect(sortFilter).toContain('<CategoryTree');
    expect(sortFilter).toContain(':category="productsCatalog.category"');
    expect(readApp('components/CategoryTree/types.ts')).toContain('export type CategoryTreeProps');
    /* glas-jena.css gives the article column the top space of the list's heading */
    expect(readApp('components/blocks/structure/MultiGrid/MultiGrid.vue')).toContain('data-testid="multi-grid-column"');
  });

  it('should find the defaults and the pagination that the module changes for item lists', () => {
    /* utils/shopDefaults.ts replaces the auto-import `defaults` (100 articles per page instead of 50) */
    const defaults = readApp('composables/defaults.ts');
    expect(defaults).toContain('export const defaults = {');
    expect(defaults).toContain('DEFAULT_ITEMS_PER_PAGE,');
    expect(defaults).toContain('const PER_PAGE_STEPS: number[] = [10, 20, 50, 100];');
    /* glas-jena.css hides a pagination whose two arrows are both disabled (a single page) */
    const pagination = readApp('components/ui/Pagination/Pagination.vue');
    expect(pagination).toContain('data-testid="pagination-previous"');
    expect(pagination).toContain('data-testid="pagination-next"');
    expect(pagination).toContain(':disabled="pagination.selectedPage >= pagination.totalPages || disabled"');
  });

  it('should find the search result layout that glas-jena.css rearranges (sorting on top, no stars, no "per page")', () => {
    const layout = readApp('components/CategoryPageContent/CategoryPageContent.vue');
    expect(layout).toContain('data-testid="category-layout"');
    expect(layout).toContain('<div class="@md:flex gap-6" data-testid="category-page-content">');
    expect(layout).toContain('<CategorySidebar class="@md:w-[303px]"');
    expect(layout).toContain('data-testid="category-grid"');
    /* The sidebar's last child is the footer with the phone button; sorting and "per page" come from the search page */
    const sidebar = readApp('components/CategorySidebar/CategorySidebar.vue');
    expect(sidebar).toContain('data-testid="category-sidebar"');
    expect(sidebar).toContain('<div class="p-4 @md:mt-2 flex flex-wrap justify-between');
    /* Below 768 px the button "list settings" (in the row above the results) and the drawer's title row are hidden */
    expect(layout).toContain('<div class="flex-1">');
    expect(layout).toContain('<UiButton variant="tertiary" class="@md:hidden whitespace-nowrap" @click="open">');
    expect(sidebar).toContain('<div class="p-4 flex justify-between items-center @md:hidden">');
    expect(sidebar).toContain('v-show="isOpen"');
    /*
     * pages/GlasJenaSearch.vue is a copy of the search page with the category list and its own breadcrumbs added (the
     * original has its own `Home > Search` since v2.54.1)
     */
    const search = readApp('pages/search.vue');
    for (const part of [
      '<NuxtLayout name="default" :breadcrumbs="breadcrumbs">',
      '<div data-testid="search-results" class="relative"',
      '<CategoryPageContent',
      ':title="t(\'search.searchResults\', { phrase: route.query.term })"',
      '<template #sidebar>',
      '<CategorySorting />',
      '<CategoryItemsPerPage class="mt-6"',
      '<CategoryFilters v-if="facetGetters.hasFilters(productsCatalog.facets)"',
      'const { getSearch, data: productsCatalog, productsPerPage, loading } = useSearch();',
      'await getSearch(getFacetsFromURL());',
      "setRobotForStaticPage('SearchResult');",
    ]) {
      expect(search).toContain(part);
    }
    /* The layout takes the breadcrumbs as a prop and renders them in the narrow container before main */
    expect(readApp('layouts/default.vue')).toContain('breadcrumbs');
    /* Heading, select and its test id of the sorting; the test id of "per page" */
    const sorting = readApp('components/CategorySorting/CategorySorting.vue');
    expect(sorting).toContain('data-testid="category-sorting"');
    expect(sorting).toContain('data-testid="select-sort-by"');
    /* GlasJenaSearchSorting copies the select and its logic (without the compact mode) */
    for (const part of [
      "const { getJsonSetting: availableSortingOptions } = useSiteSettings('availableSortingOptions');",
      "const { getSetting: defaultSortingSearch } = useSiteSettings('defaultSortingSearch');",
      "isPageOfType('search') ? defaultSortingSearch() : defaultSortingOption(),",
      'if (currentSort && options.value.includes(currentSort)) return currentSort;',
      'updateSorting(val);',
      '{{ t(`category.sorting.${option}`) }}',
    ]) {
      expect(sorting).toContain(part);
    }
    expect(readApp('components/CategoryItemsPerPage/CategoryItemsPerPage.vue')).toContain(
      'data-testid="category-items-per-page"',
    );
  });

  it('should find the breadcrumb structure that the one-line breadcrumbs rely on', () => {
    /* utils/breadcrumbsFit.ts measures `nav > ol`; glas-jena.css shows the "…" menu (first li) or all levels */
    const breadcrumbs = readApp('components/ui/Breadcrumbs/Breadcrumbs.vue');
    expect(breadcrumbs).toContain('<nav data-testid="breadcrumbs"');
    expect(breadcrumbs).toContain('<ol class="flex w-auto leading-none group @md:flex-wrap">');
    expect(breadcrumbs).toContain('<li class="flex items-center @sm:hidden text-neutral-500 z-overlap">');
    expect(breadcrumbs).toContain('data-testid="breadcrumbs-dropdown"');
    expect(breadcrumbs).toContain('<span v-else>');
  });

  it('should find the item grids and the card image that the hover zoom of item lists relies on', () => {
    /* glas-jena.css: `[data-testid='category-grid'] [data-testid='product-card-link'] img` grows on hover */
    expect(readApp('components/blocks/ItemGrid/ItemGrid.vue')).toContain('data-testid="category-grid"');
    expect(readApp('components/CategoryPageContent/CategoryPageContent.vue')).toContain('data-testid="category-grid"');
    const card = readApp('components/ui/ProductCard/ProductCard.vue');
    expect(card).toContain('data-testid="product-card-link"');
    expect(card).toContain('<div class="relative overflow-hidden">');
  });

  it('should find the recommended sorting and the SDK that plugins/recommendedSorting.ts builds on', () => {
    /* Category pages send the default sorting ("Empfohlen") as `sort` to getFacet */
    expect(readApp('composables/useCategoryFilter/useCategoryFilter.ts')).toContain(
      'sort: currentRoute.query.sort?.toString() ?? defaultOption,',
    );
    const settings = readApp('configuration/settings.config.ts');
    expect(settings).toContain('"default.recommended_sorting"');
    expect(settings).toContain('recommendedFirstSortingOption:');
    /* The SDK module `plentysystems` of shop-core: a property of the provided `$sdk` that the plugin wraps */
    const sdkPlugin = readFileSync(
      join(process.cwd(), '../../node_modules/@plentymarkets/shop-core/dist/runtime/plugins/sdk.js'),
      'utf8',
    );
    expect(sdkPlugin).toContain('plentysystems: buildModule(middlewareModule, {');
    expect(sdkPlugin).toMatch(/provide: \{\s*sdk\s*\}/);
  });

  it('should find the category addresses per language that the language links take (useGlasJenaLanguagePath)', () => {
    /* Loaded before the page renders (also on the server), for routes of the type `category` */
    const blocksPlugin = readApp('plugins/05.blocks.ts');
    expect(blocksPlugin).toContain("if (type === 'category') {");
    expect(blocksPlugin).toContain('await fetchProducts(getFacetsFromURL())');
    expect(blocksPlugin).toContain('await fetchForRoute(router.currentRoute.value);');
    /* The hreflang links of a category: keys of `languageUrls` are hreflang codes, paths without language prefix */
    const pageMeta = readApp('composables/useUrlPageMeta/useUrlPageMeta.ts');
    expect(pageMeta).toContain('const i18nKey = hreflangLocaleMapperToI18n(key);');
    expect(pageMeta).toContain(": localePath(productsCatalog.languageUrls[key] || '/', i18nKey as Locale);");
    expect(readApp('composables/useUrlPageMeta/hreflangLocaleMapperToI18n.ts')).toContain(
      'export const hreflangLocaleMapperToI18n = (locale: string): string => {',
    );
  });

  it('should find the empty ClientOnly in the grid that glas-jena.css hides in the server HTML', () => {
    /* glas-jena.css: `[data-testid='multi-grid-structure'] > span:empty` – not needed any more if this fails */
    expect(readApp('components/blocks/structure/MultiGrid/MultiGrid.vue')).toMatch(
      /<\/template>\s*<ClientOnly>\s*<div\s+v-if="gridRow\.free > 0 && shouldEnableEditorFeatures"/,
    );
  });

  it('should find the hidden first item pictures that glas-jena.css shows before hydration (LCP)', () => {
    /* glas-jena.css: `[data-testid='image-slot'][fetchpriority='high'].opacity-0` – placeholder, then the picture */
    const card = readApp('components/ui/ProductCard/ProductCard.vue');
    expect(card).toMatch(
      /<div\s+v-if="!mainImageLoaded"\s+class="absolute inset-0 rounded-md bg-neutral-100 animate-pulse"[\s\S]*?<NuxtImg\s+v-if="canLoadMainImage"/,
    );
    expect(card).toContain(":fetchpriority=\"priority ? 'high' : 'auto'\"");
    expect(card).toContain("mainImageLoaded ? 'opacity-100' : 'opacity-0',");
    expect(card).toContain('data-testid="image-slot"');
    expect(card).toContain("'absolute inset-0 object-contain rounded-md w-full h-full opacity-0 transition-opacity");
  });

  it('should find the picture preloads without fetch priority that utils/imagePreload.ts prioritizes (LCP)', () => {
    expect(readApp('components/ui/ProductCard/ProductCard.vue')).toContain(':preload="priority"');
    /* NuxtImg puts the preload into the head (useHead) on the server, a fetch priority only with `preload` as object */
    const nuxtImg = readFileSync(
      join(process.cwd(), 'node_modules/@nuxt/image/dist/runtime/components/NuxtImg.vue'),
      'utf8',
    );
    /* As a pattern: Vitest replaces `import.meta.server` in this file's source, also inside a string */
    expect(nuxtImg).toMatch(/if \(import\.meta\.server && props\.preload\) \{/);
    expect(nuxtImg).toMatch(/rel: "preload",\s*as: "image",/);
    expect(nuxtImg).toContain('props.preload.fetchPriority ? { fetchpriority: props.preload.fetchPriority } : {}');
  });
});
