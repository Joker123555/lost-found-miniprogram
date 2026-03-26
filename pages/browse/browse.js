const api = require('../../utils/request.js')
const {
  navigateWithLoading,
  openChatNavigateWithLoading,
  absorbTouchMove
} = require('../../utils/navigate-with-loading.js')

function fullImageUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  const app = getApp()
  const base = (app && app.globalData && app.globalData.apiBase) || ''
  return base + (s.startsWith('/') ? s : '/' + s)
}

Page({
  absorbTouchMove,
  data: {
    type: 0,
    keyword: '',
    categoryOptions: [],
    categoryIndex: 0,
    categoryId: null,
    categoryName: '类型',
    list: [],
    page: 0,
    loading: false,
    navLoading: false,
    contactLoading: false,
    hasMore: true
  },
  onLoad(q) {
    const t = q.type !== undefined && q.type !== '' ? Number(q.type) : 0
    this.setType(t)
    api
      .get('/api/categories', false)
      .then((list) => {
        const arr = Array.isArray(list) ? list : []
        const categoryOptions = [{ id: null, name: '全部' }].concat(
          arr.map((c) => ({ id: c.id, name: c.name || '' }))
        )
        this.setData({
          categoryOptions,
          categoryIndex: 0,
          categoryId: null,
          categoryName: '类型'
        })
      })
      .catch(() => {})
  },
  onShow() {
    this.setData({ page: 0, list: [], hasMore: true })
    this.load()
  },
  setType(t) {
    const type = t === 1 ? 1 : 0
    const title = type === 1 ? '失物招领' : '寻物启事'
    this.setData({ type })
    wx.setNavigationBarTitle({ title })
  },
  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value || '' })
  },
  onSearch() {
    this.setData({ page: 0, list: [], hasMore: true })
    this.load()
  },
  pickCategory(e) {
    const i = parseInt(String(e.detail.value), 10)
    const opts = this.data.categoryOptions || []
    const sel = opts[i]
    if (!sel) return
    this.setData({
      categoryIndex: i,
      categoryId: sel.id == null ? null : sel.id,
      categoryName: sel.name || '类型',
      page: 0,
      list: [],
      hasMore: true
    })
    this.load()
  },
  load() {
    if (this.data.loading || !this.data.hasMore) return
    this.setData({ loading: true })
    const kw = (this.data.keyword || '').trim()
    const cid = this.data.categoryId
    const query =
      `/api/items?type=${this.data.type}&page=${this.data.page}&size=10` +
      (kw ? `&keyword=${encodeURIComponent(kw)}` : '') +
      (cid != null ? `&categoryId=${cid}` : '')
    api
      .get(query, false)
      .then((pageData) => {
        const records = (pageData.content || []).map((it) =>
          Object.assign({}, it, { coverUrl: fullImageUrl(it.coverUrl) })
        )
        this.setData({
          list: this.data.page === 0 ? records : this.data.list.concat(records),
          hasMore: !pageData.last,
          page: this.data.page + 1,
          loading: false
        })
      })
      .catch((msg) => {
        this.setData({ loading: false })
        wx.showToast({ title: String(msg), icon: 'none' })
      })
  },
  onReachBottom() {
    this.load()
  },
  onPullDownRefresh() {
    this.setData({ page: 0, list: [], hasMore: true })
    this.load()
    wx.stopPullDownRefresh()
  },
  goDetail(e) {
    navigateWithLoading(this, '/pages/detail/detail?id=' + e.currentTarget.dataset.id)
  },
  contact(e) {
    const uid = e.currentTarget.dataset.uid
    const app = getApp()
    if (!app.globalData.token) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    openChatNavigateWithLoading(this, () => api.post('/api/chat/sessions/open/' + uid, {}, true))
  }
})
