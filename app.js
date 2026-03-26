// 开发：开发者工具勾选「不校验合法域名」。真机预览须把下面改成电脑局域网 IP（如 http://192.168.1.3:8080），与手机同 WiFi；勿使用 localhost。
const auth = require('./utils/auth.js')

App({
  globalData: {
    apiBase: 'http://127.0.0.1:8080',
    token: ''
  },
  onLaunch() {
    auth.syncAuthFromStorage(this)
  }
})
