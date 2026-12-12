// Apply the stored choice before the styles and the React bundle are loaded.
;(() => {
  const query = matchMedia('(prefers-reduced-motion: reduce)')
  function apply() {
    let mode
    try { mode = localStorage.getItem('gm-motion') } catch { /* Storage is optional. */ }
    document.documentElement.dataset.motion = mode === 'full' || (mode !== 'reduced' && !query.matches) ? 'full' : 'reduced'
  }
  apply()
  const root = document.documentElement
  const caseFromHome = /^\/(?:es\/)?projects\/[\w-]+\/$/.test(location.pathname)
    && (document.referrer === `${location.origin}/` || document.referrer === `${location.origin}/es/`)
    && performance.getEntriesByType('navigation')[0]?.type === 'navigate'
  const enterCase = () => {
    if (caseFromHome && root.dataset.motion === 'full') root.dataset.caseArrival = 'true'
  }
  const watchTransition = (transition, onSkip = () => undefined) => {
    void transition.ready.catch(onSkip)
    void transition.finished.catch(() => undefined)
    void transition.updateCallbackDone.catch(() => undefined)
    if (root.dataset.motion === 'reduced') transition.skipTransition()
  }
  window.addEventListener('pageswap', ({ viewTransition }) => {
    if (viewTransition) watchTransition(viewTransition)
  })
  if ('onpagereveal' in window) {
    window.addEventListener('pagereveal', ({ viewTransition }) => {
      if (viewTransition) watchTransition(viewTransition, enterCase)
      else enterCase()
    })
  } else if (caseFromHome) {
    enterCase()
  }
})()
