#!/usr/bin/env node

/**
 * HTTP Bridge Server
 *
 * Provides a REST API for any AI tool (or script) to communicate with Figma
 * via the WebSocket broker. No WebSocket client needed - just HTTP POST.
 *
 * Usage:
 *   node dist/server/http-bridge.js
 *   node dist/server/http-bridge.js --port 3056
 *
 * Endpoints:
 *   POST /join-channel   { "channel": "figma-xxxxx" }
 *   POST /command         { "command": "create_rectangle", "params": { ... } }
 *   GET  /status          Returns connection status
 *   GET  /tools           Returns list of available tool names
 *
 * Example with curl:
 *   curl -X POST http://localhost:3056/join-channel -H "Content-Type: application/json" -d '{"channel":"figma-abc12"}'
 *   curl -X POST http://localhost:3056/command -H "Content-Type: application/json" -d '{"command":"get_document_info"}'
 */

import * as http from 'http';
import { FigmaWebSocketClient } from './websocket.js';

const PORT = parseInt(process.argv.find((a, i) => process.argv[i - 1] === '--port') || '3056');
const wsClient = new FigmaWebSocketClient();

const TOOLS = [
  'join_channel',
  // Document & Pages
  'get_document_info', 'get_selection', 'get_pages', 'set_current_page', 'create_page', 'delete_page',
  // Creating Nodes
  'create_frame', 'create_rectangle', 'create_ellipse', 'create_line', 'create_polygon', 'create_star',
  'create_text', 'create_component', 'create_component_set', 'create_instance', 'create_boolean_operation', 'create_section',
  // Reading Nodes
  'get_node_by_id', 'get_nodes_in_frame', 'get_local_components', 'get_local_styles',
  'get_local_variables', 'get_variable_collections', 'scan_nodes', 'export_node',
  // Transform
  'move_node', 'resize_node', 'set_rotation', 'rename_node', 'clone_node', 'delete_node', 'set_visible', 'set_locked',
  // Fill & Stroke
  'set_fill_color', 'set_gradient_fill', 'set_image_fill', 'set_stroke_color', 'set_stroke_weight', 'remove_fill',
  // Effects
  'set_opacity', 'set_corner_radius', 'set_blend_mode', 'add_drop_shadow', 'add_inner_shadow', 'add_blur',
  // Text Properties
  'set_font_family', 'set_font_size', 'set_font_weight', 'set_font_style',
  'set_text_content', 'set_text_align', 'set_line_height', 'set_letter_spacing',
  // Auto-Layout
  'set_auto_layout', 'remove_auto_layout', 'set_layout_sizing', 'set_layout_padding',
  'set_layout_spacing', 'set_layout_align', 'insert_in_auto_layout', 'set_layout_wrap',
  // Organizing
  'group_nodes', 'ungroup_nodes', 'flatten_node', 'set_parent', 'set_constraints',
  // Variables
  'create_variable', 'set_variable_value', 'bind_variable',
  // Navigation
  'zoom_to_node',
];

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, status: number, data: any) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data, null, 2));
}

const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  const url = req.url || '/';

  try {
    // GET /status
    if (req.method === 'GET' && url === '/status') {
      sendJson(res, 200, {
        connected: wsClient.isConnected(),
        channelJoined: wsClient.isChannelJoined(),
        channel: wsClient.getChannel(),
      });
      return;
    }

    // GET /tools
    if (req.method === 'GET' && url === '/tools') {
      sendJson(res, 200, { count: TOOLS.length, tools: TOOLS });
      return;
    }

    // POST /join-channel
    if (req.method === 'POST' && url === '/join-channel') {
      const body = JSON.parse(await readBody(req));
      const channel = body.channel;
      if (!channel) {
        sendJson(res, 400, { error: 'channel is required' });
        return;
      }
      await wsClient.joinChannel(channel);
      sendJson(res, 200, { success: true, channel, message: `Joined channel ${channel}` });
      return;
    }

    // POST /command
    if (req.method === 'POST' && url === '/command') {
      if (!wsClient.isChannelJoined()) {
        sendJson(res, 400, { error: 'Not joined to a channel. POST /join-channel first.' });
        return;
      }
      const body = JSON.parse(await readBody(req));
      const command = body.command;
      if (!command) {
        sendJson(res, 400, { error: 'command is required' });
        return;
      }
      const result = await wsClient.sendCommand(command, body.params || {});
      sendJson(res, 200, { success: true, result });
      return;
    }

    // POST /disconnect
    if (req.method === 'POST' && url === '/disconnect') {
      wsClient.disconnect();
      sendJson(res, 200, { success: true, message: 'Disconnected' });
      return;
    }

    sendJson(res, 404, { error: 'Not found. Available: GET /status, GET /tools, POST /join-channel, POST /command, POST /disconnect' });
  } catch (err: any) {
    sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`[HTTP Bridge] Running on http://localhost:${PORT}`);
  console.log(`[HTTP Bridge] Endpoints:`);
  console.log(`  GET  /status         - Connection status`);
  console.log(`  GET  /tools          - List available tools (${TOOLS.length})`);
  console.log(`  POST /join-channel   - Join a channel: {"channel":"figma-xxxxx"}`);
  console.log(`  POST /command        - Run command: {"command":"...", "params":{...}}`);
  console.log(`  POST /disconnect     - Disconnect from channel`);
  console.log('');
});
