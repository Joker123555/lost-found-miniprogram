const api = require('../../../utils/request.js')
const auth = require('../../../utils/auth.js')

Page({
  data: {
    account: '',
    nickname: '',
    password: '',
    showPassword: false
  },
  input(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: e.detail.value })
  },
  togglePwd(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: !this.data[k] })
  },
  submit() {
    const account = (this.data.account || '').trim()
    const nickname = (this.data.nickname || '').trim()
    const password = this.data.password || ''
    if (!account) {
      wx.showToast({ title: '请输入账号', icon: 'none' })
      return
    }
    if (!nickname) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }
    api.post('/api/auth/register', { account, nickname, password }, false)
      .then((r) => {
        auth.setGuest()
        wx.setStorageSync('lastRegisteredAccount', account)
        wx.showToast({ title: '注册成功，请登录', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 500)
      })
      .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  }
})
