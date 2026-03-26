const { submitWxLogin } = require('../../../utils/wxLoginSubmit.js')
const auth = require('../../../utils/auth.js')

Page({
  data: {
    statusBarHeight: 44,
    wxNickname: '',
    wxAvatarLocal: '',
    avatarPreview: '',
    profileReady: false,
    submitting: false
  },
  onLoad() {
    const sys = wx.getSystemInfoSync()
    this.setData({ statusBarHeight: sys.statusBarHeight || 44 })
  },
  onChooseAvatar(e) {
    const url = (e && e.detail && e.detail.avatarUrl) || ''
    if (!url) return
    this.setData({ wxAvatarLocal: url, avatarPreview: url }, () => this.syncReady())
  },
  onNicknameInput(e) {
    this.setData({ wxNickname: e.detail.value || '' }, () => this.syncReady())
  },
  onNicknameBlur(e) {
    this.setData({ wxNickname: (e && e.detail && e.detail.value) || '' }, () => this.syncReady())
  },
  onNicknameConfirm(e) {
    this.setData({ wxNickname: (e && e.detail && e.detail.value) || '' }, () => this.syncReady())
  },
  syncReady() {
    const nick = (this.data.wxNickname || '').trim()
    const ok = !!(this.data.wxAvatarLocal && nick)
    if (ok !== this.data.profileReady) {
      this.setData({ profileReady: ok })
    }
  },
  onDeny() {
    wx.navigateBack({ fail: () => wx.redirectTo({ url: '/pages/login/login' }) })
  },
  onAllow() {
    if (this.data.submitting) return
    wx.hideKeyboard()
    setTimeout(() => {
      const query = wx.createSelectorQuery()
      query.select('#wxNicknameInput').fields({ properties: ['value'] }, (r) => {
        const nick = ((r && r.value) || this.data.wxNickname || '').trim()
        if (!this.data.wxAvatarLocal) {
          wx.showToast({ title: '请先选择头像', icon: 'none' })
          return
        }
        if (!nick) {
          wx.showToast({ title: '请先填写昵称', icon: 'none' })
          return
        }
        this.setData({ submitting: true })
        submitWxLogin({
          nickName: nick,
          avatarLocal: this.data.wxAvatarLocal
        })
          .then(() => {
            wx.showToast({ title: '登录成功', icon: 'success', duration: 1500 })
            setTimeout(() => {
              wx.switchTab({ url: '/pages/index/index' })
            }, 600)
          })
          .catch((m) => {
            auth.setGuest()
            const msg = (m && m.message) || m
            wx.showToast({ title: String(msg || '登录失败'), icon: 'none', duration: 2500 })
          })
          .then(() => this.setData({ submitting: false }))
      })
      query.exec()
    }, 80)
  }
})
