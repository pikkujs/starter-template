import { createFileRoute } from '@tanstack/react-router'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'

export const Route = createFileRoute('/app_/auth/forgot-password')({
  component: ForgotPasswordPage,
})
