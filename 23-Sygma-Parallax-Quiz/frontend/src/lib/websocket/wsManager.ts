import type { ClientWsMessage, ServerWsEvent } from '../../types/protocol';
import { WS_ENDPOINT } from '../api/config';

export type WsConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface WsManagerOptions {
  roomCode: string;
  participantToken?: string;
  hostToken?: string;
  onEvent: (event: ServerWsEvent) => void;
  onStatusChange: (status: WsConnectionStatus) => void;
}

const BACKOFF_STEPS_MS = [600, 1200, 2400, 4000, 5000];
const HEARTBEAT_INTERVAL_MS = 20_000;

export class ParticipantWsManager {
  private readonly roomCode: string;
  private readonly participantToken?: string;
  private readonly hostToken?: string;
  private readonly onEvent: (event: ServerWsEvent) => void;
  private readonly onStatusChange: (status: WsConnectionStatus) => void;

  private socket: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectAttempt = 0;
  private disposed = false;
  private replacedByNewConnection = false;

  constructor(options: WsManagerOptions) {
    this.roomCode = options.roomCode;
    this.participantToken = options.participantToken;
    this.hostToken = options.hostToken;
    this.onEvent = options.onEvent;
    this.onStatusChange = options.onStatusChange;
  }

  public connect(): void {
    if (this.disposed) return;
    this.clearReconnectTimer();
    this.replacedByNewConnection = false;

    const status: WsConnectionStatus = this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting';
    this.onStatusChange(status);

    let ws: WebSocket;
    try {
      ws = new WebSocket(WS_ENDPOINT);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.socket = ws;

    ws.addEventListener('open', () => {
      if (this.disposed || this.socket !== ws) {
        ws.close();
        return;
      }
      this.reconnectAttempt = 0;
      if (this.hostToken) {
        this.send({
          type: 'session:join',
          payload: {
            roomCode: this.roomCode,
            hostToken: this.hostToken,
          },
        });
      } else if (this.participantToken) {
        this.send({
          type: 'session:join',
          payload: {
            roomCode: this.roomCode,
            participantToken: this.participantToken,
          },
        });
      } else {
        // Read-only viewer connection (Projector Mode) — no token required or sent.
        this.send({
          type: 'session:join',
          payload: {
            roomCode: this.roomCode,
          },
        });
      }
      this.startHeartbeat();
      this.onStatusChange('connected');
    });

    ws.addEventListener('message', (event) => {
      if (this.disposed || this.socket !== ws) return;
      try {
        const parsed = JSON.parse(String(event.data)) as ServerWsEvent;
        if (parsed && typeof parsed.type === 'string') {
          this.onEvent(parsed);
        }
      } catch {
        // Ignore malformed payloads
      }
    });

    ws.addEventListener('close', (event) => {
      if (this.socket === ws) {
        this.socket = null;
      }
      this.stopHeartbeat();
      if (this.disposed) return;

      // Backend closes older tab socket with 4000 when a newer connection replaces it.
      if (event.code === 4000) {
        this.replacedByNewConnection = true;
        this.onStatusChange('disconnected');
        return;
      }

      this.scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      // The close event will follow and handle reconnection cleanly.
    });

    window.addEventListener('online', this.handleOnline);
  }

  public send(message: ClientWsMessage): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.socket.send(JSON.stringify(message));
    return true;
  }

  public retryNow(): void {
    if (this.disposed || this.replacedByNewConnection) return;
    if (this.socket && this.socket.readyState === WebSocket.OPEN) return;
    this.reconnectAttempt = 1;
    this.connect();
  }

  public destroy(): void {
    this.disposed = true;
    this.clearReconnectTimer();
    this.stopHeartbeat();
    window.removeEventListener('online', this.handleOnline);
    if (this.socket) {
      const ws = this.socket;
      this.socket = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close(1000, 'Client leaving');
      }
    }
  }

  private readonly handleOnline = (): void => {
    if (this.disposed || this.replacedByNewConnection) return;
    if (!this.socket || this.socket.readyState === WebSocket.CLOSED) {
      this.reconnectAttempt = 1;
      this.connect();
    }
  };

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    if (this.disposed) return;

    this.onStatusChange('reconnecting');
    const delay =
      BACKOFF_STEPS_MS[Math.min(this.reconnectAttempt, BACKOFF_STEPS_MS.length - 1)] ?? 5000;
    this.reconnectAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping' });
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}
