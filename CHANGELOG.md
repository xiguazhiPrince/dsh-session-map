# 更新日志

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [0.15.0] — 2026-12-26

### 新增

- **新会话模型卡片常驻平铺**：空白新会话首页在模式预设卡片的正下方直接显示全部模型卡片，不需要点击模型按钮。每张卡片列出该模型自己的推理等级，点一个等级就同时选定模型与等级；模型名称完整显示并保留小标记（如 `1214`），没有推理元数据的模型显示「无推理等级」并把整张卡片作为选项。多提供商时标出提供商名称；卡片使用更紧凑的尺寸，网格随可用宽度在一到五列之间变化，手机上按宽度排成一到两列。支持方向键、`Home` / `End` 与 `Tab` 进入当前选项，保存期间保留焦点并拒绝重复激活；深色与浅色主题都使用界面主题色。模型卡片下方直接平铺「关闭」「开启」两个团队协作按钮，当前状态高亮，已经记录模型请求后关闭会先确认。输入框原有的模型按钮、弹出菜单、`/model` 命令和菜单里的「智能体团队协作」设置保持原样，并与常驻控件共享同一份状态。
- **会话面板「本会话的 MCP」分节**：右上角会话面板（「环境」那张卡）在「环境」下方新增「本会话的 MCP」一节，标题右侧带「共 N 台」只读计数；节内直接内联显示摘要、每台服务器开关、`全部显示` / `全部隐藏` 与「管理 MCP」，沿用面板的折叠与拖动排序，没有 MCP 服务器时不占位。输入框左侧的 `MCP` 胶囊保留为快捷入口，两处共用同一份会话级状态，一边开关另一边立即同步。从分节打开的管理弹窗会拦住指针事件与 Esc，不会把背后的会话面板浮层一起关掉；排版按面板 280 / 300px 宽度收紧。
- **Mermaid 图表预览**：聊天回复与右侧栏 Markdown 文件预览里的 `mermaid` 围栏新增「图表预览 / 查看源码」切换按钮，点击后把代码块换成渲染好的 SVG 图表；图表模式下提供 `−` / 百分比 / `+` 缩放控件，范围 50%–300%，点百分比恢复 100%，放大后可滚动查看。流式生成期间禁用预览，非法语法只显示解析错误、可随时切回源码，明暗主题切换时重绘。mermaid 引擎单独打成 `lib/client.mermaid.js`，第一次点预览时才通过 `require.async` 加载。
- **新会话模式卡片横排**：空白新会话的输入框上方新增一排预设卡片，把可选模式连同各自的一句说明平铺出来，当前模式高亮并带勾选，点一张卡片直接切换；标题下原有的「标准模式」下拉入口保持原样。卡片与输入框等宽，宽屏等分一行，窄屏保持可读宽度并横向滑动；跟随代码工作工具开关隐藏内置 PTC 与极简模式，文案沿用内置 `settings.agentPreset` 词典并保留自定义预设自己的名称与说明。已有对话不显示这排卡片。
- **审批卡「仅本会话允许」**：MCP 审批卡的动作区改为「总是放行（弱化）/ 拒绝 / 仅本会话允许 / 允许一次」，「允许一次」成为主按钮，「总是放行」退为低调文字按钮并保留二次确认页（确认页保持实际实现的左侧「取消 / 确认并总是放行」）。点「仅本会话允许」后当前调用立即执行，并把 `(sessionId, server, tool)` 记在 Host 进程内存里；本会话内同一工具后续调用不再弹卡，不写 `mcp-tool-policy.json`，不影响其他会话和同服务器的其他工具；隐藏服务器/禁止策略/默认不启用仍优先。
- **输入框上方「本会话内允许」工具条**：存在会话允许时在输入框上方显示面板，列出每个 `服务器名 · 工具名` 与「撤销」按钮，空列表不占位；面板宽度与输入框对齐，窄屏/触屏可用。
- **权限规则文档**：新增 [docs/mcp-approval-rules.md](docs/mcp-approval-rules.md)，记录权限判断顺序、`pre-execute` / `guard` 伪代码、四种答复的作用范围、撤销与策略重载清理规则。
- **会话完成通知**：Settings →「通知」新增页面，打开「会话执行完成时通知我」后，主会话从运行中变为结束且未被读取时通过浏览器 `Notification` 发一条系统通知；完成显示「任务完成 · 会话标题」，失败显示「执行出错 · 会话标题」，点击通知聚焦窗口并切回该会话。正在前台查看的会话不弹，子代理不单独提醒，初始基线与手动标未读不触发。首次开启时请求浏览器通知权限，开关保存在本机 `localStorage`（默认关闭）；页面显示权限状态、请求失败原因与「发送测试通知」按钮。需要 DSH 页面保持打开，关闭页面后不会再提醒。

### 内部

- 新增 `src/model-cards/`：`model.ts`（目录视图与推理等级）、`panel.ts`（模型卡片与等级选项）、`dock.ts`（常驻网格及共享目录提交）、`team.ts`（直接显示的团队按钮、关闭确认和远端保存）、`css.ts`、`icons.ts`、`types.ts`、`index.ts`。注册到 `conversation.input.dock` 的 `session-map-model-cards` 条目（order 60），排在模式预设卡片（order 50）之后；只在空白新会话显示，读取共享的 `ctx.modelDirectories` 与 `remote.agentTeams`，不覆盖 `conversation.input.model` 或产品原有菜单。
- 新增 `src/model-cards/` 的 22 个测试：模型顺序、不同模型的等级集合、`off` 隐藏规则、默认等级、无推理等级模型、错误文案、卡片按下状态、仅在空白新会话显示、团队按钮直接显示与子代理隐藏、关闭确认判定和确认框内容。
- 新增 `src/mcp-manager/session-store.ts`（按会话分桶的共享状态、竞态防护与 `useMcpSessionSnapshot`）、`src/mcp-manager/session-panel-section.ts`（分节与标题计数，注册到 `conversation.session.panel.section` / `conversation.session.panel.section.actions`，id `mcp-session`，order 20）、`src/mcp-manager/manager-dialog.ts`（共用的管理弹窗与 `trapTabKey`）、`src/mcp-manager/session-glyphs.ts`（共用图标）；`session-chip.ts` 改为订阅共享状态，`session-css.ts` 增加面板内紧凑样式。
- 新增测试 `src/mcp-manager/session-store.test.ts`、`src/mcp-manager/session-panel-section.test.ts`。
- 新增 `src/notifications/`：`model.ts`（完成观察器、等待未读窗口、标题与文案）、`index.ts`（权限汇总/请求、偏好存储、`Notification` 适配与 `installNotifications`）、`settings.ts`、`view.ts`、`css.ts`（Settings →「通知」页）；`src/session-map/index.ts` 调用 `installNotifications(ctx)`。监听产品的 `uiSession.sessionStatus`，不新增 Host 路由、不写会话日志。
- 新增测试 `src/notifications/model.test.ts`、`index.test.ts`、`view.test.ts`、`settings.test.ts`，共 39 个用例。
- 新增 `src/mermaid/`：`source.ts`（围栏解析与渲染代码块匹配）、`render.ts`（mermaid 懒加载、串行渲染、按源码与主题缓存、复用缓存时重写根 id）、`fence.ts`（聊天围栏层）、`document.ts`（右侧栏 Markdown 文档工具栏装饰）、`theme.ts`（跟随 `body[data-ds-dark-theme]` 与系统主题）、`zoom.ts`（缩放范围、文档侧缩放控件与基准宽度计算）、`css.ts`、`index.ts`；`tsdown.config.ts` 新增 mermaid 分块构建；补充 23 个用例。
- 新增 `src/agent-presets/`：`model.ts`（过滤与展示文案）、`store.ts`（名单控制器与 Host 调用）、`bar.ts`（卡片组件）、`css.ts`、`index.ts`（注册到 `conversation.input.dock`，order 50，locale `settings.agentPreset`），补充 30 个用例。
- 新增 `src/mcp-manager/session-allows.ts`：进程内按会话保存临时允许、幂等授予/撤销、按 `(server, tool)` 稳定排序；`reloadGatePolicy` 每次重载策略时清理已不再是「问我」的允许。
- `McpApprovalDecision` 与审批队列新增 `session` 结果；`settlePendingApprovalsForTool` 在授予会话允许时一并结算同会话同工具的已排队请求；审计 outcome 新增 `session`（不新增记录种类，撤销不写审计）。
- 新增 `GET /plugin-mcp-manager/session-allows` 与 `POST /plugin-mcp-manager/session-allows/revoke`；`/approvals/answer` 接受 `session` 决定。
- 新增 `src/mcp-manager/session-allow-strip.ts`，注册到 `conversation.input.dock`（order 10）；审批卡授予成功、策略变更、窗口重新聚焦/可见时刷新。
- 新增/补充测试：`session-allows.test.ts`、`session-allow-strip.test.ts`、`approval-overlay.test.ts`，以及 broker / gate / host 的会话允许用例。

## [0.14.0] — 2026-12-15

### 新增

- **按会话收窄 MCP**：输入框左侧多了一颗 `MCP 4/6` 胶囊，点开是本会话的 MCP 面板：每台服务器的状态、传输方式、工具数、本会话是否可见，逐台开关；`全部显示` / `全部隐藏` 处理批量情况。
  - 面板列出的是这个 profile 的全部 MCP 服务器——profile patch、Loader 条目、产品的 `mcpManager` 实际配置三处合并，bundle 带来的、以及 `mcpManager.register()` 注册的服务器都在里面。**预设作用域里单独挂的 `dsh-mcp-client` 行目前不在清单里**，对它们只保证调用被拒绝。
  - `MCP 4/6` 的分子是「本会话真正能看到工具的服务器数」，分母是全部服务器；本会话隐藏的与全局关闭的排在后面，行上写明原因。
  - 空白会话（还没发第一条消息）也显示同一个胶囊：先设好，再发第一条消息，第一步模型就看不到被隐藏的工具。
  - **删除即清理**：在「MCP」页删除一台服务器，会同时清掉各会话里针对它的隐藏记录——和工具策略、OAuth 令牌同一条规则，同名重建不继承旧设置。
  - **子代理不继承**：子代理是独立会话，按自己的设置走；父会话隐藏的服务器在子代理里仍然可见。
  - **浮窗**：面板右上角的「弹出」把面板变成可拖动的浮窗（位置存在本机），没有遮罩、点聊天区不关，适合边聊边调；浮窗打开时再点胶囊只会聚焦它，不会叠第二个。窄屏和触屏不显示这个按钮，保持底部抽屉。
  - **管理入口**：弹层底部的「管理 MCP」在对话框里打开同一个管理页（增删服务器、登录、工具权限）。产品没有跨 slot 切换会话视图页签的 API，所以这里不链接到页签。
- **新会话默认不加载 MCP**：MCP 页顶部新增「新会话默认启用 MCP」开关，默认关。
  - 没有自己记录的会话跟着默认走：关 = 新会话一开始所有服务器都隐藏，胶囊里按需打开；开 = 新会话直接带上全部已启用的服务器。
  - 手动开关过的会话保持自己的记录（空记录也算动过），不会被默认回改；分叉复制父会话的显式选择（包括「全部显示」）。
  - 存储升到 v2：`mcp-session-visibility.json` 新增 `defaultEnabled`，会话条目允许是空数组（显式全部显示）；v1 文件按新默认（关）读取。
- **即时生效的可见性门**：设置写到 profile 里的 `mcp-session-visibility.json`；Host 把「全局工具策略禁止的」与「本会话隐藏服务器的全部工具」合成一份隐藏名单，用 `tools.restrict()` 从该会话每个 agent 的可见集里摘掉，`tools/guard()` 同时兜底——当前这一步已经声明的调用会被直接拒绝。开关一改就重放，下一条消息起模型不再收到这些工具。
- **分叉继承**：从某个会话分叉（含 BTW）时，子会话默认继承来源会话的隐藏设置；来源没隐藏任何东西时不写文件。
- **窄屏底部抽屉**：触屏或视口窄于 640 时面板改成底部抽屉，整行可点，顶部有把手，底部留安全区。
- **PTC 预设不误报**：程序内调用（ptc 预设）的会话里，agent 作用域的注册表只返回 `run_code` 这一个程序入口；胶囊不会把它读成「所有 MCP 都被隐藏」，而是回退到按全局工具表估算，并标明来源是估算。

### 内部

- 新增 `src/mcp-manager/session-visibility.ts`：文档解析与校验、原子写、串行读改写、进程内镜像、变更订阅与文件监听。
- 新增 `GET /plugin-mcp-manager/session-state?sessionId=…` 与 `POST /plugin-mcp-manager/session-visibility`；应答带 gate 健康、精确可见工具数（agent 存活时读取该 agent 的 registry）与来源标记（`agent` / `computed`）。
- 新增 `POST /plugin-mcp-manager/session-default`：保存「新会话默认启用 MCP」；`buildSessionState` 对没有记录的会话按默认给出全隐藏或全可见，并带上 `defaultEnabled` / `defaultApplied`。
- 权限门：`hiddenNames(agent)` 合并全局 deny 与该会话隐藏服务器；`agent/created` 按会话 id 取设置；可见性变化时重放给所有存活 agent。
- 隐藏优先于审批：本会话隐藏的 `ask` 工具直接拒绝，不再先弹审批卡、批准后才被 guard 拒绝，也不会留下一条与实际不符的 allow 审计。
- 隐藏名单按「最长服务器名前缀」归属工具：`a` 与 `a__b` 并存时，`mcp__a__b__x` 不会被算到 `a` 头上；计数与拦截两侧都按 `mcpManager` 的完整服务器名匹配。
- 文档读失败不再当成「没有隐藏」：只有文件不存在才算空；其它读错误保留内存镜像并让请求失败，写前读失败也不会用空文档覆盖别的会话。
- 原子写的临时文件带 pid 与随机后缀，两个 Host 进程同时写同一 profile 不会互相踩。
- 订阅 `agent/disposed`：销毁的 agent 从限制表里移除，长跑进程不积累死对象。
- `mcpManager.list()` 里 `configured: false` 的保留记录不再当成服务器列出；已删除但还留在文件里的隐藏名不再参与胶囊计数。
- 面板在权限门「装上了但不可靠」（`active: true` 且带 reason）时也会提示；全部隐藏时在列表上方给一行说明；行内会带上连接状态原因（正在重连 / 需要登录 / 失败原因）。
- 抽屉是模态的：Tab 在抽屉内循环，Escape 关闭后焦点回到胶囊。
- 新增 `src/mcp-manager/session-chip.ts` 与 `session-css.ts`，注册到 `conversation.input.left`（order 30）。
- 交互稿与三张预览图存 `docs/mcp-session-visibility.*`。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 通过；803 个用例。

## [0.13.1] — 2026-12-04

### 修复

- **审批审计不再写进会话日志**：0.12.0 通过 `session.append()` 写入 `mcp/approval-asked`、`mcp/approval-decided`、`mcp/tool-policy-changed` 三个自定义事件。DSH 的会话日志是封闭的 fail-closed 事件词表——读取时遇到不认识、又没有 `ignorable: true` 标记的事件，会**拒绝整条日志**，表现为「历史加载失败」。这三个类型不在 DSH 已知类型表里，所以只要某个会话触发过一次审批，它的历史就再也打不开。
- 审计记录改存 `$DSH_HOME/session-map/approvals/<sessionId>.jsonl`（一行一条 JSON，带 `v` 版本号），**完全不碰会话日志**。字段与失败语义不变：参数只记字段名；asked 写失败请求直接按不可用拒绝，decided 写失败时已授予的调用也会被拒绝。
- 读取侧容忍坏行（崩溃导致的半行）和其他格式版本的行，按会话回放。
- `$DSH_HOME` 的解析收敛到 `src/dsh-home.ts` 一份，不再在 MCP 与用量统计里各写一遍。

### 说明

- 现在归第三方 bundle 的日志事件没有安全写法：`appendPluginRecord()` 绑定的是 harness 自己的模块实例和 `plugin:` 命名空间，profile 里的插件解析不到这个包；声明合并 `SessionEventMap` 只影响类型，改不到运行时那份已知类型表。因此插件自有的持久状态一律放在 `$DSH_HOME/session-map/` 下。
- 已经产生的坏日志不在本版本处理范围内：需要给那三类事件补 `ignorable: true` 才能重新打开（本机 5 个会话已手工修复）。

## [0.13.0] — 2026-12-03

### 新增

- **手机与触屏适配**：九块界面都按面板实际宽度分档，不再假设桌面宽度。手机竖屏 320–430、平板与横屏 768、桌面窄窗口（右侧栏最窄 300）都能完整操作。
  - 会话图谱：工具栏在 640 以下折成两行，方向、折叠、隐藏子代理、定位、适应窗口、100%、在右侧栏打开与操作提示收进 `⋯` 面板；画布支持双指捏合缩放与双击放大（再双击回到 100%），拖动或捏合后的那一次点按不再误开节点菜单；触屏上的操作提示换成手指手势。
  - Git 工具窗口：日志页在 730 以下让提交详情变成覆盖抽屉，在 465 以下让分支树也变成抽屉，列表始终占满宽度；头部在 560 以下只留图标与工作区下拉。
  - 右侧栏 Git 页：宽度不足 620 时提交面板改成覆盖抽屉，差异占满整行；状态栏去掉一直显示 `宽×高` 的调试读数。
  - 推送预览：窄于 720 时改成整屏单列（映射与提交、文件、提交信息竖着排），拖动分隔条不再出现。
  - MCP 页：窄于 800 时服务器列表与详情二选一，详情顶部有「返回列表」；可用高度改为量最近一个滚动容器的底边，手机上不再被更高的输入栏压住。
  - 指令页：主从两栏在 720 以下叠成单列，预览放到列表上方。
  - 用量统计：触屏上热力图格子不再缩到 5px，改成 13px 并横向滚动；格子改成点按出现提示，点别处收起；时刻轴标签在窄页面只留 0 / 6 / 12 / 18 点。
  - 引用到对话：触屏上浮层放到选区下方（避开系统选区菜单），尺寸抬到 36px 高；浮层出现时就把引用载荷算好，点按收起选区也不会丢内容。
  - BTW：触屏上失败原因改用按钮上方的小浮层显示，里面带「重试」。
- **排版审计**：`pnpm audit:mobile` 把四块有结构性分档的界面按 320 / 390 / 430 / 768 / 1024 / 1440 渲染后在无头 Chrome 里量，检查页面横向溢出、触屏输入字号、拖动条残留与只在悬停时出现的操作，并把偏小的命中尺寸列成警告。

### 改进

- 触屏上一律隐藏 5–6px 的分隔条，宽度由分档决定；文本输入、文本域、下拉统一 16px，避免 iOS 聚焦时放大整页。
- 高度补齐 `dvh` 版本，页面底部留 `env(safe-area-inset-bottom)`；只在悬停时出现的行内操作（日志行的 `⋯`、改动行的「丢弃」）在触屏上常显。
- 「引用到对话」的浮层位置由纯函数 `placeBubble` 计算，左右上下都夹在视口内；热力图提示靠近卡片顶部时改放到格子下方。

### 内部

- 新增 `src/ui/`：`measure.ts`（按元素宽度排版、量可用高度）、`pointer.ts`（触屏判定）、`breakpoints.ts`（八处分档阈值）。
- 新增纯函数模块与测试：`session-map/gesture.ts`、`session-map/layout.ts`、`git-workspace/window/log-layout.ts`、`push-layout.ts`、`mcp-manager/layout.ts`、`quote-to-chat/placement.ts`。
- 各界面根节点接受可选 `width`（测试与审计用），并输出 `data-compact` / `data-panes` 供样式与测试断言。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 均通过：730 个用例通过；16 个 Git 安全集成用例与 1 个只在 `pnpm audit:mobile` 时运行的排版 fixture 默认跳过。

## [0.12.1] — 2026-12-03

### 修复

- **会话列表显示原生审批标记**：自定义 MCP 审批的 pending interaction 现在使用 DSH 认识的 `kind: 'approval'`，会话标题前会出现原生黄色警示点，右侧时间替换为「待审批」。卡片选择仍靠 `instanceof`，不会和 DSH 原生审批卡互相抢占。

## [0.12.0] — 2026-12-03

### 新增

- **审批审计**：每次 MCP 审批都会写入三条 log-only 会话事件——`mcp/approval-asked`、`mcp/approval-decided`、`mcp/tool-policy-changed`。参数只记录字段名，不记录值；asked 写入失败时请求直接按不可用拒绝，decided 写入失败时已授予的调用也会被拒绝，避免“执行了但没记录”。
- **策略变更提示**：「总是放行」写入策略后，通过 `agent.inject` 给模型排一条 notice，告诉它该工具已改为「放行」；MCP 页监听 `dsh-mcp-policy-changed` 并重新拉取 state，权限行会自动更新。
- **无审批界面快速失败**：浏览器每次轮询 `/approvals` 都会留下心跳；新请求 3 秒内没有心跳就按不可用拒绝，页面关闭或旧客户端不会再把工具挂满 5 分钟。

### 变更

- 审批结果不再一律按拒绝结算：用户拒绝返回带 `APPROVAL_REJECTED` 的 deny，超时和没有审批界面返回 `APPROVAL_UNAVAILABLE`，调用被取消返回 `cancel`。
- 有审批界面时仍保留 5 分钟等待窗口。

## [0.11.2] — 2026-12-03

### 修复

- **审批卡宽度对齐输入框**：卡片此前 `width:100%` 铺满会话区域，窄屏桌面下显得过宽。现在按 `--dsh-composer-card-max-width` 限宽并居中，左右留出边距，与 DSH 原生输入框和审批卡同宽。

## [0.11.1] — 2026-12-03

### 修复

- **审批卡改成输入框接管**：自定义弹窗不再注册到 `shell.overlay` 并盖一层全页蒙版，而是注册成 `conversation.composer` 链上的一项，只在会话底部替换输入框——和 DSH 原生审批卡的位置一致，对话内容始终可见。
- **浅色主题下不再白字白底**：卡片此前混用了暗色兜底和主题 token，浅色主题下参数值几乎不可见。现在所有颜色都取自 DSH 主题 token，警告/错误/成功底色用 token 的 `color-mix` 生成，两种主题都正常。
- 待审批队列改为发布成 Session pending interaction，由 composer 链选中本卡片；同一 Session 一次显示一张，多个 Session 各自显示自己的卡片。

## [0.11.0] — 2026-12-02

### 新增

- **自定义 MCP 工具审批弹窗**：设为「问我」的工具不再交给 DSH 的审批卡，而是停在本插件自己的全局弹窗上。弹窗显示服务器、工具、参数摘要与完整 JSON，提供「拒绝 / 允许一次 / 总是放行」三个动作；「总是放行」会二次确认，确认后把该工具的权限从「问我」改成「放行」并写入 `mcp-tool-policy.json`，以后不再询问。设计稿见 `docs/approval-panel.html`。
- **完全权限模式仍按工具权限弹窗**：DSH 的「完全权限」预设会把审批策略设成 `never`，服务层在 answerer 之前就把所有 `ask` 拒掉。现在权限门在 `tools/pre-execute` 自己完成审批往返，因此「放行」的工具直接执行、「禁止」的工具被守卫拒绝，而「问我」的工具在完全权限模式下仍会弹出审批卡。

### 内部

- 新增 `mcp-manager/approval-broker.ts`：Host 侧待审批队列，按 session 过滤，支持超时、调用取消与拒绝兜底；新增 `/approvals`、`/approvals/answer` 路由。
- 权限门的 ask 分支改为等待审批队列；「总是放行」在批准当前调用前写入策略并重载门。
- 浏览器侧新增 `approval-overlay.ts`，注册到 `shell.overlay`，轮询待审批并按设计稿渲染；补 broker、gate 接管与路由测试。

## [0.10.2] — 2026-12-02

### 修复

- **读取失败不再放开权限**：权限门以前把「读不到工具注册表」当成「没有要隐藏的工具」，于是注册表偶发读失败或再次换接口时，已生效的禁止会被静默撤销。现在区分「空集合」与「读取失败」：失败时保留上一次的限制，拿到可信清单才更新。
- **权限门状态可见**：安装门时探测 registry 接口；门没装上、没有 tools/agents 服务、或读注册表失败时，MCP 页顶部显示「权限门未完全生效：原因」，不再静默。此前这类故障唯一的痕迹是工具莫名其妙可见。

### 内部

- 新增真实 `@deepseek-ai/dsh-tools` 包的契约测试：断言 `getAll` / `restrict` / `guard` 存在、旧 `definitions` / `schemas` / `view` 已移除。单元测试里的假 registry 正是上次漏掉接口改名的地方。
- `devDependencies` 增加 `@deepseek-ai/dsh-tools@0.2.3-alpha.3`，仅测试使用，不进入发布产物。

## [0.10.1] — 2026-12-02

### 修复

- **工具列表恢复**：DSH 0.2.3 的 `dsh-tools` 把 `schemas()` / `view()` 换成了公开的 `getAll(scope)`，MCP 页仍在读旧接口，于是所有服务器的工具数都是 0、详情显示「工具列表不可用」。现在优先读 `getAll()`，旧版接口保留为回退；诊断里的工具数同样恢复。
- **「禁止」重新生效**：权限门用 `definitions()` 计算隐藏集，新版没有这个方法，异常被吞掉后所有被禁止的工具仍然可见（调用守卫还能拦，但模型看得到 schema）。现在同样改读 `getAll()`。
- 解除某台服务器的限制时不再以空过滤器调用 `restrict()`（新版会直接拒绝），改为复用旧 disposer 干净地放开。

## [0.10.0] — 2026-12-02

### 修复

- **编辑保存不再覆盖密钥**：详情页展示的是遮罩值，编辑表单此前会把 `••••••••` 当成真实值写回 `cordis.patch.yml`，任何一次「改个超时再保存」都会把 Authorization / `*_TOKEN` 覆盖成圆点。现在 Host 端改为按 key 合并——遮罩值视为未修改，未提交的键保留原值，空值才删除；`!!js` 表达式也不再被表单写丢（此前视图会丢弃非字符串值，保存即删除）。
- **删除服务器会清理残留**：移除时同时删除 `mcp-tool-policy.json` 里的策略和 OAuth store 里的令牌/客户端记录；同名服务器以后重建，不会继承旧的权限规则或旧 token。
- **启停 / 删除 / 导入不再吞掉 loader 错误**：与「保存」一致，patch 已写入但热应用失败时会返回 `warning`，页面以警告条显示，而不是静默成功。
- **HTTP「重连」真的重连**：此前只清探测缓存、不重挂 loader 条目；现在 stdio 与 HTTP 都会重新应用条目。
- **OAuth 不再开两个窗口**：Host 端的 `openExternal` 与页面里的 `window.open` 会各开一次；现在只由详情页横幅里的链接打开（用户手势，不会被弹窗拦截），并且链接只属于发起登录的那台服务器。
- **手工改策略立即生效**：监听 profile 目录里的 `mcp-tool-policy.json`，外部编辑或多窗口写入不再需要重启 Host。

### 改进

- **HTTP 探活并发**：状态页此前串行探测每台 HTTP 服务器，每台最多 6 秒；现在并发执行，多台不可达也只需一个超时。
- **状态文案更诚实**：可连通但没暴露工具时显示「已连上，未暴露工具」，stdio 已启动但工具未注册时显示「已启动，等待工具注册」，不再一律叫「启动中」。
- **手动刷新令牌**：登录时保存 `refresh_token` 与过期时间；返回 401 且存在 refresh token 时，详情页出现「刷新令牌」，换取新令牌后写回 patch 并热应用。令牌文件权限收紧为 `0600`。
- **新建不再静默覆盖**：表单编辑按行 id 定位目标，新建时撞上已存在的 serverName 直接返回冲突；此前「添加」一个同名服务器会悄悄改成更新它。
- **新建 / 导入拦截同名未纳管行**：管理块之外已有同名手写行时返回冲突并提示先收编或改名，避免一个 serverName 对应两份配置。
- **列表行无障碍**：行容器由嵌套 `<button>`（HTML 非法）改为可聚焦的 `role="button"`，启停开关仍是独立按钮，Enter / Space 可选中。
- **表单错误类型化**：`normalizeServerInput` / `parseImportText` 抛出带 code 的 `McpInputError`，路由不再靠匹配「名称」「请求体」等中文关键词判断 400。

### 内部

- patch 与策略文件的读-改-写各加一条按文件路径的异步队列，并发保存/启停/收编不再互相覆盖；OAuth 回写也在同一把锁内完成。
- `client.ts` 从 2900 行拆成 `copy.ts`（文案）、`css.ts`（样式）、`draft.ts`（表单/列表纯函数）、`runtime.ts`（同源请求）与渲染器本体；新增 `draft.test.ts`。
- MCP 模块新增回归用例：遮罩回写、`!!js` 回写、删除清理、未纳管同名冲突、串行锁顺序、策略并发编辑。`pnpm typecheck`、`pnpm build` 通过，MCP 模块 80 个用例通过。

## [0.9.0] — 2026-11-22

### 新增

- **工具权限**：每台服务器的每个工具可以给出三种答复——允许（模型直接调用）、询问（模型看得到，每次调用都要人批一次）、禁止（对模型隐藏，即使调用请求仍然发出也会被拒）。整台服务器不设限时行为不变；一旦给某台服务器设置了答复，这台服务器就有了一条覆盖它没点名工具的默认答复，从界面第一次设置时这条默认值从「允许」起步，点开一个工具不会顺带把其余工具藏掉。策略存在 profile 目录里的 `mcp-tool-policy.json`（与 `cordis.patch.yml` 并列，策略是数据不是插件行）。Host 侧在三处执行：可见工具集过滤、`tools/pre-execute` 返回「询问」交给 DSH 自己的审批卡、以及一道不随重连回退的调用守卫。设计稿见 `MCP.html` 的「⑭ 详情 · 工具权限」与「⑮ 审批 · DSH 接管输入框」。

### 改进

- **右栏整片滚动**：详情栏是右栏唯一的滚动区域——标题、字段卡、工具列表跟着一起滚，工具列表不再自带高度上限和小窗口。矮屏上工具列表也整片可看，此前会被压到 160~220px。页面按窗口实测高度铺满（`PAGE_BOTTOM_GAP` 预留 56px 避开底部输入框，`PAGE_MIN_HEIGHT` 320px 保证极矮窗口仍能拿到列表），标签本身因此不再滚动，左侧服务器列表保留自己的滚动条。

## [0.8.0] — 2026-11-20

### 新增

- **MCP 收编**：MCP 页会扫描 `cordis.patch.yml` 管理块之外的手写 `@deepseek-ai/dsh-mcp-client` 行，在列表上方显示「检测到 N 台未纳管的服务器」横幅；点「收编 N 台」原位展开确认卡（说明只移动原文、配置一字不动、行 ID 保持不变、服务不断线），确认后一次性把行移入管理块并从原位置删除。与已纳管行同名或同 ID 的行会带原因跳过，留在横幅里提示解法（删除或改名任一台即可解除）。设计稿见仓库根目录 `MCP.html`。

### 改进

- **手动重连**：详情页在「不可用 / 启动中」时出现「重连」按钮——丢掉该服务器的探测缓存、stdio 服务器顺带重挂 loader 条目（重新拉起子进程），并直接返回新状态。左上「刷新」也改为绕过 45 秒探测缓存，不再出现「点了还是不可用」。
- 不可用服务器的工具空态文案改为「服务暂时连不上，点『重连』再试一次，或打开『诊断』看完整日志」，不再误导成「去登录」。
- **工具列表高度自适应**：列表不再是固定 `max-height: 360px`，而是按窗口实测——组件量出列表在窗口中的位置，把剩余高度（下限 160px）分给列表，滚动条始终在列表上，窗口缩放时重算。CSS 另留 `clamp(220px, calc(100vh - 520px), 880px)` 作为首帧兜底。此前一版用 flex 比例分配高度，但 MCP 页所在标签是文档流（与技能页、用量统计页一样没有固定高度祖先），`flex:1` 在该环境里失效、`overflow:hidden` 又把超出的列表裁掉，于是完全无法滚动——已修正。
- **MCP 页控件下移到列表列**：搜索、筛选、刷新，以及「添加服务器 / 导入 / 导出」从整页页头移进左侧列表顶部，与它们作用的列表放在一起。页头只剩标题和说明，详情区因此多出约 130px 高度（字段卡与工具列表可以少滚一屏）。按钮收到 30px、chips 收到 26px 以适配窄列；窄屏堆叠时列表高度由 42vh 提到 52vh。

### 修复

- **MCP 页认错 profile**：在 Desktop / web 里使用时，MCP 页可能显示并写入 `profiles\desktop\cordis.patch.yml`，而本该是当前 profile（例如 `web`）。原因是 Desktop 与 web 运行器只把 `DSH_PROFILE_DIR` / `DSH_PROFILE` 注入工具 shell，Host 进程自身没有这两个变量，于是代码退回硬编码的 `desktop`。现在按「环境变量 → 本插件自身安装位置反推（装在 profile 内直接读路径；`link:` 安装则比对各 profile 的软链）→ `desktop` 兜底」解析，MCP 页、收编、诊断、OAuth 都落到正确的 profile。
- 管理 `!!js` loader 表达式：`cordis.patch.yml` 里 `!!js …` 形式的配置值（如引用环境变量的鉴权头）此前在增删改、启停、OAuth 回写等任何块内写操作后会被改写成普通映射；现在读写往返保持 `!!js` 原样。
- 若干路径断言改为平台无关写法，`pnpm test` 在 Windows 上也能全绿（此前 4 个用例只在 POSIX 上通过）。

### 内部

- `writePatchRows` 拆出纯函数 `splicePatchRows`；`loadPatchRows` 复用 `readPatchText`，legacy 标记块仍会在读取时迁移。
- 新增 Host 侧 `/plugin-mcp-manager/adopt` 路由（POST，可选 `names` 过滤）与 `scanUnmanagedRows` / `classifyUnmanaged` / `adoptUnmanaged`，MCP 状态新增 `unmanaged` 列表。
- 新增 `/plugin-mcp-manager/reconnect` 路由；`/state?fresh=1` 绕过探测缓存，`buildManagerState` 接受 `{ fresh }`。
- 新增 `detectProfileDir` / `profileDirFromOwnPath` 并接入 `resolveProfileDir`。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 均通过：612 个用例通过，另有 16 个 Git 安全集成用例默认跳过。

## [0.7.0] — 2026-11-19

### 新增

- **Conversation → MCP**：在会话标签栏新增「MCP」页，管理当前 profile 的原生 `@deepseek-ai/dsh-mcp-client` 服务器。支持 stdio / streamable-http 的增删改、启停、HTTP Authorization / OAuth 2.1（PKCE）、Claude / Codex `mcpServers` JSON 导入导出、诊断 transcript，以及可搜索的工具列表（名称、描述、参数摘要，可展开完整 JSON Schema）。配置写入 profile 的 `cordis.patch.yml`，带 `# >>> dsh-session-map:mcp` 标记块。

### 改进

- 主按钮 / 选中分段按钮在深色主题下保持「浅色底 + 深色字」，悬停时不再被通用 hover 背景冲掉对比度。
- 工具详情优先读 `tools.schemas()`，带回参数 schema；数量已知但明细未到时给出明确的重启提示，不再误显示「需登录」空态。

### 内部

- 新增源码目录 `src/mcp-manager/`：`model.ts`、`host.ts`、`oauth.ts`、`client.ts` 与对应测试。
- 依赖增加 `yaml`，用于读写 patch 标记块。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 均通过：596 个用例通过，另有 16 个 Git 安全集成用例默认跳过。

## [0.6.0] — 2026-11-14

### 新增

- **用量统计**（Settings →「用量统计」）：从本机会话日志汇总出 GitHub 风格的贡献热力图，可切换指标（AI 改动行数 / Token / 对话轮次 / Agent 运行时长）和来源（全部 / 主会话 / 子代理），并给出最活跃月份、最活跃的一天、最长连续和当前连续天数。概览页有会话、轮次、运行时长、Token、缓存命中、工具调用六项汇总，以及一天中的活跃时段；明细页按项目、模型、工具、文件类型分别列表，附统计口径说明。时间范围可选近一年 / 半年 / 90 天 / 30 天 / 全部，日期按浏览器时区切分。规格见 [docs/usage-stats-spec.md](docs/usage-stats-spec.md)。

### 变更

- 左侧栏的「Git」入口默认隐藏。Git 工具窗口的面板仍然注册着，会话头的「Git」按钮（右侧栏一页式 Git）、输入框左侧的分支徽章和 Settings →「从 Git 克隆」都不受影响。想恢复的话，把 `src/git-workspace/window/index.ts` 里的 `SHOW_SIDEBAR_ENTRY` 改成 `true`。

### 内部

- 新增源码目录 `src/usage-stats/`：`model.ts`（日志折叠、行级 diff、聚合与热力图计算）、`scan.ts`（多帧 zstd 日志读取）、`cache.ts`（按文件的折叠缓存）、`host.ts`（后台扫描与 `/plugin-usage-stats/state` 路由）、`client.ts`、`view.ts`、`css.ts`。
- 会话日志是多帧 zstd：Node 的一次性解压只返回第一帧，流式解压又会报 `prefix_unknown`。所以读取器先按帧格式切分，再逐帧解压，并且每 12 ms 让出一次事件循环。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 均通过：576 个用例通过，另有 16 个 Git 安全集成用例默认跳过。

## [0.5.0] — 2026-11-08

### 新增

- **引用文件预览里的选中文本到对话**：右侧栏文件 tab（Markdown / 代码 / 纯文本）里选中文本后浮出「引用到对话」，点击把 **宿主机绝对路径 + 起止行号 + 源码原文** 插进当前会话输入框。首行是来源坐标 `绝对路径:起止行`：代码用围栏（信息行即来源坐标），Markdown / 纯文本用引用块并保留源码原格式。Markdown 预览的行号由「源码投影 → 选区匹配」得到（预览渲染的是 HTML）；内容上限 100 字：超出时在行边界截断、行号范围同步收窄到实际引用的行，并注明原文总字数；插入块以空行 + `---` 分割线 + 空行收尾，光标停在分割线下面隔一行处，接着写问题。规格见 [docs/quote-to-chat-spec.md](docs/quote-to-chat-spec.md)。

### 内部

- 新增源码目录 `src/quote-to-chat/`：`format.ts`（纯文本规则）、`project.ts`（DOM 可见文本投影）、`dom.ts`（行号解析）、`action.ts`（浮层组件）、`css.ts`、`index.ts`。
- 客户端 bundle 把 `react-dom` 声明为外置依赖（浮层用 `createPortal` portal 到 `document.body`），不内联第二份 React。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 均通过：494 个用例通过，另有 16 个 Git 安全集成用例默认跳过。

## [0.4.0] — 2026-11-07

0.3.0 只有会话图谱、分支徽章与「从 Git 克隆」。这一版把插件扩成「会话 + 能力 + 代码状态」三合一的界面。

### 新增

- **Git 工具窗口**（左侧栏 Git 图标打开，`main` 面板）：分支树（HEAD / 本地 / 远程，文件夹分组、搜索、检出、新建、删除、重命名、合并、变基）、带图线的提交日志（按分支 / 作者 / 日期 / 路径 / 文本或哈希过滤，分页、多选、右键菜单）、提交详情（信息、文件树、逐文件 diff）、本地更改面板（暂存 / 取消暂存 / 丢弃、写提交信息、修正上次提交、提交、提交并推送）、获取、更新（merge / rebase 二选一）、推送预览（提交清单 + 文件树 + force-with-lease）、stash 与 tag 控件。所有读写都通过 DSH 宿主的 `subprocess` 执行真实 `git`，不引入额外 git 库。
- **右侧栏一页式 Git**：`sidebar.right.pane.tab` 里的 Git 页，日志三列可调、并排 diff 两侧独立滚动且垂直 / 水平联动、推送预览三栏可调。
- **技能面板**：Settings →「技能」列出用户级与项目级技能；会话「技能」标签页只列当前会话真正能 `/` 调用的技能，并支持按路径过滤。
- **指令面板**：会话「指令」标签页按注入顺序列出会话会读到的 AGENTS.md，可在页内新建、编辑、删除（带只读预览）。
- **BTW 按钮**：会话运行时输入框左侧的 BTW，按当前进度分叉出一个只读会话（命名 `… · BTW`，侧栏行带气泡标记）并切过去，主任务在后台继续跑。
- 右栏标签菜单新增「关闭其他 / 关闭左侧 / 关闭右侧」。
- 会话头的「会话图谱」与「Git」开关在右栏已折叠时，首次点击会先把右栏展开。

### 改进

- **会话图谱的 fork 关系自愈**：新版 DSH 不再记录 fork 的父会话。图谱改为优先使用插件自己观察到的 `sessions.fork` 账本（落在宿主侧，跨页面 / 重启共享），其余按被复制的轮次前缀在同一工作目录内推断，再用宿主给的会话创建时间确定主干方向。
- 列表快照里缺 `turnOutline` 的会话改为按需读取，不再静默画成空树。
- 图谱与 Git 面板的交互细节：图线用斜线表示泳道切换、提交 / 分支树按层级缩进、并排 diff 提高滚动速度并做比例联动等。
- README 重写为产品总览 + 安装指南，并补上四张功能截图。

### 内部

- 源码按功能拆成 `src/session-map`、`src/git-workspace`、`src/skill-catalog`、`src/agent-instructions`、`src/btw`（`src/client` 更名为 `src/session-map`）。
- `pnpm typecheck`、`pnpm test`、`pnpm build` 均通过：448 个用例通过，另有 16 个 Git 安全集成用例默认跳过。
- 预构建产物 `lib/` 已随源码重建（安装方不执行安装期脚本）。

### 兼容性

- 仍按 DSH 0.2.x 的浏览器快照契约校准（`retainedBy.mainView`、`projectionValues.turnOutline` 等）。升级 DSH 大版本后若界面异常，先怀疑契约漂移。
- npm 包名保持 `@xiguazhiprince/dsh-session-map`；未 scoped 的 `dsh-session-map` 在 npm 上属于另一个作者。

## [0.3.0] — 2026-10-24

- 首次发布到 npm：会话图谱（轮次树画布、会话颜色与标签、当前会话树 / 全部会话、竖向 / 横向）、分支徽章、Settings →「从 Git 克隆」。

## [0.2.0] — 2026-10-18（tag `v0.2.0`，未发布到 npm）

- 轮次树改造：用户轮次成为节点，会话退成颜色与标签，fork 边从真正被继承的那一轮出发；长直链折叠。

## [0.1.0] — 2026-09-14（未发布）

- 仓库结构、`dsh.bundle` 层、`dsh.client` 声明与宿主半，图谱初版。
