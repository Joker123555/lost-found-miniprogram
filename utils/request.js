const auth = require('./auth.js')

function getAppSafe() {
  return typeof getApp === 'function' ? getApp() : null
}

function request(path, method, data, needAuth) {
  return new Promise((resolve, reject) => {
    const app = getAppSafe()
    if (!app || !app.globalData) {
      reject('应用未就绪')
      return
    }
    const header = { 'content-type': 'application/json' }
    if (needAuth !== false && app.globalData.token) {
      header['Authorization'] = 'Bearer ' + app.globalData.token
    }
    wx.request({
      url: app.globalData.apiBase + path,
      method,
      data: data || {},
      header,
      success(res) {
        if (res.statusCode === 401) {
          auth.setGuest()
          wx.showToast({ title: '请先登录', icon: 'none' })
          reject('请先登录')
          return
        }
        const body = res.data
        if (body && body.code === 0) {
          resolve(body.data)
        } else {
          reject(body && body.message ? body.message : '请求失败')
        }
      },
      fail(err) {
        const msg = (err && err.errMsg) || ''
        if (msg.indexOf('request:fail') !== -1 || msg.indexOf('fail') !== -1) {
          reject('无法连接服务器：请启动后端，并将 app.js 的 apiBase 改为可访问地址（真机用局域网 IP，勿用 localhost）')
        } else {
          reject(msg || '网络异常')
        }
      }
    })
  })
}

module.exports = {
  get: (p, needAuth) => request(p, 'GET', null, needAuth),
  post: (p, d, needAuth) => request(p, 'POST', d, needAuth),
  put: (p, d, needAuth) => request(p, 'PUT', d, needAuth),
  upload: (filePath) => {
    return new Promise((resolve, reject) => {
      const app = getAppSafe()
      if (!app || !app.globalData) {
        reject('应用未就绪')
        return
      }
      wx.uploadFile({
        url: app.globalData.apiBase + '/api/upload',
        filePath,
        name: 'file',
        header: app.globalData.token
          ? { Authorization: 'Bearer ' + app.globalData.token }
          : {},
        success(res) {
          const sc = res.statusCode
          if (sc === 401 || sc === 403) {
            reject('上传需要登录，请检查服务端是否允许未登录上传')
            return
          }
          if (sc && sc !== 200) {
            reject('上传失败(' + sc + ')')
            return
          }
          try {
            const body = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
            if (body && body.code === 0 && body.data && body.data.url) {
              resolve(body.data.url)
            } else {
              reject((body && body.message) || '上传失败')
            }
          } catch (e) {
            reject('上传解析失败')
          }
        },
        fail(err) {
          const msg = (err && err.errMsg) || ''
          if (msg.indexOf('fail') !== -1) {
            reject('无法连接服务器，请检查 app.js 中 apiBase（真机勿用 localhost，需局域网 IP）')
          } else {
            reject(msg || '上传失败')
          }
        }
      })
    })
  }
}
