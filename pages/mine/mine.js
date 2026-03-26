const api = require('../../utils/request.js')

Page({
  data: { me: null, pendingLost: 0, pendingFound: 0 },
  onShow() {
    this.loadMe()
  },
  loadPendingBadges() {
    const app = getApp()
    if (!app.globalData.token) {
      this.setData({ pendingLost: 0, pendingFound: 0 })
      return
    }
    api
      .get('/api/items/mine/pending-counts', true)
      .then((m) => {
        this.setData({
          pendingLost: Number(m.lost) || 0,
          pendingFound: Number(m.found) || 0
        })
      })
      .catch(() => {})
  },
  loadMe() {
    const app = getApp()
    if (!app.globalData.token) {
      this.setData({ me: null, pendingLost: 0, pendingFound: 0 })
      return
    }
    api
      .get('/api/users/me', true)
      .then((me) => {
        this.setData({ me })
        this.loadPendingBadges()
      })
      .catch(() => this.setData({ me: null, pendingLost: 0, pendingFound: 0 }))
  },
  onAvatarErr() {
    const me = this.data.me
    if (me) {
      me.avatarUrl = ''
      this.setData({ me: { ...me } })
    }
  },
  login() {
    wx.navigateTo({ url: '/pages/login/login' })
  },
  goProfile() {
    wx.navigateTo({ url: '/pages/mine/profile/profile' })
  },
  goPassword() {
    wx.navigateTo({ url: '/pages/mine/password/password' })
  },
  goFeedback() {
    wx.navigateTo({ url: '/pages/mine/feedback/feedback' })
  },
  goSettings() {
    wx.navigateTo({ url: '/pages/mine/settings/settings' })
  },
  goMyLost() {
    wx.navigateTo({ url: '/pages/mine/items?type=0&title=' + encodeURIComponent('我的寻物启事') })
  },
  goMyFound() {
    wx.navigateTo({ url: '/pages/mine/items?type=1&title=' + encodeURIComponent('我的失物招领') })
  },
  announce() {
    wx.navigateTo({ url: '/pages/announce/announce' })
  }
})
