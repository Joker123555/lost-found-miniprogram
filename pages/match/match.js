const api = require('../../utils/request.js')
const auth = require('../../utils/auth.js')
const { navigateWithLoading, absorbTouchMove } = require('../../utils/navigate-with-loading.js')

Page({
  absorbTouchMove,
  data: {
    list: [],
    minePublishedCount: 0,
    threshold: 60,
    pageLoading: true,
    navLoading: false
  },
  onShow() {
    if (auth.isGuest()) {
      wx.switchTab({ url: '/pages/index/index' })
      wx.showToast({ title: '请先完成登录', icon: 'none' })
      return
    }
    this.setData({ pageLoading: true })
    Promise.all([
      api.get('/api/matches/meta', true).catch(() => ({ minePublishedCount: 0, threshold: 60 })),
      api.get('/api/matches', true).catch(() => [])
    ]).then(([meta, list]) => {
      this.setData({
        pageLoading: false,
        minePublishedCount: Number(meta && meta.minePublishedCount) || 0,
        threshold: Number(meta && meta.threshold) || 60,
        list: list || []
      })
    }).catch((m) => {
      this.setData({ pageLoading: false })
      wx.showToast({ title: String(m), icon: 'none' })
    })
  },
  goDetail(e) {
    navigateWithLoading(this, '/pages/detail/detail?id=' + e.currentTarget.dataset.otherid)
  },
  goMatch(e) {
    navigateWithLoading(this, '/pages/match/detail?id=' + e.currentTarget.dataset.id)
  },
  goPublish() {
    wx.navigateTo({ url: '/pages/publish/publish' })
  }
})
