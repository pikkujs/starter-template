import type { I18nString } from '@pikku/react'

/** What came of submitting a form: an error is announced at once, a success when the reader is free. */
export const FormMessage = ({
  error,
  success,
}: {
  error?: I18nString | null
  success?: I18nString | null
}) => {
  if (error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    )
  }
  return success ? (
    <p role="status" className="text-sm">
      {success}
    </p>
  ) : null
}
