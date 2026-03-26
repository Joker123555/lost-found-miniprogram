const api = require('../../utils/request.js')
const { navigateWithLoading, absorbTouchMove } = require('../../utils/navigate-with-loading.js')

function formatTime(v) {
  if (!v) return ''
  return String(v).replace('T', ' ').slice(0, 19)
}

Page({
  absorbTouchMove,
  data: {
    list: [],
    detail: null,
    isDetail: false,
    navLoading: false,
    detailLoading: false
  },
  onLoad(q) {
    const id = q && q.id ? Number(q.id) : 0
    if (id > 0) {
      this.setData({
        isDetail: true,
        detailLoading: true,
        detail: null
      })
      wx.setNavigationBarTitle({ title: '公告详情' })
      api
        .get('/api/announcements/' + id, false)
        .then((a) => {
          this.setData({
            detailLoading: false,
            detail: {
              ...a,
              _time: formatTime(a.createdAt)
            }
          })
        })
        .catch((m) => {
          this.setData({ detailLoading: false })
          wx.showToast({ title: String(m), icon: 'none' })
        })
      return
    }
    this.setData({ isDetail: false })
    wx.setNavigationBarTitle({ title: '公告' })
    api.get('/api/announcements?page=0&size=20', false).then((p) => {
      const rows = (p.content || []).map((it) => ({
        ...it,
        _time: formatTime(it.createdAt)
      }))
      this.setData({ list: rows })
    })
  },
  goDetail(e) {
    const id = e.currentTarget.dataset.id
    navigateWithLoading(this, '/pages/announce/announce?id=' + id)
  }
})
