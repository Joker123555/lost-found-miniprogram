const api = require('../../utils/request.js')
const auth = require('../../utils/auth.js')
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

function mapItems(records) {
  return (records || []).map((it) => Object.assign({}, it, { coverUrl: fullImageUrl(it.coverUrl) }))
}

function formatTime(v) {
  if (!v) return ''
  return String(v).replace('T', ' ').slice(0, 19)
}

Page({
  absorbTouchMove,
  data: {
    notices: [],
    foundList: [],
    lostList: [],
    activeType: 1,
    homeLoading: true,
    navLoading: false,
    contactLoading: false,
    loadingNotice: false,
    loadingFound: false,
    loadingLost: false,
    passwordPromptedInSession: false
  },
  onShow() {
    this.loadHome()
    this.checkPasswordSetupPrompt()
  },
  checkPasswordSetupPrompt() {
    if (this.data.passwordPromptedInSession) return
    const app = getApp()
    if (!app.globalData.token) return
    api.get('/api/users/me', true).then((me) => {
      if (me && me.hasPassword === false) {
        this.setData({ passwordPromptedInSession: true })
        wx.showModal({
          title: '安全提示',
          content: '你当前是微信登录，尚未设置密码。建议现在设置登录密码，方便后续账号登录。',
          confirmText: '去设置',
          cancelText: '稍后',
          success: (res) => {
            if (res.confirm) {
              wx.navigateTo({ url: '/pages/mine/password/password' })
            }
          }
        })
      } else {
        this.setData({ passwordPromptedInSession: true })
      }
    }).catch(() => {})
  },
  loadHome() {
    this.setData({
      homeLoading: true,
      loadingNotice: true,
      loadingFound: true,
      loadingLost: true
    })
    const pNotice = api.get('/api/announcements?page=0&size=5', false)
    const pFound = api.get('/api/items?type=1&page=0&size=5', false)
    const pLost = api.get('/api/items?type=0&page=0&size=5', false)
    Promise.all([pNotice, pFound, pLost])
      .then(([noticePage, foundPage, lostPage]) => {
        const noticeRows = (noticePage.content || []).map((n) => ({
          ...n,
          _time: formatTime(n.createdAt)
        }))
        this.setData({
          notices: noticeRows,
          foundList: mapItems(foundPage.content),
          lostList: mapItems(lostPage.content),
          homeLoading: false,
          loadingNotice: false,
          loadingFound: false,
          loadingLost: false
        })
      })
      .catch((msg) => {
        this.setData({
          homeLoading: false,
          loadingNotice: false,
          loadingFound: false,
          loadingLost: false
        })
        wx.showToast({ title: String(msg), icon: 'none' })
      })
  },
  onPullDownRefresh() {
    this.loadHome()
    wx.stopPullDownRefresh()
  },
  goPublish(e) {
    if (auth.isGuest()) {
      wx.showToast({ title: '请先完成登录', icon: 'none' })
      setTimeout(() => {
        wx.navigateTo({ url: '/pages/login/login' })
      }, 600)
      return
    }
    const t = e.currentTarget.dataset.type
    wx.navigateTo({ url: '/pages/publish/publish?type=' + t })
  },
  goMore(e) {
    const t = e.currentTarget.dataset.type
    wx.navigateTo({ url: '/pages/browse/browse?type=' + t })
  },
  switchType(e) {
    const t = Number(e.currentTarget.dataset.type)
    if (t !== 0 && t !== 1) return
    this.setData({ activeType: t })
  },
  goDetail(e) {
    navigateWithLoading(this, '/pages/detail/detail?id=' + e.currentTarget.dataset.id)
  },
  goNoticeDetail(e) {
    const id = e.currentTarget.dataset.id
    navigateWithLoading(this, '/pages/announce/announce?id=' + id)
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
