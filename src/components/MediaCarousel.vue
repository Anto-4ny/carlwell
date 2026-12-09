<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  label: { type: String, required: true },
  variant: { type: String, default: 'gallery' },
  interval: { type: Number, default: 6500 },
})

const activeIndex = ref(0)
const viewerOpen = ref(false)
const zoom = ref(1)
const paused = ref(false)
const holding = ref(false)
const focusWithin = ref(false)
const prefersReducedMotion = ref(false)
const isVisible = ref(false)
const carouselElement = ref(null)
const activeItem = computed(() => props.items[activeIndex.value])
const visibleDots = computed(() => {
  const count = props.items.length
  const visibleCount = Math.min(count, 7)
  const start = Math.max(0, Math.min(activeIndex.value - 3, count - visibleCount))
  return Array.from({ length: visibleCount }, (_, index) => start + index)
})

let autoplayTimer = null
let motionQuery = null
let visibilityObserver = null
let holdStartedAt = 0
let suppressImageClickUntil = 0

function stopAutoplay() {
  if (autoplayTimer !== null) {
    window.clearInterval(autoplayTimer)
    autoplayTimer = null
  }
}

function syncAutoplay() {
  stopAutoplay()
  if (
    props.interval > 0 &&
    props.items.length > 1 &&
    !paused.value &&
    !holding.value &&
    !focusWithin.value &&
    !viewerOpen.value &&
    isVisible.value &&
    !prefersReducedMotion.value
  ) {
    autoplayTimer = window.setInterval(() => step(1), props.interval)
  }
}

function step(direction) {
  if (!props.items.length) return
  activeIndex.value = (activeIndex.value + direction + props.items.length) % props.items.length
  zoom.value = 1
}

function select(index) {
  activeIndex.value = index
  zoom.value = 1
}

function openViewer() {
  zoom.value = 1
  viewerOpen.value = true
}

function handleImageClick() {
  if (Date.now() < suppressImageClickUntil) return
  openViewer()
}

function holdSlide(event) {
  if (event.target.closest('button') || (event.pointerType === 'mouse' && event.button !== 0)) return
  holdStartedAt = Date.now()
  holding.value = true
  event.currentTarget.querySelector('.hero-stage-video')?.pause()
}

function releaseSlide(event) {
  if (!holding.value) return
  holding.value = false
  if (Date.now() - holdStartedAt > 180) suppressImageClickUntil = Date.now() + 300

  const video = event.currentTarget.querySelector('.hero-stage-video')
  if (video) {
    const playRequest = video.play()
    playRequest?.catch((error) => {
      if (error.name !== 'NotAllowedError') console.error('Could not resume the hero video after holding it.', error)
    })
  }
}

function handleHoldKeyDown(event) {
  if (event.target !== event.currentTarget || (event.code !== 'Space' && event.code !== 'Enter') || event.repeat) return
  event.preventDefault()
  holdSlide({ target: event.target, pointerType: 'keyboard', button: 0, currentTarget: event.currentTarget })
}

function handleHoldKeyUp(event) {
  if (event.target !== event.currentTarget || (event.code !== 'Space' && event.code !== 'Enter')) return
  releaseSlide(event)
}

function changeZoom(amount) {
  zoom.value = Math.min(3, Math.max(1, Number((zoom.value + amount).toFixed(2))))
}

function handleFocusOut(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) {
    focusWithin.value = false
  }
}

function handleMotionChange(event) {
  prefersReducedMotion.value = event.matches
}

watch([paused, holding, focusWithin, viewerOpen, isVisible, prefersReducedMotion], syncAutoplay)
watch(() => props.items, () => {
  activeIndex.value = 0
  syncAutoplay()
})

onMounted(() => {
  if ('IntersectionObserver' in window) {
    visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible.value = entry.isIntersecting
    }, { rootMargin: '120px 0px' })
    visibilityObserver.observe(carouselElement.value)
  } else {
    isVisible.value = true
  }

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionChange)
  syncAutoplay()
})

onUnmounted(() => {
  stopAutoplay()
  visibilityObserver?.disconnect()
  motionQuery?.removeEventListener('change', handleMotionChange)
})
</script>

<template>
  <div
    v-if="activeItem"
    ref="carouselElement"
    class="photo-carousel"
    :class="`photo-carousel--${variant}`"
    role="group"
    :aria-label="`${label}, item ${activeIndex + 1} of ${items.length}`"
    :tabindex="variant === 'hero' ? 0 : undefined"
    @focusin="focusWithin = true"
    @focusout="handleFocusOut"
    @pointerdown="holdSlide"
    @pointerup="releaseSlide"
    @pointerleave="releaseSlide"
    @pointercancel="releaseSlide"
    @keydown="handleHoldKeyDown"
    @keyup="handleHoldKeyUp"
    @contextmenu.prevent
  >
    <div class="photo-stage">
      <video
        v-if="activeItem.type === 'video'"
        :key="activeItem.src"
        class="photo-stage-image hero-stage-video"
        :src="activeItem.src"
        muted
        autoplay
        loop
        playsinline
        preload="auto"
        :aria-label="activeItem.title"
        @click="handleImageClick"
      />
      <img
        v-else
        :key="activeItem.src"
        :src="activeItem.src"
        :alt="activeItem.alt"
        class="photo-stage-image"
        :loading="variant === 'hero' ? 'eager' : 'lazy'"
        :fetchpriority="variant === 'hero' ? 'high' : 'auto'"
        decoding="async"
        @click="handleImageClick"
      />
      <span class="photo-stage-count">{{ String(activeIndex + 1).padStart(2, '0') }} <i>/</i> {{ String(items.length).padStart(2, '0') }}</span>
      <v-btn
        class="photo-expand"
        icon="mdi-arrow-expand"
        variant="flat"
        aria-label="View photo larger"
        @click.stop="openViewer"
      />
      <div v-if="items.length > 1" class="photo-arrows">
        <v-btn icon="mdi-chevron-left" variant="flat" aria-label="Previous photo" @click.stop="step(-1)" />
        <v-btn icon="mdi-chevron-right" variant="flat" aria-label="Next photo" @click.stop="step(1)" />
      </div>
    </div>

    <div class="photo-caption">
      <div class="photo-caption-copy">
        <span>{{ label }}</span>
        <strong>{{ activeItem.title }}</strong>
      </div>
      <div class="photo-caption-controls">
        <div v-if="items.length > 1" class="photo-dots" aria-label="Choose a photo">
          <button
            v-for="index in visibleDots"
            :key="index"
            type="button"
            :class="{ active: index === activeIndex }"
            :aria-label="`Show photo ${index + 1}`"
            :aria-current="index === activeIndex ? 'true' : undefined"
            @click="select(index)"
          />
        </div>
        <v-btn
          v-if="variant !== 'hero' && items.length > 1"
          class="photo-play-toggle"
          :icon="paused || prefersReducedMotion ? 'mdi-play' : 'mdi-pause'"
          variant="text"
          :aria-label="paused || prefersReducedMotion ? 'Play photo carousel' : 'Pause photo carousel'"
          @click="paused = !paused"
        />
      </div>
    </div>

    <v-dialog v-model="viewerOpen" max-width="1280" width="94vw">
      <v-card class="photo-viewer">
        <div class="viewer-toolbar">
          <div class="viewer-title">
            <span>{{ label }}</span>
            <strong>{{ activeItem.title }}</strong>
          </div>
          <div class="viewer-tools">
            <template v-if="activeItem.type !== 'video'">
              <v-btn icon="mdi-minus" variant="text" aria-label="Zoom out" :disabled="zoom <= 1" @click="changeZoom(-0.25)" />
              <span class="zoom-level">{{ Math.round(zoom * 100) }}%</span>
              <v-btn icon="mdi-plus" variant="text" aria-label="Zoom in" :disabled="zoom >= 3" @click="changeZoom(0.25)" />
              <v-btn icon="mdi-refresh" variant="text" aria-label="Reset zoom" :disabled="zoom === 1" @click="zoom = 1" />
            </template>
            <v-btn icon="mdi-close" variant="text" aria-label="Close photo viewer" @click="viewerOpen = false" />
          </div>
        </div>
        <div class="viewer-canvas">
          <video
            v-if="activeItem.type === 'video'"
            :key="activeItem.src"
            :src="activeItem.src"
            controls
            autoplay
            playsinline
          />
          <img v-else :src="activeItem.src" :alt="activeItem.alt" :style="{ transform: `scale(${zoom})` }" />
        </div>
        <div class="viewer-footer">
          <v-btn icon="mdi-chevron-left" variant="text" aria-label="Previous photo" @click="step(-1)" />
          <span>{{ activeIndex + 1 }} / {{ items.length }}</span>
          <v-btn icon="mdi-chevron-right" variant="text" aria-label="Next photo" @click="step(1)" />
          <span class="viewer-help">Use + and − to zoom</span>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>
