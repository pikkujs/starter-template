import { createFileRoute, redirect } from '@tanstack/react-router'
import { fetchSignInOptions } from '@/lib/sign-in-options'
import { SetupPage } from '@/pages/SetupPage'

const Setup = () => <SetupPage options={Route.useLoaderData()} />

export const Route = createFileRoute('/app_/auth/setup')({
  loader: async () => {
    const options = await fetchSignInOptions()
    if (options.firstAccount === 'closed') throw redirect({ to: '/app/auth/login' })
    return options
  },
  component: Setup,
})
