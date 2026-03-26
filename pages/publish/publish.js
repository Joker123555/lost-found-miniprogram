const api = require('../../utils/request.js')
const auth = require('../../utils/auth.js')

function fullImageUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  const app = getApp()
  const base = (app && app.globalData && app.globalData.apiBase) || ''
  return base + (s.startsWith('/') ? s : '/' + s)
}

/** 后端 LocalDateTime / ISO -> 日期 + 时间选择器值 HH:mm */
function splitHappenedAt(raw) {
  if (raw == null || raw === '') return { date: '', time: '' }
  const s = String(raw).replace('T', ' ').trim()
  const parts = s.split(/\s+/)
  const date = parts[0] || ''
  let tim = parts[1] || '00:00:00'
  if (tim.length >= 8) tim = tim.slice(0, 5)
  else if (tim.length !== 5) tim = '00:00'
  return { date, time: tim }
}

Page({
  data: {
    isEdit: false,
    editId: null,
    type: 0,
    categoryId: null,
    categoryIndex: 0,
    categoryName: '',
    categoryOptions: [],
    title: '',
    description: '',
    location: '',
    happenedDate: '',
    happenedTime: '',
    happenedAt: '',
    contactName: '',
    contactPhone: '',
    images: []
  },
  onLoad(q) {
    const editIdNum = q && q.id !== undefined && q.id !== '' ? Number(q.id) : NaN
    const isEdit = !Number.isNaN(editIdNum) && editIdNum > 0

    if (!isEdit) {
      if (q == null || q.type === undefined || q.type === '') {
        wx.showToast({ title: '请从首页选择发布类型', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1600)
        return
      }
      const t0 = Number(q.type)
      if (t0 !== 0 && t0 !== 1) {
        wx.showToast({ title: '请从首页选择发布类型', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1600)
        return
      }
      this.setData({
        editId: null,
        isEdit: false,
        type: t0
      })
      wx.setNavigationBarTitle({ title: t0 === 1 ? '发布失物招领' : '发布寻物启事' })
    } else {
      this.setData({
        editId: editIdNum,
        isEdit: true
      })
      wx.setNavigationBarTitle({ title: '编辑信息' })
    }

    api
      .get('/api/categories', false)
      .then((list) => {
        const arr = Array.isArray(list) ? list : []
        const categoryOptions = [{ id: null, name: '请选择' }].concat(
          arr.map((c) => ({ id: c.id, name: c.name || '' }))
        )
        this.setData({ categoryOptions })
        if (!isEdit) {
          this.setData({
            categoryIndex: 0,
            categoryId: null,
            categoryName: ''
          })
        } else {
          return api
            .get('/api/items/' + editIdNum, false)
            .then((detail) => {
              this.fillFormFromDetail(detail, categoryOptions)
            })
            .catch(() => {
              wx.showToast({ title: '加载物品信息失败', icon: 'none' })
            })
        }
      })
      .catch(() => {
        wx.showToast({ title: '分类加载失败', icon: 'none' })
      })
  },
  fillFormFromDetail(d, categoryOptions) {
    const item = d.item || {}
    const opts = categoryOptions || this.data.categoryOptions || []
    let categoryIndex = 0
    let categoryId = null
    let categoryName = ''
    const cid = item.categoryId
    if (cid != null) {
      const idx = opts.findIndex((o) => o && o.id === cid)
      if (idx >= 0) {
        categoryIndex = idx
        categoryId = opts[idx].id
        categoryName = opts[idx].name || ''
      }
    }
    const { date, time } = splitHappenedAt(item.happenedAt)
    const imgs = (d.images || []).map((im, i) => ({
      url: fullImageUrl(im.imageUrl),
      key: 'exist_' + i + '_' + String(im.imageUrl || '').slice(-24),
      name: 'img' + i
    }))
    this.setData({
      type: item.type === 1 ? 1 : 0,
      categoryIndex,
      categoryId,
      categoryName,
      title: item.title || '',
      description: item.description || '',
      location: item.location || '',
      happenedDate: date,
      happenedTime: time,
      contactName: item.contactName || '',
      contactPhone: item.contactPhone || '',
      images: imgs
    })
    this.syncHappenedAt()
  },
  onShow() {
    if (auth.isGuest()) {
      wx.switchTab({ url: '/pages/index/index' })
      wx.showToast({ title: '请先完成登录', icon: 'none' })
    }
  },
  pickCat(e) {
    const i = parseInt(String(e.detail.value), 10)
    const opts = this.data.categoryOptions || []
    const sel = opts[i]
    if (!sel) return
    if (sel.id == null) {
      this.setData({
        categoryIndex: 0,
        categoryId: null,
        categoryName: ''
      })
      return
    }
    this.setData({
      categoryIndex: i,
      categoryId: sel.id,
      categoryName: sel.name || ''
    })
  },
  onPickDate(e) {
    const happenedDate = e.detail.value || ''
    this.setData({ happenedDate })
    this.syncHappenedAt()
  },
  onPickTime(e) {
    const happenedTime = e.detail.value || ''
    this.setData({ happenedTime })
    this.syncHappenedAt()
  },
  syncHappenedAt() {
    const d = this.data.happenedDate
    const t = this.data.happenedTime
    if (!d || !t) {
      this.setData({ happenedAt: '' })
      return
    }
    const part = t.length === 5 ? t + ':00' : t
    this.setData({ happenedAt: `${d} ${part}` })
  },

  formatHappenedAt() {
    const d = this.data.happenedDate
    const t = this.data.happenedTime
    if (!d || !t) return ''
    const part = t.length === 5 ? t + ':00' : t
    return `${d} ${part}`
  },
  input(e) {
    const k = e.currentTarget.dataset.k
    this.setData({ [k]: e.detail.value })
  },
  pickImg() {
    const remain = 6 - (this.data.images || []).length
    if (remain <= 0) {
      wx.showToast({ title: '最多6张图片', icon: 'none' })
      return
    }
    wx.chooseImage({
      count: remain,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const paths = res.tempFilePaths || []
        const tempFiles = res.tempFiles || []
        const existing = this.data.images || []
        const usedKeys = new Set(existing.map((x) => x.key))
        const toUpload = []
        for (let i = 0; i < paths.length; i++) {
          const path = paths[i]
          const tf = tempFiles[i] || {}
          const rawName = (tf.name && String(tf.name).trim()) || path.split(/[/\\]/).pop() || `image_${i}.jpg`
          const key = String(rawName).trim().toLowerCase()
          if (usedKeys.has(key)) {
            wx.showToast({ title: '已添加过相同文件：' + rawName, icon: 'none', duration: 2500 })
            continue
          }
          usedKeys.add(key)
          toUpload.push({ path, key, name: rawName })
        }
        if (!toUpload.length) return
        const tasks = toUpload.map((x) =>
          api.upload(x.path).then((url) => ({
            url,
            key: x.key,
            name: x.name
          }))
        )
        Promise.all(tasks)
          .then((items) => {
            this.setData({ images: this.data.images.concat(items) })
          })
          .catch((m) => wx.showToast({ title: String(m), icon: 'none' }))
      }
    })
  },
  removeImg(e) {
    const i = Number(e.currentTarget.dataset.index)
    if (Number.isNaN(i)) return
    const images = (this.data.images || []).slice()
    if (i < 0 || i >= images.length) return
    images.splice(i, 1)
    this.setData({ images })
  },
  submit() {
    const d = this.data
    if (d.categoryId == null) {
      wx.showToast({ title: '请选择物品分类', icon: 'none' })
      return
    }
    if (!d.happenedDate || !d.happenedTime) {
      wx.showToast({ title: '请选择日期和时间', icon: 'none' })
      return
    }
    const happenedAt = this.formatHappenedAt()
    const body = {
      type: d.type,
      categoryId: d.categoryId,
      title: d.title,
      description: d.description,
      location: d.location,
      happenedAt,
      contactName: d.contactName,
      contactPhone: d.contactPhone,
      imageUrls: (d.images || []).map((x) => x.url)
    }
    const done = () => {
      wx.showToast({
        title: d.isEdit ? '保存成功，请等待审核' : '提交成功，请等待审核',
        icon: 'none'
      })
      wx.navigateBack()
    }
    const fail = (m) => wx.showToast({ title: String(m), icon: 'none' })

    if (d.isEdit && d.editId) {
      api.put('/api/items/' + d.editId, body, true).then(done).catch(fail)
    } else {
      api.post('/api/items', body, true).then(done).catch(fail)
    }
  }
})
