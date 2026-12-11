<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useTheme } from 'vuetify'
import { media } from './media.generated.js'
import MediaCarousel from './components/MediaCarousel.vue'
import VideoGallery from './components/VideoGallery.vue'

const theme = useTheme()
const drawer = ref(false)
const scrollY = ref(0)
const isMobileViewport = ref(false)
const form = ref({ name: '', email: '', message: '' })
const formState = ref('idle')
const formMessage = ref('')
const formspreeEndpoint = import.meta.env.VITE_FORMSPREE_ENDPOINT
const currentYear = ref(new Date().getFullYear())
const profilePortrait = '/media/carlwell-portrait.webp'

const isDark = computed(() => theme.global.name.value === 'carlwellDark')
const showBackToTop = computed(() => scrollY.value > 480)
const gradeLevel = computed(() => Math.min(12, 10 + Math.max(0, currentYear.value - 2026)))
const navItems = [
  { title: 'About', href: '#about' },
  { title: 'Interests', href: '#interests' },
  { title: 'Soccer', href: '#soccer' },
  { title: 'Agriculture', href: '#agriculture' },
  { title: 'AI & robotics', href: '#robotics' },
  { title: 'Community', href: '#community' },
]

function photosFor(category) {
  return media[category].filter((item) => item.type === 'image')
}

function videosFor(category) {
  return media[category].filter((item) => item.type === 'video')
}

function updateViewport() {
  isMobileViewport.value = window.innerWidth <= 680
}

const soccerPhotos = photosFor('soccer')
const farmingPhotos = photosFor('farming')
const roboticsPhotos = photosFor('robotics')
const soccerVideos = videosFor('soccer')
const farmingVideos = videosFor('farming')
const roboticsVideos = videosFor('robotics')
const soccerSpotlightPhoto = soccerPhotos.find((item) => item.src.includes('1R9C1438')) || soccerPhotos[1]

function spotlightItems(videos, photos, preferredPhoto) {
  const itemLimit = isMobileViewport.value ? 4 : 3
  const items = videos.slice(0, itemLimit).map((item) => ({ type: 'video', item }))
  const photoCandidates = [preferredPhoto, ...photos].filter((item, index, list) => (
    item && list.findIndex((candidate) => candidate?.src === item.src) === index
  ))

  for (const item of photoCandidates) {
    if (items.length >= itemLimit) break
    items.push({ type: 'image', item })
  }

  return items
}

const soccerSpotlightItems = computed(() => spotlightItems(soccerVideos, soccerPhotos, soccerSpotlightPhoto))
const roboticsSpotlightItems = computed(() => spotlightItems(roboticsVideos, roboticsPhotos, roboticsPhotos[0]))
const heroSlides = [
  { ...(soccerPhotos.find((item) => item.src.includes('1R9C1446')) || soccerPhotos[0]), title: 'Soccer · Finding my rhythm' },
  ...(soccerVideos[0] ? [{ ...soccerVideos[0], title: 'Soccer · A moment from the game' }] : []),
  { ...farmingPhotos[0], title: 'Agriculture · Learning by doing' },
  ...(farmingVideos[0] ? [{ ...farmingVideos[0], title: 'Agriculture · Life on the farm' }] : []),
  { ...roboticsPhotos[0], title: 'AI & robotics · Ideas in motion' },
]

let gradeYearTimer = null

function scheduleGradeUpdate() {
  const now = new Date()
  const nextYear = new Date(now.getFullYear() + 1, 0, 1)
  gradeYearTimer = window.setTimeout(() => {
    currentYear.value = new Date().getFullYear()
    scheduleGradeUpdate()
  }, nextYear.getTime() - now.getTime() + 50)
}

function toggleTheme() {
  const nextTheme = isDark.value ? 'carlwellLight' : 'carlwellDark'
  theme.change(nextTheme)
  localStorage.setItem('carlwell-theme', nextTheme)
}

function trackScroll() {
  scrollY.value = window.scrollY
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function closeDrawer() {
  drawer.value = false
}

async function submitForm() {
  formState.value = 'sending'
  formMessage.value = ''

  if (!formspreeEndpoint) {
    formState.value = 'error'
    formMessage.value = 'The contact form is not connected yet. Please email kcarlwell31@gmail.com or use WhatsApp instead.'
    return
  }

  try {
    const response = await fetch(formspreeEndpoint, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
    })
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.errors?.map((error) => error.message).join(' ') || 'Your message could not be sent. Please try WhatsApp instead.')
    }

    formState.value = 'success'
    formMessage.value = 'Thank you! Your message has been sent successfully. We will be in touch soon.'
    form.value = { name: '', email: '', message: '' }
  } catch (error) {
    formState.value = 'error'
    formMessage.value = error instanceof Error ? error.message : 'Something went wrong. Please try WhatsApp instead.'
  }
}

onMounted(() => {
  const savedTheme = localStorage.getItem('carlwell-theme')
  if (savedTheme === 'carlwellDark' || savedTheme === 'carlwellLight') {
    theme.change(savedTheme)
  }
  scheduleGradeUpdate()
  trackScroll()
  updateViewport()
  window.addEventListener('scroll', trackScroll, { passive: true })
  window.addEventListener('resize', updateViewport, { passive: true })
})

onUnmounted(() => {
  window.clearTimeout(gradeYearTimer)
  window.removeEventListener('scroll', trackScroll)
  window.removeEventListener('resize', updateViewport)
})
</script>

<template>
  <v-app>
    <v-app-bar class="site-header" flat>
      <div class="header-inner">
        <a class="brand" href="#home" aria-label="Carlwell Kisingu Kituku home">
          <img class="brand-photo" :src="profilePortrait" alt="" />
          <span class="brand-copy"><strong>Carlwell</strong><small>Kisingu Kituku</small></span>
        </a>

        <nav class="desktop-nav" aria-label="Main navigation">
          <a v-for="item in navItems" :key="item.href" :href="item.href">{{ item.title }}</a>
          <v-btn class="header-contact" href="#contact" color="primary" rounded="pill" variant="flat">Get in touch</v-btn>
        </nav>

        <div class="header-actions">
          <v-btn
            class="theme-toggle"
            :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
            variant="text"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleTheme"
          />
          <v-btn
            class="mobile-menu-button"
            icon="mdi-menu"
            variant="text"
            aria-label="Open navigation menu"
            @click="drawer = !drawer"
          />
        </div>
      </div>
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" location="right" temporary class="mobile-drawer">
      <div class="drawer-header">
        <span class="drawer-title">Explore</span>
        <v-btn icon="mdi-close" variant="text" aria-label="Close menu" @click="closeDrawer" />
      </div>
      <nav class="drawer-nav" aria-label="Mobile navigation">
        <a v-for="item in navItems" :key="item.href" :href="item.href" @click="closeDrawer">{{ item.title }}</a>
        <v-btn href="#contact" color="primary" rounded="pill" variant="flat" @click="closeDrawer">Get in touch</v-btn>
      </nav>
    </v-navigation-drawer>

    <v-main>
      <main id="home">
        <section class="hero-section">
          <div class="hero-layout section-shell">
            <div class="hero-copy" data-aos="fade-up">
              <p class="eyebrow"><span class="eyebrow-rule"></span> Grade {{ gradeLevel }} · Lenana School</p>
              <h1>Learning by doing.<br /><span>Growing with purpose.</span></h1>
              <p class="hero-description">
                Searching for Carwell Kituku? I’m Carlwell Kisingu Kituku. I enjoy learning through
                soccer, agriculture, AI and robotics—and finding thoughtful ways to use what I learn
                to support others.
              </p>
              <div class="hero-actions">
                <v-btn href="#interests" color="primary" rounded="pill" variant="flat" append-icon="mdi-arrow-down">Explore my interests</v-btn>
                <a class="quiet-link" href="#about">A little about me <v-icon icon="mdi-arrow-right" size="17" /></a>
              </div>
              <div class="hero-signoff">
                <span class="signoff-rule"></span>
                <span>Curiosity, teamwork and steady progress.</span>
              </div>
            </div>

            <div class="hero-media" data-aos="fade-left" data-aos-delay="80">
              <MediaCarousel :items="heroSlides" label="Carlwell’s interests" variant="hero" :interval="8000" />
            </div>
          </div>
          <div class="hero-bottomline section-shell">
            <span>What I’m learning</span>
            <a href="#soccer"><v-icon icon="mdi-soccer" /> Soccer</a>
            <a href="#agriculture"><v-icon icon="mdi-sprout-outline" /> Agriculture</a>
            <a href="#robotics"><v-icon icon="mdi-robot-outline" /> AI & robotics</a>
            <a href="#community"><v-icon icon="mdi-account-group-outline" /> Community</a>
          </div>
        </section>

        <section id="about" class="about-section content-section">
          <div class="about-layout section-shell">
            <figure class="about-portrait" data-aos="fade-up">
              <img :src="profilePortrait" alt="Carlwell in his soccer kit on the field" loading="lazy" />
              <figcaption><span>A little about me</span><strong>Curious, active and always learning.</strong></figcaption>
            </figure>
            <div class="section-intro" data-aos="fade-up">
              <div class="about-heading">
                <p class="eyebrow">01 <span class="eyebrow-rule"></span> About Carlwell</p>
                <h2>Curiosity takes<br />many forms.</h2>
              </div>
              <div class="intro-copy">
                <p class="intro-lead">
                  I’m a Grade {{ gradeLevel }} student at Lenana School. I like getting involved, asking questions and learning by doing.
                </p>
                <p>
                  Soccer helps me practise teamwork and keep going. Caring about crops and animals
                  teaches patience. AI and robotics encourage me to explore new ideas. I’m still
                  learning, and I enjoy sharing that journey with the people around me.
                </p>
                <div class="values-line">
                  <span><i class="value-dot blue-dot"></i> Curious</span>
                  <span><i class="value-dot green-dot"></i> Dependable</span>
                  <span><i class="value-dot red-dot"></i> Ready to learn</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="interests" class="interests-section content-section">
          <div class="section-shell">
            <div class="section-heading" data-aos="fade-up">
              <div>
                <p class="eyebrow">02 <span class="eyebrow-rule"></span> What I enjoy</p>
                <h2>Four interests.<br /><span>Room to grow.</span></h2>
              </div>
              <p>Every interest teaches me something different about patience, teamwork and possibility.</p>
            </div>
            <div class="interest-grid">
              <a class="interest-item" href="#soccer" data-aos="fade-up">
                <div class="interest-topline"><span>01</span><v-icon icon="mdi-arrow-top-right" size="18" /></div>
                <v-icon class="interest-icon blue-icon" icon="mdi-soccer" />
                <h3>Soccer</h3>
                <p>Teamwork, discipline and the joy of playing together.</p>
                <span class="item-link">See the photos <v-icon icon="mdi-arrow-right" size="16" /></span>
              </a>
              <a class="interest-item" href="#agriculture" data-aos="fade-up" data-aos-delay="60">
                <div class="interest-topline"><span>02</span><v-icon icon="mdi-arrow-top-right" size="18" /></div>
                <v-icon class="interest-icon green-icon" icon="mdi-sprout-outline" />
                <h3>Agriculture</h3>
                <p>Growing crops and learning how to care for animals.</p>
                <span class="item-link">Explore the farm <v-icon icon="mdi-arrow-right" size="16" /></span>
              </a>
              <a class="interest-item" href="#robotics" data-aos="fade-up" data-aos-delay="120">
                <div class="interest-topline"><span>03</span><v-icon icon="mdi-arrow-top-right" size="18" /></div>
                <v-icon class="interest-icon red-icon" icon="mdi-robot-outline" />
                <h3>AI & robotics</h3>
                <p>Exploring technology, creative thinking and new ideas.</p>
                <span class="item-link">View the gallery <v-icon icon="mdi-arrow-right" size="16" /></span>
              </a>
              <a class="interest-item" href="#community" data-aos="fade-up" data-aos-delay="180">
                <div class="interest-topline"><span>04</span><v-icon icon="mdi-arrow-top-right" size="18" /></div>
                <v-icon class="interest-icon blue-icon" icon="mdi-account-group-outline" />
                <h3>Community</h3>
                <p>Supporting others and learning from the people around me.</p>
                <span class="item-link">What matters to me <v-icon icon="mdi-arrow-right" size="16" /></span>
              </a>
            </div>
          </div>
        </section>

        <section id="soccer" class="gallery-section section-shell content-section">
          <div class="gallery-layout">
            <div class="gallery-media">
              <div class="media-label-row">
                <h3>Photos</h3><span>{{ soccerPhotos.length }} moments</span>
              </div>
              <MediaCarousel :items="soccerPhotos" label="Soccer photos" variant="gallery" :interval="7200" />
            </div>
            <div class="gallery-copy">
              <div class="gallery-heading" data-aos="fade-up">
                <div>
                  <p class="eyebrow">03 <span class="eyebrow-rule"></span> On the pitch</p>
                  <h2>Soccer is better<br /><span>as a team.</span></h2>
                </div>
                <p>Training and playing remind me that every person has a part to play. I love the energy of the game and the friendships it builds.</p>
              </div>
            </div>
          </div>
          <div v-if="soccerVideos.length" class="video-section">
            <div class="media-label-row"><h3>Videos & photo spotlight</h3><span>{{ soccerVideos.length }} clip</span></div>
            <div v-if="soccerVideos.length < 3" class="video-spotlights">
              <template v-for="spotlight in soccerSpotlightItems" :key="spotlight.item.src">
                <VideoGallery v-if="spotlight.type === 'video'" :items="[spotlight.item]" label="Soccer video" />
                <MediaCarousel v-else :items="[spotlight.item]" :label="spotlight.item.alt" variant="gallery" :interval="0" />
              </template>
            </div>
            <VideoGallery v-else :items="soccerVideos" label="Soccer videos" :initial-visible="3" />
          </div>
        </section>

        <section id="agriculture" class="gallery-section gallery-band content-section">
          <div class="section-shell">
            <div class="gallery-layout">
              <div class="gallery-media">
                <div class="media-label-row">
                  <h3>Photos</h3><span>{{ farmingPhotos.length }} moments</span>
                </div>
                <MediaCarousel :items="farmingPhotos" label="Agriculture photos" variant="gallery" :interval="7200" />
              </div>
              <div class="gallery-copy">
                <div class="gallery-heading" data-aos="fade-up">
                  <div>
                    <p class="eyebrow green-eyebrow">04 <span class="eyebrow-rule"></span> Growing with nature</p>
                    <h2>Care for the land.<br /><span>Learn for the future.</span></h2>
                  </div>
                  <p>I’m interested in crop and animal husbandry—from orchards to goats and fish farming. Each one rewards patience, care and curiosity.</p>
                </div>
              </div>
            </div>
            <div v-if="farmingVideos.length" class="video-section">
              <div class="media-label-row"><h3>Videos</h3><span>{{ farmingVideos.length }} clips</span></div>
              <VideoGallery :items="farmingVideos" label="Agriculture video" :initial-visible="3" />
            </div>
          </div>
        </section>

        <section id="robotics" class="gallery-section section-shell content-section">
          <div class="gallery-layout">
            <div class="gallery-media">
              <div class="media-label-row">
                <h3>Photos</h3><span>{{ roboticsPhotos.length }} moments</span>
              </div>
              <MediaCarousel :items="roboticsPhotos" label="AI and robotics photos" variant="gallery" :interval="7200" />
            </div>
            <div class="gallery-copy">
              <div class="gallery-heading" data-aos="fade-up">
                <div>
                  <p class="eyebrow">05 <span class="eyebrow-rule"></span> Ideas into action</p>
                  <h2>Technology starts<br /><span>with a question.</span></h2>
                </div>
                <p>AI and robotics let me experiment, solve problems and imagine new possibilities. I’m excited to keep building my understanding.</p>
              </div>
            </div>
          </div>
          <div v-if="roboticsVideos.length" class="video-section">
            <div class="media-label-row"><h3>Videos & photo spotlight</h3><span>{{ roboticsVideos.length }} clips</span></div>
            <div v-if="roboticsVideos.length < 3" class="video-spotlights">
              <template v-for="spotlight in roboticsSpotlightItems" :key="spotlight.item.src">
                <VideoGallery v-if="spotlight.type === 'video'" :items="[spotlight.item]" label="AI and robotics video" />
                <MediaCarousel v-else :items="[spotlight.item]" :label="spotlight.item.alt" variant="gallery" :interval="0" />
              </template>
            </div>
            <VideoGallery v-else :items="roboticsVideos" label="AI and robotics videos" :initial-visible="3" />
          </div>
        </section>

        <section id="community" class="community-section content-section">
          <div class="community-layout section-shell" data-aos="fade-up">
            <div>
              <p class="eyebrow">06 <span class="eyebrow-rule"></span> Better, together</p>
              <h2>What I learn<br /><span>can help others.</span></h2>
            </div>
            <div class="community-copy">
              <p class="intro-lead">
                I want what I learn to make a positive difference beyond myself.
              </p>
              <p>
                To me, supporting a community starts with listening, being reliable and offering help
                where it’s needed. I hope to bring the teamwork I value in sport to the people and
                places around me.
              </p>
              <a class="quiet-link" href="#contact">Let’s connect <v-icon icon="mdi-arrow-right" size="17" /></a>
            </div>
          </div>
        </section>

        <section id="contact" class="contact-section section-shell content-section">
          <div class="contact-copy" data-aos="fade-up">
            <p class="eyebrow">07 <span class="eyebrow-rule"></span> Get in touch</p>
            <h2>Say hello.<br /><span>Start a conversation.</span></h2>
            <p class="contact-intro">Have a question, an idea, or an opportunity to share? I’d be glad to hear from you.</p>

            <a class="contact-method" href="https://wa.me/254722177212" target="_blank" rel="noopener noreferrer">
              <span class="contact-method-icon whatsapp-icon"><v-icon icon="mdi-whatsapp" /></span>
              <span><strong>WhatsApp</strong><small>+254 722 177 212</small></span>
              <v-icon class="method-arrow" icon="mdi-arrow-top-right" size="18" />
            </a>
            <a class="contact-method" href="mailto:kcarlwell31@gmail.com">
              <span class="contact-method-icon email-icon"><v-icon icon="mdi-email-outline" /></span>
              <span><strong>Email</strong><small>kcarlwell31@gmail.com</small></span>
              <v-icon class="method-arrow" icon="mdi-arrow-top-right" size="18" />
            </a>
          </div>

          <form class="contact-form" data-aos="fade-up" @submit.prevent="submitForm">
            <label>
              <span>Your name</span>
              <v-text-field v-model="form.name" placeholder="How should we address you?" variant="outlined" density="comfortable" autocomplete="name" required hide-details />
            </label>
            <label>
              <span>Email address</span>
              <v-text-field v-model="form.email" placeholder="you@example.com" type="email" variant="outlined" density="comfortable" autocomplete="email" required hide-details />
            </label>
            <label>
              <span>Your message</span>
              <v-textarea v-model="form.message" placeholder="Write your message here…" variant="outlined" rows="3" auto-grow required hide-details />
            </label>
            <v-btn type="submit" color="primary" rounded="pill" variant="flat" :loading="formState === 'sending'" append-icon="mdi-arrow-right">Send a message</v-btn>
            <div v-if="formState === 'success'" class="form-feedback success-feedback" role="status">
              <v-icon icon="mdi-check-circle" /><span>{{ formMessage }}</span>
            </div>
            <div v-else-if="formState === 'error'" class="form-feedback error-feedback" role="alert">
              <v-icon icon="mdi-alert-circle" /><span>{{ formMessage }}</span>
            </div>
          </form>
        </section>
      </main>

      <footer class="site-footer">
        <div class="footer-main section-shell">
          <a class="brand" href="#home">
            <img class="brand-photo" :src="profilePortrait" alt="" />
            <span class="brand-copy"><strong>Carlwell</strong><small>Kisingu Kituku</small></span>
          </a>
          <span class="footer-motto">Learning by doing. Growing with purpose.</span>
          <nav aria-label="Footer navigation">
            <a href="#about">About</a><a href="#soccer">Soccer</a><a href="#agriculture">Agriculture</a><a href="#robotics">AI & robotics</a><a href="#contact">Contact</a>
          </nav>
        </div>
        <div class="footer-bottom section-shell">
          <span>© {{ new Date().getFullYear() }} Carlwell Kisingu Kituku</span>
          <span>Designed by Carlwell Kituku · Developed by <a href="https://antocapteknologies.com" target="_blank" rel="noopener noreferrer">Antocap Teknologies</a></span>
        </div>
      </footer>

      <a class="floating-whatsapp" href="https://wa.me/254722177212" target="_blank" rel="noopener noreferrer" aria-label="Chat with Carlwell on WhatsApp">
        <v-icon icon="mdi-whatsapp" />
        <span class="whatsapp-notice" aria-hidden="true">1</span>
      </a>
      <v-btn
        v-if="showBackToTop"
        class="back-to-top"
        icon="mdi-arrow-up"
        color="primary"
        variant="flat"
        aria-label="Scroll to top"
        @click="scrollToTop"
      />
    </v-main>
  </v-app>
</template>
