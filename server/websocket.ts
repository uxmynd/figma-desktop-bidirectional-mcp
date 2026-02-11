import WebSocket from 'ws';
import { WebSocketMessage, WebSocketResponse } from './types.js';

export class FigmaWebSocketClient {
  private ws: WebSocket | null = null;
  private connected: boolean = false;
  private channel: string | null = null;
  private pendingRequests: Map<string, { resolve: Function; reject: Function }> = new Map();
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  constructor(private url: string = 'ws://localhost:3055') {}

  /**
   * Connect to the broker without joining a channel.
   * Call joinChannel() after connecting to join a specific channel.
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);

        this.ws.on('open', () => {
          console.error('[WebSocket] Connected to broker');
          this.connected = true;
          this.reconnectAttempts = 0;
          resolve();
        });

        this.ws.on('message', (data: WebSocket.Data) => {
          try {
            const response = JSON.parse(data.toString());

            // Handle channel-joined confirmation
            if (response.type === 'channel-joined') {
              console.error(`[WebSocket] Joined channel: ${response.channel}`);
              return;
            }

            // Handle errors from broker
            if (response.type === 'error') {
              console.error(`[WebSocket] Broker error: ${response.error}`);
              return;
            }

            // Handle command responses
            const pending = this.pendingRequests.get(response.id);
            if (pending) {
              if (response.success) {
                pending.resolve(response.result);
              } else {
                pending.reject(new Error(response.error || 'Unknown error'));
              }
              this.pendingRequests.delete(response.id);
            }
          } catch (error) {
            console.error('[WebSocket] Error parsing message:', error);
          }
        });

        this.ws.on('close', () => {
          console.error('[WebSocket] Disconnected from broker');
          this.connected = false;
          this.attemptReconnect();
        });

        this.ws.on('error', (error) => {
          console.error('[WebSocket] Error:', error.message);
          if (!this.connected) {
            reject(error);
          }
        });

        // Timeout if connection takes too long
        setTimeout(() => {
          if (!this.connected) {
            reject(new Error('WebSocket connection timeout. Make sure broker is running.'));
          }
        }, 5000);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Join a channel on the broker.
   * The channel ID should match the one shown in the Figma plugin UI.
   */
  async joinChannel(channelId: string): Promise<void> {
    if (!this.connected || !this.ws) {
      await this.connect();
    }

    this.channel = channelId;

    this.ws!.send(JSON.stringify({
      type: 'client-identify',
      clientType: 'mcp-server',
      channel: channelId,
    }));

    console.error(`[WebSocket] Joining channel: ${channelId}`);
  }

  getChannel(): string | null {
    return this.channel;
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts && this.channel) {
      this.reconnectAttempts++;
      console.error(`[WebSocket] Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
      setTimeout(() => {
        this.connect()
          .then(() => {
            if (this.channel) this.joinChannel(this.channel);
          })
          .catch(() => {});
      }, 2000 * this.reconnectAttempts);
    }
  }

  async sendCommand(command: string, params?: any): Promise<any> {
    if (!this.connected || !this.ws) {
      throw new Error('WebSocket not connected. Please ensure broker is running.');
    }

    if (!this.channel) {
      throw new Error('Not joined to a channel. Use join_channel tool first.');
    }

    const id = this.generateId();
    const message: WebSocketMessage = { id, command, params };

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(id, { resolve, reject });

      this.ws!.send(JSON.stringify(message), (error) => {
        if (error) {
          this.pendingRequests.delete(id);
          reject(error);
        }
      });

      // Timeout for individual commands
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error('Command timeout'));
        }
      }, 30000);
    });
  }

  isConnected(): boolean {
    return this.connected;
  }

  isChannelJoined(): boolean {
    return this.connected && this.channel !== null;
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
      this.channel = null;
    }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
