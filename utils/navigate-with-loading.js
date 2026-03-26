/**
 * 带「全屏白遮罩」的跳转与打开会话
 *
 * ## 为何遮罩盖不住、下一页会「闪一下」？
 *
 * 1. **原生组件独立层**：`<button>`、`<input>`、`<textarea>`、`<camera>`、`<map>` 等在微信里走原生渲染层，
 *    与 WebView 里的普通 `<view>` 不在同一套合成顺序里。仅提高 `z-index` 的白底 `<view>` 遮罩
 *    **无法可靠地盖住** 已挂到页面上的原生组件，常见表现是底部输入框、按钮在「加载中」仍露出一截或闪一下。
 *
 * 2. **中间态 setData**：先关遮罩、下一帧再写入列表数据，或分成两次 `setData`，会先出现一帧「有原生控件但遮罩已没」
 *    或布局抖动。
 *
 * ## 推荐写法（本项目统一遵守）
 *
 * - **遮罩为 true 时**：对含 `<button>` / `<input>` 等整块内容使用 **`wx:if="{{!XXXLoading}}"` 不渲染**，
 *   只保留遮罩层，页面上没有原生组件，就不会穿透。
 * - **数据就绪**：**一次 `setData`** 同时写入业务字段与 `XXXLoading: false`，避免拆成两次。
 * - **遮罩节点**：`position: fixed` + 全屏 + 足够大的 `z-index`（见 app.wxss `.page-loading-mask`），并
 *   **`catchtouchmove="{{ absorbTouchMove 绑定 }}"`** 避免误触下层（需在 Page 上挂 `absorbTouchMove`）。
 * - **能用 `<view>` 模拟的按钮**（如发送）可减少原生层；列表里大量 `<button>` 在遮罩期间已用 `wx:if` 整体卸掉时可保留。
 *
 * ## 「公告详情」范式（列表点进子页的最佳实践）
 *
 * 1. **子页使用默认 navigationBar**（勿用 custom 顶栏盖住系统栏）：`json` 里配好标题色
 *    `navigationBarBackgroundColor` / `navigationBarTextStyle`，首屏即见蓝条 + 标题。
 * 2. **源页**：`navigateWithLoading` + 列表区 `wx:if="{{!navLoading}}"`，跳转过程中全屏白遮罩。
 * 3. **子页 onLoad**（与 `pages/announce/announce`、`pages/message/chat` 一致）：先 **同步** `setData({ detailLoading: true, 业务空态 })`，
 *    再 `wx.setNavigationBarTitle`（公告固定「公告详情」；聊天可从上一页带 `nickname` / `title` query），最后发起请求。
 *    内容区：`<view wx:if="{{detailLoading}}" class="page-loading-mask">…</view>`，正文 **仅** 在 `detailLoading === false` 且数据就绪后
 *    用 `wx:if` 挂载（聊天用 `wx:if="{{!detailLoading}}"` 包住含 `<input>` 的整块，避免原生层穿透）。
 * 4. **接口返回**：**一次** `setData({ detailLoading: false, …业务字段 })`。
 *
 * ## `navigateWithLoading` 须在 setData 回调里再 `navigateTo`
 *
 * 若在同一个同步函数里先 `setData({ navLoading: true })` 立刻 `wx.navigateTo`，下一帧可能直接开始转场，
 * **遮罩尚未绘制**（尤其从 **tabBar 页**如「消息」进聊天时），看起来就像从没加遮罩。应先
 * `setData(..., () => wx.navigateTo(...))`。
 */

function absorbTouchMove() {}

function navigateWithLoading(page, url) {
  if (!page || typeof page.setData !== 'function') return
  page.setData({ navLoading: true }, () => {
    wx.navigateTo({
      url,
      complete: () => {
        page.setData({ navLoading: false })
      }
    })
  })
}

/**
 * 打开聊天会话并 navigateTo 聊天页；期间展示 contactLoading（需在 wxml 中绑定遮罩）
 * @param {Object} page
 * @param {() => Promise<{ sessionId?: string|number }>} openSessionFn 返回含 sessionId 的 Promise
 * @param {string} [extraQuery] 附在 url 上的查询串，如 '&title=聊天'
 */
function openChatNavigateWithLoading(page, openSessionFn, extraQuery) {
  if (!page || typeof page.setData !== 'function') return
  const extra = extraQuery != null ? String(extraQuery) : ''
  page.setData({ contactLoading: true }, () => {
    openSessionFn()
      .then((r) => {
        const sid = r && r.sessionId
        if (sid == null || sid === '') {
          page.setData({ contactLoading: false })
          wx.showToast({ title: '打开会话失败', icon: 'none' })
          return
        }
        let chatUrl = '/pages/message/chat?sessionId=' + encodeURIComponent(String(sid))
        if (extra) {
          chatUrl += extra.startsWith('&') ? extra : '&' + extra
        }
        wx.navigateTo({
          url: chatUrl,
          complete: () => page.setData({ contactLoading: false })
        })
      })
      .catch((m) => {
        page.setData({ contactLoading: false })
        wx.showToast({ title: String(m), icon: 'none' })
      })
  })
}

module.exports = {
  navigateWithLoading,
  openChatNavigateWithLoading,
  absorbTouchMove
}
