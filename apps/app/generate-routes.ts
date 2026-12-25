// Writes src/routeTree.gen.ts, which is not committed, so `tsc` passes on a fresh clone. Vite writes it on every dev
// and build run too.
import { Generator, getConfig } from '@tanstack/router-generator'

const root = import.meta.dir
await new Generator({ config: getConfig({}, root), root }).run()
