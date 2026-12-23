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
  const artBase = new URL('./', document.currentScript.src)
  const places = new Set(['dock', 'shop', 'workshop', 'rest', 'event', 'treasure', 'trap', 'secret', 'passage'])
  const actions = {
    defend:'guard', barrier:'guard', fortify:'guard', counter:'counter',
    strong:'strong', pierce:'pierce', hint:'hint', repair_hud:'repair',
    surge:'overload', overdrive:'overload', heat_collapse:'overload'
  }
  const stage = document.createElement('div')
  stage.className = 'encounter-stage'
  stage.setAttribute('aria-hidden', 'true')
  const opponent = document.createElement('img')
  opponent.className = 'encounter-opponent'
  opponent.alt = ''

  function showScene(mission) {
    if (!mission || !mission.dataset.site) { stage.remove(); return }
    const state = mission.dataset
    const bossScene = state.site === 'middle_boss' ? 'quarantine-gate' : state.site === 'final_boss' ? 'gravity-core' : null
    const panel = mission.querySelector('.question-panel')
    const field = mission.querySelector('.battlefield')
    let name = places.has(state.site) ? state.site : 'passage'
    let target = panel || mission
    let enemy = null
    if ('checkpoint' in state) {
      name = bossScene || 'checkpoint-operator'
    } else if ('evaluation' in state) {
      stage.remove()
      return
    } else if (state.operation !== 'active') {
      name = state.operation === 'won' ? 'victory-operator' : state.operation === 'returned' ? 'return' : 'failure'
      target = mission.querySelector('.results-panel') || mission
    } else if ('reward' in state) {
      name = 'treasure'
      target = mission.querySelector('.reward-grid')?.closest('.panel') || mission
    } else if (state.combat === 'active' && field) {
      name = bossScene || actions[state.move] || 'cockpit'
      enemy = field.querySelector('.enemy-art')?.src
      if (!enemy && state.contact) {
        enemy = new URL('../enemies/' + encodeURIComponent(state.contact) + '.webp', artBase).href
      }
      target = panel || mission.querySelector('.combat-reference')
        || mission.querySelector('.last-response:has(.turn-summary)') || field
    } else if ((state.site === 'middle_boss' || state.site === 'final_boss' || state.site === 'hidden_boss') && !field) {
      name = bossScene || 'checkpoint-operator'
    }
    if (stage.dataset.scene !== name) {
      stage.dataset.scene = name
      stage.style.backgroundImage = 'url(' + JSON.stringify(new URL(name + '.webp', artBase).href) + ')'
    }
    stage.toggleAttribute('data-boss', Boolean(bossScene && enemy))
    if (enemy) {
      if (opponent.src !== enemy) opponent.src = enemy
      if (opponent.parentNode !== stage) stage.append(opponent)
    } else if (opponent.parentNode) opponent.remove()
    if (target.firstElementChild !== stage) target.prepend(stage)
  }
  function attach(panel, list) {
    const choices = Array.from(list.querySelectorAll('button[data-choice]'))
    const prompt = panel.querySelector('.question-prompt')
    if (!choices.length || !prompt) return null
    const shared = prompt.querySelector('details.shared-passage')
    if (shared) shared.open = true
    const returnToChoices = button('보기로 돌아가기 ↓', 'encounter-jump')
    returnToChoices.setAttribute('aria-label', '답변 선택지로 돌아가기')
    const readPassage = button('↑ 지문 보기', 'encounter-jump')
    readPassage.setAttribute('aria-label', '지문 보기')
    const confirm = button('이 카드 사용', 'encounter-confirm')
    prompt.before(returnToChoices)
    list.after(readPassage, confirm)
    let active = null
    let submitting = false
    panel.dataset.encounterPhase = 'contact'
    for (const [index, choice] of choices.entries()) {
      choice.dataset.cardLetter = String.fromCharCode(65 + index)
      choice.querySelector('.choice-letter').hidden = false
      choice.setAttribute('aria-pressed', 'false')
    }
    function syncDisabled() {
      const disabled = !active || active.disabled
      if (confirm.disabled !== disabled) confirm.disabled = disabled
      const label = list.dataset.confirm || '이 카드 사용'
      if (confirm.textContent !== label) confirm.textContent = label
    }
    function select(index, focusChoice = false) {
      const choice = choices[index]
      if (!choice || choice.disabled) return
      active?.setAttribute('aria-pressed', 'false')
      active = choice
      active.setAttribute('aria-pressed', 'true')
      confirm.setAttribute('aria-describedby', active.getAttribute('aria-labelledby'))
      if (focusChoice) active.focus()
      panel.dataset.encounterPhase = 'wait'
      syncDisabled()
    }
    // The engine listens at the React root. Pass only the confirmed click to it.
    function preview(event) {
      const choice = event.target.closest('button[data-choice]')
      if (!choice || submitting) return
      event.stopPropagation()
      // Enter or Space on the card already previewed (a click without a pointer) submits it, as the README says.
      // Submit after this click finishes: a button ignores click() while its own click is still being dispatched.
      if (choice === active && event.detail === 0) { setTimeout(() => confirm.click()); return }
      select(choices.indexOf(choice))
    }
    list.addEventListener('click', preview, true)
    confirm.onclick = () => {
      if (!active || active.disabled || submitting) return
      submitting = true
      try { active.click() } finally { submitting = false }
    }
    function jump(target) {
      target.focus({preventScroll:true})
      target.scrollIntoView({block:'start', behavior:'instant'})
    }
    readPassage.onclick = () => jump(prompt.querySelector('.question-task') || returnToChoices)
    returnToChoices.onclick = () => jump(active || choices[0])
    function measure() {
      const needsJump = prompt.offsetHeight + list.offsetHeight > window.innerHeight * 0.75
      returnToChoices.hidden = readPassage.hidden = !needsJump
    }
    const size = new ResizeObserver(measure)
    size.observe(prompt)
    size.observe(list)
    window.addEventListener('resize', measure)
    measure()
    syncDisabled()
    return {list, first:choices[0], select, syncDisabled, destroy() {
      size.disconnect()
      window.removeEventListener('resize', measure)
      list.removeEventListener('click', preview, true)
      returnToChoices.remove()
      readPassage.remove()
      confirm.remove()
      delete panel.dataset.encounterPhase
      for (const choice of choices) {
        delete choice.dataset.cardLetter
        choice.querySelector('.choice-letter').hidden = true
        choice.removeAttribute('aria-pressed')
      }
    }}
  }
  function sync() {
    const mission = root.querySelector('.challenge-shell[data-screen="mission"]:not([data-work]) .mission-primary')
    showScene(mission)
    const panel = mission && (!mission.hasAttribute('data-evaluation') || mission.hasAttribute('data-checkpoint'))
      ? mission.querySelector('.question-panel') : null
    const list = panel?.querySelector('.choice-list') ?? null
    if (deck && (deck.list !== list || deck.first !== list?.querySelector('button[data-choice]'))) { deck.destroy(); deck = null }
    if (lastPanel && lastPanel !== panel) delete lastPanel.dataset.encounterPhase
    if (list && !deck) deck = attach(panel, list)
    deck?.syncDisabled()
    if (panel && !list && !panel.dataset.encounterPhase) {
      const drafted = Array.from(panel.querySelectorAll('.blank-input,textarea')).some(field => field.value.trim())
      panel.dataset.encounterPhase = drafted ? 'wait' : 'contact'
    }
    if (lastPanel && !panel) {
      const combat = mission?.querySelector('.battle-commands') && mission.querySelector('.battlefield')
      const next = combat || mission?.querySelector('.last-response:has(.turn-summary)')
      next?.scrollIntoView({block:'start'})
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
        event.target.closest?.('input,textarea,select,nav,.mission-sidebar,button:not(.encounter-jump,.encounter-confirm,.choice-list .action)')) return
    event.preventDefault()
    event.stopImmediatePropagation()
    deck.select(Number(event.key) - 1, true)
  }, true)
  new MutationObserver(sync).observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['data-work','data-screen','disabled','src','data-site','data-operation','data-combat','data-contact','data-move','data-reward','data-checkpoint','data-evaluation']})
  sync()
})()
