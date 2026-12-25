import type { FormEvent } from 'react'

/** Hands a submitted form's text fields to `submit`, without the page reloading. */
export const onFormSubmit =
  <Name extends string>(submit: (values: Record<Name, string>, form: HTMLFormElement) => void) =>
  (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(
      [...new FormData(form)].filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    )
    submit(values as Record<Name, string>, form)
  }
