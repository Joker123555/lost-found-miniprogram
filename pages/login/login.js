const api = require('../../utils/request.js')
const auth = require('../../utils/auth.js')

Page({
  data: {
    tab: 0,
    account: '',
    password: '',
    showPassword: false,
    pendingProfile: null
  },
  onShow() {
    const lastRegisteredAccount = (wx.getStorageSync('lastRegisteredAccount') || '').trim()
    this.setData({
      pendingProfile: null,
      account: lastRegisteredAccount || this.data.account
    })
    if (lastRegisteredAccount) {
      wx.removeStorageSync('lastRegisteredAccount')
    }
    this.tryUseLocalToken()
  },
  onLoad() {
    wx.login({ success: (r) => this.setData({ wxCode: r.code }) })
  },
  tryUseLocalToken() {
    const app = getApp()
    if (!app.globalData.token) return
    api.get('/api/users/me', true)
      .then(() => {
        wx.switchTab({ url: '/pages/index/index' })
      })
      .catch(() => {
        auth.setGuest()
      })
  },
  goWxProfile() {
    wx.navigateTo({ url: '/pages/login/wx-profile/wx-profile' })
  },
  input(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: e.detail.value })
  },
  togglePwd(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: !this.data[k] })
  },
  switchTab(e) {
    this.setData({ tab: Number(e.currentTarget.dataset.t) })
  },
  loginAccount() {
    const account = (this.data.account || '').trim()
    if (!account) {
      wx.showToast({ title: '请输入账号', icon: 'none' })
      return
    }
    if (!this.data.password) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }
    api.post('/api/auth/login', { account, password: this.data.password }, false)
      .then((r) => {
        auth.setFull(r.token)
        wx.showToast({ title: '登录成功' })
        setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 500)
      })
      .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  },
  goRegister() {
    wx.navigateTo({ url: '/pages/login/register/register' })
  }
})
