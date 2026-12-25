import { createFileRoute } from '@tanstack/react-router'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'

export const Route = createFileRoute('/app_/auth/reset-password')({
  validateSearch: ({
    token,
    error,
  }: Record<string, unknown>): { token?: string; error?: string } => ({
    ...(typeof token === 'string' ? { token } : {}),
    ...(typeof error === 'string' ? { error } : {}),
  }),
  component: () => <ResetPasswordPage {...Route.useSearch()} />,
})
