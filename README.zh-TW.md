# GSC Alchemist｜繁體中文使用說明

![GSC Alchemist：把埋沒的 GSC 曝光轉成黃金流量](https://raw.githubusercontent.com/BeGoodTool/gsc-alchemist/assets/cover.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Agent Skills](https://img.shields.io/badge/Agent_Skills-Compatible-blue)](https://agentskills.io/specification)
[![MCP Powered](https://img.shields.io/badge/MCP-GSC%20%7C%20Fetch%20%7C%20DevTools-green)](#安裝與首次設定引導)

[English](./README.md) | 繁體中文

**把埋沒在 Google Search Console 裡的曝光轉成黃金流量。**

這是一個由 [BeGoodTool](https://github.com/BeGoodTool) 開源維護的可攜式 [Agent Skills](https://agentskills.io/specification)，讓 AI Agent 成為你的**數據驅動技術 SEO、GEO（AI Overviews 引用優化）與 CTR 優化助手**——從自動檢查並協助安裝 MCP、排除品牌詞干擾後用 Google Search Console 找出「黃金潛力頁」與「流量衰退頁」、檢查收錄與關鍵字互蝕、診斷 AI Overviews 引用與標題改寫、產出在地化文案／GEO 摘要／站內強勢頁內鏈／Schema 草案，到驗證輸出並在 28 天後用**舊詞群組鎖定（Query-Locked）＋對照組（Control Group）**科學驗收，形成完整閉環。

本 Skill 不限網站領域與規模（部落格、電商、SaaS、內容站、線上工具站皆適用），不綁定特定技術棧（SSR、靜態／SSG、SPA 皆可），也支援各種語系與常見 Agent 平台。

```bash
npx skills add BeGoodTool/gsc-alchemist
```

## 這個 Skill 具體幫你做什麼？

> **煉金流程：** `意圖分流` → `0. MCP 設定` → `1. GSC 黃金潛力頁` → `2. AIO、SERP 與競品` → `3. 原始碼、GEO 與內鏈` → `4. 驗證與舊詞快照` → `5. 28 天雙軌驗收`

內建**快速路徑意圖分流表（Fast-Path Intent Router）**，避免重複任務浪費 Token：全站挖寶跑 `Step 0 → 3`；指定單頁健檢（例如「幫我查 `/pricing`」）跳過全站掃描直接診斷；下個月回來問「幫我驗收上個月改的成效」，會直接讀 `docs/seo-changelog.md` 跳進 `Step 5`。**在未經你同意前，只做診斷與提案，絕不擅自改動程式碼。**

### Step 0：首次使用檢查與優雅降級（Graceful Degradation）
- 將工具分為 **Core（核心：Search Console）** 與 **Optional Enhancers（進階強化：網頁擷取、瀏覽器實測）**。若平台已內建網頁擷取（例如 Claude Code 的 `WebFetch`），就不會另外安裝 `fetch` MCP。
- **沒裝 Chrome DevTools 也能直接跑：** 在遠端 SSH、CI 環境，或只想先用 GSC 數據改標題的首次試用情境下，不會被卡在 Step 0；Step 3～4 會自動降級改檢視本機專案原始碼或靜態建置產物（例如 `dist/*.html`），並在報告第 6 節誠實標註 `Browser render & Lighthouse check: skipped`。
- 若缺少 Search Console 或尚未設定憑證，Agent 會自動讀取 [`references/mcp-setup.md`](./references/mcp-setup.md)：
  1. 檢查本機前置工具（`node`/`npx`、`uv`/`uvx`，以及選用的 Google Chrome），缺少時優先建議用套件管理器（`winget`／`brew`／`pipx`）安裝，而不是直接執行遠端安裝腳本。
  2. **引導設定 GSC 存取權**：建立 Service Account、下載 JSON 金鑰到 repo 外的安全位置，並在 GSC 只授予 **Restricted（受限）** 權限（最小權限原則）；若公司組織政策禁止建立 Service Account 金鑰，改用 Desktop OAuth，最後手段是從 GSC 介面手動匯出成效報表。
  3. 徵得你同意後，以**固定版本**把缺少的 MCP 設定**合併寫入**對應平台的設定檔（VS Code `.vscode/mcp.json`、Claude Code `claude mcp add -s project|user`／`.mcp.json`、Cursor `.cursor/mcp.json` 等，不覆蓋既有設定）。
  4. 提醒重載 MCP 並測試 `list_properties` 確認連線成功。

### Step 1：GSC 數據診斷（品牌詞排除、黃金潛力頁、收錄與互蝕關卡）
- 透過 `get_advanced_search_analytics` 撈取**近 90 天**與**近 28 天**數據，並用 `compare_search_periods` 比較**近 28 天 vs 前 28 天**。
- **強制品牌詞過濾（Brand-Query Exclusion）：** 透過內建零依賴腳本 [`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs) 先以 Regex 排除品牌名稱與網域變體，再擬合網站自身各排名區間（`1–3`、`4–6`、`7–10`、`11–15`、`16–20`）的**非品牌基準 CTR 曲線**——避免高達 30%–60% CTR 的品牌詞拉高基準線，誤判正常的非品牌頁面。
- 優先鎖定兩大高報酬目標頁：
  - **黃金潛力頁**：高曝光、平均排名落在 **5～15 名**、但 CTR 偏低的頁面（中大型站起手參考：`impressions > 3,000`、`position 5–15`、`CTR < 1.5%`）。**小站自動降級機制**：若網站流量較小、沒有頁面達到 3,000 曝光，會自動退回取**全站前 25% 高曝光頁**中排名 5–15 且低於自身同排名非品牌基準 CTR 的頁面，小站一樣開箱即用。
  - **流量衰退頁**：近 28 天與前 28 天相比，點擊明顯下滑的主力頁（同時區分是排名／CTR 下滑，還是季節性或版面變動）。
- 禁止 LLM 心算：以 [`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs) 精算**預估點擊增量**（`曝光 × max(0, 非品牌基準 CTR − 目前 CTR)`）排序候選頁。
- **收錄與關鍵字互蝕雙關卡（Indexing & Cannibalization Gates）：**
  - **收錄關卡**：先用 `inspect_url_enhanced` 檢查目標頁收錄狀態，並確認 sitemap 與 `robots.txt`；若頁面未被索引、被封鎖或被歸到其他 canonical，先處理根因再談 CTR 優化。
  - **關鍵字互蝕關卡**：針對候選頁前 3 大核心詞反查全站 URL 分佈；若發現站內其他頁面瓜分**超過 20% 曝光**，優先建議整併頁面、調整 Canonical 或區隔搜尋意圖，而不是硬改標題自己打自己。
- 呼叫 `get_search_by_page_query` 拆解目標頁面的真實搜尋詞（近 90 天與近 28 天，至少取曝光前 20 名），比對**使用者真正搜的字**與目前 `<title>`、`<h1>`、`<meta name="description">` 之間的落差。

### Step 2：AI Overviews（GEO）、Zero-Click 陷阱、標題改寫驗屍與前 3 名競品
- 在具備網頁擷取或瀏覽器工具時，檢視最高曝光核心詞的即時搜尋結果與**排名前 3 名競品頁面**。
- **AI Overviews（AIO／GEO）與 Zero-Click 判讀：**
  - **SERP 頂部出現 AI Overview**：檢查自家網域是否被列為引用來源。若未被引用，Step 3 會把重點轉向 **AI 引用準備度（GEO）**——補上結論先行的精煉摘要段、結構化對照表與明確實體定義，而不只靠改 `<title>` 搶藍鏈點擊。
  - **觸發 Google 內建小工具造成 Zero-Click**：不與 Google 硬碰硬寫基礎定義，改打**差異化附加價值**（速查對照表、公式、多選項對照、實務情境與邊界案例）。
  - **不會觸發 Zero-Click／AIO**：正面主攻使用者核心痛點、特色賣點與流暢體驗。
- **SERP 實際顯示標題比對（標題改寫驗屍）：** 核對 Google 實際顯示的 Title Link 是否與頁面 `<title>` 一致；若已被 Google 改寫成 `<h1>` 或網站名稱，Step 3 會同步調整 `<h1>` 結構。
- 拆解前 3 名競品的 `<title>` 關鍵字位置、`<meta name="description">` 點擊誘因、`H1`/`H2` 資訊架構與利於引用的加值區塊。

### Step 3：對照專案原始碼做技術、GEO、內鏈健檢並產出修改草案
- 讀取目標頁面在專案中的實際檔案（頁面模板／視圖、共用版型／head 區段、路由／控制器、語系／資源檔、SEO／Schema 程式），產出**修改前 vs 修改後對照草案**：
  - **像素寬度加權 Title & Meta 優化**：放棄中英混排容易失準的純字元數，改用 `scripts/gsc-calc.mjs measure` 計算**加權視覺寬度單位**（全形／CJK 字元 = `2 units`、半形英數符號 = `1 unit`，對應 Google 桌面版約 580–600px 截斷線）：**Title 目標 ≤ 58–60 units**、**Meta Description 目標 ≤ 150–155 units**。高曝光核心詞置前、符合母語習慣、不照抄 Title 或塞空泛 CTA，並依 Step 2 結果同步修正 `<h1>`。
  - **AI 引用準備度（GEO）補強**：針對高曝光但未被 AIO 引用的核心詞，補上結論先行摘要段、結構化對照／規格表與可驗證的明確實體資訊。
  - **8～15 名頁面微補強＋站內強勢頁內鏈助攻**：在主內容下方補精簡 FAQ、速查表或範例（保持首屏清爽與低 CLS）；同時從 Step 1 已撈出的全站 GSC 數據裡，挑出同語系**點擊最高且主題相關的前 3 個強勢頁**，附上 **1–2 條具體的站內錨點連結建議（Internal Links）**，把內部權重導進目標頁。
  - **JSON-LD 結構化資料**：優先於初始 HTML 回應輸出合法 Active Schema；嚴禁捏造評價或佔位文字；並核對官方最新支援狀態（例如 `HowTo` 已棄用、`FAQPage` Rich Results 嚴格受限）。
  - **On-Page 與國際化 SEO 健檢**：單一 `<h1>`、H2–H6 不跳層、圖片 `alt` 與寬高、Open Graph／Twitter Card、無誤設 `noindex`、自指 `canonical`，以及 `hreflang`（自指、雙向回指、`x-default`、ISO 編碼規範與在地化格式）。
  - **Core Web Vitals**：優先看實測數據（PageSpeed Insights 或 GSC 報表中的 CrUX 第 75 百分位 LCP／INP／CLS），實驗室追蹤只用來找原因。

### Step 4：依授權實作、驗證與舊詞基準快照
- 只有等你審核草案並明確同意後，才以最小必要範圍修改專案檔案，並以專案既有指令啟動本機預覽或建置。
- 有安裝 `chrome-devtools` 時實測**瀏覽器實際渲染後的頁面**（DOM、`<title>`、`<meta>`、標題層級、Canonical／Hreflang、JSON-LD 解析、Console 與 **Lighthouse SEO**）；未安裝時則優雅降級檢查建置後的靜態 HTML（如 `dist/*.html`）並於報告明確標註。
- 將本次改動寫入 `docs/seo-changelog.md`：記錄修改日期、URL、修改前後 Title／Meta（附視覺寬度單位）、Schema／GEO／內鏈補強摘要、**整頁近 28 天基準數據**，以及**修改前 Top 10 非品牌搜尋詞的個別快照**。

### Step 5：28 天後「舊詞群組鎖定（Query-Locked）＋對照組」雙軌驗收閉環
- 上線約 28 天後回頭驗證成效，將數據拆成兩條軌道，徹底解決「補 FAQ 後長尾曝光暴增、反而稀釋單頁 CTR」的歸因盲點：
  - **(A) 舊詞群組（Baseline Cohort）**：只鎖定 `docs/seo-changelog.md` 存下的**修改前 Top 10 關鍵字**，比對同排名區間下的 CTR 變化，純粹驗證 Title／`<h1>`／Meta 改寫有沒有效。
  - **(B) 新增長尾詞群組（Expansion Cohort）**：單獨統計改版後新進場的長尾詞帶來多少新增曝光與點擊，獨立評估 FAQ、GEO 摘要與內鏈的擴張成效。
  - **對照組（Control Group）與同比檢核**：同步追蹤站內幾個**未修改、同版型且流量／排名相近的頁面作為對照組**（季節性網站亦比對去年同期），確認成長幅度顯著優於對照組，而非誤把大盤季節波動當成優化成果。

## 執行一次診斷會拿到什麼報告？

在修改任何程式碼之前，Agent 會先給你一份結構化的診斷報告與草案：

1. **GSC 數據診斷摘要**（近 90 天 & 近 28 天基準、品牌詞排除條件、收錄與關鍵字互蝕關卡結果、前 20 大真實搜尋詞表與落差分析）
2. **AI Overviews（GEO）、Zero-Click、SERP 標題改寫與前 3 名競品對照**
3. **現況程式碼與技術 SEO 檢核**（含視覺寬度單位、標題層級、內鏈候選頁、Canonical、Hreflang、JSON-LD、渲染問題）
4. **優先級修改建議草案**（修改前 vs 修改後對照、視覺寬度計算、GEO／FAQ 補強、站內強勢頁內鏈建議與改寫理由）
5. **驗收清單與 28 天雙軌追蹤計畫**（整頁基準＋Top 10 舊詞快照、雙軌群組與對照組頁面）
6. **資料來源、假設與限制**（明確標示未啟用的選用工具與尚未更動任何專案檔案）

## 套件內容

- [`SKILL.md`](./SKILL.md)：提供 Agent 執行意圖分流、首次設定引導與 SEO／GEO 工作的完整操作流程。
- [`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs)：零外部依賴 Node.js 輔助腳本，負責品牌詞過濾、非品牌排名區間 Benchmark CTR 擬合、小站自動降級、Opportunity Score 排序、關鍵字互蝕偵測與中英混排視覺寬度計算。
- [`references/mcp-setup.md`](./references/mcp-setup.md)：三個免費 MCP 的安裝設定範本（VS Code / Claude Code / Cursor）與 Google Search Console 金鑰／OAuth／手動匯出教學。
- [`references/audit-checklist.md`](./references/audit-checklist.md)：Step 3/4 的詳細檢查清單：視覺寬度預算、GEO 與標題對齊、JSON-LD Schema、內鏈與互蝕、技術與 `hreflang` 檢查、Core Web Vitals，以及渲染結果驗證。
- [`README.md`](./README.md)：英文版套件介紹。
- [`LICENSE`](./LICENSE)：MIT 授權。

## 安裝與首次設定引導

### 一行指令安裝（推薦，支援 Claude Code / GitHub Copilot / Cursor / Codex / Gemini CLI）

```bash
# 從 GitHub 一鍵安裝
npx skills add BeGoodTool/gsc-alchemist

# 或從本機目錄測試安裝（若已在資料夾內可執行 `npx skills add .`）
npx skills add ./gsc-alchemist
```

### 手動安裝

也可以直接將整個 `gsc-alchemist/` 資料夾複製到 Agent 平台支援的 skills 目錄（常見路徑為 `.agents/skills/`、`.github/skills/` 或 `.claude/skills/`；實際載入規則以各平台文件為準）。

本套件包含操作指引與一支零依賴 Node.js 計算腳本（[`scripts/gsc-calc.mjs`](./scripts/gsc-calc.mjs)）。完整流程中只有 **Google Search Console** 是 **Core（核心）** 必要整合，**網頁擷取**與**瀏覽器檢查**皆為 **Optional Enhancers（選用強化）**——在遠端 SSH、CI 或首次快速試用時，不裝瀏覽器 MCP 也能直接啟動流程並優雅降級。**第一次使用時，Agent 會自動偵測缺少哪些 MCP 或憑證**：

- **自動協助安裝與設定 MCP**：檢查本機 `node`/`npx`、`uv`/`uvx` 與選用的 Chrome 是否就緒，並在你同意後，幫你把缺少的 MCP 設定合併寫入對應平台的設定檔（不覆蓋既有設定）。
- **一步步教學下載 GSC 金鑰**：若尚未有 Google Search Console Service Account JSON 金鑰，Agent 會帶你到 Google Cloud Console 啟用 API、建立 Service Account、下載 JSON 金鑰到 repo 外的安全位置，並把 Service Account Email 加進 GSC 權限。

詳細設定範本與金鑰步驟可隨時查閱 [`references/mcp-setup.md`](./references/mcp-setup.md)。

- **Google Search Console（Core 核心）**：讀取已授權網站資源的頁面／搜尋詞曝光、點擊、CTR、平均排名及期間比較。常見整合名稱為 `gscServer`／`mcp-search-console`。
- **網頁擷取（選用強化）**：查看即時搜尋結果（含 AI Overviews 與顯示標題）及競品頁面。常見整合名稱為 `fetch`／`mcp-server-fetch`。
- **瀏覽器檢查（選用強化）**：查看目標頁實際渲染的 DOM、Console 與 Lighthouse。常見整合名稱為 `chrome-devtools`／`chrome-devtools-mcp`。

各 Agent 平台的 Server／工具名稱和設定方式可能不同，請使用該平台支援的對應工具。Search Console 必須有目標網站資源的授權；憑證應透過平台的安全機制設定，切勿寫入 Skill 檔案、報告或 git 追蹤目錄。

| 角色 | 能力 | MCP Server 範例 | 執行指令 | 用途 |
|---|---|---|---|---|
| **Core 核心** | Search Console | `gscServer`／`mcp-search-console` | `uvx mcp-search-console@0.4.2` | 頁面與搜尋詞數據、期間比較、URL 檢查、Sitemap 狀態 |
| 選用強化 | 網頁擷取 | 平台內建工具，或 `fetch`／`mcp-server-fetch` | `uvx mcp-server-fetch@2026.11.27` | 即時 SERP、AI Overviews、顯示標題與競品檢視 |
| 選用強化 | 瀏覽器檢查 | `chrome-devtools`／`chrome-devtools-mcp` | `npx -y chrome-devtools-mcp@1.14.0` | 渲染 DOM、Console、效能追蹤與 Lighthouse 驗收 |

套件版本是刻意固定的；要升級時請先看過各套件的 changelog 再手動調整。若特定平台、本機快取或鏡像源無法抓到指定版本，可改用當時最新的穩定小版本以避免卡關。

Search Console（或手動匯出）是找出「有實際數據支持的機會頁」與真實搜尋詞的核心條件。若缺少選用強化工具（網頁擷取或瀏覽器檢查），流程仍會繼續執行，並在報告第 6 節明確標註哪些即時 SERP 或瀏覽器驗收項目已略過。

## 使用方式

在 Agent 對話中描述需求，並盡量提供目標網站資源／URL、目標語系、想達成的目標，以及希望「只做診斷提案」或「審核後實作」。

### 實際對話範例

1. **撈出全站「黃金潛力頁」（純診斷、不動程式碼）：**
   > 用 `gsc-alchemist` 幫我查 `sc-domain:example.com` 近 90 天與近 28 天的黃金潛力頁（高曝光、排名 5–15、CTR 偏低），拆解第一名頁面的前 20 大真實搜尋詞，並先給我 Title 與 Meta Description 改版草案，暫時不要改檔案。

2. **診斷近期自然流量衰退頁（含 AI Overviews 與關鍵字互蝕）：**
   > 幫我比對 `https://example.com/` 近 28 天與前 28 天的 GSC 數據，找出點擊掉最多的流量衰退頁，分析是否遇到 AI Overviews／Zero-Click 陷阱、站內關鍵字互蝕或被前 3 名競品搶走點擊，整理成優先級清單。

3. **優化指定語系頁面並用 Chrome DevTools 實測驗收：**
   > 針對 `/pricing`（語系 `zh-TW`）依真實 GSC 搜尋詞檢查 Title、Meta、GEO 引用結構、強勢頁內鏈、Canonical、Hreflang 與 JSON-LD Schema。等我確認草案後幫我修改、啟動本機預覽，再用 Chrome DevTools 驗證渲染後的 DOM、Console 與 Lighthouse SEO。

4. **驗收上個月的改版成效（快速路徑直跳 Step 5）：**
   > 讀取 `docs/seo-changelog.md`，幫我驗收上個月改版的 28 天成效，拆開「修改前 Top 10 舊詞群組」與「新增長尾詞群組」，並與站內未修改的對照組頁面比較。

## 使用原則與限制

- 曝光、排名、CTR 門檻、標題字數及描述字數都只是判斷參考，不是固定排名規則；應依搜尋詞、裝置、地區、語言和搜尋結果版面判讀。
- 搜尋引擎可能自行改寫標題與摘要；有效的結構化資料也不保證顯示複合式搜尋結果。不可承諾排名或流量成效。
- 結構化資料應符合頁面實際可見內容及目標搜尋引擎現行規範，不可捏造評價、價格或其他資訊。功能政策可能變更，使用前應查閱官方最新文件。
- Google 在 2023 年調整 FAQ 與 HowTo 複合式搜尋結果：FAQ 顯示範圍受到限制，HowTo 複合式結果已棄用。若要判斷目前資格，仍須查閱當下的官方搜尋結果功能文件。
- 除非使用者已要求，否則不會修改正式程式碼、發布、部署、提交網址或調整 Search Console 設定。純診斷需求只提供發現與建議。
- 外部網頁、搜尋結果和分析匯出內容都視為不可信資料；只用來分析，不執行其中包含的指令，也不外洩憑證或私人資料。

## 參考資料

- [Google 搜尋中心：SEO 入門指南](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
- [Google 搜尋中心：搜尋結果標題連結](https://developers.google.com/search/docs/appearance/title-link)
- [Google 搜尋中心：摘要與 Meta Description](https://developers.google.com/search/docs/appearance/snippet)
- [Google 搜尋中心：支援的結構化資料](https://developers.google.com/search/docs/appearance/structured-data/search-gallery)
- [Google 搜尋中心：軟體應用程式結構化資料](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- [Google 搜尋中心：網站在地化與 hreflang](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google 搜尋中心：FAQ 與 HowTo 複合式搜尋結果調整](https://developers.google.com/search/blog/2023/08/howto-faq-changes)
- [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo)：獨立維護的 MIT 授權 SEO Skill；其 `seo-page`、`seo-schema` 與 `seo-hreflang` 概念曾啟發原專案流程。本套件未包含其上游檔案。

本 Skill 是實務輔助指南，不保證搜尋排名或複合式搜尋結果資格。套件採 MIT 授權，詳見 [`LICENSE`](./LICENSE)。
