/**
 * Registry-driven site navigation (header + footer). Only destinations that exist are listed:
 * no drafts, no unbuilt pages, no fake features. Pure → unit-tested with fixture registries.
 *
 * Deliberately absent until their prompts deliver working destinations/features:
 * "Categories" overview (homepage section, Prompt 08), search, Favorites, Recently Used (Prompt 09).
 */
import type { Registry } from '../registry/types';
import {
  getFeaturedTools,
  getPublishedCategories,
  getToolsInCategory,
  toolPath,
} from '../registry/queries';

export interface NavLink {
  label: string;
  href: string;
}
export interface FooterColumn {
  heading: string;
  links: NavLink[];
}
export interface SiteNavigation {
  primary: NavLink[];
  footer: FooterColumn[];
}

export const FOOTER_LIMIT = 6;
const LEGAL_LINKS: NavLink[] = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Use', href: '/terms' },
];

export function buildNavigation(reg: Registry, o: { guidesPublished: number }): SiteNavigation {
  const primary: NavLink[] = [{ label: 'All Tools', href: '/tools' }];
  if (o.guidesPublished > 0) primary.push({ label: 'Guides', href: '/guides' });

  const featured = getFeaturedTools(reg)
    .slice(0, FOOTER_LIMIT)
    .map((t) => ({ label: t.name, href: toolPath(t) }));
  // The footer has room for a few, so it takes those with the most tools.
  const categories = [...getPublishedCategories(reg)]
    .sort((a, b) => getToolsInCategory(reg, b.id).length - getToolsInCategory(reg, a.id).length)
    .slice(0, FOOTER_LIMIT)
    .map((c) => ({ label: c.name, href: `/${c.id}` }));
  const resources: NavLink[] = [{ label: 'All Tools', href: '/tools' }];
  if (o.guidesPublished > 0) resources.push({ label: 'Guides', href: '/guides' });
  resources.push({ label: 'About', href: '/about' }, { label: 'Contact', href: '/contact' });

  const footer = [
    { heading: 'Featured Tools', links: featured },
    { heading: 'Categories', links: categories },
    { heading: 'Resources', links: resources },
    { heading: 'Legal', links: LEGAL_LINKS },
  ].filter((c) => c.links.length > 0);

  return { primary, footer };
}

/** Published tool count per category, for labels such as "JSON Tools (12)". */
export function categoryCount(reg: Registry, categoryId: string): number {
  return getToolsInCategory(reg, categoryId).length;
}
