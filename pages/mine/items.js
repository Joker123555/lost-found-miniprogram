const api = require('../../utils/request.js')
const { statusText } = require('../../utils/item-status.js')
const { navigateWithLoading, absorbTouchMove } = require('../../utils/navigate-with-loading.js')

function fullImageUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  const app = getApp()
  const base = (app && app.globalData && app.globalData.apiBase) || ''
  return base + (s.startsWith('/') ? s : '/' + s)
}

function filterByKeyword(list, kw) {
  if (!kw || !String(kw).trim()) return list
  const k = String(kw).trim().toLowerCase()
  return (list || []).filter((it) => (it.title || '').toLowerCase().indexOf(k) !== -1)
}

function formatDt(s) {
  if (!s) return ''
  return String(s).replace('T', ' ').slice(0, 19)
}

Page({
  absorbTouchMove,
  data: {
    itemType: 0,
    rawList: [],
    list: [],
    keyword: '',
    loading: false,
    navLoading: false
  },
  onLoad(q) {
    const t = q.type !== undefined && q.type !== '' ? Number(q.type) : 0
    const title = q.title ? decodeURIComponent(q.title) : '我的发布'
    this.setData({ itemType: Number.isNaN(t) ? 0 : t })
    wx.setNavigationBarTitle({ title })
  },
  onShow() {
    this.load()
  },
  onPullDownRefresh() {
    this.load().finally(() => wx.stopPullDownRefresh())
  },
  load() {
    this.setData({ loading: true })
    const type = this.data.itemType
    let url = '/api/items/mine?page=0&size=50'
    if (type === 0 || type === 1) url += '&type=' + type
    return api
      .get(url, true)
      .then((p) => {
        const rows = p.content || []
        const rawList = rows.map((it) =>
          Object.assign({}, it, {
            coverUrl: fullImageUrl(it.coverUrl),
            statusText: statusText(it.status),
            happenedAt: formatDt(it.happenedAt)
          })
        )
        const list = filterByKeyword(rawList, this.data.keyword)
        this.setData({ rawList, list, loading: false })
      })
      .catch((m) => {
        this.setData({ loading: false })
        wx.showToast({ title: String(m), icon: 'none' })
      })
  },
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },
  doSearch() {
    const list = filterByKeyword(this.data.rawList, this.data.keyword)
    this.setData({ list })
  },
  goDetail(e) {
    navigateWithLoading(this, '/pages/detail/detail?id=' + e.currentTarget.dataset.id)
  },
  edit(e) {
    wx.navigateTo({ url: '/pages/publish/publish?id=' + e.currentTarget.dataset.id })
  }
})
