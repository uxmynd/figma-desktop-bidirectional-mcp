# Claude Code Configuration

This directory contains Claude Code (VSCode extension) configuration files for this project.

## Files

### `mcp.json`
Configures three Figma MCP servers:
- **figma-custom** - Our channel-based WebSocket implementation (72 tools)
- **figma-desktop** - Official Figma MCP (http://127.0.0.1:3845/mcp)
- **figma-console** - Community 50+ tools (requires API token)

### `settings.json`
Pre-approves permissions for all three Figma MCP servers so you don't need to manually approve them each time.

## Setup

1. **Build the project**: `npm run build`
2. **Start broker**: `npm run start:broker`
3. **Load Figma plugin**: Import `manifest.json` in Figma Desktop
4. **Reload VSCode**: Ctrl+Shift+P → "Reload Window"
5. **Ready!** The Figma MCP tools should be available

## For Other AI Tools

These configuration files are specific to Claude Code. For other AI tools:
- See [docs/MCP-CONNECTION-GUIDE.md](../docs/MCP-CONNECTION-GUIDE.md)
- See [docs/FIGMA-MCP-COMPARISON.md](../docs/FIGMA-MCP-COMPARISON.md)
