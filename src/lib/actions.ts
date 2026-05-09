'use server'

import { signIn } from '@/auth'
import { AuthError } from 'next-auth'

export async function authenticate(
  prevState: string | undefined,
  formData: FormData,
) {
  try {
    await signIn('credentials', {
      ...Object.fromEntries(formData),
      redirectTo: '/',
    })
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return '邮箱或密码错误。'
        default:
          return '登录失败，请重试。'
      }
    }
    
    // 如果是重定向错误，直接抛出，这是正常的流程
    if ((error as Error).message === 'NEXT_REDIRECT') {
      throw error
    }

    // 记录其他未知错误
    console.error('Login error:', error)
    return '系统发生未知错误'
  }
}
