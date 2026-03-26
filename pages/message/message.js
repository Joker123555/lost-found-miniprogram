const api = require('../../utils/request.js')
const auth = require('../../utils/auth.js')
const { navigateWithLoading, absorbTouchMove } = require('../../utils/navigate-with-loading.js')

function fullImageUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  const app = getApp()
  const base = (app && app.globalData && app.globalData.apiBase) || ''
  return base + (s.startsWith('/') ? s : '/' + s)
}

function formatLastTime(v) {
  if (!v) return ''
  const s = String(v).replace('T', ' ').trim()
  if (s.length < 16) return s
  const d = s.slice(0, 10)
  const t = s.slice(11, 16)
  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const today = `${now.getFullYear()}-${mm}-${dd}`
  return d === today ? t : s.slice(5, 10)
}

function isImageMessage(v) {
  if (!v) return false
  const s = String(v).trim().toLowerCase()
  if (s === '[图片]' || s === '图片') return true
  return (
    s.indexOf('/uploads/') !== -1 &&
    (s.endsWith('.png') || s.endsWith('.jpg') || s.endsWith('.jpeg') || s.endsWith('.gif') || s.endsWith('.webp'))
  )
}

Page({
  absorbTouchMove,
  data: { list: [], navLoading: false },
  updateTabBadge(totalUnread) {
    const count = Number(totalUnread) || 0
    if (count > 0) {
      wx.setTabBarBadge({
        index: 2,
        text: count > 99 ? '99+' : String(count)
      })
    } else {
      wx.removeTabBarBadge({ index: 2 })
    }
  },
  loadSessions() {
    api.get('/api/chat/sessions', true).then((list) => {
      const rows = (list || []).map((it) => ({
        ...it,
        avatarUrl: fullImageUrl(it.avatarUrl),
        lastTimeText: formatLastTime(it.lastTime),
        lastMessage: isImageMessage(it.lastMessage) ? '图片' : (it.lastMessage || '[暂无消息]')
      }))
      const totalUnread = rows.reduce((sum, it) => sum + (Number(it.unread) || 0), 0)
      this.setData({ list: rows })
      this.updateTabBadge(totalUnread)
    }).catch(() => {})
  },
  onShow() {
    if (auth.isGuest()) {
      wx.switchTab({ url: '/pages/index/index' })
      wx.showToast({ title: '请先完成登录', icon: 'none' })
      return
    }
    this.loadSessions()
    if (this._pollTimer) clearInterval(this._pollTimer)
    this._pollTimer = setInterval(() => this.loadSessions(), 4000)
  },
  onHide() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer)
      this._pollTimer = null
    }
  },
  onUnload() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer)
      this._pollTimer = null
    }
  },
  openChat(e) {
    const id = e.currentTarget.dataset.id
    const nick = e.currentTarget.dataset.nickname
    let url = '/pages/message/chat?sessionId=' + encodeURIComponent(String(id))
    if (nick != null && String(nick).trim() !== '') {
      url += '&nickname=' + encodeURIComponent(String(nick))
    }
    navigateWithLoading(this, url)
  }
})
