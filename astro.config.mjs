// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import { enumSidebar, enumLinks } from './src/lib/enums.mjs';


// https://astro.build/config
export default defineConfig({
	// Served from the domain root. Don't add `base`: links inside pages are
	// written as /path/ and Astro would not prefix them.
	site: 'https://mer.krolikmi.com',
	integrations: [
		starlight({
			title: 'MapEditorReborn',
			logo: {
				src: './src/assets/WipMerLogo2v0.svg',
				replacesTitle: true,
			},
			favicon: '/favicon.svg',
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/Michal78900/MapEditorReborn' },
				{ icon: 'discord', label: 'Discord', href: 'https://discord.gg/JwAfeSd79u' },
			],
			editLink: {
				baseUrl: 'https://github.com/Michal78900/mer-docs/edit/main/',
			},
			lastUpdated: true,
			customCss: ['./src/styles/home.css'],
			// The enum pages are custom pages the validator can't see; list exactly those
			// URLs so a typo in any other link still fails the build.
			plugins: [starlightLinksValidator({ exclude: enumLinks.flatMap((l) => [l, `${l}#*`]) })],
			sidebar: [
				{ label: 'Getting started', items: [{ autogenerate: { directory: 'getting-started' } }] },
				{ label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
				{ label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }, enumSidebar] },
				{ label: 'Help', items: [{ autogenerate: { directory: 'help' } }] },
			],
		}),
	],
});
