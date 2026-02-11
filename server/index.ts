#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { FigmaWebSocketClient } from './websocket.js';

const wsClient = new FigmaWebSocketClient();

const server = new Server(
  { name: 'figma-mcp-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// Color schema helper
const colorSchema = {
  type: 'object' as const,
  properties: {
    r: { type: 'number' as const, description: 'Red 0-1' },
    g: { type: 'number' as const, description: 'Green 0-1' },
    b: { type: 'number' as const, description: 'Blue 0-1' },
    a: { type: 'number' as const, description: 'Alpha 0-1' },
  },
};

// ─── Tool Definitions (72 tools) ───
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    // ── 1. Connection ──
    {
      name: 'join_channel',
      description: 'Join a Figma plugin channel',
      inputSchema: {
        type: 'object',
        properties: {
          channel: { type: 'string', description: 'Channel ID shown in Figma plugin UI' },
        },
        required: ['channel'],
      },
    },

    // ── 2-7. Document & Pages ──
    {
      name: 'get_document_info',
      description: 'Get current document and page info',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'get_selection',
      description: 'Get currently selected nodes',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'get_pages',
      description: 'List all pages in the document',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'set_current_page',
      description: 'Switch to a different page',
      inputSchema: {
        type: 'object',
        properties: {
          pageId: { type: 'string', description: 'Page ID to switch to' },
        },
        required: ['pageId'],
      },
    },
    {
      name: 'create_page',
      description: 'Create a new page',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Page name' },
        },
      },
    },
    {
      name: 'delete_page',
      description: 'Delete a page by ID',
      inputSchema: {
        type: 'object',
        properties: {
          pageId: { type: 'string', description: 'Page ID to delete' },
        },
        required: ['pageId'],
      },
    },

    // ── 8-19. Creating Nodes ──
    {
      name: 'create_frame',
      description: 'Create a frame',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          fillColor: colorSchema,
        },
      },
    },
    {
      name: 'create_rectangle',
      description: 'Create a rectangle',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          fillColor: colorSchema,
        },
      },
    },
    {
      name: 'create_ellipse',
      description: 'Create an ellipse',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          fillColor: colorSchema,
        },
      },
    },
    {
      name: 'create_line',
      description: 'Create a line',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          startX: { type: 'number' },
          startY: { type: 'number' },
          endX: { type: 'number' },
          endY: { type: 'number' },
          strokeColor: colorSchema,
          strokeWeight: { type: 'number' },
        },
      },
    },
    {
      name: 'create_polygon',
      description: 'Create a polygon',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          pointCount: { type: 'number', description: 'Number of sides' },
          fillColor: colorSchema,
        },
      },
    },
    {
      name: 'create_star',
      description: 'Create a star',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          pointCount: { type: 'number', description: 'Number of points' },
          innerRadius: { type: 'number', description: 'Inner radius ratio 0-1' },
          fillColor: colorSchema,
        },
      },
    },
    {
      name: 'create_text',
      description: 'Create a text node',
      inputSchema: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Text content' },
          x: { type: 'number' },
          y: { type: 'number' },
          fontSize: { type: 'number' },
          name: { type: 'string' },
          fontFamily: { type: 'string' },
          fontWeight: { type: 'string' },
          fillColor: colorSchema,
        },
        required: ['text'],
      },
    },
    {
      name: 'create_component',
      description: 'Create a component from an existing node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string', description: 'Node ID to convert to component' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'create_component_set',
      description: 'Create a component set (variants) from components',
      inputSchema: {
        type: 'object',
        properties: {
          nodeIds: { type: 'array', items: { type: 'string' }, description: 'Component node IDs' },
        },
        required: ['nodeIds'],
      },
    },
    {
      name: 'create_instance',
      description: 'Create an instance of a component',
      inputSchema: {
        type: 'object',
        properties: {
          componentId: { type: 'string', description: 'Component ID to instantiate' },
          x: { type: 'number' },
          y: { type: 'number' },
        },
        required: ['componentId'],
      },
    },
    {
      name: 'create_boolean_operation',
      description: 'Create a boolean operation between nodes',
      inputSchema: {
        type: 'object',
        properties: {
          nodeIds: { type: 'array', items: { type: 'string' }, description: 'Node IDs to combine' },
          operation: { type: 'string', enum: ['UNION', 'SUBTRACT', 'INTERSECT', 'EXCLUDE'] },
        },
        required: ['nodeIds', 'operation'],
      },
    },
    {
      name: 'create_section',
      description: 'Create a section',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
        },
      },
    },

    // ── 20-27. Reading Nodes ──
    {
      name: 'get_node_by_id',
      description: 'Get node properties by ID',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string', description: 'Node ID' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'get_nodes_in_frame',
      description: 'Get all children of a frame',
      inputSchema: {
        type: 'object',
        properties: {
          frameId: { type: 'string', description: 'Frame ID' },
        },
        required: ['frameId'],
      },
    },
    {
      name: 'get_local_components',
      description: 'Get all local components',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'get_local_styles',
      description: 'Get all local styles',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'get_local_variables',
      description: 'Get all local variables',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'get_variable_collections',
      description: 'Get all variable collections',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'scan_nodes',
      description: 'Search nodes by name or type',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query for node name' },
          type: { type: 'string', description: 'Node type filter' },
          pageId: { type: 'string', description: 'Page ID to search in' },
        },
      },
    },
    {
      name: 'export_node',
      description: 'Export a node as image/SVG/PDF',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string', description: 'Node ID to export' },
          format: { type: 'string', enum: ['PNG', 'SVG', 'PDF', 'JPG'], description: 'Export format' },
          scale: { type: 'number', description: 'Export scale multiplier' },
        },
        required: ['nodeId'],
      },
    },

    // ── 28-35. Transform ──
    {
      name: 'move_node',
      description: 'Move a node to a new position',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
        },
        required: ['nodeId', 'x', 'y'],
      },
    },
    {
      name: 'resize_node',
      description: 'Resize a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          width: { type: 'number' },
          height: { type: 'number' },
        },
        required: ['nodeId', 'width', 'height'],
      },
    },
    {
      name: 'set_rotation',
      description: 'Set node rotation in degrees',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          rotation: { type: 'number', description: 'Rotation in degrees' },
        },
        required: ['nodeId', 'rotation'],
      },
    },
    {
      name: 'rename_node',
      description: 'Rename a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          name: { type: 'string' },
        },
        required: ['nodeId', 'name'],
      },
    },
    {
      name: 'clone_node',
      description: 'Duplicate a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          offsetX: { type: 'number', description: 'X offset from original' },
          offsetY: { type: 'number', description: 'Y offset from original' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'delete_node',
      description: 'Delete a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'set_visible',
      description: 'Show or hide a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          visible: { type: 'boolean' },
        },
        required: ['nodeId', 'visible'],
      },
    },
    {
      name: 'set_locked',
      description: 'Lock or unlock a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          locked: { type: 'boolean' },
        },
        required: ['nodeId', 'locked'],
      },
    },

    // ── 36-41. Fill & Stroke ──
    {
      name: 'set_fill_color',
      description: 'Set solid fill color',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          color: colorSchema,
        },
        required: ['nodeId', 'color'],
      },
    },
    {
      name: 'set_gradient_fill',
      description: 'Set gradient fill',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          gradientType: { type: 'string', enum: ['LINEAR', 'RADIAL', 'ANGULAR', 'DIAMOND'] },
          stops: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                color: colorSchema,
                position: { type: 'number', description: 'Stop position 0-1' },
              },
              required: ['color', 'position'],
            },
          },
        },
        required: ['nodeId', 'stops'],
      },
    },
    {
      name: 'set_image_fill',
      description: 'Set image fill from URL',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          imageUrl: { type: 'string', description: 'URL of the image' },
        },
        required: ['nodeId', 'imageUrl'],
      },
    },
    {
      name: 'set_stroke_color',
      description: 'Set stroke color',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          color: colorSchema,
        },
        required: ['nodeId', 'color'],
      },
    },
    {
      name: 'set_stroke_weight',
      description: 'Set stroke weight',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          weight: { type: 'number' },
        },
        required: ['nodeId', 'weight'],
      },
    },
    {
      name: 'remove_fill',
      description: 'Remove all fills from a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
        },
        required: ['nodeId'],
      },
    },

    // ── 42-47. Effects ──
    {
      name: 'set_opacity',
      description: 'Set node opacity (0-1)',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          opacity: { type: 'number', description: 'Opacity value 0-1' },
        },
        required: ['nodeId', 'opacity'],
      },
    },
    {
      name: 'set_corner_radius',
      description: 'Set corner radius',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          radius: { type: 'number', description: 'Uniform corner radius' },
          topLeft: { type: 'number' },
          topRight: { type: 'number' },
          bottomLeft: { type: 'number' },
          bottomRight: { type: 'number' },
        },
        required: ['nodeId', 'radius'],
      },
    },
    {
      name: 'set_blend_mode',
      description: 'Set blend mode',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          blendMode: { type: 'string', description: 'Blend mode e.g. MULTIPLY, SCREEN, OVERLAY' },
        },
        required: ['nodeId', 'blendMode'],
      },
    },
    {
      name: 'add_drop_shadow',
      description: 'Add drop shadow effect',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          color: colorSchema,
          offsetX: { type: 'number' },
          offsetY: { type: 'number' },
          radius: { type: 'number', description: 'Blur radius' },
          spread: { type: 'number' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'add_inner_shadow',
      description: 'Add inner shadow effect',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          color: colorSchema,
          offsetX: { type: 'number' },
          offsetY: { type: 'number' },
          radius: { type: 'number', description: 'Blur radius' },
          spread: { type: 'number' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'add_blur',
      description: 'Add blur effect',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          type: { type: 'string', enum: ['LAYER', 'BACKGROUND'] },
          radius: { type: 'number', description: 'Blur radius' },
        },
        required: ['nodeId', 'radius'],
      },
    },

    // ── 48-55. Text Properties ──
    {
      name: 'set_font_family',
      description: 'Set font family',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          fontFamily: { type: 'string' },
        },
        required: ['nodeId', 'fontFamily'],
      },
    },
    {
      name: 'set_font_size',
      description: 'Set font size',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          fontSize: { type: 'number' },
        },
        required: ['nodeId', 'fontSize'],
      },
    },
    {
      name: 'set_font_weight',
      description: 'Set font weight',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          fontWeight: { type: 'string', description: 'e.g. Bold, Regular, Light' },
        },
        required: ['nodeId', 'fontWeight'],
      },
    },
    {
      name: 'set_font_style',
      description: 'Set font style',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          fontStyle: { type: 'string', enum: ['Normal', 'Italic'] },
        },
        required: ['nodeId', 'fontStyle'],
      },
    },
    {
      name: 'set_text_content',
      description: 'Set text content of a text node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['nodeId', 'text'],
      },
    },
    {
      name: 'set_text_align',
      description: 'Set text alignment',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          alignHorizontal: { type: 'string', enum: ['LEFT', 'CENTER', 'RIGHT', 'JUSTIFIED'] },
          alignVertical: { type: 'string', enum: ['TOP', 'CENTER', 'BOTTOM'] },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'set_line_height',
      description: 'Set text line height',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          lineHeight: { type: 'number' },
          unit: { type: 'string', enum: ['PIXELS', 'PERCENT', 'AUTO'] },
        },
        required: ['nodeId', 'lineHeight'],
      },
    },
    {
      name: 'set_letter_spacing',
      description: 'Set letter spacing',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          letterSpacing: { type: 'number' },
          unit: { type: 'string', enum: ['PIXELS', 'PERCENT'] },
        },
        required: ['nodeId', 'letterSpacing'],
      },
    },

    // ── 56-63. Auto-Layout ──
    {
      name: 'set_auto_layout',
      description: 'Enable auto-layout on a frame',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          direction: { type: 'string', enum: ['HORIZONTAL', 'VERTICAL'] },
          spacing: { type: 'number' },
          paddingTop: { type: 'number' },
          paddingRight: { type: 'number' },
          paddingBottom: { type: 'number' },
          paddingLeft: { type: 'number' },
          primaryAxisAlign: { type: 'string', enum: ['MIN', 'MAX', 'CENTER', 'SPACE_BETWEEN'] },
          counterAxisAlign: { type: 'string', enum: ['MIN', 'MAX', 'CENTER'] },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'remove_auto_layout',
      description: 'Remove auto-layout from a frame',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'set_layout_sizing',
      description: 'Set layout sizing mode',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          primaryAxisSizing: { type: 'string', enum: ['FIXED', 'HUG', 'FILL'] },
          counterAxisSizing: { type: 'string', enum: ['FIXED', 'HUG', 'FILL'] },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'set_layout_padding',
      description: 'Set auto-layout padding',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          top: { type: 'number' },
          right: { type: 'number' },
          bottom: { type: 'number' },
          left: { type: 'number' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'set_layout_spacing',
      description: 'Set auto-layout item spacing',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          spacing: { type: 'number' },
        },
        required: ['nodeId', 'spacing'],
      },
    },
    {
      name: 'set_layout_align',
      description: 'Set alignment of a child in auto-layout',
      inputSchema: {
        type: 'object',
        properties: {
          childId: { type: 'string', description: 'Child node ID' },
          align: { type: 'string', enum: ['MIN', 'MAX', 'CENTER', 'STRETCH', 'INHERIT'] },
        },
        required: ['childId', 'align'],
      },
    },
    {
      name: 'insert_in_auto_layout',
      description: 'Insert a node into an auto-layout frame at index',
      inputSchema: {
        type: 'object',
        properties: {
          parentId: { type: 'string', description: 'Auto-layout frame ID' },
          childId: { type: 'string', description: 'Node ID to insert' },
          index: { type: 'number', description: 'Position index' },
        },
        required: ['parentId', 'childId'],
      },
    },
    {
      name: 'set_layout_wrap',
      description: 'Set auto-layout wrap',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          wrap: { type: 'boolean' },
        },
        required: ['nodeId', 'wrap'],
      },
    },

    // ── 64-68. Organizing ──
    {
      name: 'group_nodes',
      description: 'Group nodes together',
      inputSchema: {
        type: 'object',
        properties: {
          nodeIds: { type: 'array', items: { type: 'string' }, description: 'Node IDs to group' },
        },
        required: ['nodeIds'],
      },
    },
    {
      name: 'ungroup_nodes',
      description: 'Ungroup a group node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string', description: 'Group node ID' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'flatten_node',
      description: 'Flatten a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
        },
        required: ['nodeId'],
      },
    },
    {
      name: 'set_parent',
      description: 'Reparent a node to a new parent',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string', description: 'Node to move' },
          parentId: { type: 'string', description: 'New parent node ID' },
          index: { type: 'number', description: 'Position in parent children' },
        },
        required: ['nodeId', 'parentId'],
      },
    },
    {
      name: 'set_constraints',
      description: 'Set layout constraints',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          horizontal: { type: 'string', enum: ['MIN', 'MAX', 'CENTER', 'STRETCH', 'SCALE'] },
          vertical: { type: 'string', enum: ['MIN', 'MAX', 'CENTER', 'STRETCH', 'SCALE'] },
        },
        required: ['nodeId'],
      },
    },

    // ── 69-71. Variables ──
    {
      name: 'create_variable',
      description: 'Create a variable in a collection',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Variable name' },
          collectionName: { type: 'string', description: 'Collection name (created if missing)' },
          type: { type: 'string', enum: ['FLOAT', 'STRING', 'BOOLEAN', 'COLOR'] },
          value: { description: 'Variable value' },
        },
        required: ['name', 'collectionName', 'value'],
      },
    },
    {
      name: 'set_variable_value',
      description: 'Set a variable value',
      inputSchema: {
        type: 'object',
        properties: {
          variableId: { type: 'string' },
          value: { description: 'New value' },
        },
        required: ['variableId', 'value'],
      },
    },
    {
      name: 'bind_variable',
      description: 'Bind a variable to a node property',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
          property: { type: 'string', description: 'Property to bind (e.g. fills, opacity)' },
          variableId: { type: 'string' },
        },
        required: ['nodeId', 'property', 'variableId'],
      },
    },

    // ── 72. Navigation & Viewport ──
    {
      name: 'zoom_to_node',
      description: 'Zoom viewport to focus on a node',
      inputSchema: {
        type: 'object',
        properties: {
          nodeId: { type: 'string' },
        },
        required: ['nodeId'],
      },
    },
  ],
}));

// ─── Call Tool Handler ───
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // Handle join_channel separately - it manages the WebSocket connection
  if (name === 'join_channel') {
    const channel = (args as any)?.channel;
    if (!channel) {
      return {
        content: [{ type: 'text', text: 'Error: channel parameter is required' }],
        isError: true,
      };
    }
    try {
      await wsClient.joinChannel(channel);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            success: true,
            channel,
            message: `Joined channel ${channel}. You can now use Figma tools.`,
          }, null, 2),
        }],
      };
    } catch (error: any) {
      return {
        content: [{ type: 'text', text: `Failed to join channel: ${error.message}` }],
        isError: true,
      };
    }
  }

  // All other tools require an active channel
  if (!wsClient.isChannelJoined()) {
    return {
      content: [{
        type: 'text',
        text: 'Error: Not connected to Figma. Use join_channel tool first with the channel ID shown in the Figma plugin UI.',
      }],
      isError: true,
    };
  }

  // Forward command to the Figma plugin via WebSocket
  try {
    const result = await wsClient.sendCommand(name, args);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  } catch (error: any) {
    return {
      content: [{ type: 'text', text: `Error executing ${name}: ${error.message}` }],
      isError: true,
    };
  }
});

// ─── Start Server ───
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Figma MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
