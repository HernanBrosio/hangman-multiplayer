import { Client, type StompSubscription } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

type MessageHandler = (data: unknown) => void

interface PendingSub {
  topic: string
  handler: MessageHandler
  resolve: (unsub: () => void) => void
}

// Singleton: una sola conexión WebSocket para toda la app
class SocketService {
  private client: Client | null = null
  private subs = new Map<string, StompSubscription>()
  // Suscripciones pedidas antes de que onConnect haya disparado
  private pendingSubs: PendingSub[] = []
  // Promesa de conexión en curso (evita llamadas duplicadas)
  private connectingPromise: Promise<void> | null = null

  connect(token: string): Promise<void> {
    // Si ya hay una conexión activa, la reutilizamos directamente
    if (this.client?.connected) {
      console.log('[WS] connect() — ya conectado, reutilizando')
      return Promise.resolve()
    }
    // Si ya hay una conexión en progreso, esperamos esa misma
    if (this.connectingPromise) {
      console.log('[WS] connect() — conexión ya en progreso, esperando...')
      return this.connectingPromise
    }

    console.log('[WS] connect() — creando nuevo Client')

    this.connectingPromise = new Promise((resolve, reject) => {
      // Deactivate any stale client before creating a new one
      this.client?.deactivate()

      this.client = new Client({
        webSocketFactory: () => new SockJS('/ws'),
        connectHeaders: { Authorization: `Bearer ${token}` },

        onConnect: (frame) => {
          console.log('[WS] ✅ onConnect — aplicando', this.pendingSubs.length, 'subs pendientes. Frame:', frame.headers)
          this.connectingPromise = null

          // Aplicar todas las suscripciones que llegaron antes de estar conectados
          for (const pending of this.pendingSubs) {
            const unsub = this._doSubscribe(pending.topic, pending.handler)
            pending.resolve(unsub)
          }
          this.pendingSubs = []

          resolve()
        },

        onStompError: (frame) => {
          console.error('[WS] ❌ onStompError:', frame.headers.message)
          this.connectingPromise = null
          reject(new Error(frame.headers.message))
        },

        onDisconnect: () => {
          console.warn('[WS] ⚠️ onDisconnect')
        },

        onWebSocketClose: (evt) => {
          console.warn('[WS] ⚠️ onWebSocketClose — code:', (evt as CloseEvent).code)
        },

        reconnectDelay: 5000,
      })

      this.client.activate()
      console.log('[WS] activate() llamado')
    })

    return this.connectingPromise
  }

  disconnect() {
    this.pendingSubs = []
    this.connectingPromise = null
    this.subs.forEach((sub) => sub.unsubscribe())
    this.subs.clear()
    this.client?.deactivate()
    this.client = null
  }

  // Suscripción real (solo llamar cuando client.connected === true)
  private _doSubscribe(topic: string, handler: MessageHandler): () => void {
    this.subs.get(topic)?.unsubscribe()

    const sub = this.client!.subscribe(topic, (msg) => {
      console.log(`[WS] 📨 mensaje en "${topic}":`, msg.body)
      try {
        handler(JSON.parse(msg.body))
      } catch (e) {
        console.error('[WS] Error parseando mensaje:', e)
      }
    })

    this.subs.set(topic, sub)
    console.log(`[WS] ✅ suscrito a "${topic}"`)

    return () => {
      console.log(`[WS] unsubscribe("${topic}")`)
      sub.unsubscribe()
      this.subs.delete(topic)
    }
  }

  // API pública: funciona tanto si ya está conectado como si aún está conectando
  subscribe(topic: string, handler: MessageHandler): () => void {
    console.log(`[WS] subscribe("${topic}") — connected=${this.client?.connected}`)

    if (this.client?.connected) {
      // Ya conectado: suscribir inmediatamente
      return this._doSubscribe(topic, handler)
    }

    // Todavía conectando (o sin iniciar): encolar y resolver cuando llegue onConnect
    console.log(`[WS] ⏳ encolando suscripción a "${topic}" hasta onConnect`)
    let resolveFn!: (unsub: () => void) => void
    const promise = new Promise<() => void>((res) => { resolveFn = res })

    this.pendingSubs.push({ topic, handler, resolve: resolveFn })

    // Devolvemos una función que, cuando se llama, cancela la suscripción
    // (ya sea pendiente o activa)
    let resolvedUnsub: (() => void) | null = null
    let cancelled = false

    promise.then((unsub) => {
      resolvedUnsub = unsub
      if (cancelled) unsub() // si ya cancelaron antes de conectar
    })

    return () => {
      cancelled = true
      if (resolvedUnsub) {
        resolvedUnsub()
      } else {
        // Todavía pendiente: la sacamos de la cola
        this.pendingSubs = this.pendingSubs.filter((p) => p.resolve !== resolveFn)
        console.log(`[WS] cancelada suscripción pendiente a "${topic}"`)
      }
    }
  }

  // Enviar un mensaje al backend
  send(destination: string, body: unknown) {
    console.log(`[WS] send("${destination}") — connected=${this.client?.connected} | body:`, body)
    if (!this.client?.connected) {
      console.warn('[WS] ❌ No conectado, mensaje no enviado:', destination)
      return
    }
    this.client.publish({ destination, body: JSON.stringify(body) })
    console.log(`[WS] ✅ publish enviado a "${destination}"`)
  }

  get isConnected() {
    return this.client?.connected ?? false
  }
}

export const socketService = new SocketService()
