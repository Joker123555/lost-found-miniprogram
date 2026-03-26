const api = require('../../../utils/request.js')

Page({
  data: {
    me: null,
    wxNickname: '',
    wxAvatarLocal: '',
    avatarPreview: ''
  },
  onShow() {
    api
      .get('/api/users/me', true)
      .then((me) => {
        this.setData({
          me,
          wxNickname: me.nickname || '',
          wxAvatarLocal: '',
          avatarPreview: me.avatarUrl || ''
        })
      })
      .catch(() => wx.showToast({ title: '请先登录', icon: 'none' }))
  },
  onChooseAvatar(e) {
    const url = e.detail.avatarUrl
    this.setData({ wxAvatarLocal: url, avatarPreview: url })
  },
  onNicknameInput(e) {
    this.setData({ wxNickname: e.detail.value })
  },
  onNicknameBlur(e) {
    this.setData({ wxNickname: e.detail.value })
  },
  onNicknameConfirm(e) {
    this.setData({ wxNickname: e.detail.value })
  },
  pickNickname(e) {
    const form = (e && e.detail && e.detail.value) || {}
    let n = (form.nickname || '').trim()
    if (!n) n = (this.data.wxNickname || '').trim()
    return n
  },
  async onProfileSaveSubmit(e) {
    wx.hideKeyboard()
    const ev = e
    await new Promise((r) => setTimeout(r, 80))
    try {
      const nickname = this.pickNickname(ev)
      const local = this.data.wxAvatarLocal
      let uploadedUrl = null
      if (local) uploadedUrl = await api.upload(local)
      const body = {}
      if (nickname) body.nickname = nickname
      if (uploadedUrl) body.avatarUrl = uploadedUrl
      if (Object.keys(body).length === 0) {
        wx.showToast({ title: '未修改内容', icon: 'none' })
        return
      }
      await api.put('/api/users/me', body, true)
      wx.showToast({ title: '已保存' })
      this.onShow()
    } catch (m) {
      wx.showToast({ title: String(m), icon: 'none' })
    }
  }
})
