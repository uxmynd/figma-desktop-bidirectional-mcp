# Figma MCP Plugin - Project Documentation

## Project Overview
A Model Context Protocol (MCP) server with **72 tools** that connects AI assistants (Claude, Cursor, Aider, etc.) to Figma via a channel-based WebSocket bridge architecture.

**Project Origins**: Inspired by [figma-console-mcp](https://github.com/southleft/figma-console-mcp) and [claude-talk-to-figma-mcp](https://github.com/arinspunk/claude-talk-to-figma-mcp). Built from scratch for clean architecture and full control.

## Architecture (Channel-Based with Broker)
```
AI Assistant → MCP Server (stdio) ──→ WebSocket Broker (port 3055) ──→ Figma Plugin → Figma API
                                           ↑
              HTTP Bridge (port 3056) ─────┘  (alternative for non-MCP tools)
```

### Channel System
- Plugin generates a unique channel ID on connect (e.g., `figma-a3f7k`)
- MCP server joins channel via `join_channel` tool
- Broker routes messages only within the same channel
- Multiple sessions can run simultaneously on separate channels

### Connection Options
1. **MCP (stdio)** - For Claude Code, Cursor, etc. via `.claude/mcp.json`
2. **HTTP Bridge** - REST API on port 3056 for any tool (curl, Python, etc.)
3. **Direct WebSocket** - Connect to broker on port 3055 programmatically

## Project Structure
```
/server/
  index.ts          - MCP server with 72 tool definitions
  broker.ts         - Channel-aware WebSocket message broker
  websocket.ts      - WebSocket client with channel support
  http-bridge.ts    - HTTP REST wrapper (port 3056)
  types.ts          - Shared TypeScript types
/plugin/
  code.ts           - Figma plugin with 71 command handlers
  ui.html           - Plugin UI (Connect button, channel ID, copy button)
/dist/              - Compiled output (do not edit)
/docs/              - Setup guides and documentation
```

## Tech Stack
- **MCP SDK**: @modelcontextprotocol/sdk v1.0.4
- **WebSocket**: ws v8.18.0
- **TypeScript**: ES2020 (server), ES6 (plugin - Figma requirement)
- **Figma Plugin API**: @figma/plugin-typings v1.84.0

## Available Tools (72 Total)

| Category | Count | Tools |
|----------|-------|-------|
| Connection | 1 | join_channel |
| Document & Pages | 6 | get_document_info, get_selection, get_pages, set_current_page, create_page, delete_page |
| Creating Nodes | 12 | create_frame, create_rectangle, create_ellipse, create_line, create_polygon, create_star, create_text, create_component, create_component_set, create_instance, create_boolean_operation, create_section |
| Reading Nodes | 8 | get_node_by_id, get_nodes_in_frame, get_local_components, get_local_styles, get_local_variables, get_variable_collections, scan_nodes, export_node |
| Transform | 8 | move_node, resize_node, set_rotation, rename_node, clone_node, delete_node, set_visible, set_locked |
| Fill & Stroke | 6 | set_fill_color, set_gradient_fill, set_image_fill, set_stroke_color, set_stroke_weight, remove_fill |
| Effects | 6 | set_opacity, set_corner_radius, set_blend_mode, add_drop_shadow, add_inner_shadow, add_blur |
| Text Properties | 8 | set_font_family, set_font_size, set_font_weight, set_font_style, set_text_content, set_text_align, set_line_height, set_letter_spacing |
| Auto-Layout | 8 | set_auto_layout, remove_auto_layout, set_layout_sizing, set_layout_padding, set_layout_spacing, set_layout_align, insert_in_auto_layout, set_layout_wrap |
| Organizing | 5 | group_nodes, ungroup_nodes, flatten_node, set_parent, set_constraints |
| Variables | 3 | create_variable, set_variable_value, bind_variable |
| Navigation | 1 | zoom_to_node |

## Quick Start

```bash
# 1. Install & Build
npm install && npm run build

# 2. Start services (pick one)
npm run start:broker        # WebSocket broker only
npm run start:http          # HTTP bridge (start broker first)

# 3. Load plugin in Figma Desktop
#    Plugins → Development → Import manifest.json

# 4. Click "Connect" in plugin UI → copy the channel ID

# 5. Use with your AI tool (channel ID needed for join_channel)
```

## Build & Run Commands
- `npm run build` - Build everything
- `npm run build:server` - Build MCP server only
- `npm run build:plugin` - Build Figma plugin only
- `npm run start:broker` - Start WebSocket broker (port 3055)
- `npm run start:http` - Start HTTP bridge (port 3056)
- `npm run watch:plugin` - Watch mode for plugin development
- `npm run watch:server` - Watch mode for server development

## Cross-Platform Notes

All paths in config files use **relative paths** (e.g., `dist/server/index.js`).
- Works on Windows, macOS, and Linux without modification
- For Claude Desktop (requires absolute paths), get your path:
  - **Windows**: `echo %cd%\dist\server\index.js`
  - **Mac/Linux**: `echo $(pwd)/dist/server/index.js`

## Critical Build Constraints (DO NOT CHANGE!)

1. **Plugin target must be ES6** (`tsconfig.plugin.json`) - Figma's JS engine doesn't support ES2020+
2. **Plugin must be a single file, no imports** - Figma doesn't support CommonJS
3. **No spread operators in plugin** - ES6 target auto-transpiles to `Object.assign()`
4. **Use async Figma APIs** - `manifest.json` has `"documentAccess": "dynamic-page"`, so must use `figma.getNodeByIdAsync()` not `figma.getNodeById()`
5. **User-level permissions required** for Claude Code - see [docs/PERMISSIONS-GUIDE.md](docs/PERMISSIONS-GUIDE.md)
6. **All paths are relative** - No hardcoded absolute paths in config or docs

## Current State (Last Tested)

- All 72 tools built and compiled successfully
- Button component test passed (10 sequential commands: frame, fill, radius, auto-layout, padding, text, font weight, set_parent, text color, hug sizing)
- `getNodeByIdAsync` fix applied (required by `documentAccess: dynamic-page`)
- Broker on port 3055, HTTP bridge on port 3056
- Channel-based connections working (e.g., `figma-js49j`)

## How to Test

```bash
# 1. Start broker
npm run start:broker

# 2. Load plugin in Figma, click Connect, copy channel ID

# 3. Test via HTTP bridge
npm run start:http
curl -X POST http://localhost:3056/join-channel -H "Content-Type: application/json" -d "{\"channel\":\"YOUR-CHANNEL-ID\"}"
curl -X POST http://localhost:3056/command -H "Content-Type: application/json" -d "{\"command\":\"get_document_info\"}"
```

## Documentation
- [Quick Start](docs/QUICK-START.md) - 5-minute setup
- [Permissions Guide](docs/PERMISSIONS-GUIDE.md) - User-level permissions for Claude Code
- [MCP Connection Guide](docs/MCP-CONNECTION-GUIDE.md) - Configure any AI tool
- [For Other AI Tools](docs/FOR-OTHER-AI-TOOLS.md) - Integration guide for AI assistants
- [Figma MCP Comparison](docs/FIGMA-MCP-COMPARISON.md) - Compare our 3 configured MCP servers

## Design Principles
- Keep MCP tools focused and atomic
- Use JSON for all WebSocket messages
- Handle async operations properly (fonts, exports)
- Error messages should be actionable
- All config paths are relative for cross-platform portability
