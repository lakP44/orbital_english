// Use the live game's choice buttons for submission so timers, translation and grading
// keep the same behavior on the hosted and bundled versions of the challenge.
(() => {
  const root = document.getElementById('root')
  if (!root) return
  let deck = null
  let lastPanel = null
  function button(label, className) {
    const element = document.createElement('button')
    element.type = 'button'
    element.className = className
    element.textContent = label
    return element
  }
  function attach(panel, list) {
    const choices = Array.from(list.querySelectorAll('button[data-choice]'))
    if (!choices.length) return null
    const toggle = button('손패 펼치기', 'encounter-switch')
    const hand = document.createElement('div')
    hand.className = 'encounter-hand'
    hand.setAttribute('role', 'group')
    hand.setAttribute('aria-label', '응답 카드 고르기')
    hand.setAttribute('data-choice-set', '')
    list.before(toggle)
    list.after(hand)
    const face = document.createElement('article')
    face.className = 'encounter-face'
    const label = document.createElement('div')
    label.className = 'encounter-card-name'
    const answer = document.createElement('p')
    answer.id = 'encounter-answer'
    answer.className = 'encounter-answer'
    face.append(label, answer)
    list.prepend(face)
    const enemy = panel.closest('.mission-primary')?.querySelector('.battlefield .enemy-art')
    if (enemy) list.style.setProperty('--encounter-enemy', 'url(' + JSON.stringify(enemy.src) + ')')
    let active = 0
    let open = false
    const letters = choices.map((choice, i) => {
      const name = i < 26 ? String.fromCharCode(65 + i) : String(i + 1)
      choice.dataset.cardLabel = name + '　응답 카드'
      choice.setAttribute('aria-label', name + ' 카드 사용')
      choice.setAttribute('aria-describedby', answer.id)
      const tab = button(name, 'encounter-back')
      tab.setAttribute('aria-label', name + '번 카드 보기')
      tab.dataset.choice = String(i + 1)
      tab.onclick = () => select(i)
      hand.append(tab)
      return tab
    })
    function select(index) {
      if (!choices[index]) return
      active = index
      open = true
      display()
    }
    function display() {
      panel.dataset.encounterPhase = open ? 'wait' : 'contact'
      toggle.textContent = open ? '지문 다시 읽기' : '손패 펼치기'
      toggle.setAttribute('aria-expanded', String(open))
      hand.hidden = !open
      const content = choices[active].querySelector('span[lang]')
      label.textContent = letters[active].textContent + ' 카드'
      answer.textContent = content?.textContent || ''
      answer.lang = content?.lang || 'ko'
      choices.forEach((choice, i) => {
        choice.hidden = !open || active !== i
        letters[i].setAttribute('aria-pressed', String(active === i))
      })
    }
    toggle.onclick = () => {
      open = !open
      display()
      if (!open) panel.querySelector('.question-prompt')?.scrollIntoView({block:'nearest'})
    }
    display()
    return {list, panel, select, destroy() {
      toggle.remove()
      hand.remove()
      face.remove()
      list.style.removeProperty('--encounter-enemy')
      delete panel.dataset.encounterPhase
      for (const choice of choices) {
        choice.hidden = false
        delete choice.dataset.cardLabel
        choice.removeAttribute('aria-label')
        choice.removeAttribute('aria-describedby')
      }
    }}
  }
  function sync() {
    const mission = root.querySelector('.challenge-shell[data-screen="mission"]:not([data-work]) .mission-primary')
    const panel = mission?.querySelector('.battlefield') ? mission.querySelector('.question-panel') : null
    const list = panel?.querySelector('.choice-list') ?? null
    if (deck && deck.list !== list) { deck.destroy(); deck = null }
    if (lastPanel && lastPanel !== panel) delete lastPanel.dataset.encounterPhase
    if (list && !deck) deck = attach(panel, list)
    if (panel && !list && !panel.dataset.encounterPhase) {
      const drafted = Array.from(panel.querySelectorAll('.blank-input,textarea')).some(field => field.value.trim())
      panel.dataset.encounterPhase = drafted ? 'wait' : 'contact'
    }
    if (lastPanel && !panel) {
      const impact = mission?.querySelector('.last-response:has(.turn-summary)')
      if (impact) impact.scrollIntoView({block:'start'})
    }
    lastPanel = panel
  }
  root.addEventListener('input', event => {
    const panel = event.target.closest('.question-panel[data-encounter-phase]')
    if (panel && !deck && event.target.matches('input,textarea')) {
      const hasText = Array.from(panel.querySelectorAll('input.blank-input,textarea')).some(field => field.value.trim())
      panel.dataset.encounterPhase = hasText ? 'wait' : 'contact'
    }
  })
  // The ordinary mission shortcut submits immediately. In a hand, a number previews
  // a card; keyboard and touch users submit with the same visible card button.
  window.addEventListener('keydown', event => {
    if (!deck || event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        !/^[1-9]$/.test(event.key) || document.querySelector('dialog[open]') ||
        event.target.closest?.('input,textarea,select,nav,.mission-sidebar,button:not(.encounter-back,.encounter-switch,.choice-list .action)')) return
    event.preventDefault()
    event.stopImmediatePropagation()
    deck.select(Number(event.key) - 1)
  }, true)
  new MutationObserver(sync).observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['data-work','data-screen']})
  sync()
})()
