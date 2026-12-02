import { config, type OpenView } from './workshop'

/** The same lightweight disclosure and native dialog enhance React and Elementor. */
export function connectNavigation(root: HTMLElement, open: OpenView) {
  const family = root.querySelector<HTMLDetailsElement>('.nd-family-menu')
  const summary = family?.querySelector<HTMLElement>('summary')
  const drawer = root.querySelector<HTMLDialogElement>('.nd-menu-drawer')
  const trigger = root.querySelector<HTMLButtonElement>('.menu-button')
  if (!family || !summary || !drawer || !trigger) return
  const controller = new AbortController(), { signal } = controller
  const narrow = window.matchMedia('(max-width:1000px)')
  let overflow: string | null = null, frame = 0, active = ''

  function unlock() {
    if (overflow !== null) { document.body.style.overflow = overflow; overflow = null }
    trigger!.setAttribute('aria-expanded', 'false')
  }
  function closeDrawer() { if (drawer!.open) drawer!.close(); unlock() }
  function closeFamily(restoreFocus = false) {
    if (!family!.open) return
    family!.open = false
    if (restoreFocus) summary!.focus({ preventScroll: true })
  }
  function mark(id: string) {
    if (id === active) return
    active = id
    root.querySelectorAll<HTMLElement>('[data-nav-section]').forEach(el => {
      if (el.dataset.navSection === id) el.setAttribute('aria-current', 'location')
      else el.removeAttribute('aria-current')
    })
  }
  function syncSection() {
    frame = 0
    const sections = ['comments', 'story', 'family'].map(id => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    const guide = Math.min(220, innerHeight * .28)
    let current = sections.find(el => el.getBoundingClientRect().top <= guide)?.id || 'home'
    if (scrollY > 1 && scrollY + innerHeight >= document.documentElement.scrollHeight - 3) {
      const chosen = sections.find(el => `#${el.id}` === location.hash && el.getBoundingClientRect().bottom > 0)
      current = chosen?.id || sections[0]?.id || current
    }
    mark(current)
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(syncSection) }
  root.addEventListener('click', e => {
    const target = e.target as Element
    if (target === drawer) {
      const r = drawer.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDrawer()
      return
    }
    const control = target.closest<HTMLElement>('button, a[href]')
    if (!control || !root.contains(control)) return
    if (control === trigger) {
      closeFamily()
      if (!drawer.open && narrow.matches) {
        drawer.showModal(); overflow = document.body.style.overflow; document.body.style.overflow = 'hidden'
        trigger.setAttribute('aria-expanded', 'true'); drawer.querySelector<HTMLElement>('.nd-drawer-close')?.focus({ preventScroll: true })
      }
      return
    }
    if (control.matches('[data-nav-close]')) { closeDrawer(); return }
    const action = control.dataset.navAction
    closeDrawer(); closeFamily(!!action && family.contains(control))
    if (!action) { schedule(); return }
    e.preventDefault()
    if (action === 'search') open({ type: 'search' })
    else if (action === 'cart') { if(config?.wordpress && config.cartUrl) window.location.assign(config.cartUrl); else open({type:'cart'}) }
    else if (action === 'family' && control.dataset.family) open({ type: 'family', id: control.dataset.family })
    else if (action === 'order' || action === 'contact') open({ type: 'inquiry', kind: action === 'order' ? 'order' : 'message' })
  }, { signal })
  drawer.addEventListener('close', () => { if (!drawer.open) unlock() }, { signal })
  drawer.addEventListener('cancel', e => { e.preventDefault(); closeDrawer() }, { signal })
  family.addEventListener('toggle', () => summary.setAttribute('aria-expanded', String(family.open)), { signal })
  family.addEventListener('focusout', e => { if (e.relatedTarget && !family.contains(e.relatedTarget as Node)) closeFamily() }, { signal })
  document.addEventListener('pointerdown', e => { if (!family.contains(e.target as Node)) closeFamily() }, { signal })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && family.open) { e.preventDefault(); closeFamily(true); return }
    if (!family.contains(document.activeElement) || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const links = [...family.querySelectorAll<HTMLElement>('.nd-family-panel button, .nd-family-panel a[href]')]
    if (!links.length) return
    e.preventDefault(); family.open = true
    const at = links.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : e.key === 'ArrowDown' ? (at + 1) % links.length : at < 0 ? links.length - 1 : (at - 1 + links.length) % links.length
    links[next].focus()
  }, { signal })
  narrow.addEventListener('change', () => { closeFamily(); closeDrawer(); schedule() }, { signal })
  window.addEventListener('scroll', schedule, { passive: true, signal })
  window.addEventListener('hashchange', schedule, { signal })
  syncSection()
  return () => { controller.abort(); cancelAnimationFrame(frame); closeFamily(); closeDrawer() }
}
