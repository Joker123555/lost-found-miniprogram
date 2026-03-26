const api = require('../../../utils/request.js')

Page({
  data: {
    oldPassword: '',
    newPassword: '',
    hasPassword: true,
    showOldPassword: false,
    showNewPassword: false
  },
  onShow() {
    api.get('/api/users/me', true)
      .then((me) => {
        this.setData({ hasPassword: !!(me && me.hasPassword) })
      })
      .catch(() => {})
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
    const { oldPassword, newPassword, hasPassword } = this.data
    if ((hasPassword && !oldPassword) || !newPassword) {
      wx.showToast({ title: '请填写完整', icon: 'none' })
      return
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,24}$/.test(newPassword)) {
      wx.showToast({ title: '新密码需8-24位字母和数字', icon: 'none' })
      return
    }
    if (hasPassword && oldPassword === newPassword) {
      wx.showToast({ title: '新密码不能和老密码一致', icon: 'none' })
      return
    }
    api
      .post('/api/users/me/password', { oldPassword: oldPassword || '', newPassword }, true)
      .then(() => {
        wx.showToast({ title: '已修改' })
        setTimeout(() => wx.navigateBack(), 500)
      })
      .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  }
})
