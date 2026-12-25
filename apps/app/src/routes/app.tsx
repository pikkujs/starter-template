import { Outlet, createFileRoute } from '@tanstack/react-router'
import { requireAuthentication } from '@/pikku/auth.gen'

/** Everything under `/app` needs a session. The app's own navigation, if it has any, goes around the outlet. */
export const Route = createFileRoute('/app')({
  beforeLoad: requireAuthentication,
  component: () => <Outlet />,
})
