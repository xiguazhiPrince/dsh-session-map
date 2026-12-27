/**
 * 标准模式配置改写函数的测试：只开启 `tool-subagent-fork` 的模型选择，
 * 按需写入独立默认模型，保留其它插件、分组、agentOptions 与表达式对象。
 *
 * @module dsh-session-map/fork-default-model/model.test
 */
import { describe, expect, it } from 'vitest'
import {
  applyForkModelSelection,
  forkModelKey,
  parseForkModel,
  sameForkModel,
  type ConfigRecord,
  type ForkModel,
} from './model'

function standardConfig(): ConfigRecord {
  return {
    id: 'standard',
    order: 1,
    plugins: [
      { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: 'You are a coding agent.', text: '{{model}}' } },
      {
        id: 'delegation',
        name: 'cordis:group',
        group: true,
        isolate: { workflowEngine: true },
        config: [
          {
            id: 'tool-subagent',
            name: '@deepseek-ai/dsh-tool-subagent',
            config: { provider: 'spawn', toolName: 'subagent', modelSelection: true, modelDiscovery: true },
          },
          {
            id: 'tool-subagent-fork',
            name: '@deepseek-ai/dsh-tool-subagent',
            config: { provider: 'fork', toolName: 'subagent_fork' },
          },
          { id: 'tool-bash', name: '@deepseek-ai/dsh-tool-bash', disabled: { __jsExpr: "process.platform === 'win32'" } },
        ],
      },
    ],
  }
}

const FORK_MODEL: ForkModel = { provider: 'opencode-go', model: 'deepseek-v4.1-flash' }

function forkConfig(config: ConfigRecord): ConfigRecord {
  const delegation = (config.plugins as ConfigRecord[])[1] as ConfigRecord
  const fork = (delegation.config as ConfigRecord[])[1] as ConfigRecord
  return fork.config as ConfigRecord
}

describe('applyForkModelSelection', () => {
  it('没有独立模型时只把 tool-subagent-fork 的 modelSelection 设为 true，其它内容保持不变', () => {
    const original = standardConfig()
    const snapshot = structuredClone(original)

    const result = applyForkModelSelection(original, null)

    expect(result.found).toBe(true)
    expect(result.changed).toBe(true)
    expect(result.config).not.toBe(original)
    expect(original).toEqual(snapshot)

    const expected = structuredClone(snapshot)
    const expectedDelegation = (expected.plugins as ConfigRecord[])[1] as ConfigRecord
    const expectedFork = (expectedDelegation.config as ConfigRecord[])[1] as ConfigRecord
    ;(expectedFork.config as ConfigRecord).modelSelection = true
    expect(result.config).toEqual(expected)
  })

  it('有独立模型时写入 agentOptions.provider/model，并保留 agentOptions 里其它字段', () => {
    const config = standardConfig()
    const fork = forkConfig(config)
    fork.agentOptions = { maxTokens: 4096, reasoningEffort: 'high' }

    const result = applyForkModelSelection(config, FORK_MODEL)
    const updated = forkConfig(result.config)
    expect(result.changed).toBe(true)
    expect(updated.modelSelection).toBe(true)
    expect(updated.agentOptions).toEqual({
      maxTokens: 4096,
      reasoningEffort: 'high',
      provider: 'opencode-go',
      model: 'deepseek-v4.1-flash',
    })
    expect(fork.agentOptions).toEqual({ maxTokens: 4096, reasoningEffort: 'high' })
  })

  it('已经开启且模型相同时幂等返回原对象', () => {
    const first = applyForkModelSelection(standardConfig(), FORK_MODEL)
    const second = applyForkModelSelection(first.config, FORK_MODEL)
    expect(second.found).toBe(true)
    expect(second.changed).toBe(false)
    expect(second.config).toBe(first.config)
  })

  it('修改独立模型会替换 provider/model，并保留 agentOptions 里其它字段', () => {
    const config = standardConfig()
    const fork = forkConfig(config)
    fork.modelSelection = true
    fork.agentOptions = { maxTokens: 2048, provider: 'old-provider', model: 'old-model' }

    const result = applyForkModelSelection(config, FORK_MODEL)
    expect(result.changed).toBe(true)
    expect(forkConfig(result.config).agentOptions).toEqual({
      maxTokens: 2048,
      provider: 'opencode-go',
      model: 'deepseek-v4.1-flash',
    })
  })

  it('清空独立模型时只移除自己写入的模型字段，未由本函数管理的 agentOptions 保持原样', () => {
    const config = standardConfig()
    const fork = forkConfig(config)
    fork.agentOptions = { maxTokens: 2048 }

    const result = applyForkModelSelection(config, null)
    expect(forkConfig(result.config)).toEqual({
      provider: 'fork',
      toolName: 'subagent_fork',
      modelSelection: true,
      agentOptions: { maxTokens: 2048 },
    })
    expect(forkConfig(result.config).agentOptions).not.toHaveProperty('provider')
  })

  it('原始配置中已有 provider/model 时，清除独立模型会恢复原始字段', () => {
    const config = standardConfig()
    const fork = forkConfig(config)
    fork.agentOptions = { provider: 'original-provider', model: 'original-model' }

    const withOverride = applyForkModelSelection(config, FORK_MODEL)
    expect(forkConfig(withOverride.config).agentOptions).toEqual({
      provider: 'opencode-go',
      model: 'deepseek-v4.1-flash',
    })
    const restored = applyForkModelSelection(config, null)
    expect(forkConfig(restored.config).agentOptions).toEqual({
      provider: 'original-provider',
      model: 'original-model',
    })
  })

  it('原始配置已开启模型选择但没有独立模型时返回未修改', () => {
    const config = standardConfig()
    forkConfig(config).modelSelection = true
    const result = applyForkModelSelection(config, null)
    expect(result.found).toBe(true)
    expect(result.changed).toBe(false)
    expect(result.config).toBe(config)
  })

  it('没有 tool-subagent-fork 时返回 found=false 且不改动配置', () => {
    const config: ConfigRecord = { id: 'standard', plugins: [{ id: 'persona' }] }
    const result = applyForkModelSelection(config, FORK_MODEL)
    expect(result.found).toBe(false)
    expect(result.changed).toBe(false)
    expect(result.config).toBe(config)
  })

  it('支持位于顶层的 tool-subagent-fork 行，以及缺少 config 的目标行', () => {
    const topLevel: ConfigRecord = {
      id: 'standard',
      plugins: [{ id: 'tool-subagent-fork', name: '@deepseek-ai/dsh-tool-subagent' }],
    }
    const result = applyForkModelSelection(topLevel, FORK_MODEL)
    expect(result.found).toBe(true)
    expect(result.changed).toBe(true)
    expect(result.config.plugins).toEqual([
      {
        id: 'tool-subagent-fork',
        name: '@deepseek-ai/dsh-tool-subagent',
        config: {
          modelSelection: true,
          agentOptions: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' },
        },
      },
    ])
  })

  it('目标配置不是对象时不抛出也不强行覆盖', () => {
    const config: ConfigRecord = { plugins: [{ id: 'tool-subagent-fork', config: 'invalid' }] }
    const result = applyForkModelSelection(config, FORK_MODEL)
    expect(result.found).toBe(true)
    expect(result.changed).toBe(false)
    expect(result.config).toBe(config)
  })

  it('没有 plugins 字段时按缺失处理', () => {
    const config: ConfigRecord = { id: 'standard' }
    const result = applyForkModelSelection(config, FORK_MODEL)
    expect(result.found).toBe(false)
    expect(result.changed).toBe(false)
  })
})

describe('parseForkModel', () => {
  it('接受 null、对象并去除首尾空白', () => {
    expect(parseForkModel(null)).toBeNull()
    expect(parseForkModel({ provider: ' opencode-go ', model: ' deepseek-v4.1-flash ' }))
      .toEqual({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' })
  })

  it('拒绝非对象、缺失字段和空字符串', () => {
    expect(() => parseForkModel('opencode-go')).toThrow('must be null or an object')
    expect(() => parseForkModel([])).toThrow('must be null or an object')
    expect(() => parseForkModel({ provider: '', model: 'm' })).toThrow('non-empty provider and model')
    expect(() => parseForkModel({ provider: 'p', model: '  ' })).toThrow('non-empty provider and model')
  })

  it('模型相等比较与稳定键', () => {
    expect(sameForkModel(FORK_MODEL, { ...FORK_MODEL })).toBe(true)
    expect(sameForkModel(FORK_MODEL, { ...FORK_MODEL, model: 'other' })).toBe(false)
    expect(sameForkModel(null, null)).toBe(true)
    expect(sameForkModel(FORK_MODEL, null)).toBe(false)
    expect(forkModelKey(FORK_MODEL)).toBe('["opencode-go","deepseek-v4.1-flash"]')
  })
})
