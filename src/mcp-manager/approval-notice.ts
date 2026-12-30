/**
 * Model-facing notice after an MCP tool permission becomes 放行.
 *
 * The gate changes a per-tool policy, not the session approval policy, so the
 * product's own policy notice does not cover it. Without this note the model
 * keeps believing the tool still asks, while the gate silently lets it run.
 *
 * @module dsh-session-map/mcp-manager/approval-notice
 */
import { randomUUID } from 'node:crypto'
import type { ContextFormed, UserMessage } from '@deepseek-ai/dsh-llm'

declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    'mcp-approval': { kind: 'mcp-approval' } & ContextFormed
  }
}

/** Structural agent face; the real Agent satisfies it. */
interface NoticeAgentLike {
  inject?(message: UserMessage): void
}

/**
 * Queue a one-shot notice for the next model step.
 *
 * `inject` is delivered at a later pre-step, so calling it mid-tool does not
 * reorder the current call or its result.
 *
 * @param agent - the agent whose policy view must change.
 * @param server - MCP server name.
 * @param tool - tool name within the server.
 * @returns whether the notice was queued.
 */
export function notifyMcpToolAllowed(
  agent: NoticeAgentLike | undefined,
  server: string,
  tool: string,
): boolean {
  if (agent?.inject === undefined) return false
  const summary = `MCP tool ${server}/${tool} set to allow`
  try {
    // Build the identified user message directly: the plugin must not take a
    // runtime dependency on a DSH package that the profile does not install,
    // and an injected notice only needs the public message shape.
    agent.inject({
      id: randomUUID(),
      role: 'user',
      content: [{
        type: 'text',
        text: `The user set MCP tool "${server}/${tool}" to "allow": it will no longer ask for approval.`,
      }],
      source: { kind: 'mcp-approval', form: 'notice', summary },
    } as unknown as UserMessage)
    return true
  } catch {
    return false
  }
}
