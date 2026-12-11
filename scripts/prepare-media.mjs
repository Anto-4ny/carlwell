import { mkdir, readdir, stat, writeFile, copyFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const publicMedia = path.join(root, 'public', 'media')
const sourceFolders = [
  { key: 'soccer', folder: 'Carlwell - Soccer' },
  { key: 'farming', folder: 'Carlwell - Farming' },
  { key: 'robotics', folder: 'Carlwell - Robotics' },
]
const videoSlug = (category, name) =>
  `${category}-${path.parse(name).name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

async function outputIsCurrent(sourcePath, outputPath) {
  try {
    const [sourceInfo, outputInfo] = await Promise.all([stat(sourcePath), stat(outputPath)])
    return outputInfo.mtimeMs >= sourceInfo.mtimeMs
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

await mkdir(publicMedia, { recursive: true })

const collections = {}

for (const { key, folder } of sourceFolders) {
  const sourceDirectory = path.join(root, folder)
  let names
  try {
    names = await readdir(sourceDirectory)
  } catch (error) {
    throw new Error(`Could not read the supplied media folder "${folder}".`, { cause: error })
  }

  const files = names
    .filter((name) => /\.(jpe?g|png|webp|mp4)$/i.test(name))
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }))
  const targetDirectory = path.join(publicMedia, key)
  await mkdir(targetDirectory, { recursive: true })

  collections[key] = []
  let imageNumber = 0
  let videoNumber = 0

  for (const name of files) {
    const sourcePath = path.join(sourceDirectory, name)
    const extension = path.extname(name).toLowerCase()

    if (extension === '.mp4') {
      const outputName = `${path.parse(name).name}.mp4`
      const outputPath = path.join(targetDirectory, outputName)
      if (!(await outputIsCurrent(sourcePath, outputPath))) {
        await copyFile(sourcePath, outputPath)
      }
      videoNumber += 1
      collections[key].push({
        type: 'video',
        src: `/media/${key}/${encodeURIComponent(outputName)}`,
        title: `${key === 'farming' ? 'Agriculture' : key === 'robotics' ? 'AI and robotics' : 'Soccer'} video ${videoNumber}`,
        watchUrl: `/videos/${videoSlug(key, outputName)}/`,
        alt: '',
      })
      continue
    }

    const outputName = `${path.parse(name).name}.webp`
    const outputPath = path.join(targetDirectory, outputName)
    if (!(await outputIsCurrent(sourcePath, outputPath))) {
      await sharp(sourcePath)
        .rotate()
        .resize({ width: 2000, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, effort: 5 })
        .toFile(outputPath)
    }
    imageNumber += 1
    collections[key].push({
      type: 'image',
      src: `/media/${key}/${encodeURIComponent(outputName)}`,
      title: `${key === 'farming' ? 'Agriculture' : key === 'robotics' ? 'AI and robotics' : 'Soccer'} photo ${imageNumber}`,
      alt: `A ${key === 'farming' ? 'farming' : key === 'robotics' ? 'robotics' : 'soccer'} moment from Carlwell's portfolio`,
    })
  }
}

const portraitSource = path.join(publicMedia, 'soccer', '1R9C1446.webp')
const portraitOutput = path.join(publicMedia, 'carlwell-portrait.webp')
if (!(await outputIsCurrent(portraitSource, portraitOutput))) {
  const { width, height } = await sharp(portraitSource).metadata()
  await sharp(portraitSource)
    .rotate()
    .extract({
      left: Math.round(width * 0.33),
      top: Math.round(height * 0.025),
      width: Math.round(width * 0.4),
      height: Math.round(height * 0.8),
    })
    .resize(900, 1200, { fit: 'cover', position: 'north' })
    .webp({ quality: 84, effort: 5 })
    .toFile(portraitOutput)
}

const faviconSource = portraitOutput
const faviconOutput = path.join(publicMedia, 'favicon.webp')
if (!(await outputIsCurrent(faviconSource, faviconOutput))) {
  await sharp(faviconSource)
    .rotate()
    .resize(256, 256, { fit: 'cover', position: 'north' })
    .webp({ quality: 82 })
    .toFile(faviconOutput)
}

const socialCardOutput = path.join(publicMedia, 'carlwell-social.webp')
const socialCardBackground = Buffer.from(`
  <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f8fafc" />
        <stop offset="1" stop-color="#e8eef5" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#background)" />
    <rect x="76" y="106" width="7" height="418" rx="3" fill="#1769aa" />
    <text x="124" y="254" fill="#17283c" font-family="Arial, sans-serif" font-size="54" font-weight="700">Carlwell Kisingu Kituku</text>
    <text x="128" y="322" fill="#1769aa" font-family="Arial, sans-serif" font-size="34" font-weight="600">Curious by nature</text>
    <text x="128" y="394" fill="#536477" font-family="Arial, sans-serif" font-size="25">Soccer · Agriculture · AI · Robotics</text>
    <text x="128" y="483" fill="#536477" font-family="Arial, sans-serif" font-size="20">Learning by doing. Growing with purpose.</text>
  </svg>
`)
const socialPortrait = await sharp(portraitOutput)
  .resize(400, 530, { fit: 'cover', position: 'north' })
  .webp({ quality: 84 })
  .toBuffer()
await sharp(socialCardBackground)
  .composite([{ input: socialPortrait, left: 800, top: 50 }])
  .webp({ quality: 86, effort: 5 })
  .toFile(socialCardOutput)

const generatedModule = `export const media = ${JSON.stringify(collections, null, 2)}\n`
await writeFile(path.join(root, 'src', 'media.generated.js'), generatedModule)
console.log(`Prepared ${Object.values(collections).flat().filter((item) => item.type === 'image').length} photos and ${Object.values(collections).flat().filter((item) => item.type === 'video').length} videos.`)
