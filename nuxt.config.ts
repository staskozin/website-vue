// https://nuxt.com/docs/4.x/api/nuxt-config
export default defineNuxtConfig({
  srcDir: '.',
  compatibilityDate: '2024-04-03',
  devtools: { enabled: false },
  typescript: {
    typeCheck: true,
  },
  modules: ['@nuxt/image'],
  runtimeConfig: {
    sorachMediaDir: '',
    sorachMediaOrigin: 'https://staskozin.ru',
    public: {
      sorachSiteOrigin: '',
    },
  },
  $development: {
    runtimeConfig: { sorachMediaDir: process.env.SORACH_MEDIA_DIR || '' },
    nitro: {
      publicAssets: process.env.SORACH_MEDIA_DIR
        ? [{ dir: process.env.SORACH_MEDIA_DIR, baseURL: '/sorach-media', fallthrough: false }]
        : [],
    },
  },
  hooks: {
    // Nuxt 4.7 still sets the deprecated Vite option for both client and server.
    'vite:extendConfig'(config: import('vite').UserConfig) {
      if (config.css?.devSourcemap === undefined) return;

      const dev = (config.dev ??= {});
      if (typeof dev.sourcemap !== 'boolean') {
        dev.sourcemap = { css: config.css.devSourcemap, ...dev.sourcemap };
      }
      delete config.css.devSourcemap;
    },
  },
});
