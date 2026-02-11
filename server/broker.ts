#!/usr/bin/env node

/**
 * WebSocket Broker Server (Channel-Based)
 * Routes messages between MCP Server and Figma Plugin within channels.
 *
 * Architecture: MCP Server <-> Broker (channel routing) <-> Figma Plugin
 *
 * Flow:
 * 1. Figma Plugin connects and identifies with a channel ID
 * 2. MCP Server connects and joins the same channel
 * 3. Messages are routed only between clients on the same channel
 */

import WebSocket, { WebSocketServer } from 'ws';
import { ChannelClients } from './types';

const PORT = 3055;
const wss = new WebSocketServer({ port: PORT });

// Channel map: channelId -> { figmaPlugin, mcpServer }
const channels = new Map<string, ChannelClients>();

// Track which channel each WebSocket belongs to
const clientChannels = new Map<WebSocket, { channel: string; role: string }>();

console.log(`[Broker] WebSocket server started on ws://localhost:${PORT}`);
console.log('[Broker] Waiting for connections...\n');

wss.on('connection', (ws: WebSocket) => {
  console.log('[Broker] New connection received');

  ws.on('message', (data: Buffer) => {
    try {
      const message = JSON.parse(data.toString());

      // Handle client identification with channel
      if (message.type === 'client-identify') {
        const channel = message.channel;
        if (!channel) {
          ws.send(JSON.stringify({ type: 'error', error: 'Channel ID required' }));
          return;
        }

        // Create channel if it doesn't exist
        if (!channels.has(channel)) {
          channels.set(channel, { figmaPlugin: null, mcpServer: null });
        }

        const ch = channels.get(channel)!;

        if (message.clientType === 'figma-plugin') {
          ch.figmaPlugin = ws;
          clientChannels.set(ws, { channel, role: 'figma-plugin' });
          console.log(`[Broker] ✓ Figma Plugin joined channel: ${channel}`);
          ws.send(JSON.stringify({ type: 'connected', role: 'figma-plugin', channel }));
        } else if (message.clientType === 'mcp-server') {
          ch.mcpServer = ws;
          clientChannels.set(ws, { channel, role: 'mcp-server' });
          console.log(`[Broker] ✓ MCP Server joined channel: ${channel}`);
          ws.send(JSON.stringify({ type: 'channel-joined', channel, success: true }));
        }
        return;
      }

      // Route messages within channels
      const clientInfo = clientChannels.get(ws);
      if (!clientInfo) {
        ws.send(JSON.stringify({ type: 'error', error: 'Not identified. Send client-identify first.' }));
        return;
      }

      const ch = channels.get(clientInfo.channel);
      if (!ch) return;

      if (message.command) {
        // Command from MCP Server -> route to Figma Plugin on same channel
        if (ch.figmaPlugin && (ch.figmaPlugin as WebSocket).readyState === WebSocket.OPEN) {
          console.log(`[Broker] [${clientInfo.channel}] Routing command: ${message.command}`);
          (ch.figmaPlugin as WebSocket).send(data.toString());
        } else {
          ws.send(JSON.stringify({
            id: message.id,
            success: false,
            error: `Figma plugin not connected on channel ${clientInfo.channel}`,
          }));
        }
      } else if (message.id && (message.success !== undefined)) {
        // Response from Figma Plugin -> route back to MCP Server on same channel
        if (ch.mcpServer && (ch.mcpServer as WebSocket).readyState === WebSocket.OPEN) {
          console.log(`[Broker] [${clientInfo.channel}] Routing response for: ${message.id}`);
          (ch.mcpServer as WebSocket).send(data.toString());
        }
      }
    } catch (error: any) {
      console.error('[Broker] Error processing message:', error.message);
    }
  });

  ws.on('close', () => {
    const clientInfo = clientChannels.get(ws);
    if (clientInfo) {
      const ch = channels.get(clientInfo.channel);
      if (ch) {
        if (clientInfo.role === 'figma-plugin') {
          ch.figmaPlugin = null;
          console.log(`[Broker] ✗ Figma Plugin left channel: ${clientInfo.channel}`);
        } else if (clientInfo.role === 'mcp-server') {
          ch.mcpServer = null;
          console.log(`[Broker] ✗ MCP Server left channel: ${clientInfo.channel}`);
        }
        // Clean up empty channels
        if (!ch.figmaPlugin && !ch.mcpServer) {
          channels.delete(clientInfo.channel);
          console.log(`[Broker] Channel ${clientInfo.channel} removed (empty)`);
        }
      }
      clientChannels.delete(ws);
    }
  });

  ws.on('error', (error) => {
    console.error('[Broker] WebSocket error:', error.message);
  });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[Broker] Shutting down...');
  wss.close(() => {
    console.log('[Broker] Server closed');
    process.exit(0);
  });
});
