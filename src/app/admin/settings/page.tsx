import { getSiteConfig, CONFIG_KEYS } from '@/lib/site-config'
import { SettingsForm } from './settings-form'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const commentAuthRequired = await getSiteConfig(CONFIG_KEYS.COMMENT_AUTH_REQUIRED, 'true')

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">系统设置</h1>
        <p className="text-muted-foreground">管理站点全局配置。</p>
      </div>
      <SettingsForm initialCommentAuthRequired={commentAuthRequired === 'true'} />
    </div>
  )
}
