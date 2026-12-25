// Writes theme.css from the active theme, after its JSON was edited by hand. `pikku ui theme apply` does both at once,
// but replaces the theme.
import { ThemeWorkspace } from '@pikku/code-edit/theme'

await new ThemeWorkspace(`${import.meta.dir}/../..`).update({})
