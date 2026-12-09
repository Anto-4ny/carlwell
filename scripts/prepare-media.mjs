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

const generatedModule = `export const media = ${JSON.stringify(collections, null, 2)}\n`
await writeFile(path.join(root, 'src', 'media.generated.js'), generatedModule)
console.log(`Prepared ${Object.values(collections).flat().filter((item) => item.type === 'image').length} photos and ${Object.values(collections).flat().filter((item) => item.type === 'video').length} videos.`)
