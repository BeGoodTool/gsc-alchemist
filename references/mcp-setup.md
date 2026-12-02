# MCP Setup & Google Search Console Key Guide

This reference is used by [`SKILL.md`](../SKILL.md) during **Step 0 (First-run setup)** when one or more required MCP servers or Google Search Console credentials are missing.

## 1. Prerequisites check

Run these checks before installing or configuring MCP servers:

- **Node.js & `npx`** (required for `chrome-devtools-mcp`):
  ```bash
  node -v
  npx -v
  ```
- **`uv` / `uvx`** (required for `mcp-search-console` and `mcp-server-fetch`):
  ```bash
  uvx --version
  ```
  If `uv` / `uvx` is not installed:
  - **Windows (PowerShell):**
    ```powershell
    powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
    ```
  - **macOS / Linux:**
    ```bash
    curl -LsSf https://astral.sh/uv/install.sh | sh
    ```
  > ⚠️ **Windows PATH pitfall:** An IDE that was already open does not pick up the updated `PATH` after installing `uv`. Restarting only the MCP servers will fail with `ENOENT` / `uvx not found`. Either **fully quit and reopen the IDE**, or set `"command"` to the absolute path of `uvx.exe` (usually `C:\\Users\\<you>\\.local\\bin\\uvx.exe`; find it with `where.exe uvx` in a new terminal).
- **Google Chrome** (required for `chrome-devtools-mcp` live browser inspection).

> Ask for the user's explicit confirmation before running package-manager installers or writing host configuration files.

---

## 2. Download & authorize a Google Search Console Service Account key

If the user does not yet have a Google Search Console Service Account JSON key, guide them through these steps:

1. **Open Google Cloud Console**
   - Go to <https://console.cloud.google.com/> and select an existing project (or create a new project, e.g., `seo-mcp`).
2. **Enable the Google Search Console API**
   - Open **APIs & Services → Library** (<https://console.cloud.google.com/apis/library>).
   - Search for **Google Search Console API** and click **Enable**.
3. **Create a Service Account**
   - Open **IAM & Admin → Service Accounts** (<https://console.cloud.google.com/iam-admin/serviceaccounts>).
   - Click **Create Service Account**, enter a name (e.g., `gsc-mcp-reader`), and finish creation (no GCP project-level IAM role is required for Search Console API access).
4. **Download the JSON key file**
   - Click the newly created Service Account → open the **Keys** tab → **Add Key → Create new key → JSON** → **Create**.
   - Save the downloaded `.json` file **outside any git repository** (for example, `~/.config/gsc/service-account.json` on macOS/Linux or `C:\Users\<you>\.config\gsc\service-account.json` on Windows).
   - **Security reminder:** Never commit the JSON key to Git, never paste its private key contents into chat or reports, and if it must live inside a workspace directory, add it to `.gitignore` first.
5. **Grant access in Google Search Console**
   - Copy the Service Account's `client_email` address (looks like `gsc-mcp-reader@<project-id>.iam.gserviceaccount.com`).
   - Open [Google Search Console](https://search.google.com/search-console/) → select the target property → **Settings → Users and permissions → Add user**.
   - Paste the Service Account email and assign **Full** (or **Restricted** for read-only analytics) permission, then click **Add**.
6. **Confirm the property URL format**
   - Domain property: `sc-domain:example.com`
   - URL-prefix property: `https://example.com/`

> **Alternative (OAuth):** `mcp-search-console` also supports interactive Desktop OAuth via `GSC_OAUTH_CLIENT_SECRETS_FILE` instead of a Service Account. Service Account (`GSC_CREDENTIALS_PATH` + `GSC_SKIP_OAUTH="true"`) is recommended because it avoids recurring browser logins.

---

## 3. Configure the three required MCP servers

Always merge into the user's existing MCP configuration file—**never overwrite or remove unrelated MCP servers**. Replace `/ABSOLUTE/PATH/TO/service-account.json` with the user's actual key path (on Windows JSON, escape backslashes like `C:\\Users\\you\\.config\\gsc\\service-account.json` or use forward slashes `C:/Users/you/.config/gsc/service-account.json`).

> ⚠️ **The top-level JSON key differs by host — using the wrong one silently loads nothing:**
>
> | Host | Config file | Top-level key |
> |---|---|---|
> | VS Code / GitHub Copilot | `.vscode/mcp.json` or user `mcp.json` | `"servers"` |
> | Claude Code | `.mcp.json` | `"mcpServers"` |
> | Cursor / Windsurf / Claude Desktop | `.cursor/mcp.json`, etc. | `"mcpServers"` |
### Option A: VS Code / GitHub Copilot (`.vscode/mcp.json` or user `mcp.json`)

VS Code uses the top-level `"servers"` key:

```json
{
  "servers": {
    "gscServer": {
      "type": "stdio",
      "command": "uvx",
      "args": ["mcp-search-console"],
      "env": {
        "GSC_CREDENTIALS_PATH": "/ABSOLUTE/PATH/TO/service-account.json",
        "GSC_SKIP_OAUTH": "true"
      }
    },
    "fetch": {
      "type": "stdio",
      "command": "uvx",
      "args": ["mcp-server-fetch"]
    },
    "chrome-devtools": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest"]
    }
  }
}
```

### Option B: Claude Code (`.mcp.json` or CLI)

Using the Claude Code CLI (adds to current project or user scope):

```bash
claude mcp add gscServer -e GSC_CREDENTIALS_PATH=/ABSOLUTE/PATH/TO/service-account.json -e GSC_SKIP_OAUTH=true -- uvx mcp-search-console
claude mcp add fetch -- uvx mcp-server-fetch
claude mcp add chrome-devtools -- npx -y chrome-devtools-mcp@latest
```

Or in `.mcp.json` (uses the top-level `"mcpServers"` key):

```json
{
  "mcpServers": {
    "gscServer": {
      "command": "uvx",
      "args": ["mcp-search-console"],
      "env": {
        "GSC_CREDENTIALS_PATH": "/ABSOLUTE/PATH/TO/service-account.json",
        "GSC_SKIP_OAUTH": "true"
      }
    },
    "fetch": {
      "command": "uvx",
      "args": ["mcp-server-fetch"]
    },
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest"]
    }
  }
}
```

### Option C: Cursor (`.cursor/mcp.json` or `~/.cursor/mcp.json`) & other MCP hosts

Most other MCP hosts (Cursor, Windsurf, Claude Desktop) use the same `"mcpServers"` JSON format shown in Option B. On Windows, if `PYTHONIOENCODING` issues occur with `mcp-server-fetch`, add `"env": { "PYTHONIOENCODING": "utf-8" }`.

---

## 4. Reload and verify

After writing the configuration:

1. Ask the user to reload MCP servers (e.g., VS Code **MCP: List Servers → Restart**, or restart the agent session).
   - **Windows + `uv` installed during this setup:** a server reload is not enough. Ask the user to fully quit and reopen the IDE, or use the absolute `uvx.exe` path (see the PATH pitfall in Section 1).
2. Verify each capability:
   - **Search Console:** call `list_properties` (or equivalent) and confirm the target property appears.
   - **Web fetching:** confirm the `fetch` tool is available.
   - **Browser inspection:** confirm `chrome-devtools` tools (such as `navigate_page`, `evaluate_script`, `lighthouse_audit`) are available.
3. Once verified, proceed to **Step 1** in [`SKILL.md`](../SKILL.md).
