const view = document.querySelector('#view')
const number = new Intl.NumberFormat('ko-KR')
const slots = { weapon: '무기', armor: '방어구', accessory: '장신구', relic: '유물', part: '개조 부품', consumable: '소모품', material: '재료' }
const rarities = { common: '일반', uncommon: '고급', rare: '희귀', legendary: '전설', mythic: '신화' }
const builds = { attack: '공격', defense: '방어·반격', critical: '치명타', health: '체력·회복', evasion: '회피', economy: '크레딧',
  shield: '실드·강공격', execution: '처형', corrosion: '부식' }
const stats = { attack: '공격력', defense: '방어력', hp: '최대 체력', crit: '치명타 확률', crit_bonus: '치명타 추가 피해',
  evasion: '회피율', armor_pierce: '방어 무시', heal: '소모품 추가 회복', victory_credits: '승리 크레딧', load: '부하' }
const formats = { choice: '선택', cloze: '빈칸', sentence_order: '어순', interpretation: '뜻 고르기', word_meaning: '문맥 속 뜻',
  sentence_meaning: '문장 해석', passage_reading: '지문 독해', guided_reply: '답장 작성' }

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  node.append(...children.flat().filter(child => child != null && child !== false))
  return node
}

const paragraph = (text, className = 'copy') => element('p', { class: className }, text)
const card = (...children) => element('article', { class: 'card' }, ...children)
const chips = values => element('div', { class: 'chips' }, values.map(value => element('span', { class: 'chip' }, value)))
const details = (title, ...children) => element('details', {}, element('summary', {}, title), element('div', { class: 'detail' }, ...children))
const section = (title, ...children) => element('section', { class: 'section', 'aria-label': title }, element('h2', {}, title), ...children)
const link = (name, target) => element('a', { href: target }, name)
const count = value => number.format(value)
const normalize = text => text.normalize('NFKC').toLowerCase().trim()
const matches = (query, values) => !query || values.some(value => value && normalize(value).includes(query))
let fieldNumber = 0

function table(label, headers, rows, { style = '', totals } = {}) {
  const cells = (kind, items) => items.map((text, index) => element(kind,
    kind === 'th' ? { scope: 'col', role: 'columnheader' } : { role: 'cell', 'data-label': headers[index + 1] }, text))
  return element('div', { class: 'table-scroll', tabindex: '0', role: 'region', 'aria-label': label },
    element('table', { class: style, role: 'table' }, element('thead', { role: 'rowgroup' }, element('tr', { role: 'row' }, cells('th', headers))),
      element('tbody', { role: 'rowgroup' }, rows.map(([first, ...rest]) => element('tr', { role: 'row' },
        element('th', { scope: 'row', role: 'rowheader' }, first), cells('td', rest)))),
      totals && element('tfoot', { role: 'rowgroup' }, element('tr', { role: 'row' }, cells('th', totals)))))
}

function pairs(rows) {
  return element('dl', { class: 'pairs' }, rows.map(([name, text]) => element('div', {}, element('dt', {}, name), element('dd', {}, text))))
}

function field(label, control, style = 'field') {
  control.id = `catalog-field-${++fieldNumber}`
  return [element('div', { class: style }, element('label', { for: control.id }, label), control), control]
}

const search = (label, placeholder) => field(label, element('input', { type: 'search', placeholder, autocomplete: 'off' }), 'field query')

function picker(label, options, initial = '') {
  const control = element('select', {}, options.map(([value, text]) => element('option', { value }, text)))
  control.value = options.some(([value]) => value === initial) ? initial : options[0][0]
  return field(label, control)
}

function balance(combat) {
  return element('div', { class: 'columns' },
    element('section', { class: 'group advantage' }, element('h3', {}, '내게 유리한 요소'), pairs(combat.advantages)),
    element('section', { class: 'group risk' }, element('h3', {}, '주의할 요소'), pairs(combat.risks)))
}

function questionMatrix(bank) {
  const types = Object.keys(bank.categories)
  const totalFor = type => bank.levels.reduce((total, level) => total + (bank.counts[level][type] ?? 0), 0)
  const questionLink = (total, level = '', type = '') => total ? link(count(total), `#questions?level=${level}&type=${type}`) : '—'
  return table('난이도·유형별 문항 수', ['수준', ...Object.values(bank.categories), '합계'], bank.levels.map(level => [level,
    ...types.map(type => questionLink(bank.counts[level][type], level, type)),
    questionLink(Object.values(bank.counts[level]).reduce((total, value) => total + value, 0), level),
  ]), { style: 'matrix', totals: ['합계', ...types.map(type => questionLink(totalFor(type), '', type)), questionLink(bank.total)] })
}

function grammarMatrix(bank) {
  const data = Object.entries(bank.grammar_counts ?? {}).map(([topic, counts]) => {
    const values = bank.levels.map(level => counts[level] ?? 0)
    return { topic, values, total: values.reduce((sum, value) => sum + value, 0) }
  }).sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic, 'ko'))
  return table('문법 항목별 문항 수', ['항목', ...bank.levels, '합계'], data.map(({ topic, values, total }) => [
    link(topic, `#questions?level=&type=grammar&topic=${encodeURIComponent(topic)}`),
    ...values.map(value => value ? count(value) : '—'), count(total),
  ]), { style: 'matrix' })
}

function overview(data) {
  const entries = [['아이템', data.items.length, '#items', '장비·부품·보급·재료'],
    ['적', data.enemies.length, '#enemies', `브라우저 출현 ${data.enemies.filter(enemy => enemy.area).length}종`],
    ['영어 문항', data.bank.total, '#questions', 'A1–C2 신규 작전 은행'], ['제작법', data.recipes.length, '#craft', '제작·진화']]
  return [data.story && section('마지막 송신', card(element('h3', {}, data.story.title), paragraph(data.story.premise),
    link('작전 서사 보기', '#story'))),
    section('전투 한 턴', element('div', { class: 'group turn-guide' },
    element('ol', {}, ['행동을 고릅니다', '영어 문제를 풉니다', '내 행동 뒤 살아남은 적이 공격합니다'].map(step => element('li', {}, step))),
    paragraph('이 턴에 적을 쓰러뜨리면 예고된 공격이 오지 않습니다.'),
    link('전투 규칙과 용어 찾기', '#combat'))),
    element('div', { class: 'numbers' }, entries.map(([name, total, target, note]) => element('div', { class: 'stat' },
    element('a', { href: target }, name, element('strong', {}, count(total))), paragraph(note, 'meta')))),
    section('영어 문항 분포', questionMatrix(data.bank), paragraph('표의 숫자를 누르면 해당 문항을 열어 볼 수 있습니다.', 'meta')),
    data.bank.grammar_counts && section('문법 항목별 분포', grammarMatrix(data.bank),
      paragraph('항목을 누르면 해당 문항이 열립니다. 표는 문항은행의 보유 수량입니다. 새 작전에서는 같은 수준의 여러 문법 항목을 고르게 뽑습니다.', 'meta'))].filter(Boolean)
}

function storyView({ story }) {
  if (!story) return section('작전 서사', paragraph('이 작전의 서사 자료가 없습니다.'))
  return [section('마지막 송신', card(element('h3', {}, story.title), paragraph(story.premise),
    paragraph(story.mission, 'meta'))),
    ...(story.language ? [section('옛 항법망의 교신', paragraph(story.language.origin),
      paragraph(story.language.combat), paragraph(story.language.records))] : []),
    section('구역 기록', element('div', { class: 'columns' }, Object.values(story.regions).map(region =>
      card(element('h3', {}, region.title), paragraph(region.intro)))),
    details('널 섹터의 단서', paragraph(story.secret))),
    section('결말 기록', paragraph('최종 보스에 따라 송신 기록이 달라집니다.', 'meta'),
      details('AXIOM', paragraph(story.endings.sovereign)), details('ZERO', paragraph(story.endings.terminus)))]
}

function combatQuestions(questions) {
  const [field, query] = search('전투 규칙 검색', '충전, 자가 정화, 냉각 등')
  const list = element('div', { class: 'answers' })
  const noResults = paragraph('해당하는 규칙이 없습니다. 다른 용어로 검색해 주세요.', 'count')
  noResults.setAttribute('role', 'status')
  const comparable = text => normalize(text).replace(/\s+/g, '')
  function update() {
    const key = comparable(query.value)
    const found = questions.filter(row => row.some(value => comparable(value).includes(key)))
    list.replaceChildren(...(found.length ? found.map(([question, answer, detail]) =>
      element('article', { class: 'rule-answer' }, element('h3', {}, question), paragraph(answer),
        details('조건과 예시', paragraph(detail)))) : [noResults]))
  }
  query.addEventListener('input', update)
  update()
  return section('전투에서 자주 묻는 질문', field, list)
}

function combatView({ combat, expedition }) {
  const start = combat.starting
  const actionRows = list => list.map(action => [action.name, action.cost ? `충전 −${action.cost}` : '—', action.condition,
    element('span', { class: 'good' }, action.right), element('span', { class: 'warning' }, action.wrong), action.note])
  const actionHeaders = ['행동', '소모', '조건', '정답·사용 효과', '오답·부담', '전술 효과']
  return [combatQuestions(combat.questions), section('전투 행동',
    chips([`시작 체력 ${start.max_hp}`, `시작 공격력 ${start.attack}`, `시작 방어력 ${start.defense}`,
      `시작 치명타 ${start.crit}%`, `시작 크레딧 ${start.credits}`, `회복 캡슐 ×${start.supplies}`]),
    table('브라우저판 전투 행동', actionHeaders, actionRows(combat.actions.filter(action => action.active)), { style: 'action-table' }),
    details('다른 모드에 있는 행동', table('다른 모드에 있는 전투 행동', actionHeaders,
      actionRows(combat.actions.filter(action => !action.active)), { style: 'action-table' }))),
  section('유리한 요소와 주의할 요소', balance(combat)),
  section('능력치·상태 효과', element('div', { class: 'group' }, pairs(combat.effects))),
  section('전투 난이도와 타이머', table('전투 난이도', ['전투 난이도', '추가 규칙', '최종 보스 격파 정답 수'], combat.difficulties),
    paragraph('일반·정예 등 최종 보스 외의 전투는 정답 1개가 필요합니다. 보스는 교전 전 문항과 전투 문항의 정답을 합산합니다. 적 도감에서 난이도별 체력과 공격력을 비교할 수 있습니다.', 'meta'),
    table('영어 난이도별 기본 시간 상한', ['영어 설정', '짧은 객관식', '문장 해석', '직접 입력'],
      combat.timers.map(([name, ...times]) => [name, ...times.map(time => `${time}초`)])),
    paragraph('현 문항의 기본 시간이 상한보다 짧으면 기본 시간을 씁니다. 장문 독해는 문항별 시간을 쓰며, 프로토콜과 장비가 실제 제한 시간에 영향을 줍니다. 진행 중인 타이머는 메뉴를 열어도 흐릅니다.', 'meta')),
  section('장비 조합', paragraph(`개조 부품은 ${expedition.start_parts}칸으로 시작해 ${expedition.part_depths.join('·')}구역에서 한 칸씩 열립니다. 유물 에너지 한도 ${expedition.relic_capacity}.`, 'meta'),
    element('div', { class: 'group' }, pairs(combat.combinations)))]
}

function itemCard(item) {
  const modifiers = Object.entries(item.stats ?? {}).map(([key, value]) => `${stats[key] ?? key} +${value}${['crit', 'evasion'].includes(key) ? '%p' : ''}`)
  const summary = item.abilities?.[0]
  const weights = Object.entries(item.weights).map(([source, weight]) => `${source} ${weight}`)
  const art = new URL(`../assets/items/${item.id}.webp?art=15`, import.meta.url)
  return card(element('div', { class: 'card-header' },
    element('div', { class: 'catalog-item-heading' },
      element('img', { class: 'catalog-item-art', 'data-item': item.id, 'data-rarity': item.rarity, src: art.href, alt: '', width: 128, height: 128,
        loading: 'lazy', decoding: 'async' }),
      element('div', {}, paragraph([`${rarities[item.rarity]} ${slots[item.slot]}`, item.unique && '고유', item.sealed && '잠금',
        !item.active && '다른 모드'].filter(Boolean).join(' · '), 'eyebrow'),
        element('h3', {}, item.name))), item.shop && element('span', { class: 'price' }, `상점 ${item.price} CR`)),
  (item.role || summary) && paragraph(item.role || summary, 'item-role'),
  modifiers.length > 0 && chips(modifiers),
  paragraph(item.sources.join(' · ') || '별도 획득 조건은 상세에서 확인', 'source'),
  item.min_depth && paragraph(`부품 보상·상점 후보 ${item.min_depth}구역부터`, 'source'),
  item.notes.length > 0 && paragraph(item.notes.join(' · '), 'note'),
  details('전체 효과와 획득 조건', paragraph(item.description), paragraph(`판매가 ${item.sale} CR`, 'meta'),
    item.recipe_cost && paragraph(item.recipe_cost, 'meta'),
    item.former_name && paragraph(`이전 이름 · ${item.former_name}`, 'meta'),
    weights.length > 0 && paragraph(`보상 추첨 가중치 · ${weights.join(' · ')}`, 'meta'),
    paragraph(`아이템 ID ${item.id}`, 'meta')))
}

function itemsView({ items }) {
  const [queryField, query] = search('아이템 검색', '이름·효과·획득처·ID')
  const [slotField, slot] = picker('종류', [['', '전체'], ...Object.entries(slots)])
  const [rarityField, rarity] = picker('희귀도', [['', '전체'], ...Object.entries(rarities)])
  const [buildField, build] = picker('조합', [['', '전체'], ...Object.entries(builds)])
  const [orderField, order] = picker('정렬', [['slot', '종류·이름'], ['price', '기준가 낮은 순'], ['expensive', '기준가 높은 순']])
  const status = element('p', { class: 'count', role: 'status' })
  const list = element('div', { class: 'entries' })
  const slotNames = Object.keys(slots)
  const byName = (a, b) => a.name.localeCompare(b.name, 'ko')
  const compare = { slot: (a, b) => slotNames.indexOf(a.slot) - slotNames.indexOf(b.slot), price: (a, b) => a.price - b.price,
    expensive: (a, b) => b.price - a.price }
  function update() {
    const input = normalize(query.value)
    const found = items.filter(item => (!slot.value || item.slot === slot.value) && (!rarity.value || item.rarity === rarity.value)
      && (!build.value || item.build === build.value)
      && matches(input, [item.name, item.former_name, item.id, item.role, item.description, ...item.sources, builds[item.build],
        ...Object.keys(item.stats ?? {}).map(key => stats[key])])).sort((a, b) => compare[order.value](a, b) || byName(a, b))
    status.textContent = `${count(found.length)} / ${count(items.length)}종`
    list.replaceChildren(...found.map(itemCard))
  }
  query.addEventListener('input', update)
  for (const control of [slot, rarity, build, order]) control.addEventListener('change', update)
  update()
  return section('아이템 도감', element('div', { class: 'toolbar' }, queryField, slotField, rarityField, buildField, orderField), status, list)
}

function enemyCard(enemy) {
  return card(
    paragraph(enemy.area ?? '다른 모드에서 출현', 'eyebrow'),
    element('div', { class: 'enemy-identity' }, element('img', { src: `../${enemy.image}`, alt: '', width: '88', height: '88', loading: 'lazy' }),
      element('div', {}, element('h4', {}, enemy.name), paragraph(enemy.lore ?? enemy.behavior))),
    paragraph(enemy.threat ?? enemy.behavior, 'enemy-threat'),
    enemy.moves?.length && paragraph(`기술 · ${enemy.moves.join(' · ')}`, 'enemy-moves'),
    element('p', { class: 'response' }, element('strong', {}, '대응'), enemy.response),
    chips([`체력 ${enemy.hp}`, `공격력 ${enemy.attack}`, `방어력 ${enemy.defense}`]),
    details('공격 패턴과 난이도별 수치', paragraph(enemy.pattern),
      enemy.scaling.length > 0 && table('난이도별 적 수치', ['전투 난이도', '체력', '공격력'], enemy.scaling),
      paragraph([`승리 ${enemy.credits} CR`, enemy.drop && `보상 후보 ${enemy.drop}`].filter(Boolean).join(' · '), 'meta'),
      paragraph(`적 ID ${enemy.id}`, 'meta')),
  )
}

function enemiesView({ enemies, enemy_kinds }) {
  const kindOptions = Object.entries(enemy_kinds).map(([key, value]) => [key, value.name])
  const [kindField, kind] = picker('종류', [['', '전체'], ...kindOptions])
  const [scopeField, scope] = picker('출현 범위', [['active', '브라우저판'], ['', '전체'], ['other', '다른 모드']], 'active')
  const list = element('div', { class: 'enemy-groups' })
  const status = element('p', { class: 'count', role: 'status' })
  function update() {
    const found = enemies.filter(enemy => (!kind.value || enemy.kind === kind.value) && (!scope.value || Boolean(enemy.area) === (scope.value === 'active')))
    status.textContent = found.length ? `${found.length}종` : '이 출현 범위에는 해당하는 적이 없습니다.'
    list.replaceChildren(...Object.entries(enemy_kinds).flatMap(([id, { name, guide }]) => {
      const group = found.filter(enemy => enemy.kind === id)
      return group.length ? [element('section', { class: 'enemy-group', 'data-kind': id, 'aria-label': name },
        element('header', {}, element('h3', {}, name), paragraph(guide, 'meta')),
        element('div', { class: 'entries' }, group.map(enemyCard)))] : []
    }))
  }
  for (const control of [kind, scope]) control.addEventListener('change', update)
  update()
  return section('적 도감', paragraph('행동과 대응법을 먼저 확인하세요. 카드는 기본 난이도 수치이며, 전투 중에는 현재 턴의 예고를 따릅니다.', 'meta'),
    element('div', { class: 'toolbar' }, kindField, scopeField), status, list)
}

const questionCache = new Map()

function loadLevel(level) {
  if (!questionCache.has(level)) {
    const promise = fetch(new URL(`questions-${level.toLowerCase()}.json.gz?v=15`, import.meta.url)).then(response => {
      if (!response.ok) throw new Error(`문항 파일 ${level}을 읽을 수 없습니다.`)
      return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
    }).catch(error => {
      questionCache.delete(level)
      throw error
    })
    questionCache.set(level, promise)
  }
  return questionCache.get(level)
}

function questionCard(question, categories) {
  const { display, answer } = question
  const text = paragraph(display.text, 'prompt copy')
  if (/^[\s\p{Script=Latin}\p{P}\p{N}]+$/u.test(display.text)) text.lang = 'en'
  const glosses = question.vocabulary?.map(({ term, meaning }) => [term, meaning]) ?? []
  const answers = answer.full.map(value => element('li', {}, value))
  return element('article', { class: 'question', 'data-question-id': question.id },
    element('header', {}, element('h3', {}, `${categories[question.category]} · ${question.difficulty}`), element('code', {}, question.id)),
    paragraph([formats[question.format] ?? question.format, question.grammar_topic ?? question.question_type,
      `${question.seconds}초 기준`, question.legacy && '기존 저장용'].filter(Boolean).join(' · '), 'meta'),
    question.passage ? details(`지문 보기 · 이 지문의 ${question.passage.number}/${question.passage.total}번 문항`, text) : text,
    paragraph(display.task), display.cue && paragraph(display.cue, 'meta'),
    answer.choices && element('ol', {}, answer.choices.map(choice => element('li', {}, choice))),
    details('정답과 해설', element('ol', { 'aria-label': '등록된 정답' }, answers), paragraph(question.feedback),
      question.skill && paragraph('함께 연습 · '+question.skill+' (묶음 '+(question.group+1)+')','meta'),
      question.example && paragraph(question.example, 'prompt copy'), question.translation && paragraph(question.translation),
      glosses.length > 0 && pairs(glosses), question.evidence?.length > 0 && element('div', {}, element('h3', {}, '본문 근거'),
        question.evidence.map(line => paragraph(line, 'copy')))))
}

function questionsView({ bank }, params) {
  const [queryField, query] = search('문항 검색', '문장·정답·표현·문항 ID')
  const [levelField, level] = picker('영어 수준', [['', '전체'], ...bank.levels.map(value => [value, value])], params.get('level') ?? 'A1')
  const [typeField, type] = picker('유형', [['', '전체'], ...Object.entries(bank.categories)], params.get('type'))
  const [topicField, topic] = picker('문법 항목', [['', '전체'], ...Object.keys(bank.grammar_counts ?? {}).map(name => [name, name])], params.get('topic'))
  const [formField, form] = picker('답변 방식', [['', '전체'], ['choice', '객관식'], ['exact', '직접 입력']])
  const [scopeField, scope] = picker('문항 범위', [['active', '신규 작전'], ['all', '기존 저장용 포함']])
  const status = element('p', { class: 'count', role: 'status' })
  const results = element('div', { class: 'section', 'aria-label': '검색 결과' })
  const pageSize = 24
  let current = 1
  let matched = []
  let request = 0
  let debounce

  function showPage() {
    const total = Math.max(1, Math.ceil(matched.length / pageSize))
    function go(page) {
      current = Math.max(1, Math.min(total, page))
      showPage()
      results.scrollIntoView({ block: 'start' })
    }
    function pager() {
      const previous = element('button', { type: 'button' }, '이전')
      const next = element('button', { type: 'button' }, '다음')
      previous.disabled = current === 1
      next.disabled = current === total
      previous.addEventListener('click', () => go(current - 1))
      next.addEventListener('click', () => go(current + 1))
      const index = element('input', { type: 'number', min: '1', max: total, value: current })
      index.addEventListener('change', () => go(Number(index.value) || 1))
      return element('div', { class: 'pager' }, previous, element('label', {}, '페이지', index, ` / ${count(total)}`), next)
    }
    const cards = matched.slice((current - 1) * pageSize, current * pageSize).map(row => questionCard(row, bank.categories))
    results.replaceChildren(...(total > 1 ? [pager(), ...cards, pager()] : cards))
  }

  async function update() {
    const id = ++request
    const levels = level.value ? [level.value] : bank.levels
    const needle = normalize(query.value)
    topicField.hidden = type.value !== 'grammar'
    status.textContent = '문항을 불러오는 중입니다.'
    try {
      const all = await Promise.all(levels.map(loadLevel))
      if (id !== request || !results.isConnected) return
      matched = all.flat().filter(row => (scope.value === 'all' || !row.legacy) && (!type.value || row.category === type.value)
        && (type.value !== 'grammar' || !topic.value || row.grammar_topic === topic.value)
        && (!form.value || row.answer.kind === form.value)
        && matches(needle, [row.id, row.family, row.skill, row.display.text, row.grammar_topic, row.question_type, row.translation, ...row.answer.full,
          ...(row.vocabulary ?? []).map(word => word.term)]))
      current = 1
      status.textContent = `${count(matched.length)}문항${matched.length === 0 ? ' · 조건에 맞는 문항이 없습니다.' : ''}`
      showPage()
    } catch (error) {
      if (id !== request || !results.isConnected) return
      status.textContent = '문항을 불러오지 못했습니다.'
      const retry = element('button', { type: 'button' }, '다시 시도')
      retry.addEventListener('click', update)
      results.replaceChildren(retry)
      console.error(error)
    }
  }
  query.addEventListener('input', () => {
    clearTimeout(debounce)
    debounce = setTimeout(update, 140)
  })
  for (const control of [level, type, form, scope, topic]) control.addEventListener('change', update)
  queueMicrotask(update)
  return section('영어 문항 도감', paragraph(`변형 포함 ${count(bank.total)}문항 · ${count(bank.situations)}개 묶음. 이름과 날짜만 다른 문제는 같은 묶음으로 관리하고, 출격할 때 풀지 않은 묶음을 먼저 보여 줍니다. 기존 저장용 ${bank.legacy}문항은 별도입니다.`, 'meta'),
    element('div', { class: 'toolbar' }, queryField, levelField, typeField, topicField, formField, scopeField), status, results,
    details('전체 문항 분포', questionMatrix(bank)))
}

function routeView({ routes, regions, nodes, protocols, expedition }) {
  const stops = routes.map(({ depth, nodes }) => card(element('h3', {}, depth === 0 ? '출발' : `${depth}구역`),
    element('ul', { class: 'route-nodes' }, nodes.map(node => element('li', {},
      `${node.label}${node.count > 1 ? ` ×${node.count}` : ''}`,
      element('span', {}, [node.name, node.band.join('–')].filter(Boolean).join(' · ')))))))
  return [section('구역별 등장 후보', paragraph('영어 범위 표기는 출격에서 최소 A1·최대 C2를 선택했을 때의 예시입니다.', 'meta'),
    element('div', { class: 'entries route-list' }, stops)),
  section('노드와 보급', paragraph(`상점은 ${expedition.shops.join('·')}구역에 등장합니다. 상점 하나에서 최대 ${expedition.transactions}번 거래할 수 있으며, 협상 정답은 할인율을 20%p 올립니다. 작전당 휴식 수리 ${expedition.repair}회.`, 'meta'),
    table('노드 분류', ['종류', '명칭', '역할'], nodes)),
  section('지역·이벤트', element('div', { class: 'columns' }, regions.map(area => card(element('h3', {}, area.name),
    area.rest && paragraph(`휴식 체력 최대 +${area.rule === 'radiation' ? 9 : 12}`, 'meta'),
    area.rule === 'radiation' && paragraph('적 공격이 거는 부식 +1', 'meta'),
    pairs(area.events), paragraph(`추첨 가중치가 붙는 보상 · ${area.drops.join(' · ')}`, 'meta')))),
    paragraph('이벤트 조사나 함정 해제에 성공하면 보상을 고릅니다. 오답 피해는 이벤트 4, 함정 6입니다. 위상 잠금은 문항 정답 또는 위상 키로 해제합니다.', 'meta')),
  section('지역 프로토콜', table('지역 프로토콜', ['이름', '효과', '출현'], protocols.map(row => [row.name, row.description,
    row.active ? '브라우저판' : '다른 모드'])))]
}

function craftView({ recipes }) {
  return section('제작·진화', paragraph('무기와 방어구는 합금 조각 1개와 7·14·21크레딧으로 최대 +3까지 강화합니다. 제작·강화·분해·잠금 해제 중 한 번을 고르면 그 제작 구역은 완료됩니다.', 'meta'),
    table('전체 제작법', ['제작법', '결과', '크레딧', '재료', '필요 장비', '기타 조건'], recipes.map(row => [row.name, row.result,
      row.cost, row.materials.map(([name, value]) => `${name} ×${value}`).join(' · '), row.base ?? '—',
      [row.unlock, row.keeps_slot && '장착 유지'].filter(Boolean).join(' · ') || '—'])))
}

function equipment({ surge, surge_rarity: { items, tiers } }) {
  const grade = id => tiers[items[id]][0]
  const [field, input] = search('장비 검색', '이름, 등급, 효과, 연사, 실드 등')
  const list = element('div', {class:'entries'})
  function render(){
    const found = Object.entries(surge).filter(([id,row])=>normalize([grade(id),...row].join(' ')).includes(normalize(input.value)))
    list.replaceChildren(...found.map(([id,[name,text]])=>card(
      element('img',{src:'../assets/items/'+id+'.webp?art=15',alt:'',width:58,height:58}),
      element('h3',{},element('span',{class:'sg-grade','data-grade':items[id]},grade(id)),name),paragraph(text))))
    if(!found.length) list.append(paragraph('일치하는 장비가 없습니다.'))
  }
  input.addEventListener('input',render)
  render()
  return section('자동 전투 장비 · '+Object.keys(surge).length+'종',
    paragraph('한 칸당 기본 확률 · '+tiers.map(([name,p])=>name+' '+p+'%').join(' · ')),
    paragraph('첫 작전의 첫 보상은 고정입니다. 후보가 없는 등급은 제외하고 남은 비율로 뽑습니다.'),field,list)
}
const guide = () => section('연쇄 공격 · 전투 규칙',
  paragraph('힌트권 1개로 현재 문항의 힌트를 열 수 있습니다. 힌트를 보고 맞히면 연속 정답 수는 그대로이고 총 피해가 50%가 됩니다. 오답이나 힌트 사용 뒤 다른 문맥의 복습을 혼자 맞히면 유형당 처음 한 번 총 피해가 2배입니다. 첫 작전은 복습에서 제외됩니다.'),
  paragraph('새 출격은 구급약과 힌트권을 하나씩 가지고 시작합니다. 소모품은 장비와 별도로 3개까지 보관합니다. 힌트권은 상점에서 6 CR에 살 수 있습니다. 구급약은 체력 10을, 실드 배터리는 실드 10을 더합니다. 전투 자극제는 다음 정답의 공격력을 3배로 높입니다.'),
  paragraph('정답을 맞히면 기본 공격력 5로 1회 자동 공격합니다. 오답은 실드부터 깎이고 부분 정답은 절반의 피해를 받습니다. 문항 수 제한은 없으며 체력이 0이 되면 작전이 끝납니다.'),
  paragraph('장비는 개수 제한 없이 장착합니다. 공격력 11로 2회 공격하면 총 피해는 22입니다. 추가 피해는 마지막에 더합니다. 승리하면 남은 실드의 50%를 다음 전투로 가져갑니다. 홀수는 올림합니다. 크레딧은 그대로 남습니다.'),
  paragraph('일반 출격 5구역부터는 같은 전투에서 세 번째 정답부터 매 정답에 적 최대 체력의 10%만큼 추가 피해를 줍니다. 오답으로 누적 정답 수가 줄어들지 않습니다.'),
  paragraph('전투가 끝나면 장비 하나를 고르거나 10 크레딧을 받습니다. 새로고침은 4 크레딧부터 시작하고 같은 구역에서 2씩 오릅니다.'))
const pages = {
  overview: data=>[guide(),section('출격 준비',paragraph('첫 작전은 3구역, 짧은 출격은 4구역, 일반 출격은 15구역입니다. 영어 난이도와 전투 난이도를 따로 정할 수 있습니다.'),
    paragraph('문항은행 '+count(data.bank.situations)+'개 묶음 · 장비 '+Object.keys(data.surge).length+'종 · 적 '+data.enemies.length+'종'))],
  story: storyView, combat:guide, items:equipment,
  enemies:({enemies})=>section('정거장의 적',paragraph('적의 체력은 구역과 전투 난이도에 따라 달라집니다. 경로를 고를 때 확인하세요.'),
    element('div',{class:'entries'},enemies.map(e=>card(element('img',{src:'../assets/enemies/'+e.id+'.webp',alt:'',width:94,height:94}),
      element('h3',{},e.name),paragraph(e.lore || e.area))))),
  questions: questionsView,
  route:()=>section('경로 선택',pairs([
    ['교전','장비 선택과 8 크레딧. 정예 및 중간 보스는 18 크레딧. 정예의 첫 장비 후보는 희귀 이상입니다.'],
    ['상점','장비 구매 16 CR, 판매 6 CR. 방문당 장비 2개까지 구매합니다. 소모품은 별도입니다.'],
    ['교역소','장비 하나를 반납하고 같은 등급 이상 후보 3개 중 하나로 무료 교환합니다. 후보가 부족한 장비는 제외됩니다.'],
    ['휴식 · 연결 통로','체력 12 회복 또는 12 크레딧.'],
    ['미확인 신호','영어 교신, 복제, 구조 등 10가지 중 하나가 등장합니다. 같은 출격에서는 중복되지 않습니다.'],
    ['미지의 교신','1문제 정답은 희귀, 2연속은 영웅, 3연속은 전설입니다. 다음 문제에 실패하면 이번 보상을 잃습니다.'],
    ['고대 문명 유적','선택한 최고 난이도 한 문제에 정답을 맞히면 전설 이상 장비를 받습니다.'],
    ['보급 상자 · 비밀 항로','장비 하나를 선택합니다. 비밀 항로에서 숨은 보스를 만날 수 있습니다.']])),
  legacy:data=>[section('이전 규칙으로 시작한 세이브 전용',paragraph('아래 자료는 기존 작전을 이어할 때만 적용됩니다.')),
    ...[overview,combatView,itemsView,enemiesView,routeView,craftView].flatMap(render=>render(data))],
  craft:craftView
}

async function start() {
  const response = await fetch(new URL('data.json?catalog=19', import.meta.url), { cache: 'no-cache' })
  if (!response.ok) throw new Error('도감 자료를 읽을 수 없습니다.')
  const data = await response.json()
  const tabs = document.querySelectorAll('.tabs a')
  function render() {
    const [target, query] = location.hash.slice(1).split('?')
    const name = Object.hasOwn(pages, target) ? target : 'overview'
    for (const tab of tabs) {
      if (tab.hash === `#${name}`) tab.setAttribute('aria-current', 'page')
      else tab.removeAttribute('aria-current')
    }
    view.replaceChildren(...[pages[name](data, new URLSearchParams(query))].flat())
    window.scrollTo(0, 0)
  }
  window.addEventListener('hashchange', render)
  render()
}

start().catch(error => {
  view.replaceChildren(element('p', { role: 'alert' }, '도감을 불러오지 못했습니다. 새로고침해 주세요.'))
  console.error(error)
})
