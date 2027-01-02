import type { ComponentProps, ReactNode } from 'react'
import type { I18nString } from '@pikku/react'
import { Input } from '@project/blocks/ui/input'
import { Label } from '@project/blocks/ui/label'

type FormFieldProps = Omit<ComponentProps<typeof Input>, 'id' | 'name'> & {
  name: string
  label: I18nString
  hint?: I18nString
  /** Sits at the end of the label's line, such as "Forgot your password?". */
  aside?: ReactNode
}

export const FormField = ({ name, label, hint, aside, ...input }: FormFieldProps) => {
  const hintId = hint ? `${name}-hint` : undefined
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <Label htmlFor={name}>{label}</Label>
        {aside}
      </div>
      <Input id={name} name={name} aria-describedby={hintId} {...input} />
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
