# Carlwell portfolio

A responsive Vue 3 and Vuetify portfolio for Carlwell, built with the supplied photos and videos.

## Run locally

```sh
npm install
npm run dev
```

The development and production hooks create optimized WebP versions of the supplied photos, a profile portrait and favicon, and copies of the videos in `public/media/`. Video previews use the clips themselves, so the cover frame always comes from the matching video. The robotics reel in this repository is an optimized 1080 × 1920 H.264/AAC copy sized for GitHub's file limit. Its original higher-bitrate recording can be kept locally as `CAL  REEL.mp4.original`; that backup suffix is excluded from Git and media preparation.

## Contact form

Create a Formspree form, copy `.env.example` to `.env`, and set `VITE_FORMSPREE_ENDPOINT` to its endpoint. Without this setting, the form displays a clear message directing visitors to Carlwell's email or WhatsApp.

## Build

```sh
npm run build
npm run preview
```

The site uses `https://carlwellkituku.co.ke/` as its canonical URL. Update this in `index.html` and `public/sitemap.xml` if the production domain changes.
