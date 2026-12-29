import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  srcDir: 'src',
  outDir: '.output',
  manifest: {
    name: 'Tabscape — Personal New Tab Workspace',
    short_name: 'Tabscape',
    description:
      'A vibrant, fast, customizable personal Chrome New Tab workspace with organic themes, local wallpapers & videos, widgets, and Spaces.',
    version: '2.8.0',
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_title: 'Open Tabscape New Tab',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
        48: 'icons/icon-48.png',
        128: 'icons/icon-128.png',
      },
    },
    permissions: ['storage', 'identity'],
    optional_permissions: ['bookmarks', 'history', 'tabs', 'notifications'],
    host_permissions: ['https://openidconnect.googleapis.com/*'],
    oauth2: {
      client_id:
        '614008445108-j6n6np38tbbov3122pdojtqdfslma2lj.apps.googleusercontent.com',
      scopes: [
        'openid',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
      ],
    },
    content_security_policy: {
      extension_pages:
        "script-src 'self'; object-src 'self'; img-src 'self' data: blob: https: http:; media-src 'self' blob: data:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://api.bigdatacloud.net https://openidconnect.googleapis.com;",
    },
    chrome_url_overrides: {
      newtab: 'newtab.html',
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
    build: {
      target: 'es2022',
    },
  }),
});
