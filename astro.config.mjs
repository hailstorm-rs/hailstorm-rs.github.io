// @ts-check
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import codeTheme from './src/styles/code-theme.json' with { type: 'json' };
import rune from './src/styles/rune.tmLanguage.json' with { type: 'json' };

const site = 'https://hailstorm-rs.github.io';

export default defineConfig({
  site,
  trailingSlash: 'always',
  redirects: {
    '/docs/': '/docs/quick-start/',
    // Addresses of the first version of this site
    '/guides/': '/docs/quick-start/',
    '/guides/initialization/': '/docs/embedding/',
    '/guides/simulation/': '/docs/bots/',
    '/guides/app/': '/docs/desktop-app/',
  },
  integrations: [
    starlight({
      title: 'Hailstorm',
      favicon: '/favicon.svg',
      components: { SiteTitle: './src/components/SiteTitle.astro' },
      customCss: ['./src/styles/docs.css'],
      expressiveCode: {
        themes: [/** @type {any} */ (codeTheme)],
        shiki: { langs: [/** @type {any} */ (rune)] },
        styleOverrides: {
          borderRadius: '10px',
          borderColor: 'transparent',
          codeFontFamily: 'var(--font-code)',
          uiFontFamily: 'var(--font-text)',
          frames: {
            shadowColor: 'transparent',
            editorTabBarBackground: '#0e1f1c',
            editorActiveTabBackground: '#112420',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorTabBarBorderBottomColor: 'transparent',
            terminalBackground: '#112420',
            terminalTitlebarBackground: '#0e1f1c',
            terminalTitlebarBorderBottomColor: 'transparent',
            terminalTitlebarDotsForeground: '#5d8a7e',
            terminalTitlebarDotsOpacity: '1',
          },
        },
      },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/dghilardi/hailstorm' }],
      editLink: { baseUrl: 'https://github.com/hailstorm-rs/hailstorm-rs.github.io/edit/main/' },
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}/social.png` } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
      ],
      sidebar: [
        'docs/quick-start',
        'docs/bots',
        'docs/load-shapes',
        'docs/metrics',
        'docs/desktop-app',
        'docs/controller-and-agents',
        'docs/embedding',
        'docs/reference',
        'docs/troubleshooting',
      ],
    }),
  ],
});
