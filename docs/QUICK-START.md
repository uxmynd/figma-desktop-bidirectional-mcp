# Quick Start Guide - 5 Minutes to Working Setup

## TL;DR

```bash
# 1. Install & Build
npm install
npm run build

# 2. Start Broker (keep running)
npm run start:broker

# 3. Load plugin in Figma
# Figma -> Plugins -> Development -> Import plugin from manifest -> Select manifest.json

# 4. Click "Connect" in plugin UI -> Copy the channel ID

# 5. Configure your AI tool (see below)

# 6. First AI command: join_channel with your channel ID
# Then test: "Get my Figma document info"
```

## Step-by-Step

### 1. Build the Project (One-Time Setup)

```bash
cd figma-plugin
npm install
npm run build
```

**What this does**:
- Installs MCP SDK and dependencies
- Compiles TypeScript to JavaScript
- Creates `dist/server/` (MCP server, broker, HTTP bridge) and `dist/code.js` (Figma plugin)

### 2. Start the WebSocket Broker

**Option A: npm script**
```bash
npm run start:broker
```

**Option B: Direct**
```bash
node dist/server/broker.js
```

**Option C: Windows batch file**
Double-click `start-broker.bat`

**Expected Output**:
```
[Broker] WebSocket server started on ws://localhost:3055
[Broker] Waiting for connections...
```

**Keep this terminal window open!** The broker must stay running.

### 3. Load the Figma Plugin and Connect

1. Open **Figma Desktop** (not browser)
2. Open any document or create new one
3. **Plugins** -> **Development** -> **Import plugin from manifest...**
4. Navigate to project folder and select `manifest.json`
5. **Plugins** -> **Development** -> **Figma MCP Plugin** -> Click to run
6. Plugin window opens with a **Connect** button
7. Click **Connect** - the plugin connects to the broker
8. A **channel ID** appears (e.g., `figma-a3f7k`)
9. Click **Copy** to copy the channel ID to your clipboard

**Broker console** should now show:
```
[Broker] New connection received
[Broker] Figma Plugin connected
```

### 4. Configure Your AI Coding Assistant

#### Claude Code (VSCode)

**Already Done**: `.claude/mcp.json` is already in the project.

**CRITICAL STEP FOR BEGINNERS**: You MUST grant user-level permissions!

The project has MCP configuration files, but **Claude Code also needs user-level permission approval**:

**Step A: Locate your user settings file**:
- **Windows**: `C:\Users\YourUsername\.claude\settings.json`
- **Mac**: `~/.claude/settings.json`
- **Linux**: `~/.claude/settings.json`

**Step B: Add these lines to the `"allow"` array**:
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

**Why this is needed**: Project-level config tells Claude Code where the MCP servers are, but user-level permissions tell it you approve running them.

**Alternative**: If you don't want to edit manually, when you first use a Figma tool, Claude Code will prompt you to approve each MCP server. Click "Allow".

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

Then reload VSCode window (Ctrl+Shift+P -> "Reload Window")

#### Claude Desktop

Edit `claude_desktop_config.json`:

**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
**Mac**: `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["C:\\FULL\\PATH\\TO\\figma-plugin\\dist\\server\\index.js"]
    }
  }
}
```

**Important**: Claude Desktop requires full absolute paths. Get yours with:
- **Windows**: `echo %cd%\dist\server\index.js`
- **Mac/Linux**: `echo $(pwd)/dist/server/index.js`

Then restart Claude Desktop.

#### Other Tools

See [MCP-CONNECTION-GUIDE.md](./MCP-CONNECTION-GUIDE.md) for Cursor, Aider, Windsurf, etc.

### 5. Join the Channel and Test

**First command** - tell your AI assistant to join the channel:

> "Join Figma channel figma-XXXXX" (paste your channel ID)

The AI calls `join_channel` with your channel ID. After joining, all 71 other tools become available.

**Then test with**:

> "Get my Figma document info"

> "What's in my Figma canvas?"

> "Create a blue rectangle"

**Expected**: AI returns JSON with document info or creates elements in Figma.

**Broker console** should show:
```
[Broker] Routing command: get_document_info
[Broker] Routing response for: abc-123
```

## Quick Start with HTTP Bridge (Alternative)

If you want to test without an AI assistant, use the HTTP bridge:

```bash
# Terminal 1: Start broker
npm run start:broker

# Terminal 2: Start HTTP bridge
npm run start:http

# Or start both at once (Windows):
npm run start:all
```

Then use curl or any HTTP client:

```bash
# Join the channel (replace with your channel ID from the plugin)
curl -X POST http://localhost:3056/join-channel -H "Content-Type: application/json" -d "{\"channel\":\"figma-XXXXX\"}"

# Get document info
curl -X POST http://localhost:3056/command -H "Content-Type: application/json" -d "{\"command\":\"get_document_info\"}"

# Create a rectangle
curl -X POST http://localhost:3056/command -H "Content-Type: application/json" -d "{\"command\":\"create_rectangle\",\"params\":{\"x\":100,\"y\":100,\"width\":200,\"height\":150}}"
```

## Verification Checklist

Run through this checklist if something doesn't work:

- [ ] **Build completed**: `dist/server/index.js` exists
- [ ] **Broker running**: Terminal shows "WebSocket server started"
- [ ] **Plugin loaded**: Figma shows plugin in Development menu
- [ ] **Plugin connected**: Clicked Connect, channel ID is displayed
- [ ] **Channel ID copied**: You have the `figma-XXXXX` ID ready
- [ ] **AI configured**: MCP config file created with correct path
- [ ] **AI restarted**: Reloaded VSCode or restarted Claude Desktop
- [ ] **Channel joined**: AI called `join_channel` with the channel ID

**All checked?** You're ready to go!

## Common Issues

### "Figma plugin not connected"

- Start broker FIRST: `npm run start:broker`
- Then load plugin in Figma and click **Connect**
- Look for the channel ID in the plugin UI

### "Not joined to a channel" or commands fail

- Make sure the AI called `join_channel` with the correct channel ID
- If the plugin reconnected, you may need a new channel ID
- Click **Connect** again in the plugin, copy the new ID, and rejoin

### Tools Don't Appear in AI Assistant

- Check MCP config has correct path (absolute for Claude Desktop, relative for VSCode)
- Restart your AI assistant after config changes
- For Claude Code: Reload VSCode window (Ctrl+Shift+P -> "Reload Window")

### Syntax Errors in Plugin

- Plugin must be ES6 compatible (already configured)
- Rebuild if you changed source: `npm run build:plugin`
- Reload plugin in Figma after rebuild

### Port 3055 Already in Use

```bash
# Windows: Find and kill process
netstat -ano | findstr :3055
taskkill /PID <number> /F

# Mac/Linux
lsof -ti:3055 | xargs kill -9
```

Then restart broker.

## File Structure After Setup

```
figma-plugin/
├── .claude/
│   └── mcp.json              <- Claude Code config (already included)
├── dist/
│   ├── server/
│   │   ├── index.js          <- MCP server (entry point)
│   │   ├── broker.js         <- WebSocket broker
│   │   ├── http-bridge.js    <- HTTP REST bridge
│   │   └── websocket.js      <- WebSocket client
│   ├── code.js               <- Figma plugin code
│   └── ui.html               <- Plugin UI
├── manifest.json             <- Import this in Figma
├── start-broker.bat          <- Windows: start broker
├── start-http-bridge.bat     <- Windows: start HTTP bridge
└── docs/                     <- You are here
```

## What's Happening Behind the Scenes

1. **Broker** starts and listens on port 3055
2. **Figma plugin** connects to broker via WebSocket when you click **Connect**
3. **Plugin generates** a unique channel ID (e.g., `figma-a3f7k`) and displays it
4. **You copy** the channel ID and give it to your AI assistant
5. **AI assistant** starts MCP server when you call a tool
6. **MCP server** connects to broker and calls `join_channel` with your channel ID
7. **Broker routes** messages between MCP server and plugin on the same channel
8. **Your command** travels: AI -> MCP -> Broker -> Plugin -> Figma
9. **Response** travels back: Figma -> Plugin -> Broker -> MCP -> AI

The broker is the "message router" and the channel system ensures your messages only go to your plugin instance (multiple sessions can run simultaneously).

## Example Session

```
Terminal 1:
$ npm run start:broker
[Broker] WebSocket server started on ws://localhost:3055
[Broker] Waiting for connections...
[Broker] Figma Plugin connected         <- Plugin loaded & Connect clicked
[Broker] MCP Server connected           <- First AI command sent
[Broker] Channel figma-a3f7k joined     <- join_channel called
[Broker] Routing command: create_frame  <- AI asked to create frame
[Broker] Routing response for: 1a2b3c  <- Figma responded with result
```

```
VSCode / Claude Code:
You: "Join Figma channel figma-a3f7k"
Claude: *calls join_channel tool*
Claude: "I've joined channel figma-a3f7k. I can now control your Figma document."

You: "Create a blue rectangle"
Claude: *calls create_rectangle tool*
Claude: "I've created a blue rectangle at (0, 0) with ID: 123:456"
```

```
Figma Desktop:
[Blue rectangle appears on canvas]
[Plugin shows channel ID: figma-a3f7k]
```

## What You Can Do (72 Tools)

With all 72 tools, you can ask your AI assistant to:

- **Create**: frames, rectangles, ellipses, lines, polygons, stars, text, components, sections
- **Read**: document info, selections, node details, components, styles, variables
- **Transform**: move, resize, rotate, rename, clone, delete, show/hide, lock/unlock
- **Style**: fill colors, gradients, image fills, strokes, opacity, corner radius, blend modes
- **Effects**: drop shadows, inner shadows, blur
- **Text**: font family, size, weight, style, content, alignment, line height, letter spacing
- **Layout**: auto-layout, padding, spacing, alignment, sizing, wrapping
- **Organize**: group, ungroup, flatten, reparent, constraints
- **Variables**: create, set values, bind to nodes
- **Navigate**: zoom to any node
- **Export**: export nodes as PNG, SVG, or PDF

## Next Steps

- Read [MCP-CONNECTION-GUIDE.md](./MCP-CONNECTION-GUIDE.md) for detailed configuration
- See [FIGMA-MCP-COMPARISON.md](./FIGMA-MCP-COMPARISON.md) to compare all three MCP servers
- See [TESTING-CHECKLIST.md](../TESTING-CHECKLIST.md) for comprehensive testing
- Check [CLAUDE.md](../CLAUDE.md) for project architecture

## Getting Help

1. Check broker logs for connection status
2. Check Figma plugin console (Plugins -> Development -> Open Console)
3. Verify all files in `dist/` are recent (rebuild if needed)
4. Review this guide's "Verification Checklist" section

## Credits

Built from scratch, inspired by:
- [figma-console-mcp](https://github.com/southleft/figma-console-mcp) by southleft
- [claude-talk-to-figma-mcp](https://github.com/arinspunk/claude-talk-to-figma-mcp) by arinspunk
