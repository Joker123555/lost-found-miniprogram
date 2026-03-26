const api = require('../../../utils/request.js')

Page({
  data: { content: '', contact: '' },
  input(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: e.detail.value })
  },
  submit() {
    const { content, contact } = this.data
    if (!content || !content.trim()) {
      wx.showToast({ title: '请填写内容', icon: 'none' })
      return
    }
    api
      .post('/api/feedback', { content: content.trim(), contact: contact.trim() || null }, true)
      .then(() => {
        wx.showToast({ title: '已提交' })
        setTimeout(() => wx.navigateBack(), 500)
      })
      .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  }
})
