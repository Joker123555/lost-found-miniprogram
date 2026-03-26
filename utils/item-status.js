function statusText(status) {
  const s = Number(status)
  if (s === 0) return '审核中'
  if (s === 1) return '发布中'
  if (s === 2) return '已找回'
  if (s === 3) return '已下架'
  if (s === 4) return '已驳回'
  return '未知'
}

module.exports = { statusText }
