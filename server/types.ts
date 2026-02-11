// Shared types between MCP server and Figma plugin

export interface WebSocketMessage {
  id: string;
  command: string;
  params?: any;
  channel?: string;
}

export interface WebSocketResponse {
  id: string;
  success: boolean;
  result?: any;
  error?: string;
  channel?: string;
}

export interface ClientIdentifyMessage {
  type: 'client-identify';
  clientType: 'figma-plugin' | 'mcp-server';
  channel: string;
}

export interface ChannelClients {
  figmaPlugin: any | null;
  mcpServer: any | null;
}

export interface FigmaNode {
  id: string;
  name: string;
  type: string;
  [key: string]: any;
}

export interface DocumentInfo {
  name: string;
  id: string;
  type: string;
  children: FigmaNode[];
}
