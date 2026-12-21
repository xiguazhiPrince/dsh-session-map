/**
 * Mermaid 源码的纯文本工具层。
 *
 * 这里只做字符串运算，不碰 DOM、React 或 mermaid 运行时，因此单测可以直接覆盖
 * 每一条围栏解析规则。聊天里的 mermaid 围栏由产品的围栏槽位直接给出源码，不需要
 * 这里解析；右侧栏 Markdown 文档没有围栏槽位，只能从文档源码里找出 mermaid 围栏，
 * 再按源码内容与渲染出来的代码块一一对应。
 *
 * @module dsh-session-map/mermaid/source
 */

/** 一个 Markdown 围栏代码块。 */
export interface FencedCodeBlock {
  /** 信息串里的语言词，已转小写；没有语言时为空字符串。 */
  readonly lang: string
  /** 围栏正文（不含结尾围栏行）。 */
  readonly code: string
}

/** 文档里一个命中的 Mermaid 代码块在 DOM 代码块列表中的位置与稳定键。 */
export interface MermaidBlockMatch {
  /** 在传入的 DOM 代码块文本列表中的下标。 */
  readonly index: number
  /** 同一份文档内区分重复图表的键（代码内容 + 出现序号）。 */
  readonly key: string
  /** 归一化后的 Mermaid 源码。 */
  readonly code: string
}

/** 解析一行开头可能带的 Markdown 引用块前缀（`>`，可嵌套）。 */
function splitBlockquote(line: string): { readonly text: string; readonly depth: number } {
  let text = line
  let depth = 0
  for (;;) {
    const match = /^ {0,3}> ?/.exec(text)
    if (match === null) break
    text = text.slice(match[0].length)
    depth += 1
  }
  return { text, depth }
}

/** 从一行内容里剥掉指定层数的引用块前缀。 */
function stripBlockquoteDepth(line: string, depth: number): string {
  let text = line
  for (let index = 0; index < depth; index++) {
    const match = /^ {0,3}> ?/.exec(text)
    if (match === null) break
    text = text.slice(match[0].length)
  }
  return text
}

/** 去掉围栏起始缩进所允许的内容缩进（最多 `indent` 个空格）。 */
function stripIndent(line: string, indent: number): string {
  let index = 0
  while (index < indent && line[index] === ' ') index += 1
  return line.slice(index)
}

/** 匹配围栏起始行。 */
function matchFenceOpen(line: string): { readonly indent: number; readonly marker: string; readonly info: string } | null {
  const match = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line)
  if (match === null) return null
  const marker = match[2] ?? ''
  const info = match[3] ?? ''
  // 反引号围栏的信息串里不能再出现反引号，否则它不是围栏起始行。
  if (marker.startsWith('`') && info.includes('`')) return null
  return { indent: match[1]?.length ?? 0, marker, info }
}

/** 匹配围栏结束行：同种字符、长度不少于起始围栏，且后面只有空白。 */
function isFenceClose(line: string, marker: string): boolean {
  const match = /^( {0,3})(`{3,}|~{3,})[ \t]*$/.exec(line)
  if (match === null) return false
  const candidate = match[2] ?? ''
  return candidate[0] === marker[0] && candidate.length >= marker.length
}

/**
 * 把 Markdown 源码里的围栏代码块解析出来。
 *
 * 支持反引号与波浪线围栏、最多 3 个空格缩进、`>` 引用块内的围栏，以及未闭合的
 * 围栏（按 CommonMark 一直延伸到文末）。普通段落与行内代码不受影响。
 * @param markdown - Markdown 源码。
 * @returns 按出现顺序排列的围栏代码块。
 */
export function parseFencedCodeBlocks(markdown: string): FencedCodeBlock[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const blocks: FencedCodeBlock[] = []
  let index = 0
  while (index < lines.length) {
    const rawLine = lines[index] ?? ''
    const outer = splitBlockquote(rawLine)
    const open = matchFenceOpen(outer.text)
    if (open === null) {
      index += 1
      continue
    }
    const body: string[] = []
    index += 1
    while (index < lines.length) {
      const contentLine = stripBlockquoteDepth(lines[index] ?? '', outer.depth)
      if (isFenceClose(contentLine, open.marker)) {
        index += 1
        break
      }
      body.push(stripIndent(contentLine, open.indent))
      index += 1
    }
    const info = open.info.trim()
    const lang = info === '' ? '' : (info.split(/\s+/)[0] ?? '').toLowerCase()
    blocks.push({ lang, code: body.join('\n') })
  }
  return blocks
}

/**
 * 统一代码文本，便于源码与渲染后的 DOM 文本比较。
 * @param code - 原始代码文本。
 * @returns 换行统一为 `\n`，并去掉至多一个结尾换行。
 */
export function normalizeCodeText(code: string): string {
  const unified = code.replace(/\r\n?/g, '\n')
  return unified.endsWith('\n') ? unified.slice(0, -1) : unified
}

/**
 * 列出文档里所有 Mermaid 围栏的源码。
 * @param markdown - Markdown 源码。
 * @returns 归一化后的 Mermaid 源码列表，按出现顺序排列。
 */
export function mermaidCodes(markdown: string): string[] {
  return parseFencedCodeBlocks(markdown)
    .filter(block => block.lang === 'mermaid')
    .map(block => normalizeCodeText(block.code))
}

/**
 * 在渲染出来的代码块里找出与文档中 Mermaid 围栏对应的那些。
 * @param domCodes - 按文档顺序排列的 DOM 代码块文本。
 * @param markdown - 文档 Markdown 源码。
 * @returns 命中的代码块位置、稳定键与源码。
 */
export function matchMermaidBlocks(domCodes: readonly string[], markdown: string): MermaidBlockMatch[] {
  const wanted = new Set(mermaidCodes(markdown))
  if (wanted.size === 0) return []
  const occurrences = new Map<string, number>()
  const matches: MermaidBlockMatch[] = []
  for (let index = 0; index < domCodes.length; index++) {
    const code = normalizeCodeText(domCodes[index] ?? '')
    if (!wanted.has(code)) continue
    const occurrence = occurrences.get(code) ?? 0
    occurrences.set(code, occurrence + 1)
    matches.push({ index, key: `${code}\u0000${occurrence}`, code })
  }
  return matches
}
