/**
 * 独立 fork 默认模型的设置路由。
 *
 * `GET /plugin-fork-default-model/state` 读取当前设置；
 * `POST /plugin-fork-default-model/model` 保存 `{ model: null | { provider, model } }`。
 * 只在插件自己的页面同源调用；写入前要求请求来自本机回环地址与同源 Host。
 *
 * @module dsh-session-map/fork-default-model/route
 */
import type { Context } from '@deepseek-ai/cordis'
import { errorMessage } from '../git-workspace/git'
import {
  isTrustedRequest,
  readJsonBody,
  sendJson,
  type RouteRequest,
  type RouteResponse,
  type RoutePeer,
  type WebServerService,
} from '../git-workspace/host-http'
import { parseForkModel } from './model'
import type { ForkModelStore } from './settings'

/** 路由族前缀。 */
export const FORK_DEFAULT_MODEL_ROUTE = '/plugin-fork-default-model'

interface ServiceLocator {
  get(name: string): unknown
}

function failure(response: RouteResponse, status: number, code: string, message: string): void {
  sendJson(response, status, { ok: false, error: { code, message } })
}

/**
 * 注册设置路由。
 * @param ctx - 带有 `webServer` 的 Host 上下文。
 * @param store - 与运行时共用的模型设置镜像。
 */
export function installForkDefaultModelHost(ctx: Context, store: ForkModelStore): void {
  const webServer = (ctx as unknown as ServiceLocator).get('webServer') as WebServerService | undefined
  if (webServer === undefined) return

  const handler = async (request: RouteRequest, response: RouteResponse, peer?: RoutePeer): Promise<void> => {
    if (!isTrustedRequest(request, peer)) {
      failure(response, 403, 'forbidden', '仅允许本机同源请求修改 fork 默认模型')
      return
    }
    try {
      const url = new URL(request.url ?? '/', 'http://localhost')
      const method = (request.method ?? 'GET').toUpperCase()

      if (url.pathname === `${FORK_DEFAULT_MODEL_ROUTE}/state`) {
        if (method !== 'GET') {
          failure(response, 405, 'method-not-allowed', 'use GET')
          return
        }
        await store.reload()
        sendJson(response, 200, { ok: true, model: store.current() })
        return
      }

      if (url.pathname === `${FORK_DEFAULT_MODEL_ROUTE}/model`) {
        if (method !== 'POST') {
          failure(response, 405, 'method-not-allowed', 'use POST')
          return
        }
        const body = await readJsonBody(request)
        if (!body.ok) {
          failure(response, body.status, 'bad-request', body.message)
          return
        }
        const payload = body.value
        if (typeof payload !== 'object' || payload === null || Array.isArray(payload)
          || !Object.hasOwn(payload, 'model')) {
          failure(response, 400, 'bad-request', 'body must be { "model": null | { "provider": ..., "model": ... } }')
          return
        }
        let model
        try {
          model = parseForkModel((payload as { model?: unknown }).model, 'model')
        } catch (error: unknown) {
          failure(response, 400, 'bad-request', errorMessage(error))
          return
        }
        await store.save(model)
        sendJson(response, 200, { ok: true, model: store.current() })
        return
      }

      failure(response, 404, 'not-found', `unknown endpoint: ${method} ${url.pathname}`)
    } catch (error: unknown) {
      failure(response, 500, 'internal', errorMessage(error))
    }
  }

  ctx.effect(
    () => webServer.register({ kind: 'prefix', path: FORK_DEFAULT_MODEL_ROUTE, handler }),
    'fork-default-model: settings route',
  )
}
