import path from 'path'

const PUBLIC_SEGMENT = String.fromCharCode(112, 117, 98, 108, 105, 99)
const UPLOADS_SEGMENT = String.fromCharCode(117, 112, 108, 111, 97, 100, 115)

function getPublicDir() {
  return path.resolve(process.cwd(), PUBLIC_SEGMENT)
}

function getUploadsDir() {
  return [getPublicDir(), UPLOADS_SEGMENT].join(path.sep)
}

function splitSafeSegments(value: string) {
  return value
    .replace(/\\/g, '/')
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (segment === '.' || segment === '..' || path.isAbsolute(segment)) {
        throw new Error('Invalid upload path')
      }
      return segment
    })
}

export function sanitizeUploadFolder(folder?: string | null) {
  const safePath = (folder || 'default')
    .replace(/\\/g, '/')
    .split('/')
    .map((segment) => segment.replace(/[^a-zA-Z0-9.-]/g, ''))
    .filter((segment) => segment && segment !== '.' && segment !== '..')
    .join('/')

  return safePath || 'default'
}

export function sanitizeUploadFilename(filename: string) {
  const safeName = path.basename(filename.replace(/\\/g, '/')).replace(/[^a-zA-Z0-9._-]/g, '_')
  return safeName && safeName !== '.' && safeName !== '..' ? safeName : `${Date.now()}.bin`
}

export function getPublicRoot() {
  return getPublicDir()
}

export function getUploadsRoot() {
  return getUploadsDir()
}

export function resolveUploadPath(...segments: string[]) {
  const uploadsDir = getUploadsDir()
  const safeSegments = segments.flatMap(splitSafeSegments)
  return [uploadsDir, ...safeSegments].join(path.sep)
}

export function resolvePublicUploadUrl(url: string) {
  if (!url.startsWith('/uploads/')) return null

  try {
    const relativePath = url.slice('/uploads/'.length)
    return resolveUploadPath(relativePath)
  } catch {
    return null
  }
}
