/** App.onLaunch 时 getApp() 可能尚未就绪，请传入 App 实例：syncAuthFromStorage(this) */
function syncAuthFromStorage(appInstance) {
  const app = appInstance || (typeof getApp === 'function' ? getApp() : null)
  if (!app || !app.globalData) {
    return
  }
  const token = wx.getStorageSync('token')
  let mode = wx.getStorageSync('authMode')
  if (mode === undefined || mode === '') {
    mode = token ? 'full' : 'guest'
    wx.setStorageSync('authMode', mode)
  }
  if (token && mode === 'full') {
    app.globalData.token = token
  } else {
    app.globalData.token = ''
    if (mode !== 'full') {
      wx.removeStorageSync('token')
    }
  }
}

function isGuest() {
  const app = typeof getApp === 'function' ? getApp() : null
  if (!app || !app.globalData) return true
  return !app.globalData.token || wx.getStorageSync('authMode') !== 'full'
}

function setGuest() {
  const app = typeof getApp === 'function' ? getApp() : null
  if (app && app.globalData) app.globalData.token = ''
  wx.removeStorageSync('token')
  wx.setStorageSync('authMode', 'guest')
}

function setFull(token) {
  const app = typeof getApp === 'function' ? getApp() : null
  if (app && app.globalData) app.globalData.token = token
  wx.setStorageSync('token', token)
  wx.setStorageSync('authMode', 'full')
}

module.exports = {
  syncAuthFromStorage,
  isGuest,
  setGuest,
  setFull
}
