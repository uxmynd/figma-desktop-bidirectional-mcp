# MCP Permissions Guide for Beginners

**Problem**: "I configured `.claude/mcp.json` but the Figma tools don't show up!"

**Solution**: You need **user-level permissions** too!

## Understanding the Two-Level Setup

Think of it like a two-key safe:
1. **Project config** (`.claude/mcp.json`) = First key, tells Claude Code "these MCP servers exist"
2. **User permissions** (`~/.claude/settings.json`) = Second key, tells Claude Code "I approve running them"

Both keys are needed to open the safe (enable MCP tools).

## Why This Design?

**Security!** Imagine you clone a random project from GitHub:
- The project has `.claude/mcp.json` that defines MCP servers
- Without user-level approval, those servers could run automatically
- This could be dangerous if the project is malicious

**Solution**: You must explicitly approve each MCP server in your personal settings.

---

## Step-by-Step: Granting Permissions

### Step 1: Find Your User Settings File

**Windows**:
```
C:\Users\YourUsername\.claude\settings.json
```

**Mac/Linux**:
```
~/.claude/settings.json
```

**How to open**:
- Windows: Press `Win+R`, type `%USERPROFILE%\.claude`, press Enter
- Mac: Open Terminal, type `open ~/.claude`
- Or use any text editor (Notepad, VS Code, etc.)

### Step 2: Edit the File

Your `settings.json` might look like this:
```json
{
  "permissions": {
    "allow": [
      "WebFetch(domain:github.com)"
    ]
  }
}
```

**Add the Figma MCP servers**:
```json
{
  "permissions": {
    "allow": [
      "WebFetch(domain:github.com)",
      "mcp__figma-custom",
      "mcp__figma-desktop",
      "mcp__figma-console"
    ]
  }
}
```

### Step 3: Save and Reload

1. **Save** the file (Ctrl+S)
2. **Reload VSCode**:
   - Press `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)
   - Type "Reload Window"
   - Press Enter

### Step 4: Verify

Ask Claude Code:
> "List the available Figma MCP tools"

You should see tools like `get_document_info`, `create_frame`, etc.

---

## Permission Format Explained

```json
"mcp__figma-custom"
```

Breaking it down:
- `mcp__` = Prefix for all MCP servers (required)
- `figma-custom` = The server name from `.claude/mcp.json`

**Match the names exactly!** If your `.claude/mcp.json` has:
```json
{
  "mcpServers": {
    "my-server": { ... }
  }
}
```

Then your permission should be: `"mcp__my-server"`

---

## Common Mistakes

### ❌ Wrong: Only editing project config
```
✅ Created .claude/mcp.json
❌ Forgot to update ~/.claude/settings.json
Result: Tools don't appear
```

### ❌ Wrong: Typo in permission name
```json
"allow": [
  "mcp__figma_custom"  // ❌ Wrong: underscore instead of dash
]
```

Should be:
```json
"allow": [
  "mcp__figma-custom"  // ✅ Correct: matches the server name
]
```

### Wrong: Adding to wrong settings file
```
Wrong:   <project-folder>/.claude/settings.json (project-level)
Correct: C:\Users\YourName\.claude\settings.json (Windows user-level)
         ~/.claude/settings.json (Mac/Linux user-level)
```

---

## Alternative: Approval Prompts

**Don't want to edit settings manually?**

When you first try to use a Figma MCP tool:
1. Claude Code will show a permission prompt
2. Click **"Allow"** for each MCP server
3. Permissions are automatically added to your user settings

**Downside**: You have to approve each server one-by-one as you encounter them.

---

## For Other AI Tools

This two-level setup is **specific to Claude Code**. Other tools handle it differently:

**Claude Desktop**: Only needs config file (no separate permissions)
```
%APPDATA%\Claude\claude_desktop_config.json (Windows)
~/Library/Application Support/Claude/claude_desktop_config.json (Mac)
```

**Cursor**: Similar to Claude Code (project config + permissions)

**Aider**: Single config file or command-line flags (no separate permissions)

See [MCP-CONNECTION-GUIDE.md](MCP-CONNECTION-GUIDE.md) for tool-specific details.

---

## Troubleshooting Checklist

- [ ] ✅ Broker running (`npm run start:broker`)
- [ ] ✅ Figma plugin loaded and connected (green checkmark)
- [ ] ✅ `.claude/mcp.json` exists in project root
- [ ] ✅ User-level `~/.claude/settings.json` has MCP permissions
- [ ] ✅ Permission names match server names exactly
- [ ] ✅ VSCode reloaded after editing settings

**All checked?** The tools should work!

---

## Still Not Working?

1. **Check for typos**: Server names are case-sensitive and must match exactly
2. **Check JSON syntax**: Use a JSON validator if unsure
3. **Restart VSCode entirely**: Sometimes a full restart helps
4. **Check the logs**: VSCode Developer Tools (Help → Toggle Developer Tools)

---

## Summary for Absolute Beginners

**What**: You need to approve MCP servers in your personal settings

**Where**: `C:\Users\YourName\.claude\settings.json` (Windows) or `~/.claude/settings.json` (Mac/Linux)

**What to add**:
```json
"mcp__figma-custom",
"mcp__figma-desktop",
"mcp__figma-console"
```

**When**: After cloning the project, before using Figma tools

**Why**: Security! Prevents untrusted MCP servers from running automatically

---

**Questions?** See [QUICK-START.md](QUICK-START.md) or [MCP-CONNECTION-GUIDE.md](MCP-CONNECTION-GUIDE.md)
