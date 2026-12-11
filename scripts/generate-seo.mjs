import { access, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const publicDirectory = path.join(root, 'public')
const siteUrl = 'https://www.carlwellkituku.com'
const categoryDetails = {
  soccer: {
    label: 'Soccer',
    section: 'soccer',
    description: 'Soccer video from Carlwell Kisingu Kituku’s portfolio, showcasing his interest in teamwork, training, and the game.',
  },
  farming: {
    label: 'Agriculture',
    section: 'agriculture',
    description: 'Agriculture video from Carlwell Kisingu Kituku’s portfolio, reflecting his interest in crops, animal care, and learning by doing.',
  },
  robotics: {
    label: 'AI and robotics',
    section: 'robotics',
    description: 'AI and robotics video from Carlwell Kisingu Kituku’s portfolio, sharing his curiosity about technology and new ideas.',
  },
}
const escapeXml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const safeJson = (value) => JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')

const { media } = await import(pathToFileURL(path.join(root, 'src', 'media.generated.js')).href)
const photos = []
const videos = []

for (const [category, items] of Object.entries(media)) {
  for (const item of items) {
    if (item.type === 'image') {
      photos.push({
        ...item,
        category,
        title: `${categoryDetails[category].label} photo ${photos.filter((photo) => photo.category === category).length + 1}`,
      })
      continue
    }

    const slug = item.watchUrl.replace(/^\/videos\/|\/$/g, '')
    const poster = `/video-thumbnails/${slug}.webp`
    try {
      await access(path.join(publicDirectory, poster))
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error(`Missing video thumbnail "${poster}". Add a representative frame for each new video.`, { cause: error })
      }
      throw error
    }

    videos.push({
      ...item,
      category,
      title: `${categoryDetails[category].label} video ${String(videos.filter((video) => video.category === category).length + 1).padStart(2, '0')}`,
      description: categoryDetails[category].description,
      slug,
      poster,
      pageUrl: item.watchUrl,
    })
  }
}

for (const video of videos) {
  const pageUrl = `${siteUrl}${video.pageUrl}`
  const videoUrl = `${siteUrl}${video.src}`
  const posterUrl = `${siteUrl}${video.poster}`
  const title = `${video.title} | Carlwell Kisingu Kituku`
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description: video.description,
        isPartOf: { '@id': `${siteUrl}/#website` },
        mainEntity: { '@id': `${pageUrl}#video` },
        inLanguage: 'en-KE',
      },
      {
        '@type': 'VideoObject',
        '@id': `${pageUrl}#video`,
        name: video.title,
        description: video.description,
        thumbnailUrl: posterUrl,
        contentUrl: videoUrl,
        embedUrl: pageUrl,
        creator: { '@type': 'Person', name: 'Carlwell Kisingu Kituku', url: `${siteUrl}/` },
        publisher: { '@type': 'Organization', name: 'Antocap Teknologies', url: 'https://antocapteknologies.com' },
        inLanguage: 'en-KE',
      },
    ],
  }
  const page = `<!doctype html>
<html lang="en-KE">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${escapeHtml(video.description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1" />
    <link rel="canonical" href="${escapeHtml(pageUrl)}" />
    <meta property="og:type" content="video.other" />
    <meta property="og:site_name" content="Carlwell Kisingu Kituku" />
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(video.description)}" />
    <meta property="og:image" content="${escapeHtml(posterUrl)}" />
    <meta property="og:image:alt" content="${escapeHtml(`${video.title} preview`)}" />
    <meta property="og:video" content="${escapeHtml(videoUrl)}" />
    <meta property="og:video:secure_url" content="${escapeHtml(videoUrl)}" />
    <meta property="og:video:type" content="video/mp4" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(video.description)}" />
    <meta name="twitter:image" content="${escapeHtml(posterUrl)}" />
    <title>${escapeHtml(title)}</title>
    <script type="application/ld+json">${safeJson(schema)}</script>
    <style>
      :root { color-scheme: light; font-family: system-ui, sans-serif; color: #17283c; background: #f8fafc; }
      body { box-sizing: border-box; max-width: 1000px; margin: 0 auto; padding: 32px 20px; }
      a { color: #1769aa; }
      main { margin: 8vh auto; }
      h1 { font-size: clamp(2rem, 5vw, 3.5rem); line-height: 1.1; }
      p { max-width: 70ch; line-height: 1.7; }
      video { display: block; width: 100%; max-height: 75vh; margin: 28px 0; background: #111; }
    </style>
  </head>
  <body>
    <main>
      <p><a href="/#${escapeHtml(categoryDetails[video.category].section)}">Back to Carlwell’s ${escapeHtml(categoryDetails[video.category].label.toLowerCase())} gallery</a></p>
      <h1>${escapeHtml(video.title)}</h1>
      <p>${escapeHtml(video.description)}</p>
      <video controls playsinline preload="metadata" poster="${escapeHtml(video.poster)}" aria-label="${escapeHtml(video.title)}">
        <source src="${escapeHtml(video.src)}" type="video/mp4" />
        Your browser does not support HTML video.
      </video>
      <p><a href="/">Visit Carlwell Kisingu Kituku’s portfolio</a></p>
    </main>
  </body>
</html>
`
  const pageDirectory = path.join(publicDirectory, 'videos', video.slug)
  await mkdir(pageDirectory, { recursive: true })
  await writeFile(path.join(pageDirectory, 'index.html'), page)
}

const videosIndexUrl = `${siteUrl}/videos/`
const videosIndexSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  '@id': `${videosIndexUrl}#collection`,
  url: videosIndexUrl,
  name: 'Videos | Carlwell Kisingu Kituku',
  description: 'Browse Carlwell Kisingu Kituku’s soccer, agriculture, and AI and robotics videos.',
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: videos.length,
    itemListElement: videos.map((video, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteUrl}${video.pageUrl}`,
      name: video.title,
    })),
  },
}
const videoCards = videos.map((video) => `      <li>
        <a href="${escapeHtml(video.pageUrl)}">
          <img src="${escapeHtml(video.poster)}" alt="${escapeHtml(`${video.title} thumbnail`)}" width="360" height="360" loading="lazy" />
          <strong>${escapeHtml(video.title)}</strong>
          <span>${escapeHtml(categoryDetails[video.category].label)}</span>
        </a>
      </li>`).join('\n')
const videosIndex = `<!doctype html>
<html lang="en-KE">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="Browse Carlwell Kisingu Kituku’s videos about soccer, agriculture, AI, and robotics." />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${videosIndexUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Carlwell Kisingu Kituku" />
    <meta property="og:url" content="${videosIndexUrl}" />
    <meta property="og:title" content="Videos | Carlwell Kisingu Kituku" />
    <meta property="og:description" content="Browse Carlwell’s soccer, agriculture, AI, and robotics videos." />
    <meta property="og:image" content="${siteUrl}${videos[0]?.poster ?? '/media/carlwell-social.webp'}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Videos | Carlwell Kisingu Kituku" />
    <meta name="twitter:description" content="Browse Carlwell’s soccer, agriculture, AI, and robotics videos." />
    <meta name="twitter:image" content="${siteUrl}${videos[0]?.poster ?? '/media/carlwell-social.webp'}" />
    <title>Videos | Carlwell Kisingu Kituku</title>
    <script type="application/ld+json">${safeJson(videosIndexSchema)}</script>
    <style>
      :root { color-scheme: light; font-family: system-ui, sans-serif; color: #17283c; background: #f8fafc; }
      body { box-sizing: border-box; max-width: 1100px; margin: 0 auto; padding: 32px 20px; }
      a { color: #1769aa; }
      h1 { font-size: clamp(2rem, 5vw, 3.5rem); }
      ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px; padding: 0; list-style: none; }
      li a { display: grid; gap: 8px; text-decoration: none; }
      img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; background: #17283c; }
    </style>
  </head>
  <body>
    <main>
      <p><a href="/">Carlwell Kisingu Kituku’s portfolio</a></p>
      <h1>Videos</h1>
      <p>Soccer, agriculture, AI, and robotics videos from Carlwell’s portfolio.</p>
      <ul>
${videoCards}
      </ul>
    </main>
  </body>
</html>
`
const videosIndexDirectory = path.join(publicDirectory, 'videos')
await mkdir(videosIndexDirectory, { recursive: true })
await writeFile(path.join(videosIndexDirectory, 'index.html'), videosIndex)

const photoEntries = photos.map((photo) => `      <image:image>
        <image:loc>${escapeXml(`${siteUrl}${photo.src}`)}</image:loc>
        <image:title>${escapeXml(photo.title)}</image:title>
        <image:caption>${escapeXml(photo.alt)}</image:caption>
      </image:image>`).join('\n')
const videoEntries = videos.map((video) => `      <url>
        <loc>${escapeXml(`${siteUrl}${video.pageUrl}`)}</loc>
        <image:image>
          <image:loc>${escapeXml(`${siteUrl}${video.poster}`)}</image:loc>
          <image:title>${escapeXml(`${video.title} thumbnail`)}</image:title>
        </image:image>
        <video:video>
          <video:thumbnail_loc>${escapeXml(`${siteUrl}${video.poster}`)}</video:thumbnail_loc>
          <video:title>${escapeXml(video.title)}</video:title>
          <video:description>${escapeXml(video.description)}</video:description>
          <video:content_loc>${escapeXml(`${siteUrl}${video.src}`)}</video:content_loc>
          <video:player_loc>${escapeXml(`${siteUrl}${video.pageUrl}`)}</video:player_loc>
        </video:video>
      </url>`).join('\n')
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
  xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
  <url>
    <loc>${siteUrl}/</loc>
${photoEntries}
  </url>
  <url>
    <loc>${videosIndexUrl}</loc>
  </url>
${videoEntries}
</urlset>
`
await writeFile(path.join(publicDirectory, 'sitemap.xml'), sitemap)
console.log(`Generated sitemap with ${photos.length} images and ${videos.length} video pages.`)
