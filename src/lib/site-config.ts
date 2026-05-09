import { prisma } from '@/lib/prisma'

export const CONFIG_KEYS = {
  COMMENT_AUTH_REQUIRED: 'COMMENT_AUTH_REQUIRED',
}

export async function getSiteConfig(key: string, defaultValue: string = ''): Promise<string> {
  const config = await prisma.siteConfig.findUnique({
    where: { key },
  })
  return config?.value ?? defaultValue
}

export async function setSiteConfig(key: string, value: string): Promise<void> {
  await prisma.siteConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  })
}

export async function isCommentAuthRequired(): Promise<boolean> {
  // Default to 'true' (secure) if not set
  const value = await getSiteConfig(CONFIG_KEYS.COMMENT_AUTH_REQUIRED, 'true')
  return value === 'true'
}
