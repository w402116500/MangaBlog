import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { ProfileClient } from './profile-client'

export default async function ProfilePage() {
  const session = await auth()
  
  if (!session?.user?.email) {
    redirect('/login')
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      nickname: true,
      email: true,
      role: true,
      vipExpiresAt: true
    }
  })

  if (!user) {
    redirect('/login')
  }

  // Serialize date
  const serializedUser = {
    ...user,
    vipExpiresAt: user.vipExpiresAt?.toISOString() || null
  }

  return <ProfileClient user={serializedUser} />
}
