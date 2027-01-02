import type { I18nString } from '@pikku/react'
import { Link } from '@tanstack/react-router'
import type { FileRouteTypes } from '@/routeTree.gen'

export const TextLink = ({ to, children }: { to: FileRouteTypes['to']; children: I18nString }) => {
  return (
    <Link
      to={to}
      className="rounded-sm text-sm underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {children}
    </Link>
  )
}
