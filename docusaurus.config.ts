import type * as Preset from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';
import { themes as prismThemes } from 'prism-react-renderer';
import remarkDocDate from './src/remark/doc-date.mjs';
import remarkYouTube from './src/remark/youtube.mjs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const mermaid = {
  options: {
    fontFamily: 'system-ui, sans-serif',
    xyChart: {
      width: 800,
      height: 400,
      titleFontSize: 16,
      xAxis: {
        labelFontSize: 13,
        titleFontSize: 14,
        tickLength: 4,
        tickWidth: 1,
        axisLineWidth: 1,
      },
      yAxis: {
        labelFontSize: 13,
        titleFontSize: 14,
        tickLength: 4,
        tickWidth: 1,
        axisLineWidth: 1,
      },
    },
    themeVariables: {
      xyChart: {
        backgroundColor: 'transparent',
        plotColorPalette: '#2e8555, #5285bf, #b77935, #9074bc, #b75d82',
        xAxisLineColor: '#818892',
        yAxisLineColor: '#818892',
        xAxisTickColor: '#818892',
        yAxisTickColor: '#818892',
      },
    },
  },
};

const config: Config = {
  title: 'Home',
  tagline: '잡다구리',
  favicon: 'img/favicon.ico',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  url: 'https://neuwappbox.com',
  baseUrl: '/',
  // Match Nginx directory URLs so sitemap and canonical links avoid redirects.
  trailingSlash: true,

  onBrokenLinks: 'throw',
  themes: ['@docusaurus/theme-mermaid'],
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          remarkPlugins: [remarkDocDate],
          beforeDefaultRemarkPlugins: [remarkYouTube],
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/neuwcodebox/homepage/blob/main/',
        },
        blog: {
          beforeDefaultRemarkPlugins: [remarkYouTube],
          blogTitle: '블로그',
          blogDescription: '잡다한 기록',
          showReadingTime: true,
          truncateMarker: /^\{\/\*\s*truncate\s*\*\/\}$|^\[\/\/\]:\s*#\s*\(truncate\)\s*$/m,
          feedOptions: {
            type: ['rss', 'atom'],
            description: '잡다한 기록',
            xslt: true,
          },
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/neuwcodebox/homepage/blob/main/',
          // Useful options to enforce blogging best practices
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
        pages: {
          beforeDefaultRemarkPlugins: [remarkYouTube],
        },
        sitemap: {
          changefreq: null,
          priority: null,
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    mermaid,
    metadata: [{ name: 'twitter:card', content: 'summary' }],
    navbar: {
      title: 'Home',
      logo: {
        alt: 'Logo',
        src: 'img/logo.svg',
        width: 24,
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docSidebar',
          position: 'left',
          label: 'Docs',
        },
        { to: '/blog', label: 'Blog', position: 'left' },
        { to: '/license', label: 'License', position: 'right' },
      ],
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig & { mermaid: typeof mermaid },
};

export default config;
