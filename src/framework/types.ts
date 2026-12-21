import type { IntlShape } from '@formatjs/intl'
import type { ServerWebSocket } from 'bun'

export interface StaticAsset {
  href: string
  as: 'image' | 'font'
}

export interface ViewMetadata {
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
  frameworkScript?: string
  (props: DocumentProps): unknown
}

export interface RouteDefinition {
  handler: () => Response | Promise<Response>
  View?: ViewComponent
  apiScope?: string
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

export interface HttpServerOptions {
  staticDir?: string
  port?: number
  host?: string
}

export interface OpenDatabaseOptions {
  app?: string
  file?: string
}
