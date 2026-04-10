import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'node:crypto';
import { Logger } from '../utils/logger.js';

const DEFAULT_PORT = 3056;

type Pending = {
  resolve: (data: any) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
};

export class VariableBridgeServer {
  private wss: WebSocketServer | null = null;
  private pluginSocket: WebSocket | null = null;
  private pendingRequests = new Map<string, Pending>();
  private port = DEFAULT_PORT;

  async start(port = DEFAULT_PORT): Promise<number> {
    this.port = port;
    try {
      this.wss = new WebSocketServer({ port });
    } catch (e) {
      Logger.error(
        `[VariableBridge] Port ${port} already in use. ` +
        `Kill the existing process or change VARIABLE_BRIDGE_PORT env.`
      );
      return -1;
    }

    this.wss.on('connection', (socket) => {
      socket.on('message', (raw) => {
        let msg: any;
        try {
          msg = JSON.parse(raw.toString());
        } catch {
          return;
        }

        if (msg.type === 'plugin-connected') {
          this.pluginSocket = socket;
          Logger.info(`[VariableBridge] Plugin connected on port ${port}`);
          return;
        }

        if (msg.requestId && this.pendingRequests.has(msg.requestId)) {
          const pending = this.pendingRequests.get(msg.requestId)!;
          clearTimeout(pending.timer);
          this.pendingRequests.delete(msg.requestId);
          if (msg.error) {
            pending.reject(new Error(msg.error));
          } else {
            pending.resolve(msg.data);
          }
        }
      });

      socket.on('close', () => {
        if (socket === this.pluginSocket) {
          this.pluginSocket = null;
          Logger.info('[VariableBridge] Plugin disconnected');
          for (const [id, pending] of this.pendingRequests) {
            clearTimeout(pending.timer);
            pending.reject(new Error('Plugin disconnected'));
            this.pendingRequests.delete(id);
          }
        }
      });
    });

    this.wss.on('error', (err) => {
      Logger.error(`[VariableBridge] WebSocket server error:`, err.message);
    });

    Logger.info(`[VariableBridge] WebSocket server listening on port ${port}`);
    return port;
  }

  isPluginConnected(): boolean {
    return (
      this.pluginSocket !== null &&
      this.pluginSocket.readyState === WebSocket.OPEN
    );
  }

  getPort(): number {
    return this.port;
  }

  async request(command: string, params: any, timeoutMs = 10000): Promise<any> {
    if (!this.isPluginConnected()) {
      throw new Error('Plugin not connected');
    }
    const requestId = randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new Error(`Plugin request timeout (${timeoutMs}ms): ${command}`));
      }, timeoutMs);
      this.pendingRequests.set(requestId, { resolve, reject, timer });
      this.pluginSocket!.send(
        JSON.stringify({ command, params: { ...params, requestId } })
      );
    });
  }

  stop() {
    for (const [, pending] of this.pendingRequests) {
      clearTimeout(pending.timer);
      pending.reject(new Error('Server stopping'));
    }
    this.pendingRequests.clear();
    this.wss?.close();
    this.wss = null;
    this.pluginSocket = null;
  }
}

let instance: VariableBridgeServer | null = null;
export function getVariableBridge(): VariableBridgeServer {
  if (!instance) instance = new VariableBridgeServer();
  return instance;
}
