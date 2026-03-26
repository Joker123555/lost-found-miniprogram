const api = require('../../../utils/request.js')

let timer = null

Page({
  data: {
    account: '',
    code: '',
    newPassword: '',
    cooldown: 0,
    showNewPassword: false
  },
  onUnload() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  },
  input(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: e.detail.value })
  },
  togglePwd(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: !this.data[k] })
  },
  sendCode() {
    const account = (this.data.account || '').trim()
    if (!account) {
      wx.showToast({ title: '请先填写账号', icon: 'none' })
      return
    }
    if (this.data.cooldown > 0) return
    api
      .post('/api/auth/send-code', { account, type: 'reset' }, false)
      .then(() => {
        wx.showToast({ title: '已请求验证码', icon: 'none' })
        this.setData({ cooldown: 60 })
        if (timer) clearInterval(timer)
        timer = setInterval(() => {
          const c = this.data.cooldown - 1
          if (c <= 0) {
            clearInterval(timer)
            timer = null
            this.setData({ cooldown: 0 })
          } else {
            this.setData({ cooldown: c })
          }
        }, 1000)
      })
      .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  },
  submit() {
    const account = (this.data.account || '').trim()
    const code = (this.data.code || '').trim()
    const newPassword = this.data.newPassword
    if (!account || !code || !newPassword) {
      wx.showToast({ title: '请填写完整', icon: 'none' })
      return
    }
    api
      .post('/api/auth/reset-password', { account, code, newPassword }, false)
      .then(() => {
        wx.showToast({ title: '已重置，请登录' })
        setTimeout(() => wx.navigateBack(), 500)
      })
      .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  }
})
