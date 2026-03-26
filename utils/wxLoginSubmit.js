const api = require('./request.js')
const auth = require('./auth.js')

/**
 * 微信登录：code + 昵称 + 头像。
 * 头像可为 https 远程 URL 或本地临时文件（chooseAvatar 需先 upload）。
 */
function submitWxLogin({ nickName, avatarLocal, avatarUrl }) {
  const remote = avatarUrl && /^https?:\/\//i.test(String(avatarUrl).trim())
  const local = avatarLocal && String(avatarLocal).length > 0

  let avatarPromise
  if (remote) {
    avatarPromise = Promise.resolve(String(avatarUrl).trim())
  } else if (local) {
    avatarPromise = api.upload(avatarLocal).catch(() => '')
  } else {
    avatarPromise = Promise.resolve('')
  }

  return avatarPromise.then((finalAvatar) => {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          const payload = {
            code: res.code,
            nickname: (nickName || '').trim(),
            avatarUrl: finalAvatar || ''
          }
            api
              .post('/api/auth/wx-login', payload, false)
              .then((r) => {
                auth.setFull(r.token)
                return api.get('/api/users/me', true)
              })
              .then((me) => resolve(me))
              .catch(reject)
        },
        fail: () => reject(new Error('微信登录失败'))
      })
    })
  })
}

module.exports = { submitWxLogin }
