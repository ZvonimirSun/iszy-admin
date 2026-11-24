// https://nuxt.com/docs/api/configuration/nuxt-config
const extensions = [
  '.js',
  '.jsx',
  '.mjs',
  '.ts',
  '.tsx',
  '.vue'
]
const pagePattern = [
  `**/*{${extensions.join(',')}}`,
  '!**/children/**',
  '!**/_*/**',
  '!**/_*'
]

export default defineNuxtConfig({
  extends: ['@zvonimirsun/iszy-nuxt-auth-layer'],

  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt',
    '@vueuse/nuxt'
  ],

  pages: {
    pattern: pagePattern
  },

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    apiOrigin: '',
    session: {
      renewalScope: 'api'
    },
    public: {
      url: 'http://localhost:3000',
      title: 'ISZY 用户权限中心',
      description: 'ISZY 用户与 RBAC 权限管理后台',
      logo: '',
      image: '',
      apiOrigin: '',
      geojsOrigin: 'https://get.geojs.io',
      favicon: {
        small: '',
        medium: '',
        appleTouchIcon: '',
        safariPinnedTab: '',
        androidManifest: ''
      }
    }
  },

  compatibilityDate: '2026-06-30',

  vite: {
    optimizeDeps: {
      include: [
        'reka-ui'
      ]
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})
