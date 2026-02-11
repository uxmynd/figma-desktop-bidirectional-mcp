# MCP Server Connection Guide for AI Coding Assistants

This guide explains how to connect various AI coding assistants (Claude Code, Cursor, Aider, Windsurf, etc.) to Figma MCP servers.

## Multiple Figma MCP Servers

This project configures **THREE** Figma MCP servers:
1. **figma-custom** - Our channel-based WebSocket implementation (72 tools)
2. **figma-desktop** - Official Figma MCP (http://127.0.0.1:3845/mcp)
3. **figma-console** - Community 50+ tools (requires API token)

See [FIGMA-MCP-COMPARISON.md](FIGMA-MCP-COMPARISON.md) for detailed comparison.

## Architecture Overview

```
AI Coding Assistant (Claude/Cursor/Aider/etc.)
    | (stdio/JSON-RPC)
MCP Server (Node.js - dist/server/index.js)
    | (WebSocket - port 3055, channel-based)
WebSocket Broker (dist/server/broker.js)
    | (WebSocket, same channel)
Figma Plugin (running in Figma Desktop)
    | (Figma Plugin API)
Figma Document
```

### Channel System

The broker uses a channel-based routing system so multiple sessions can run simultaneously:

1. **Plugin connects** to the broker and generates a unique channel ID (e.g., `figma-a3f7k`)
2. **User copies** the channel ID from the plugin UI
3. **AI assistant calls** `join_channel` with that ID as its first command
4. **Broker routes** all subsequent messages only within that channel

## Prerequisites

1. **Node.js** installed
2. **Figma Desktop** app installed
3. **Project built**: `npm run build`
4. **Broker running**: `npm run start:broker`
5. **Plugin loaded** in Figma, **Connect** button clicked, channel ID displayed

## Available MCP Tools (72 Total)

Once connected and joined to a channel, you have access to these tools:

### Connection (1)
| Tool | Purpose |
|------|---------|
| `join_channel` | Join a plugin channel by ID (must be called first) |

### Document & Pages (6)
| Tool | Purpose |
|------|---------|
| `get_document_info` | Get current document/page information |
| `get_selection` | Get currently selected nodes |
| `get_pages` | List all pages in the document |
| `set_current_page` | Switch to a different page |
| `create_page` | Create a new page |
| `delete_page` | Delete a page by ID |

### Creating Nodes (12)
| Tool | Purpose |
|------|---------|
| `create_frame` | Create frames (auto-converts to stickies in FigJam) |
| `create_rectangle` | Create rectangles/shapes |
| `create_ellipse` | Create ellipses/circles |
| `create_line` | Create lines |
| `create_polygon` | Create polygons |
| `create_star` | Create star shapes |
| `create_text` | Create text nodes with font loading |
| `create_component` | Create reusable components |
| `create_component_set` | Create component sets (variants) |
| `create_instance` | Create instances of components |
| `create_boolean_operation` | Create boolean operations (union, subtract, etc.) |
| `create_section` | Create sections for organizing |

### Reading Nodes (8)
| Tool | Purpose |
|------|---------|
| `get_node_by_id` | Get any node by its ID |
| `get_nodes_in_frame` | Get all children of a frame |
| `get_local_components` | List all local components |
| `get_local_styles` | List all local styles |
| `get_local_variables` | List all local variables |
| `get_variable_collections` | List variable collections |
| `scan_nodes` | Scan/search nodes by criteria |
| `export_node` | Export a node as PNG/SVG/PDF |

### Transform (8)
| Tool | Purpose |
|------|---------|
| `move_node` | Move a node to new coordinates |
| `resize_node` | Resize a node |
| `set_rotation` | Rotate a node |
| `rename_node` | Rename a node |
| `clone_node` | Duplicate a node |
| `delete_node` | Delete a node by ID |
| `set_visible` | Show/hide a node |
| `set_locked` | Lock/unlock a node |

### Fill & Stroke (6)
| Tool | Purpose |
|------|---------|
| `set_fill_color` | Change fill color |
| `set_gradient_fill` | Apply gradient fills |
| `set_image_fill` | Apply image fills |
| `set_stroke_color` | Change stroke color |
| `set_stroke_weight` | Change stroke weight |
| `remove_fill` | Remove fills from a node |

### Effects (6)
| Tool | Purpose |
|------|---------|
| `set_opacity` | Change node opacity |
| `set_corner_radius` | Set corner radius |
| `set_blend_mode` | Change blend mode |
| `add_drop_shadow` | Add drop shadow effect |
| `add_inner_shadow` | Add inner shadow effect |
| `add_blur` | Add blur effect |

### Text Properties (8)
| Tool | Purpose |
|------|---------|
| `set_font_family` | Change font family |
| `set_font_size` | Change font size |
| `set_font_weight` | Change font weight (bold, etc.) |
| `set_font_style` | Change font style (italic, etc.) |
| `set_text_content` | Update text content |
| `set_text_align` | Change text alignment |
| `set_line_height` | Change line height |
| `set_letter_spacing` | Change letter spacing |

### Auto-Layout (8)
| Tool | Purpose |
|------|---------|
| `set_auto_layout` | Enable auto-layout on a frame |
| `remove_auto_layout` | Remove auto-layout |
| `set_layout_sizing` | Set horizontal/vertical sizing |
| `set_layout_padding` | Set layout padding |
| `set_layout_spacing` | Set spacing between items |
| `set_layout_align` | Set alignment of children |
| `insert_in_auto_layout` | Insert child at specific index |
| `set_layout_wrap` | Enable/disable layout wrapping |

### Organizing (5)
| Tool | Purpose |
|------|---------|
| `group_nodes` | Group multiple nodes |
| `ungroup_nodes` | Ungroup a group |
| `flatten_node` | Flatten a node |
| `set_parent` | Reparent a node |
| `set_constraints` | Set layout constraints |

### Variables (3)
| Tool | Purpose |
|------|---------|
| `create_variable` | Create a design variable |
| `set_variable_value` | Set a variable's value |
| `bind_variable` | Bind a variable to a node property |

### Navigation (1)
| Tool | Purpose |
|------|---------|
| `zoom_to_node` | Zoom viewport to a specific node |

## Configuration by Tool

### 1. Claude Code (VSCode Extension)

**IMPORTANT FOR BEGINNERS**: You need BOTH project config AND user-level permissions!

#### Two-Step Setup:

**STEP 1: Project Configuration** (Already done in this project!)

`.claude/mcp.json` in project root defines the MCP servers:
- Where they are located
- How to run them
- What they're called

**STEP 2: User-Level Permissions** (YOU MUST DO THIS!)

Claude Code requires explicit permission to run MCP servers. Edit:
- **Windows**: `C:\Users\YourUsername\.claude\settings.json`
- **Mac**: `~/.claude/settings.json`
- **Linux**: `~/.claude/settings.json`

Add these to the `"allow"` array:
```json
{
  "permissions": {
    "allow": [
      "mcp__figma-custom",
      "mcp__figma-desktop",
      "mcp__figma-console"
    ]
  }
}
```

**Why two files?**
- **Project config** (`.claude/mcp.json`): "Here's what MCP servers exist"
- **User permissions** (`~/.claude/settings.json`): "I approve running these servers"

This two-layer approach protects you from running untrusted MCP servers.

---

**Option A: Project-level Config** (Already done!)
`.claude/mcp.json` in project root:
```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["dist/server/index.js"]
    }
  }
}
```

**Option B: User-level**
File: `~/.claude/mcp.json` (Windows: `C:\Users\<username>\.claude\mcp.json`)

After configuring:
1. Reload VSCode window (Ctrl+Shift+P -> "Reload Window")
2. Start broker: `npm run start:broker`
3. Open plugin in Figma, click **Connect**, copy the channel ID
4. First AI command should be `join_channel` with the copied channel ID
5. Tools should work after joining the channel

### 2. Claude Desktop (Standalone App)

**Location**: Claude Desktop configuration file

**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Linux**: `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["C:\\full\\path\\to\\figma-plugin\\dist\\server\\index.js"]
    }
  }
}
```

**Important**: Claude Desktop requires full absolute paths. Get yours with:
- **Windows**: `echo %cd%\dist\server\index.js`
- **Mac/Linux**: `echo $(pwd)/dist/server/index.js`

Restart Claude Desktop after changes.

### 3. Cursor IDE

**Location**: Cursor AI settings

Cursor has MCP support similar to VSCode. Configure in:

**Method 1: Project settings** (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["dist/server/index.js"]
    }
  }
}
```

**Method 2: Global settings**
- Open Cursor Settings (Ctrl+,)
- Search for "MCP" or "Model Context Protocol"
- Add server configuration

### 4. Aider (CLI Tool)

**Location**: Command-line flag or config file

**Option A: Command-line flag**
```bash
aider --mcp-server figma:node:dist/server/index.js
```

**Option B: Config file** (`~/.aider.conf.yml`)
```yaml
mcp-servers:
  - name: figma
    command: node
    args:
      - dist/server/index.js
```

### 5. Windsurf / Continue.dev / Other Tools

Most MCP-compatible tools follow similar patterns:

**General MCP Configuration Format**:
```json
{
  "name": "figma",
  "type": "stdio",
  "command": "node",
  "args": ["path/to/dist/server/index.js"],
  "env": {}
}
```

Check the tool's documentation for exact config file location and format.

## Startup Sequence

**Critical Order**:

1. **Start Broker First**
   ```bash
   npm run start:broker
   ```
   You should see:
   ```
   [Broker] WebSocket server started on ws://localhost:3055
   [Broker] Waiting for connections...
   ```

2. **Load Figma Plugin and Connect**
   - Figma Desktop -> Plugins -> Development -> Import plugin from manifest
   - Select `manifest.json`
   - Run the plugin
   - Click the **Connect** button in the plugin UI
   - Plugin generates a channel ID (e.g., `figma-a3f7k`)
   - **Copy the channel ID** using the Copy button

   Broker console should show:
   ```
   [Broker] New connection received
   [Broker] Figma Plugin connected
   ```

3. **Start Your AI Assistant**
   - Launch Claude Code / Cursor / Aider / etc.
   - MCP server auto-starts when first tool is called

4. **Join the Channel**
   - The AI assistant's **first command** must be `join_channel` with the channel ID you copied
   - After joining, all other 71 tools become available
   - Ask your AI: "Join Figma channel figma-XXXXX" (paste your channel ID)

5. **Test Connection**
   Ask your AI assistant:
   > "Can you get my Figma document info?"

   If working, you'll see broker logs:
   ```
   [Broker] Routing command: get_document_info
   [Broker] Routing response for: <id>
   ```

## Testing via HTTP Bridge

For testing without an AI assistant, use the HTTP bridge (port 3056):

```bash
# Terminal 1: Start broker
npm run start:broker

# Terminal 2: Start HTTP bridge
npm run start:http

# Terminal 3: Join a channel (replace with your channel ID)
curl -X POST http://localhost:3056/join-channel \
  -H "Content-Type: application/json" \
  -d "{\"channel\":\"figma-XXXXX\"}"

# Send commands
curl -X POST http://localhost:3056/command \
  -H "Content-Type: application/json" \
  -d "{\"command\":\"get_document_info\"}"

# Create a rectangle
curl -X POST http://localhost:3056/command \
  -H "Content-Type: application/json" \
  -d "{\"command\":\"create_rectangle\",\"params\":{\"x\":100,\"y\":100,\"width\":200,\"height\":150}}"
```

**Start both broker and HTTP bridge at once** (Windows):
```bash
npm run start:all
```
Or double-click `start-broker.bat` and `start-http-bridge.bat`.

## Troubleshooting

### Tools Don't Appear

**Check 1**: Is broker running?
```bash
netstat -ano | findstr :3055   # Windows
lsof -i :3055                   # macOS/Linux
```

**Check 2**: Is plugin connected?
- Plugin UI should show the channel ID after clicking Connect
- Broker should log "Figma Plugin connected"

**Check 3**: Restart your AI assistant after config changes

### Commands Fail with "Figma plugin not connected"

**Cause**: Plugin lost connection to broker, or you haven't joined the channel yet.

**Fix**:
1. Check broker is still running
2. Make sure you called `join_channel` with the correct channel ID
3. Reload plugin in Figma (Plugins menu -> Reload)
4. Click **Connect** again and get a new channel ID
5. Call `join_channel` with the new ID

### MCP Server Can't Connect to Broker

**Symptoms**: Commands hang or timeout

**Check**:
```bash
# View broker logs - should show connections
npm run start:broker
```

**Fix**:
1. Ensure broker started first
2. Check firewall isn't blocking port 3055
3. Verify `server/websocket.ts` has correct broker URL (`ws://localhost:3055`)

### Permission Errors

**Windows**: Run terminal as Administrator
**macOS/Linux**: Check node executable permissions

## Environment Variables (Optional)

```bash
# Enable debug logging
DEBUG=figma-mcp node dist/server/index.js

# Custom broker port (requires code change)
BROKER_PORT=3055
```

## Security Notes

- MCP server runs locally on your machine
- WebSocket broker only accepts `localhost` connections
- No external network access required
- Figma plugin uses `networkAccess` permission (localhost only)
- Channel system ensures message isolation between sessions

## Repository Structure

```
figma-plugin/
├── server/           # MCP server source
│   ├── index.ts      # 72 MCP tool definitions
│   ├── broker.ts     # Channel-aware WebSocket broker
│   ├── websocket.ts  # WebSocket client with channel support
│   ├── http-bridge.ts # HTTP REST wrapper (port 3056)
│   └── types.ts      # Shared TypeScript types
├── plugin/           # Figma plugin source
│   ├── code.ts       # 71 Figma command handlers
│   └── ui.html       # Plugin UI (Connect, channel ID, Copy)
├── dist/
│   ├── server/       # Compiled MCP server
│   │   ├── index.js     <- MCP server entry point
│   │   ├── broker.js    <- WebSocket broker
│   │   └── http-bridge.js <- HTTP bridge
│   └── code.js       # Compiled Figma plugin
├── manifest.json     # Figma plugin manifest
└── docs/             # This documentation
```

## Example Commands

Once connected and joined to a channel, try these prompts with your AI assistant:

**Basic Info**:
> "Get my Figma document info"
> "What do I have selected in Figma?"
> "List all pages in my document"

**Create Elements**:
> "Create a blue rectangle at x=100, y=100, size 200x150"
> "Create a text node with 'Hello World' at the top left"
> "Create a star shape with 5 points"

**Modify Elements**:
> "Change the rectangle fill to red"
> "Add a drop shadow to this node"
> "Set the corner radius to 8px"
> "Set auto-layout on this frame with horizontal direction and 16px gap"

**Components & Variables**:
> "Create a button component from this frame"
> "List all local components"
> "Create a color variable called 'primary' with value blue"

**Complex Tasks**:
> "Create a button component with auto-layout: blue background, white text saying 'Click me', 16px padding, 8px corner radius"

## Support for Other AI Tools

This setup works with any tool that supports the Model Context Protocol (MCP):

**Confirmed Working**:
- Claude Code (VSCode)
- Claude Desktop

**Should Work** (verify config format):
- Cursor IDE
- Continue.dev
- Aider CLI
- Windsurf
- Cody
- Any MCP-compatible tool

**Contribution**: If you get this working with other tools, please update this guide!

## License & Credits

Built from scratch, inspired by:
- [figma-console-mcp](https://github.com/southleft/figma-console-mcp) - Canvas editing tools
- [claude-talk-to-figma-mcp](https://github.com/arinspunk/claude-talk-to-figma-mcp) - WebSocket architecture

---

**Last Updated**: February 2026
**Tested With**: Claude Code (VSCode), Node.js 20.x, Figma Desktop
