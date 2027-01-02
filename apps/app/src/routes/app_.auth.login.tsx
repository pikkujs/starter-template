import { createFileRoute } from '@tanstack/react-router'
import { loadSignInOptions } from '@/lib/sign-in-options'
import { LoginPage } from '@/pages/LoginPage'
import { redirectIfAuthenticated } from '@/pikku/auth.gen'

const Login = () => <LoginPage options={Route.useLoaderData()} error={Route.useSearch().error} />

export const Route = createFileRoute('/app_/auth/login')({
  validateSearch: ({ error }: Record<string, unknown>): { error?: string } =>
    typeof error === 'string' ? { error } : {},
  beforeLoad: redirectIfAuthenticated,
  loader: loadSignInOptions,
  component: Login,
})
