/**
 * 独立 fork 默认模型的磁盘文档解析测试。
 *
 * @module dsh-session-map/fork-default-model/settings.test
 */
import { describe, expect, it } from 'vitest'
import { forkDefaultModelPath, parseForkDefaultModelDocument } from './settings'

describe('forkDefaultModelPath', () => {
  it('文件位于 profile 目录内的固定名字', () => {
    expect(forkDefaultModelPath('/profiles/web')).toBe('/profiles/web/fork-default-model.json')
  })
})

describe('parseForkDefaultModelDocument', () => {
  it('解析 null 与合法模型', () => {
    expect(parseForkDefaultModelDocument('null')).toBeNull()
    expect(parseForkDefaultModelDocument('{"provider":"opencode-go","model":"deepseek-v4.1-flash"}'))
      .toEqual({ provider: 'opencode-go', model: 'deepseek-v4.1-flash' })
  })

  it('JSON 损坏或字段无效时抛出明确错误', () => {
    expect(() => parseForkDefaultModelDocument('{')).toThrow('not valid JSON')
    expect(() => parseForkDefaultModelDocument('{"provider":"opencode-go"}')).toThrow('non-empty provider and model')
    expect(() => parseForkDefaultModelDocument('[]')).toThrow('must be null or an object')
  })
})
