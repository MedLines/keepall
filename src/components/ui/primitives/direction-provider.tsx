/**
 * Hands the page's reading direction to Base UI parts so menus, tabs, sliders and logical popup sides mirror in right-to-left languages.
 *
 * The app wraps everything in LanguageDirectionProvider (src/i18n/site-language.tsx); use this directly only in harnesses such as Storybook and tests.
 *
 * @import import { DirectionProvider, useDirection } from "@/components/ui/primitives/direction-provider";
 */
export { DirectionProvider, useDirection } from "@base-ui/react/direction-provider";
