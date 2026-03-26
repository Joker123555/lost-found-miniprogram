const api = require('../../utils/request.js')
const { absorbTouchMove } = require('../../utils/navigate-with-loading.js')
let plugin = null
let recordManager = null
try {
  plugin = requirePlugin('WechatSI')
  recordManager = plugin.getRecordRecognitionManager()
} catch (e) {}

function formatMessageTime(v) {
  if (!v) return ''
  const s = String(v).trim()
  const d = new Date(s.replace(' ', 'T'))
  if (isNaN(d.getTime())) {
    const flat = s.replace('T', ' ')
    if (flat.length >= 16) return flat.slice(11, 16)
    return flat
  }
  const pad = (n) => String(n).padStart(2, '0')
  const y = d.getFullYear()
  const mo = pad(d.getMonth() + 1)
  const day = pad(d.getDate())
  const hh = pad(d.getHours())
  const mi = pad(d.getMinutes())
  const timePart = `${hh}:${mi}`
  const now = new Date()
  if (y === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
    return timePart
  }
  if (y === now.getFullYear()) {
    return `${mo}-${day} ${timePart}`
  }
  return `${y}-${mo}-${day} ${timePart}`
}

function toFullUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  const app = getApp()
  const base = (app && app.globalData && app.globalData.apiBase) || ''
  return base + (s.startsWith('/') ? s : '/' + s)
}

function looksLikeImageUrl(v) {
  if (!v) return false
  const s = String(v).trim().toLowerCase()
  return (
    s.indexOf('/uploads/') !== -1 &&
    (s.endsWith('.png') || s.endsWith('.jpg') || s.endsWith('.jpeg') || s.endsWith('.gif') || s.endsWith('.webp'))
  )
}

Page({
  absorbTouchMove,
  data: {
    sessionId: '',
    msgs: [],
    text: '',
    myUserId: 0,
    myAvatarUrl: '',
    otherAvatarUrl: '',
    otherNickname: '聊天',
    scrollIntoViewId: '',
    recognizing: false,
    detailLoading: true
  },
  onLoad(q) {
    this._hasLoadedOnce = false
    this._navTitleLockedFromQuery = false
    const sessionId = q && q.sessionId != null && q.sessionId !== '' ? String(q.sessionId).trim() : ''
    let navTitle = '聊天'
    if (q && q.nickname != null && String(q.nickname).trim() !== '') {
      try {
        navTitle = decodeURIComponent(q.nickname)
      } catch (e) {
        navTitle = String(q.nickname)
      }
      this._navTitleLockedFromQuery = true
    } else if (q && q.title != null && String(q.title).trim() !== '') {
      try {
        navTitle = decodeURIComponent(q.title)
      } catch (e) {
        navTitle = String(q.title)
      }
      this._navTitleLockedFromQuery = true
    }
    this.initVoice()
    this.setData({
      sessionId,
      detailLoading: true,
      msgs: [],
      text: '',
      myUserId: 0,
      myAvatarUrl: '',
      otherAvatarUrl: '',
      otherNickname: navTitle,
      scrollIntoViewId: '',
      recognizing: false
    })
    wx.setNavigationBarTitle({ title: navTitle })
    this.load()
  },
  onUnload() {
    if (recordManager && this.data.recognizing) recordManager.stop()
  },
  initVoice() {
    if (!recordManager) return
    recordManager.onRecognize = (res) => {
      if (res && res.result) this.setData({ text: res.result })
    }
    recordManager.onStop = (res) => {
      this.setData({ recognizing: false })
      if (res && res.result) this.setData({ text: res.result })
    }
    recordManager.onError = () => {
      this.setData({ recognizing: false })
      wx.showToast({ title: '语音识别失败', icon: 'none' })
    }
  },
  load() {
    const sid = this.data.sessionId
    if (sid == null || sid === '') {
      this.setData({ detailLoading: false })
      wx.showToast({ title: '会话参数无效', icon: 'none' })
      return
    }
    const pMessages = api.get('/api/chat/sessions/' + sid + '/messages?page=0&size=100', true)
    const pMe = api.get('/api/users/me', true).catch(() => null)
    const pSessions = api.get('/api/chat/sessions', true).catch(() => [])
    Promise.all([pMessages, pMe, pSessions])
      .then(([page, me, sessions]) => {
        const firstLoad = !this._hasLoadedOnce
        this._hasLoadedOnce = true
        const myUserId = me && me.id ? me.id : 0
        const raw = (page && page.content) || []
        const msgs = raw.map((m, i) => ({
          ...m,
          _mine: myUserId > 0 && Number(m.fromUserId) === Number(myUserId),
          _time: formatMessageTime(m.createdAt),
          _viewId: 'm_' + (m.id || i),
          _isImage: Number(m.type) === 1 || looksLikeImageUrl(m.content),
          _imageUrl: toFullUrl(m.content)
        }))
        const row = (sessions || []).find((x) => Number(x.sessionId) === Number(sid))
        const otherNickname = row && row.nickname ? row.nickname : '聊天'
        const myAvatarUrl = me && me.avatarUrl ? toFullUrl(me.avatarUrl) : ''
        const otherAvatarUrl = row && row.avatarUrl ? toFullUrl(row.avatarUrl) : ''
        this.setData(
          {
            detailLoading: false,
            msgs,
            myUserId,
            myAvatarUrl,
            otherAvatarUrl,
            otherNickname,
            scrollIntoViewId: msgs.length ? msgs[msgs.length - 1]._viewId : ''
          },
          () => {
            if (firstLoad && !this._navTitleLockedFromQuery) {
              wx.setNavigationBarTitle({ title: otherNickname || '聊天' })
            }
          }
        )
        api.post('/api/chat/sessions/' + sid + '/read', {}, true).catch(() => {})
      })
      .catch((m) => {
        this.setData({ detailLoading: false })
        wx.showToast({ title: String(m), icon: 'none' })
      })
  },
  input(e) {
    this.setData({ text: e.detail.value })
  },
  toggleVoiceInput() {
    if (!recordManager) {
      wx.showToast({ title: '当前环境不支持语音识别', icon: 'none' })
      return
    }
    if (this.data.recognizing) {
      recordManager.stop()
      return
    }
    wx.authorize({
      scope: 'scope.record',
      success: () => {
        this.setData({ recognizing: true })
        recordManager.start({
          lang: 'zh_CN',
          duration: 30000
        })
      },
      fail: () => wx.showToast({ title: '请允许录音权限', icon: 'none' })
    })
  },
  previewMsgImage(e) {
    const current = e.currentTarget.dataset.url
    const urls = (this.data.msgs || [])
      .filter((m) => m._isImage && m._imageUrl)
      .map((m) => m._imageUrl)
    if (!current || !urls.length) return
    wx.previewImage({ current, urls })
  },
  sendImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const path = (res.tempFilePaths || [])[0]
        if (!path) return
        api.upload(path)
          .then((url) => api.post('/api/chat/sessions/' + this.data.sessionId + '/messages', { content: url, type: 1 }, true))
          .then(() => this.load())
          .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
      }
    })
  },
  send() {
    const t = this.data.text.trim()
    if (!t) return
    api.post('/api/chat/sessions/' + this.data.sessionId + '/messages', { content: t, type: 0 }, true).then(() => {
      this.setData({ text: '' })
      this.load()
    }).catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
  }
})
