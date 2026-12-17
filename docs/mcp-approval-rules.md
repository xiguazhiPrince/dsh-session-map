# MCP 工具审批与权限判断规则

这份文档说明 MCP 工具调用在 Host 侧「先看什么、再看什么」的完整顺序，以及审批卡上四种答复各自的作用范围。界面设计见 [approval-panel.html](approval-panel.html)。

## 参与判断的几层规则

| 规则 | 来源 | 作用范围 | 能否被「仅本会话允许」绕过 |
|---|---|---|---|
| 新会话默认不启用 MCP | profile 的 `mcp-session-visibility.json` 的 `defaultEnabled` | 没有自己记录的会话 | 不能 |
| 本会话隐藏某台服务器 | `mcp-session-visibility.json` 的 `sessions[sessionId]` | 单个会话 | 不能 |
| 工具权限：放行 / 问我 / 禁止 | `mcp-tool-policy.json` 的 `servers[server]` | 整个 profile | 不能（只在「问我」这一层替代弹卡） |
| 会话级允许 | Host 进程内存，不写盘 | 单个会话的单个 `(server, tool)` | 它本身就是替代「问我」的那条记录 |
| 调用守卫 `guard()` | 权限门最后一道 | 所有调用 | 不能 |

可见工具集（模型能看到的工具 schema）只由前三层决定：禁止的工具、本会话隐藏的服务器、默认不启用会话里的全部 MCP 工具都会从模型的可见集里摘掉。**会话级允许不改变可见性**——「问我」的工具本来就是可见的，它只改变「调用时要不要弹审批卡」。

## 优先级顺序

```
工具调用进入 pre-execute
  1. 本会话默认不启用 MCP？                → 拒绝
  2. 所属服务器在本会话被隐藏？            → 拒绝
  3. 查 profile 工具策略（allow / ask / deny）
       deny（策略无此工具或服务器被移除时 pre-execute 放过，由 guard 拒绝）
       allow                                 → 直接执行
       ask（问我）                           → 进入会话允许与审批卡分支
  4. ask 分支：
       本会话已有该 (server, tool) 的允许？ → 直接执行，不弹审批卡
       否则弹审批卡，按用户答案处理（见下表）
```

`tools/guard()` 在 `pre-execute` 与审批都结束后再检查一次：策略为禁止、本会话默认不启用 MCP、服务器被本会话隐藏时直接拒绝。会话级允许不改变这几条，因此看不到/被禁止的工具不会因为有过会话允许就执行。

## 伪代码

```ts
// sessionAllows：Host 进程内的临时表，Map<sessionId, Set<"server\0tool">>
// 没有对应的磁盘文件

function preExecute(call, agent):
  sessionId = agent?.id

  // 硬限制：会话允许不能绕过
  if defaultHidesSession(sessionId) and call.name 以 "mcp__" 开头:
      return deny("MCP 工具在本会话默认不启用；在会话的 MCP 面板里打开需要的那台")

  hiddenServer = hiddenServerOf(call.name, hiddenServersOf(sessionId))
  if hiddenServer != undefined:
      return deny(`MCP 服务器 ${hiddenServer} 在本会话被隐藏了`)

  decision = policyFor(call.name)       // { server, tool, permission } | undefined
  if decision == undefined:
      return next()
  if decision.permission == "deny":
      return next()                     // 交给 guard 拒绝
  if decision.permission == "allow":
      return next()

  // 到这里 decision.permission == "ask"
  if call.signal.aborted:
      return cancel()
  if sessionAllows.has(sessionId, decision.server, decision.tool):
      return next()                     // 静默放行：不弹卡、不写 asked 审计

  result = requestToolApproval({ sessionId, server: decision.server, tool: decision.tool, ... })

  switch result.kind:
    case "allow":                       // 允许一次
      audit.decided(id, "allow", policyWritten = false)
      return next()

    case "deny":                        // 拒绝
      audit.decided(id, "deny", policyWritten = false)
      return deny("用户拒绝了 …")

    case "session":                     // 仅本会话允许
      if audit.decided(id, "session", policyWritten = false) 失败:
          return deny("审批结果记录失败 …")   // fail-closed，不留下允许
      sessionAllows.add(sessionId, decision.server, decision.tool)
      // 同一会话、同一工具的其它已排队请求也按 session 结算，避免再弹第二张卡
      settlePendingApprovalsForTool(sessionId, decision.server, decision.tool, { kind: "session" })
      return next()

    case "always":                      // 总是放行
      writePolicy(decision.server, decision.tool -> "allow")  // 写 mcp-tool-policy.json
      reloadGatePolicy()                // 同时清掉不再满足 ask 的会话允许
      audit.decided(id, "always", policyWritten = true)
      audit.policyChanged({ from: "ask", to: "allow" })
      notifyMcpToolAllowed(agent, decision.server, decision.tool)
      return next()

    case "timeout" | "cancelled" | "unavailable":
      // 保持原有的超时、取消、不可用处理
```

```ts
function guard(call, agent):
  if policyFor(call.name).permission == "deny":
      return deny("工具未开启")
  if defaultHidesSession(agent.id) and call.name 以 "mcp__" 开头:
      return deny(…)
  if hiddenServerOf(call.name, hiddenServersOf(agent.id)) != undefined:
      return deny(…)
  return undefined
```

### 撤销与策略变化

```ts
// 工具条上的「撤销」：POST /plugin-mcp-manager/session-allows/revoke
function revoke(sessionId, server, tool):
  sessionAllows.remove(sessionId, server, tool)   // 幂等：不存在也算成功
  return listSessionAllows(sessionId)             // 面板用返回的列表刷新

// 每次 profile 策略重载（MCP 页改权限、总是放行、外部改策略文件、删除服务器）
function onPolicyReload(newPolicy):
  for (sessionId, server, tool) in sessionAllows:
      if permissionOf(newPolicy, server, tool) != "ask":
          sessionAllows.remove(sessionId, server, tool)
```

因此工具被改成「放行」或「禁止」、服务器被删除后，旧会话允许不会残留；之后就算把权限改回「问我」，也不会复活之前的会话允许。

## 四种答复的作用范围

| 答复 | 当前调用 | 之后同会话同工具 | 写 `mcp-tool-policy.json` | 影响其他会话 | 审计 `decided.outcome` |
|---|---|---|---|---|---|
| 拒绝 | 拒绝 | 继续问我 | 否 | 否 | `deny` |
| 允许一次 | 执行 | 继续问我 | 否 | 否 | `allow` |
| 仅本会话允许 | 执行 | 不再询问，直到撤销或策略变化 | 否 | 否 | `session` |
| 总是放行（二次确认） | 执行 | 不再询问 | 是，改成「放行」 | 是（全局） | `always`，并写 `policy-changed` |

会话级允许不影响同服务器的其他工具，也不影响其他会话；其他会话调用同一工具仍然弹审批卡。

## 生命周期与审计

- **存储位置**：只在 Host 进程内存里，不写任何文件。
- **页面刷新**：Host 还活着，会话允许仍在，工具条会重新读取并显示。
- **新开会话 / 分叉**：新的 `sessionId` 查不到旧记录，自动从「每次问我」开始。
- **Host 进程重启或插件重载**：内存表清空，会话允许全部消失。
- **隐藏服务器**：不会清掉会话允许（隐藏只是让限制优先生效）；重新显示服务器后，原来的会话允许仍可在工具条里看到并撤销。
- **并行调用**：同一会话、同一工具的多个请求同时等待审批时，第一个按「仅本会话允许」答复后，其余排队请求一并按 `session` 结算，只弹一张卡。
- **串行 / 并发接口**：`GET /plugin-mcp-manager/session-allows?sessionId=…` 返回当前会话的允许列表；`POST /plugin-mcp-manager/session-allows/revoke` 撤销一条并返回剩余列表；`POST /plugin-mcp-manager/approvals/answer` 接受 `allow / deny / always / session` 四种 `decision`。
- **审计**：审批决定仍写入 `$DSH_HOME/session-map/approvals/<sessionId>.jsonl`，`decided` 的 outcome 新增 `session`，`policyWritten` 为 `false`；不新增记录种类。会话允许生效后的静默放行不再写 `asked`；撤销不写审计。
- **审计失败**：`session` 决定写审计失败时按 fail-closed 处理——不记录允许、不执行当前调用，返回 `APPROVAL_UNAVAILABLE`。

## 相关实现

- Host 权限门与路由：`src/mcp-manager/gate.ts`、`src/mcp-manager/session-allows.ts`、`src/mcp-manager/approval-broker.ts`、`src/mcp-manager/host.ts`
- 浏览器审批卡与工具条：`src/mcp-manager/approval-overlay.ts`、`src/mcp-manager/session-allow-strip.ts`、`src/mcp-manager/session-css.ts`
