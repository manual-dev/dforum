import type { IntlShape } from '@formatjs/intl'
import type { ServerWebSocket } from 'bun'

export interface StaticAsset {
  href: string
  as: 'image' | 'font'
}

export interface ViewMetadata {
  apiScope?: string
  stylesheet?: string
  browserScript?: string
  assets?: StaticAsset[]
}

export interface ViewComponent<
  P = Record<string, unknown>
> extends ViewMetadata {
  (props?: P): unknown
}

export interface DocumentProps {
  children: unknown
  browserScripts: string[]
  rootStylesheet?: string
  pageStylesheets: string[]
  locale: string
  locales: string[]
  liveTopics: Set<string>
}

export interface DocumentComponent extends ViewMetadata {
  (props: DocumentProps): unknown
}

export interface ViewManifest {
  rootStylesheet?: string
  baseScripts: string[]
  baseStylesheets: string[]
  viewAssets: Map<string, StaticAsset>
  fullAssets: Map<string, StaticAsset>
  fullPreloads: string[]
}

export interface RouteDefinition {
  handler: () => Response | Promise<Response>
  View?: ViewComponent
  Document?: DocumentComponent
  apiScope?: string
  manifest?: ViewManifest
}

export interface CompiledRoute {
  pattern: URLPattern
  definition: RouteDefinition
}

export interface MatchedRoute extends RouteDefinition {
  params: Record<string, string | undefined>
}

export interface LanguageContext {
  locale: string
  intl: IntlShape<string>
}

export interface RequestContext
  extends MatchedRoute, LanguageContext {
  request: Request
  response?: RequestContext
  statusCode: number
  headers: Headers
  subscriptions?: Set<string>
  apiScope?: string
  browserScripts?: Set<string>
  pageStylesheets?: Set<string>
  preloadAssets?: Map<string, StaticAsset>
}

export interface BuildManifest {
  clientScript: string
  staticDir: string
  views: Record<string, ViewMetadata>
}

export interface ClientBuildResult {
  staticDir: string
  clientScript: string
  views: Record<string, ViewMetadata>
  manifestPath: string
}

export interface StaticFileEntry {
  content: Uint8Array
  etag: string
  zstdContent: Uint8Array | null
  zstdEtag: string | null
  mimeType: string
  mapHeader: string | null
}

export interface StaticHandler {
  (request: Request, targetPath: string): Response | null
  clear(): void
}

export interface LiveConnection {
  update(message: string): void
  close(): void
}

export interface WebSocketData {
  connection?: LiveConnection
}

export type LiveSocket = ServerWebSocket<WebSocketData>

export interface ActionContext {
  data: Record<string, FormDataEntryValue | FormDataEntryValue[]>
}

export type ActionFunction = (
  context: ActionContext
) => unknown | Promise<unknown>

export interface AppBundle {
  appRoutes: Record<string, ViewComponent>
  Document?: DocumentComponent
  NotFound?: ViewComponent
}

export interface CreateRoutesOptions {
  appRoutes?: Record<string, ViewComponent>
  Document?: DocumentComponent
  NotFound?: ViewComponent
  viewHandler: () => Response
  clientScript?: string
  viewManifests?: Record<string, ViewMetadata>
}

export interface HttpServerOptions {
  staticDir?: string
  clientScript?: string
  viewManifests?: Record<string, ViewMetadata>
  appRoutes?: Record<string, ViewComponent>
  Document?: DocumentComponent
  NotFound?: ViewComponent
  port?: number
  host?: string
}

export interface OpenDatabaseOptions {
  app?: string
  file?: string
}
