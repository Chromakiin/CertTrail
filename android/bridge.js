window.__CERTTRAIL_DESKTOP__ = true
window.close = () => CertTrailAndroid.exit()
const click = HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click = function () {
  if (!this.download || !this.href.startsWith('blob:')) return click.call(this)
  exportDocument(this.href, this.download)
}
async function exportDocument(url, name) {
  const api = window.CertTrailAndroid
  if (!api.begin()) return alert('请先完成上一次导出，或检查剩余空间')
  try {
    const blob = await (await fetch(url)).blob()
    const chunk = 196608
    for (let i = 0; i < blob.size; i += chunk) {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(blob.slice(i, i + chunk))
      })
      if (!api.append(data)) throw Error()
    }
    api.save(name, blob.type.split(';')[0] || 'application/octet-stream')
  } catch {
    api.discard()
    alert('导出失败，请检查剩余空间后重试')
  }
}
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    const {store} = await import('./js/store.js')
    if (store.ready && store._saveTimer) await store.flush()
  }
})
const mobile = document.createElement('style')
mobile.textContent = '@media(max-width:520px){.wizard__steps{gap:6px}.wstep:not(.wstep--active) span:last-child{display:none}.wstep--active{white-space:nowrap}.wstep__line{width:clamp(5px,3vw,18px)}}'
document.head.append(mobile)
