import type { DocumentComponent, ViewComponent } from './types.ts'

export interface ViewModule {
  default: ViewComponent
  route?: string
}

export const viewModules = import.meta.glob<ViewModule>(
  '../app/views/**/index.tsx',
  { eager: true }
)

export const Document = viewModules['../app/views/@Root/index.tsx']
  .default as unknown as DocumentComponent
