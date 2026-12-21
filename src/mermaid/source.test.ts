/**
 * Mermaid 源码解析与代码块匹配的单元测试。
 *
 * @module dsh-session-map/mermaid/source.test
 */
import { describe, expect, it } from 'vitest'
import {
  matchMermaidBlocks,
  mermaidCodes,
  normalizeCodeText,
  parseFencedCodeBlocks,
} from './source'

describe('parseFencedCodeBlocks', () => {
  it('parses a plain backtick fence with its language', () => {
    const blocks = parseFencedCodeBlocks([
      '# 标题',
      '',
      '```mermaid',
      'flowchart LR',
      '  A --> B',
      '```',
      '',
      '正文',
    ].join('\n'))
    expect(blocks).toEqual([{ lang: 'mermaid', code: 'flowchart LR\n  A --> B' }])
  })

  it('keeps the first word of the info string as the language', () => {
    const blocks = parseFencedCodeBlocks('```Mermaid title="架构"\nA-->B\n```')
    expect(blocks).toEqual([{ lang: 'mermaid', code: 'A-->B' }])
  })

  it('supports tilde fences and longer closing fences', () => {
    const blocks = parseFencedCodeBlocks('~~~mermaid\ngraph TD\nA-->B\n~~~~\n```js\nlet a = 1\n```')
    expect(blocks).toEqual([
      { lang: 'mermaid', code: 'graph TD\nA-->B' },
      { lang: 'js', code: 'let a = 1' },
    ])
  })

  it('parses fences nested inside blockquotes', () => {
    const blocks = parseFencedCodeBlocks('> 说明\n>\n> ```mermaid\n> graph TD\n>   A-->B\n> ```')
    expect(blocks).toEqual([{ lang: 'mermaid', code: 'graph TD\n  A-->B' }])
  })

  it('strips up to the opening indentation from content lines', () => {
    const blocks = parseFencedCodeBlocks('  ```mermaid\n  graph TD\n    A-->B\n  ```')
    expect(blocks).toEqual([{ lang: 'mermaid', code: 'graph TD\n  A-->B' }])
  })

  it('keeps an unclosed fence running to the end of the document', () => {
    const blocks = parseFencedCodeBlocks('```mermaid\ngraph TD\nA-->B')
    expect(blocks).toEqual([{ lang: 'mermaid', code: 'graph TD\nA-->B' }])
  })

  it('ignores inline code and backticks inside a backtick info string', () => {
    const blocks = parseFencedCodeBlocks('行内 ```` 不是围栏\n\n```js`x\n普通文本')
    expect(blocks).toEqual([])
  })

  it('normalizes CRLF input', () => {
    const blocks = parseFencedCodeBlocks('```mermaid\r\ngraph TD\r\nA-->B\r\n```')
    expect(blocks).toEqual([{ lang: 'mermaid', code: 'graph TD\nA-->B' }])
  })

  it('handles empty fences', () => {
    expect(parseFencedCodeBlocks('```mermaid\n```')).toEqual([{ lang: 'mermaid', code: '' }])
  })
})

describe('normalizeCodeText', () => {
  it('unifies line endings and removes at most one trailing newline', () => {
    expect(normalizeCodeText('A\r\nB\r\n')).toBe('A\nB')
    expect(normalizeCodeText('A\n\n')).toBe('A\n')
    expect(normalizeCodeText('A')).toBe('A')
  })
})

describe('mermaidCodes', () => {
  it('returns only mermaid fences in document order', () => {
    const markdown = [
      '```js',
      'const a = 1',
      '```',
      '```mermaid',
      'graph TD',
      'A-->B',
      '```',
      '```mermaid',
      'sequenceDiagram',
      'A->>B: hi',
      '```',
    ].join('\n')
    expect(mermaidCodes(markdown)).toEqual(['graph TD\nA-->B', 'sequenceDiagram\nA->>B: hi'])
  })
})

describe('matchMermaidBlocks', () => {
  it('matches rendered code blocks by normalized text and keys duplicates by occurrence', () => {
    const markdown = [
      '```mermaid',
      'graph TD',
      'A-->B',
      '```',
      '```mermaid',
      'graph TD',
      'A-->B',
      '```',
      '```js',
      'const a = 1',
      '```',
    ].join('\n')
    const domCodes = ['const a = 1', 'graph TD\nA-->B', 'graph TD\nA-->B']
    const matches = matchMermaidBlocks(domCodes, markdown)
    expect(matches).toEqual([
      { index: 1, key: 'graph TD\nA-->B\u00000', code: 'graph TD\nA-->B' },
      { index: 2, key: 'graph TD\nA-->B\u00001', code: 'graph TD\nA-->B' },
    ])
  })

  it('returns nothing when the document has no mermaid fence', () => {
    expect(matchMermaidBlocks(['const a = 1'], '```js\nconst a = 1\n```')).toEqual([])
    expect(matchMermaidBlocks([], '')).toEqual([])
  })
})
