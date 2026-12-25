import { createFileRoute, redirect } from '@tanstack/react-router'
import { loadSignInOptions } from '@/lib/sign-in-options'
import { SignUpPage } from '@/pages/SignUpPage'
import { redirectIfAuthenticated } from '@/pikku/auth.gen'

export const Route = createFileRoute('/app_/auth/sign-up')({
  beforeLoad: redirectIfAuthenticated,
  loader: async () => {
    if (!(await loadSignInOptions()).signUp) throw redirect({ to: '/app/auth/login' })
  },
  component: SignUpPage,
})
