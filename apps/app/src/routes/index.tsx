import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '@/pages/HomePage'

/** `/` is public. `/app` is the signed-in application, and `/api` is the API. */
export const Route = createFileRoute('/')({
  component: () => <HomePage />,
})
