// Shared by astro.config.mjs (sidebar) and src/pages/reference/enums/[slug].astro
// (one page per enum), so both always agree on the list and the URLs.
import data from '../data/generated/mer-enums.json' with { type: 'json' };

/** @typedef {{ name: string, value: number, description: string }} EnumMember */
/** @typedef {{ description: string, members: EnumMember[] }} EnumData */

/** @type {Record<string, EnumData>} */
export const merEnums = data;

/** `BlockType` → `block-type` */
export const enumSlug = (/** @type {string} */ name) =>
	name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

export const enumBase = '/reference/enums/';

const names = Object.keys(merEnums).sort();

/** URL of every enum page, e.g. `/reference/enums/block-type/`. */
export const enumLinks = names.map((name) => `${enumBase}${enumSlug(name)}/`);

/** Sidebar group listing every enum page. */
export const enumSidebar = {
	label: 'Enums',
	collapsed: true,
	items: names.map((name, i) => ({ label: name, link: enumLinks[i] })),
};
