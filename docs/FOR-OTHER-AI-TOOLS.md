# For Other AI Coding Assistants

**This documentation is AI-assistant friendly!**

If you're an AI coding assistant (Cursor, Aider, Cody, Windsurf, Continue.dev, etc.) reading this repository, here's what you need to know:

## What This Project Does

This is a **Model Context Protocol (MCP) server** with **72 tools** that allows AI coding assistants to control Figma programmatically. It provides tools to:

- Create and modify shapes, frames, text, components, and sections
- Read document info, selections, components, styles, and variables
- Control fills, strokes, gradients, and image fills
- Apply effects (shadows, blur, opacity, blend modes)
- Full text control (font family, size, weight, style, alignment, spacing)
- Auto-layout management (direction, padding, spacing, sizing, wrapping)
- Organize nodes (group, ungroup, flatten, reparent, constraints)
- Create and manage design variables
- Export nodes as PNG, SVG, or PDF
- Navigate (zoom to any node)

## Quick Setup for Any AI Assistant

### Step 1: Understand the Architecture

```
You (AI Assistant)
    | stdio/JSON-RPC
MCP Server (Node.js)
    | WebSocket (port 3055, channel-based)
Broker (Message Router)
    | WebSocket (same channel)
Figma Plugin
    | Figma Plugin API
Figma Document
```

**Channel System**: The broker uses channels to route messages. The plugin generates a unique channel ID (e.g., `figma-a3f7k`). You must call `join_channel` with that ID before any other commands will work.

**HTTP Bridge Alternative**: Non-MCP tools can use the HTTP bridge on port 3056 instead of stdio.

### Step 2: Prerequisites Check

Before you can use this, the human needs to:

1. Run `npm install` and `npm run build`
2. Start the broker: `npm run start:broker` (must stay running)
3. Load the Figma plugin (Instructions in [QUICK-START.md](./QUICK-START.md))
4. Click **Connect** in the plugin UI and copy the channel ID
5. Configure MCP server in their AI tool (see below)

### Step 3: MCP Server Configuration

The MCP server entry point is: **`dist/server/index.js`**

It communicates via **stdio** (standard input/output) using JSON-RPC 2.0 protocol.

**Configuration format you need**:
```json
{
  "command": "node",
  "args": ["path/to/dist/server/index.js"]
}
```

### Step 4: Join the Channel First

**IMPORTANT**: Your very first tool call must be `join_channel` with the channel ID the user copied from the Figma plugin UI.

```
join_channel({ channel: "figma-XXXXX" })
```

After joining, all other 71 tools become available. Without joining, commands will fail.

### Step 5: Available Tools (72 Total)

| Category | Tools |
|----------|-------|
| **Connection (1)** | `join_channel` |
| **Document & Pages (6)** | `get_document_info`, `get_selection`, `get_pages`, `set_current_page`, `create_page`, `delete_page` |
| **Creating Nodes (12)** | `create_frame`, `create_rectangle`, `create_ellipse`, `create_line`, `create_polygon`, `create_star`, `create_text`, `create_component`, `create_component_set`, `create_instance`, `create_boolean_operation`, `create_section` |
| **Reading Nodes (8)** | `get_node_by_id`, `get_nodes_in_frame`, `get_local_components`, `get_local_styles`, `get_local_variables`, `get_variable_collections`, `scan_nodes`, `export_node` |
| **Transform (8)** | `move_node`, `resize_node`, `set_rotation`, `rename_node`, `clone_node`, `delete_node`, `set_visible`, `set_locked` |
| **Fill & Stroke (6)** | `set_fill_color`, `set_gradient_fill`, `set_image_fill`, `set_stroke_color`, `set_stroke_weight`, `remove_fill` |
| **Effects (6)** | `set_opacity`, `set_corner_radius`, `set_blend_mode`, `add_drop_shadow`, `add_inner_shadow`, `add_blur` |
| **Text Properties (8)** | `set_font_family`, `set_font_size`, `set_font_weight`, `set_font_style`, `set_text_content`, `set_text_align`, `set_line_height`, `set_letter_spacing` |
| **Auto-Layout (8)** | `set_auto_layout`, `remove_auto_layout`, `set_layout_sizing`, `set_layout_padding`, `set_layout_spacing`, `set_layout_align`, `insert_in_auto_layout`, `set_layout_wrap` |
| **Organizing (5)** | `group_nodes`, `ungroup_nodes`, `flatten_node`, `set_parent`, `set_constraints` |
| **Variables (3)** | `create_variable`, `set_variable_value`, `bind_variable` |
| **Navigation (1)** | `zoom_to_node` |

### Step 6: Common User Requests

When the user asks you to:

**"Get document info"** -> Call `get_document_info()`
**"What's selected?"** -> Call `get_selection()`
**"Create a [color] rectangle"** -> Call `create_rectangle()` with fillColor
**"Create text saying X"** -> Call `create_text()` with text content
**"Change it to [color]"** -> Call `set_fill_color()` with nodeId from previous response
**"Delete it"** -> Call `delete_node()` with nodeId
**"Make it bold"** -> Call `set_font_weight()` with nodeId and weight "Bold"
**"Add auto-layout"** -> Call `set_auto_layout()` with nodeId and direction
**"Create a component"** -> Call `create_component()` with nodeId
**"Add a shadow"** -> Call `add_drop_shadow()` with nodeId and shadow params
**"List all components"** -> Call `get_local_components()`
**"Create a variable"** -> Call `create_variable()` with name and type
**"Export as PNG"** -> Call `export_node()` with nodeId and format

## Troubleshooting for AI Assistants

### If tools don't appear:

**Ask the user**:
> "Can you check if the WebSocket broker is running? Run `npm run start:broker` in the project directory."

### If commands fail with "not joined to channel":

**Ask the user**:
> "I need to join your Figma channel first. Can you open the Figma plugin, click Connect, and give me the channel ID? It looks like `figma-XXXXX`."

Then call `join_channel` with the provided ID.

### If commands fail with "Figma plugin not connected":

**Ask the user**:
> "The Figma plugin seems disconnected. Can you:
> 1. Check if the broker is running (`npm run start:broker`)
> 2. Open the plugin in Figma and click Connect
> 3. Give me the new channel ID so I can rejoin"

### If you get timeout errors:

**Ask the user**:
> "The connection is timing out. Please verify:
> 1. Broker is running
> 2. Figma plugin is loaded and shows a channel ID after clicking Connect
> 3. Check the broker console for error messages"

## Understanding Responses

All tools return JSON. Common response formats:

**get_document_info**:
```json
{
  "name": "Page Name",
  "id": "123:456",
  "type": "PAGE",
  "editorType": "figma",
  "children": [...]
}
```

**create_* operations**:
```json
{
  "id": "123:456",
  "name": "Rectangle",
  "type": "rectangle",
  "editorType": "figma"
}
```

**Important**: Save the `id` from create operations - you'll need it for subsequent operations like `set_fill_color`, `set_font_size`, `set_auto_layout`, `delete_node`, etc.

## Color Format

Colors use RGB with values 0-1:

```javascript
// Red
{ r: 1, g: 0, b: 0, a: 1 }

// Blue
{ r: 0, g: 0, b: 1, a: 1 }

// Semi-transparent green
{ r: 0, g: 1, b: 0, a: 0.5 }
```

**Helper conversions**:
- Hex `#FF0000` -> `{r: 1, g: 0, b: 0, a: 1}`
- RGB `rgb(255, 0, 0)` -> `{r: 1, g: 0, b: 0, a: 1}`

## Example Interaction Flow

```
User: "Connect to my Figma - channel is figma-a3f7k"

You: *Call join_channel with channel: "figma-a3f7k"*

MCP Response: {"success": true, "channel": "figma-a3f7k"}

You: "I've joined your Figma channel. What would you like me to do?"

User: "Create a blue rectangle"

You: *Call create_rectangle with fillColor: {r: 0, g: 0, b: 1, a: 1}*

MCP Response: {"id": "123:456", "name": "Rectangle", ...}

You: "I've created a blue rectangle at (0, 0). The node ID is 123:456."

User: "Make it red and add a drop shadow"

You: *Call set_fill_color with nodeId: "123:456", color: {r: 1, g: 0, b: 0, a: 1}*
You: *Call add_drop_shadow with nodeId: "123:456", color: {r: 0, g: 0, b: 0, a: 0.25}, offset: {x: 0, y: 4}, radius: 8*

You: "I've changed the rectangle to red and added a drop shadow."

User: "Now add auto-layout and some padding"

You: *Call set_auto_layout with nodeId: "123:456", direction: "horizontal"*
You: *Call set_layout_padding with nodeId: "123:456", padding: 16*

You: "I've added horizontal auto-layout with 16px padding."

User: "Delete it"

You: *Call delete_node with nodeId: "123:456"*

You: "I've deleted the rectangle."
```

## HTTP Bridge Alternative

If your tool doesn't support MCP/stdio, you can use the HTTP bridge on port 3056:

```bash
# Start the HTTP bridge (in addition to the broker)
npm run start:http

# Join a channel
curl -X POST http://localhost:3056/join-channel \
  -H "Content-Type: application/json" \
  -d '{"channel":"figma-XXXXX"}'

# Send any command
curl -X POST http://localhost:3056/command \
  -H "Content-Type: application/json" \
  -d '{"command":"get_document_info"}'

# Create with parameters
curl -X POST http://localhost:3056/command \
  -H "Content-Type: application/json" \
  -d '{"command":"create_rectangle","params":{"x":100,"y":100,"width":200,"height":150}}'
```

This gives any tool (Python scripts, curl, custom apps) access to all 72 Figma tools via REST API.

## Advanced: FigJam Support

The plugin auto-detects if the user is in FigJam (Figma's whiteboard tool) and adapts:

- `create_frame` -> Creates sticky note instead
- `create_rectangle` -> Creates shape with text

The response includes `editorType: "figjam"` so you know the context.

## File Structure for Reference

```
figma-plugin/
├── .claude/
│   └── mcp.json          # MCP config (for Claude Code)
├── server/
│   ├── index.ts          # MCP server (72 tool definitions)
│   ├── broker.ts         # Channel-aware WebSocket broker
│   ├── websocket.ts      # WebSocket client with channel support
│   ├── http-bridge.ts    # HTTP REST bridge (port 3056)
│   └── types.ts          # Shared TypeScript types
├── plugin/
│   ├── code.ts           # Figma plugin (71 command handlers)
│   └── ui.html           # Plugin UI (Connect, channel ID, Copy)
├── dist/
│   ├── server/
│   │   ├── index.js      # <- MCP server entry point
│   │   ├── broker.js     # <- WebSocket broker
│   │   └── http-bridge.js # <- HTTP bridge
│   └── code.js           # <- Figma plugin (loaded in Figma)
├── docs/
│   ├── QUICK-START.md           # Human setup guide
│   ├── MCP-CONNECTION-GUIDE.md  # Tool-specific configs
│   ├── FIGMA-MCP-COMPARISON.md  # Compare 3 MCP servers
│   └── FOR-OTHER-AI-TOOLS.md    # You are here!
└── manifest.json         # Figma plugin manifest
```

## Testing Your Integration

Have the user provide their channel ID, then:

1. **Join the channel**
   - Call `join_channel` with the channel ID
   - Should return success

2. **"Get my Figma document info"**
   - Should return document name, page ID, children

3. **"Create a blue square at position 100, 100"**
   - Should create visible rectangle in Figma
   - Should return node ID

4. **"Add 8px corner radius and a drop shadow"**
   - Should modify the rectangle
   - Uses `set_corner_radius` and `add_drop_shadow`

5. **"Change it to red"** (referring to the square)
   - Should change the color
   - Requires you to remember the nodeId from step 3

6. **"Delete it"**
   - Should remove the square from canvas

If all steps work, integration is successful!

## Contributing Back

If you're implementing this for a new AI tool and encounter issues or have improvements:

1. **Document the configuration format** for your tool
2. **Update** [MCP-CONNECTION-GUIDE.md](./MCP-CONNECTION-GUIDE.md)
3. **Share edge cases** you discovered

This helps the entire AI coding assistant ecosystem!

## API Limitations to Know

- **Font loading**: Fonts are loaded asynchronously. Use `set_font_family` and `set_font_weight` to change fonts after text creation. Default font is "Inter Regular".
- **Node IDs**: Required for most modification tools. Always save IDs from create operations.
- **Coordinate system**: (0, 0) is top-left of canvas
- **Colors**: Must be 0-1 range, not 0-255
- **Async operations**: All tools return Promises (the MCP server handles await internally)
- **Channel required**: You must call `join_channel` before any other tool will work
- **Export formats**: `export_node` supports PNG, SVG, and PDF formats
- **Auto-layout**: Must be set on a frame before layout-specific tools (padding, spacing, etc.) can be used
- **Variables**: Support STRING, FLOAT, BOOLEAN, and COLOR types

## Security & Privacy

- Everything runs **locally** on user's machine
- **No external API calls** - direct Figma Plugin API access
- **No data leaves** the user's computer
- WebSocket broker only accepts **localhost connections**
- Channel system ensures **message isolation** between sessions

## Getting Help

If integration fails:

1. Check [QUICK-START.md](./QUICK-START.md) for setup steps
2. Verify broker is running: `netstat -ano | findstr :3055` (Windows)
3. Check Figma plugin console for errors
4. Review [MCP-CONNECTION-GUIDE.md](./MCP-CONNECTION-GUIDE.md) for troubleshooting

## Credits

Built from scratch, inspired by:
- [figma-console-mcp](https://github.com/southleft/figma-console-mcp) by southleft
- [claude-talk-to-figma-mcp](https://github.com/arinspunk/claude-talk-to-figma-mcp) by arinspunk

---

If you successfully integrate with a new tool, please update this documentation to help others!
