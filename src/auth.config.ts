import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isAdminPage = nextUrl.pathname.startsWith('/admin');

      // 1. 保护 /admin 路由
      if (isAdminPage) {
        if (isLoggedIn) {
          return true;
        }
        return false;
      }

      return true;
    },
  },
  providers: [], // 在这里留空，避免请求代理入口加载凭证登录依赖
} satisfies NextAuthConfig;
