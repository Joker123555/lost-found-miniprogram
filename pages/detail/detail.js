const api = require('../../utils/request.js')
const { statusText } = require('../../utils/item-status.js')
const { openChatNavigateWithLoading, absorbTouchMove } = require('../../utils/navigate-with-loading.js')

function fullImageUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  const app = getApp()
  const base = (app && app.globalData && app.globalData.apiBase) || ''
  return base + (s.startsWith('/') ? s : '/' + s)
}

function formatDt(s) {
  if (!s) return ''
  return String(s).replace('T', ' ').slice(0, 19)
}

Page({
  absorbTouchMove,
  data: {
    loading: true,
    contactLoading: false,
    item: {},
    images: [],
    categoryName: '',
    id: 0,
    timeLabel: '时间',
    placeLabel: '地点'
  },
  onLoad(q) {
    this.setData({ id: q.id })
    this.load()
  },
  load() {
    this.setData({
      loading: true,
      item: {},
      images: [],
      categoryName: ''
    })
    const app = getApp()
    const p1 = api.get('/api/items/' + this.data.id, false)
    const p2 = app.globalData.token ? api.get('/api/users/me', true).catch(() => null) : Promise.resolve(null)
    Promise.all([p1, p2])
      .then(([d, me]) => {
        const raw = d.item || {}
        const type = raw.type
        const uid = me && me.id != null ? Number(me.id) : null
        const ownerId = raw.userId != null ? Number(raw.userId) : null
        const item = Object.assign({}, raw, {
          _mine: uid != null && ownerId != null && uid === ownerId,
          happenedAt: formatDt(raw.happenedAt),
          createdAt: formatDt(raw.createdAt),
          statusText: statusText(raw.status)
        })
        const images = (d.images || []).map((im) =>
          Object.assign({}, im, { imageUrl: fullImageUrl(im.imageUrl) })
        )
        const title = type === 1 ? '招领详情' : '寻物详情'
        wx.setNavigationBarTitle({ title })
        this.setData({
          loading: false,
          item,
          images,
          categoryName: d.categoryName || '',
          timeLabel: type === 1 ? '拾得时间' : '丢失时间',
          placeLabel: type === 1 ? '拾得地点' : '丢失地点'
        })
      })
      .catch((m) => {
        this.setData({ loading: false })
        wx.showToast({ title: String(m), icon: 'none' })
      })
  },
  contact() {
    const uid = this.data.item.userId
    const app = getApp()
    if (!app.globalData.token) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    openChatNavigateWithLoading(
      this,
      () => api.post('/api/chat/sessions/open/' + uid, {}, true),
      '&title=聊天'
    )
  },
  edit() {
    wx.navigateTo({ url: '/pages/publish/publish?id=' + this.data.id })
  },
  previewImage(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const imgs = (this.data.images || []).map((x) => x.imageUrl).filter(Boolean)
    if (!imgs.length) return
    const current = Number.isNaN(idx) || idx < 0 || idx >= imgs.length ? imgs[0] : imgs[idx]
    wx.previewImage({
      current,
      urls: imgs
    })
  },
  offline() {
    api.post('/api/items/' + this.data.id + '/offline', {}, true).then(() => {
      wx.showToast({ title: '已下架', icon: 'success' })
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' })
      }, 1200)
    }).catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  }
})
