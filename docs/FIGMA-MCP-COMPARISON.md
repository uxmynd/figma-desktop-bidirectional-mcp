# Figma MCP Servers - Comparison & Setup

There are **three** Figma MCP servers you can use. Each has different capabilities and use cases.

## Quick Comparison

| Feature | Our Custom MCP | Official Figma Desktop | Figma Console MCP |
|---------|----------------|----------------------|-------------------|
| **Type** | Custom WebSocket (channel-based) | Official HTTP | Community NPM |
| **Setup** | Build + Broker + Plugin | Figma Desktop running | NPX install |
| **Tools** | 72 tools | Selection-based design | 50+ tools |
| **Canvas Editing** | Yes | Yes | Yes |
| **Read Design Data** | Yes | Yes | Yes |
| **Components** | Yes (create, list, instantiate) | Yes | Yes |
| **Variables** | Yes (create, set, bind) | Yes | Yes |
| **Screenshots/Export** | Yes (export_node: PNG/SVG/PDF) | Yes | Yes |
| **Auto-Layout** | Yes (8 tools) | Yes | Yes |
| **Text Control** | Yes (8 tools: family, size, weight, style, align, etc.) | Yes | Yes |
| **Effects** | Yes (shadows, blur, opacity, blend modes) | Yes | Limited |
| **Requires Token** | No | No | Yes |
| **Internet** | No | No | Optional |
| **Connection** | Channel-based (multi-session) | Direct HTTP | API token |
| **HTTP API** | Yes (port 3056 bridge) | No | No |

## 1. Our Custom Figma MCP (figma-custom)

**What we built in this project** - a channel-based WebSocket MCP server with 72 tools for comprehensive Figma control.

### Architecture
```
AI Assistant -> MCP Server (stdio) -> WebSocket Broker (port 3055) -> Figma Plugin -> Figma API
                                           ^
              HTTP Bridge (port 3056) -----+  (alternative for non-MCP tools)
```

### Channel System
- Plugin generates a unique channel ID on connect (e.g., `figma-a3f7k`)
- MCP server joins channel via `join_channel` tool
- Broker routes messages only within the same channel
- Multiple AI sessions can run simultaneously on separate channels

### Setup
```bash
# 1. Build project
npm run build

# 2. Start broker
npm run start:broker

# 3. Load plugin in Figma Desktop
# Plugins -> Development -> Import plugin from manifest

# 4. Click Connect in plugin UI, copy channel ID

# 5. AI assistant calls join_channel with copied ID

# Already configured in .claude/mcp.json
```

### Available Tools (72)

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

### Use When
- Need full programmatic Figma control (72 tools)
- Custom Figma workflows and automation
- Offline development (no API token needed)
- Multi-session support via channel system
- Non-MCP tools need access (HTTP bridge on port 3056)
- Building complex UI components (auto-layout, components, variables)

### Configuration
```json
{
  "figma-custom": {
    "command": "node",
    "args": ["dist/server/index.js"]
  }
}
```

---

## 2. Official Figma Desktop MCP (figma-desktop)

**Figma's official MCP server** - runs through Figma Desktop app.

### Setup
1. **Enable in Figma Desktop**:
   - Figma -> Preferences -> Beta features -> Enable "Model Context Protocol"
2. **Restart Figma Desktop**
3. Server auto-starts at `http://127.0.0.1:3845/mcp`
4. Already configured in `.claude/mcp.json`

### Features
- Selection-based design understanding
- Generate React components from selections
- Read design tokens, variables, styles
- Component libraries
- Full design system access

### Use When
- Need official Figma support
- Working with design systems
- Generating code from designs
- Production workflows

### Configuration
```json
{
  "figma-desktop": {
    "url": "http://127.0.0.1:3845/mcp"
  }
}
```

### Documentation
- [Official Guide](https://developers.figma.com/docs/figma-mcp-server/)
- [Desktop Setup](https://help.figma.com/hc/en-us/articles/35281186390679)

---

## 3. Figma Console MCP (figma-console)

**Community-built 50+ tool powerhouse** - by southleft

### Setup
1. **Get Figma API Token**:
   - Figma -> Settings -> Personal Access Tokens -> Generate
   - Copy token (starts with `figd_`)
2. **Update `.claude/mcp.json`**:
   - Replace `YOUR_TOKEN_HERE` with your token
3. Server auto-installs via NPX

### Features (50+ tools)
- Console debugging (logs, errors, stack traces)
- Screenshots of any node
- Design extraction (variables, components, styles)
- Design creation (frames, shapes, text)
- Variable management (CRUD operations)
- Advanced `figma_execute` for arbitrary code

### Use When
- Need console debugging in Figma
- Debugging Figma plugins
- Extracting design data at scale
- Need arbitrary code execution via `figma_execute`

### Configuration
```json
{
  "figma-console": {
    "command": "npx",
    "args": ["-y", "figma-console-mcp@latest"],
    "env": {
      "FIGMA_ACCESS_TOKEN": "figd_YOUR_ACTUAL_TOKEN"
    }
  }
}
```

### Documentation
- [GitHub Repo](https://github.com/southleft/figma-console-mcp)
- [NPM Package](https://www.npmjs.com/package/figma-console-mcp)

---

## Which Should I Use?

### For Full Programmatic Control
-> **Our Custom MCP** (`figma-custom`)
- 72 tools covering all Figma operations
- No token needed, fully local
- Channel-based multi-session support
- HTTP bridge for non-MCP tools
- Components, variables, auto-layout, effects, text control

### For Production & Design Systems
-> **Official Figma Desktop** (`figma-desktop`)
- Official support from Figma
- Best design system integration
- Component and variable access
- Code generation from designs

### For Debugging & Arbitrary Code
-> **Figma Console MCP** (`figma-console`)
- 50+ tools with console debugging
- `figma_execute` for arbitrary code
- Screenshots and debugging
- Maximum flexibility for advanced use cases

### Use All Three!
They can coexist in your `.claude/mcp.json` - use each for different tasks:
- Custom: Full Figma control, building UI, offline work
- Desktop: Design system work, code generation
- Console: Debugging, arbitrary code execution

---

## Current Configuration

Your `.claude/mcp.json` already includes all three:

```json
{
  "mcpServers": {
    "figma-custom": { ... },      // Our implementation (72 tools)
    "figma-desktop": { ... },     // Official Figma
    "figma-console": { ... }      // Community 50+ tools
  }
}
```

## Enabling Each Server

After updating `.claude/mcp.json`:

1. **Reload VSCode** (Ctrl+Shift+P -> "Reload Window")
2. **You'll be prompted** to allow each MCP server
3. **Approve the ones you want** to use

You can enable 1, 2, or all 3 - they won't conflict.

## Testing Each Server

### Test Custom MCP:
```
You: "Join Figma channel figma-XXXXX"  (first, always)
You: "Using figma-custom, get my document info"
You: "Create a blue rectangle with 8px corner radius"
You: "List all local components"
```

### Test Official Desktop:
```
You: "Using figma-desktop, analyze my current selection"
```

### Test Console MCP:
```
You: "Using figma-console, take a screenshot of node 123:456"
```

---

## Sources

- [Official Figma MCP Docs](https://developers.figma.com/docs/figma-mcp-server/)
- [Desktop Server Setup](https://developers.figma.com/docs/figma-mcp-server/local-server-installation/)
- [Figma Console MCP GitHub](https://github.com/southleft/figma-console-mcp)
- [Figma MCP Blog Post](https://www.figma.com/blog/introducing-figma-mcp-server/)
- [Claude Code + Figma Guide](https://www.builder.io/blog/claude-code-figma-mcp-server)

---

**Last Updated**: February 2026
