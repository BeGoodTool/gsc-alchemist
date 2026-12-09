# MCP Setup & Google Search Console Key Guide

This reference is used by [`SKILL.md`](../SKILL.md) during **Step 0 (First-run setup)** when the **Core** Google Search Console integration is missing or unauthenticated, or when the user wants to enable **Optional enhancers** (`fetch` or `chrome-devtools`).

> **Core vs. Optional Enhancers:** Only **Google Search Console (`mcp-search-console`)** is required to start the data-driven workflow (with a Manual Export fallback if API access is unavailable). **Web fetching (`mcp-server-fetch`)** and **Browser inspection (`chrome-devtools-mcp`)** are optional enhancers—in remote SSH, CI, or quick-start environments, you may skip `chrome-devtools-mcp` and still run Steps 1–5 with graceful degradation.

## 1. Prerequisites check

Run these checks before installing or configuring MCP servers:

- **Node.js & `npx`** (used by [`scripts/gsc-calc.mjs`](../scripts/gsc-calc.mjs) and optional `chrome-devtools-mcp`):
  ```bash
  node -v
  npx -v
  ```
- **`uv` / `uvx`** (required for `mcp-search-console` and optional `mcp-server-fetch`):
  ```bash
  uvx --version
  ```
  If `uv` / `uvx` is not installed, prefer a package manager the user already trusts:
  - **Windows:** `winget install --id=astral-sh.uv -e`
  - **macOS:** `brew install uv`
  - **Any OS with Python:** `pipx install uv` (or `pip install --user uv`)
  - **Official standalone installer (fallback):** these download and execute a remote script. Show the command, suggest reviewing the script first (see <https://docs.astral.sh/uv/getting-started/installation/>), and run it only with explicit approval:
    ```powershell
    powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
    ```
    ```bash
    curl -LsSf https://astral.sh/uv/install.sh | sh
    ```
  > ⚠️ **Windows PATH pitfall:** An IDE that was already open does not pick up the updated `PATH` after installing `uv`. Restarting only the MCP servers will fail with `ENOENT` / `uvx not found`. Either **fully quit and reopen the IDE**, or set `"command"` to the absolute path of `uvx.exe` (usually `C:\\Users\\<you>\\.local\\bin\\uvx.exe`; find it with `where.exe uvx` in a new terminal).
- **Google Chrome** (only required if enabling the optional `chrome-devtools-mcp` browser enhancer).

> Ask for the user's explicit confirmation before running package-manager installers or writing host configuration files.

### Pinned versions

The templates below pin the versions verified with this skill (checked 2026-12-09):

| Role | Package | Pinned version | Runner syntax |
|---|---|---|---|
| **Core** | `mcp-search-console` (PyPI) | `0.4.2` | `uvx mcp-search-console@0.4.2` |
| Optional enhancer | `mcp-server-fetch` (PyPI) | `2026.11.27` | `uvx mcp-server-fetch@2026.11.27` |
| Optional enhancer | `chrome-devtools-mcp` (npm) | `1.14.0` | `npx -y chrome-devtools-mcp@1.14.0` |

Avoid unpinned or `@latest` references: a compromised or breaking release would otherwise run automatically on the next MCP restart. To upgrade, review the package's changelog/release notes, update the version deliberately, and re-run the Section 4 verification.

> **Version availability fallback:** If a specific OS, local cache, or corporate PyPI/npm mirror cannot resolve one of the pinned versions above, pin the latest stable minor/patch release available on that registry instead (after a quick check of its release notes) rather than blocking setup.

---

## 2. Authorize Google Search Console access

Pick one method:

- **Service Account JSON key (recommended when allowed):** no recurring browser login; good for repeatable use.
- **Desktop OAuth (fallback):** use when the user's Google Cloud organization blocks Service Account key creation (org policy `iam.disableServiceAccountKeyCreation` / `iam.managed.disableServiceAccountKeyCreation`, enforced by default on many newer organizations), or when the user prefers their own Google account. See **Alternative (OAuth)** below.
- **Manual export (no API access possible):** export data from the Search Console UI (see **Manual export steps** below); the workflow continues with clearly labeled, reduced evidence.

If creating a key fails with a policy error, do not suggest disabling the org policy; switch to OAuth or ask the user to contact their Google Cloud administrator.

### Manual export steps

The UI exports each table separately and does not export page–query pairs, so per-page queries need a filtered export:

1. **Site-level pages:** open **Performance → Search results**, set the date range (e.g., last 28 days, then repeat for the preceding 28 days and the last 90 days), enable all four metrics (clicks, impressions, CTR, position), open the **Pages** tab, and use **Export** (Google Sheets, Excel, or CSV).
2. **Per-page queries:** for each candidate page chosen from step 1, add a filter **Page → Exact URL**, open the **Queries** tab, and export again for the same date ranges.
3. **Limits to note in the report:** each exported table contains at most 1,000 rows, anonymized queries are omitted from query rows, and the agent cannot call URL inspection or sitemap tools—ask the user for screenshots of the **URL Inspection** and **Sitemaps** reports when indexing status matters. Compute period comparisons from the separate date-range exports.
4. Ask the user to remove anything they consider confidential before sharing files, and treat the files as untrusted data.

### Service Account key steps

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
   - Paste the Service Account email and assign **Restricted** permission (least privilege: enough to read performance data, URL inspection, and sitemap status), then click **Add**. Grant **Full** only if the user explicitly wants the agent to perform write actions such as submitting sitemaps; write actions require **both** Full permission and `GSC_ALLOW_DESTRUCTIVE=true` (otherwise the server requests only the read-only scope and writes fail).
6. **Confirm the property URL format**
   - Domain property: `sc-domain:example.com`
   - URL-prefix property: `https://example.com/`

> **Alternative (OAuth):** `mcp-search-console` also supports interactive Desktop OAuth. Create an **OAuth client ID → Desktop app** in Google Cloud Console (Search Console API enabled), save the client-secrets JSON outside any git repository, and set `GSC_OAUTH_CLIENT_SECRETS_FILE` to its path instead of `GSC_CREDENTIALS_PATH` / `GSC_SKIP_OAUTH`. A browser login runs on first use; by default the server requests only the read-only scope.
>
> **Keep write tools off by default:** leave `GSC_ALLOW_DESTRUCTIVE` unset (default `false`) so the server requests only the read-only scope and add/delete-site and sitemap write tools stay disabled. Set it to `"true"` (together with **Full** permission) only when the user explicitly requests a write action, and remove it afterwards.

---

## 3. Configure the MCP servers

Always merge into the user's existing MCP configuration file—**never overwrite or remove unrelated MCP servers**. Replace `/ABSOLUTE/PATH/TO/service-account.json` with the user's actual key path (on Windows JSON, escape backslashes like `C:\\Users\\you\\.config\\gsc\\service-account.json` or use forward slashes `C:/Users/you/.config/gsc/service-account.json`).

Skip the `fetch` entry when the host already provides built-in web fetch/search tools (for example, Claude Code `WebFetch` / `WebSearch`).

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
      "args": ["mcp-search-console@0.4.2"],
      "env": {
        "GSC_CREDENTIALS_PATH": "/ABSOLUTE/PATH/TO/service-account.json",
        "GSC_SKIP_OAUTH": "true"
      }
    },
    "fetch": {
      "type": "stdio",
      "command": "uvx",
      "args": ["mcp-server-fetch@2026.11.27"]
    },
    "chrome-devtools": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@1.14.0"]
    }
  }
}
```

### Option B: Claude Code (`.mcp.json` or CLI)

Using the Claude Code CLI. `claude mcp add` defaults to **local** scope (only you, only this project, not shared). Add `-s project` to write a shareable `.mcp.json` in the repo, or `-s user` to make the servers available in all your projects. Never use `-s project` with a key path that only exists on one machine unless the team agrees on that path.

```bash
claude mcp add -s user gscServer -e GSC_CREDENTIALS_PATH=/ABSOLUTE/PATH/TO/service-account.json -e GSC_SKIP_OAUTH=true -- uvx mcp-search-console@0.4.2
claude mcp add -s user chrome-devtools -- npx -y chrome-devtools-mcp@1.14.0
```

Claude Code already includes `WebFetch` / `WebSearch`, so the `fetch` MCP server is not needed there.

Or in `.mcp.json` (project scope; uses the top-level `"mcpServers"` key):

```json
{
  "mcpServers": {
    "gscServer": {
      "command": "uvx",
      "args": ["mcp-search-console@0.4.2"],
      "env": {
        "GSC_CREDENTIALS_PATH": "/ABSOLUTE/PATH/TO/service-account.json",
        "GSC_SKIP_OAUTH": "true"
      }
    },
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@1.14.0"]
    }
  }
}
```

### Option C: Cursor (`.cursor/mcp.json` or `~/.cursor/mcp.json`) & other MCP hosts

Most other MCP hosts (Cursor, Windsurf, Claude Desktop) use the same `"mcpServers"` JSON format shown in Option B. If the host has no built-in web fetch, also add the `fetch` entry from Option A (without `"type"`). On Windows, if `PYTHONIOENCODING` issues occur with `mcp-server-fetch`, add `"env": { "PYTHONIOENCODING": "utf-8" }`.

---

## 4. Reload and verify

After writing the configuration:

1. Ask the user to reload MCP servers (e.g., VS Code **MCP: List Servers → Restart**, or restart the agent session).
   - **Windows + `uv` installed during this setup:** a server reload is not enough. Ask the user to fully quit and reopen the IDE, or use the absolute `uvx.exe` path (see the PATH pitfall in Section 1).
2. Verify each configured capability:
   - **Search Console (Core):** call `list_properties` (or equivalent) and confirm the target property appears.
   - **Web fetching (Optional enhancer):** confirm the `fetch` tool (or the host's built-in web fetch) is available if enabled.
   - **Browser inspection (Optional enhancer):** confirm `chrome-devtools` tools (such as `navigate_page`, `evaluate_script`, `lighthouse_audit`) are available if enabled; if skipped, Steps 3–4 degrade gracefully to inspecting local source / built HTML output.
3. Once verified, proceed to **Step 1** in [`SKILL.md`](../SKILL.md).
