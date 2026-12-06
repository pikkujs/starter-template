import { compile } from '@inlang/paraglide-js'
import { createEmailSource } from '@pikku/react-email/dev'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

const source = createEmailSource({
  root,
  entry: 'src/index.ts',
  generated: {
    watch: 'messages',
    run: () =>
      compile({
        project: join(root, 'project.inlang'),
        outdir: join(root, 'src/paraglide'),
        strategy: ['baseLocale'],
        emitTsDeclarations: true,
      }),
  },
})

/** Renders from source, as it is on disk now: `pikku dev` only, a production send uses `dist`. */
export const renderEmail = async (ref) => (await source.load()).renderEmail(ref)
