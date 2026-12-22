const RENDER_STATUS_URL = '/__webild/render-status'

export interface RenderStatusPayload {
  ok: boolean
  reason?: string
  error?: string
  stack?: string
  componentStack?: string
  filename?: string
  lineno?: number
  colno?: number
  rootChildren?: number
  bodyTextLen?: number
}

export function reportRenderStatus(payload: RenderStatusPayload) {
  if (typeof window === 'undefined') return
  if (window.parent === window) return
  try {
    window.parent.postMessage(
      { type: 'webild-render-status', data: { ok: payload.ok, reason: payload.reason ?? null } },
      '*',
    )
  } catch {
    // ignore
  }
  try {
    fetch(RENDER_STATUS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, t: Date.now() }),
      keepalive: true,
    }).catch(() => {})
  } catch {
    // ignore
  }
}
