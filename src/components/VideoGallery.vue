<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  label: { type: String, required: true },
  initialVisible: { type: Number, default: 3 },
})

const expandedVideo = ref(null)
const showAll = ref(false)
const viewport = ref({ width: 0, height: 0 })
const visibleLimit = computed(() => viewport.value.width <= 680 ? 4 : props.initialVisible)
const videoDimensions = ref(null)
const playingVideoSource = ref(null)
const inlineVideoElement = ref(null)
const dialogOpen = computed({
  get: () => Boolean(expandedVideo.value),
  set: (open) => {
    if (!open) closeVideo()
  },
})
const visibleItems = computed(() => showAll.value ? props.items : props.items.slice(0, visibleLimit.value))
const hasHiddenVideos = computed(() => props.items.length > visibleLimit.value)
const videoViewerStageStyle = computed(() => {
  const dimensions = videoDimensions.value
  const { width: viewportWidth, height: viewportHeight } = viewport.value
  if (!dimensions || !viewportWidth || !viewportHeight) return null

  const maxWidth = Math.min(viewportWidth * 0.94, 1180) - 32
  const maxHeight = Math.min(viewportHeight * 0.7, 760, viewportHeight - 150)
  const scale = Math.min(maxWidth / dimensions.width, maxHeight / dimensions.height)
  if (!Number.isFinite(scale) || scale <= 0) return null

  return {
    width: `${Math.round(dimensions.width * scale)}px`,
    height: `${Math.round(dimensions.height * scale)}px`,
    marginInline: 'auto',
  }
})

function openVideo(item, event) {
  const inlineVideo = event.currentTarget.closest('.video-card')?.querySelector('video')
  inlineVideo?.pause()
  inlineVideoElement.value = null
  playingVideoSource.value = null
  videoDimensions.value = null
  expandedVideo.value = item
}

function closeVideo() {
  expandedVideo.value = null
  videoDimensions.value = null
}

function updateVideoDimensions(event) {
  const { videoWidth, videoHeight } = event.currentTarget
  if (videoWidth > 0 && videoHeight > 0) {
    videoDimensions.value = { width: videoWidth, height: videoHeight }
  }
}

function updateViewport() {
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
}

function playInline(item, event) {
  const video = event.currentTarget.closest('.video-stage')?.querySelector('video')
  if (!video) {
    console.error(`Could not find the inline player for "${item.title}".`)
    return
  }

  if (inlineVideoElement.value && inlineVideoElement.value !== video) inlineVideoElement.value.pause()
  inlineVideoElement.value = video
  playingVideoSource.value = item.src
  video.play().catch((error) => {
    if (inlineVideoElement.value === video) {
      inlineVideoElement.value = null
      playingVideoSource.value = null
    }
    console.error(`Could not start "${item.title}" inline.`, error)
  })
}

function handleInlinePlay(event, item) {
  const video = event.currentTarget
  if (inlineVideoElement.value && inlineVideoElement.value !== video) inlineVideoElement.value.pause()
  inlineVideoElement.value = video
  playingVideoSource.value = item.src
}

function handleInlinePause(event, item) {
  const video = event.currentTarget
  if (inlineVideoElement.value === video) inlineVideoElement.value = null
  if (playingVideoSource.value === item.src) playingVideoSource.value = null
}

onMounted(() => {
  updateViewport()
  window.addEventListener('resize', updateViewport, { passive: true })
})

onUnmounted(() => {
  inlineVideoElement.value?.pause()
  window.removeEventListener('resize', updateViewport)
})
</script>

<template>
  <div v-if="items.length" class="video-gallery">
    <div class="video-grid" :class="{ 'video-grid--single': items.length === 1 }" :aria-label="label">
      <article v-for="(item, index) in visibleItems" :key="item.src" class="video-card">
        <div class="video-stage">
        <video
          :src="item.src"
          :aria-label="item.title"
          :controls="playingVideoSource === item.src"
          preload="metadata"
          playsinline
          @play="handleInlinePlay($event, item)"
          @pause="handleInlinePause($event, item)"
          @ended="handleInlinePause($event, item)"
        >
          Your browser does not support video playback.
        </video>
        <v-btn
          v-if="playingVideoSource !== item.src"
          class="video-play"
          icon="mdi-play"
          variant="flat"
          :aria-label="`Play ${item.title}`"
          @click.stop="playInline(item, $event)"
        />
        <v-btn
          class="video-expand"
          icon="mdi-arrow-expand"
          variant="flat"
          :aria-label="`Expand ${item.title}`"
          @click.stop="openVideo(item, $event)"
        />
        </div>
        <div class="video-caption">
          <span>{{ String(index + 1).padStart(2, '0') }}</span>
          <strong><a :href="item.watchUrl">{{ item.title }}</a></strong>
        </div>
      </article>
    </div>
    <v-btn
      v-if="hasHiddenVideos || showAll"
      class="video-more"
      color="primary"
      variant="outlined"
      rounded="pill"
      @click="showAll = !showAll"
    >
      {{ showAll ? 'Show fewer videos' : `View all ${items.length} videos` }}
    </v-btn>

    <v-dialog v-model="dialogOpen" max-width="1180" width="94vw">
      <v-card v-if="expandedVideo" class="video-viewer">
        <div class="video-viewer-toolbar">
          <div>
            <span>{{ label }}</span>
            <strong>{{ expandedVideo.title }}</strong>
          </div>
          <v-btn icon="mdi-close" variant="text" aria-label="Close video viewer" @click="closeVideo" />
        </div>
        <div class="video-viewer-stage" :style="videoViewerStageStyle">
          <video :key="expandedVideo.src" :src="expandedVideo.src" controls autoplay playsinline @loadedmetadata="updateVideoDimensions">
            Your browser does not support video playback.
          </video>
        </div>
        <p class="video-viewer-help">Use the video controls to play, pause, adjust playback, or enter full screen.</p>
      </v-card>
    </v-dialog>
  </div>
</template>
