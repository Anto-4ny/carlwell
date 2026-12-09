import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import {
  VApp,
  VAppBar,
  VBtn,
  VCard,
  VDialog,
  VIcon,
  VMain,
  VNavigationDrawer,
  VTextField,
  VTextarea,
} from 'vuetify/components'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import AOS from 'aos'
import 'aos/dist/aos.css'
import App from './App.vue'
import './style.css'

const vuetify = createVuetify({
  components: {
    VApp,
    VAppBar,
    VBtn,
    VCard,
    VDialog,
    VIcon,
    VMain,
    VNavigationDrawer,
    VTextField,
    VTextarea,
  },
  theme: {
    defaultTheme: 'carlwellLight',
    themes: {
      carlwellLight: {
        dark: false,
        colors: {
          background: '#ffffff',
          surface: '#ffffff',
          primary: '#174ea6',
          secondary: '#202a37',
          success: '#13845b',
          error: '#c83e49',
        },
      },
      carlwellDark: {
        dark: true,
        colors: {
          background: '#0c111b',
          surface: '#141c29',
          primary: '#8eb5ff',
          secondary: '#d9e3f2',
          success: '#60d4a3',
          error: '#ff858b',
        },
      },
    },
  },
})

createApp(App).use(vuetify).mount('#app')

window.addEventListener('load', () => {
  AOS.init({
    duration: 650,
    once: true,
    offset: 48,
    disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  })
})
