Page({
  data: {
    appVersion: '1.0'
  },
  onShow() {
    // 兜底确保页面始终可渲染，不依赖外部模块初始化状态
    this.setData({ appVersion: '1.0' })
  },
  clearLocalCache() {
    const token = wx.getStorageSync('token') || ''
    wx.clearStorageSync()
    if (token) {
      wx.setStorageSync('token', token)
      wx.setStorageSync('authMode', 'full')
    }
    wx.showToast({ title: '缓存已清理', icon: 'none' })
  },
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定退出登录？',
      success: (res) => {
        if (!res.confirm) return
        const app = getApp()
        if (app && app.globalData) app.globalData.token = ''
        wx.removeStorageSync('token')
        wx.setStorageSync('authMode', 'guest')
        wx.showToast({ title: '已退出' })
        setTimeout(() => wx.switchTab({ url: '/pages/mine/mine' }), 400)
      }
    })
  }
})
