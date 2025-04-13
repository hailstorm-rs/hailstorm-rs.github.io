// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	site: 'https://hailstorm-rs.github.io',
	integrations: [
		starlight({
			title: 'Hailstorm',
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/dghilardi/hailstorm' }],
			sidebar: [
				{
					label: 'Guides',
					autogenerate: { directory: 'guides' },
				},
			],
		}),
	],
});
