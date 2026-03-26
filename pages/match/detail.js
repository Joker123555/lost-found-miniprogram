const api = require('../../utils/request.js')
const { openChatNavigateWithLoading, absorbTouchMove } = require('../../utils/navigate-with-loading.js')

function typeText(t) {
  const v = Number(t)
  if (v === 0) return '寻物启事'
  if (v === 1) return '失物招领'
  return '—'
}

Page({
  absorbTouchMove,
  data: {
    pageLoading: true,
    score: 0,
    selfItem: {},
    otherItem: {},
    otherUser: {},
    contactLoading: false
  },
  onLoad(q) {
    wx.setNavigationBarTitle({ title: '匹配详情' })
    this.setData({ pageLoading: true })
    api
      .get('/api/matches/' + q.id, true)
      .then((d) => {
        this.setData({
          pageLoading: false,
          score: d.score,
          selfItem: { ...(d.selfItem || {}), _typeText: typeText(d.selfItem && d.selfItem.type) },
          otherItem: { ...(d.otherItem || {}), _typeText: typeText(d.otherItem && d.otherItem.type) },
          otherUser: d.otherUser
        })
      })
      .catch((m) => {
        this.setData({ pageLoading: false })
        wx.showToast({ title: String(m), icon: 'none' })
      })
  },
  contact() {
    const uid = this.data.otherUser.id
    const nick = this.data.otherUser && this.data.otherUser.nickname ? String(this.data.otherUser.nickname) : '聊天'
    openChatNavigateWithLoading(
      this,
      () => api.post('/api/chat/sessions/open/' + uid, {}, true),
      '&title=' + encodeURIComponent(nick)
    )
  }
})
