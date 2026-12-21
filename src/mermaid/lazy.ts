/**
 * 懒加载分块的入口：只导出 mermaid 本体。
 *
 * 这个文件被单独打成 `client.mermaid.js`，通过 `require.async` 按需加载；主
 * `client.js` 不静态引用 mermaid，避免每次启动页面都下载几 MB 的图表引擎。
 *
 * @module dsh-session-map/mermaid/lazy
 */
import mermaid from 'mermaid'

export default mermaid
