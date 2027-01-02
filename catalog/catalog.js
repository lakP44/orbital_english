const view = document.querySelector('#view')
const number = new Intl.NumberFormat('ko-KR')
const slots = { weapon: '무기', armor: '방어구', accessory: '장신구', relic: '유물', part: '개조 부품', consumable: '소모품', material: '재료' }
const rarities = { common: '일반', uncommon: '고급', rare: '희귀', legendary: '전설', mythic: '신화' }
const builds = { attack: '공격', defense: '방어·반격', critical: '치명타', health: '체력·회복', evasion: '회피', economy: '크레딧',
  shield: '실드·강공격', execution: '처형', corrosion: '부식' }
const stats = { attack: '공격력', defense: '방어력', hp: '최대 체력', crit: '치명타 확률', crit_bonus: '치명타 추가 피해',
  evasion: '회피율', armor_pierce: '방어 무시', heal: '소모품 추가 회복', victory_credits: '승리 크레딧', load: '부하' }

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

// The public catalog shows how many cards the bank holds; the cards themselves stay inside the game.
function questionMatrix(bank) {
  const types = Object.keys(bank.categories)
  const totalFor = type => bank.levels.reduce((total, level) => total + (bank.counts[level][type] ?? 0), 0)
  const amount = total => total ? count(total) : '—'
  return table('난이도·유형별 문항 수', ['수준', ...Object.values(bank.categories), '합계'], bank.levels.map(level => [level,
    ...types.map(type => amount(bank.counts[level][type])),
    amount(Object.values(bank.counts[level]).reduce((total, value) => total + value, 0)),
  ]), { style: 'matrix', totals: ['합계', ...types.map(type => amount(totalFor(type))), amount(bank.total)] })
}

function grammarMatrix(bank) {
  const data = Object.entries(bank.grammar_counts ?? {}).map(([topic, counts]) => {
    const values = bank.levels.map(level => counts[level] ?? 0)
    return { topic, values, total: values.reduce((sum, value) => sum + value, 0) }
  }).sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic, 'ko'))
  return table('문법 항목별 문항 수', ['항목', ...bank.levels, '합계'], data.map(({ topic, values, total }) => [
    topic,
    ...values.map(value => value ? count(value) : '—'), count(total),
  ]), { style: 'matrix' })
}

function overview(data) {
  const entries = [['아이템', data.items.length, '#items', '장비·부품·보급·재료'],
    ['적', data.enemies.length, '#enemies', `브라우저 출현 ${data.enemies.filter(enemy => enemy.area).length}종`],
    ['영어 문항', data.bank.total, null, 'A1–C2 신규 작전 은행'], ['제작법', data.recipes.length, '#craft', '제작·진화']]
  return [data.story && section('마지막 송신', card(element('h3', {}, data.story.title), paragraph(data.story.premise),
    link('작전 서사 보기', '#story'))),
    section('전투 한 턴', element('div', { class: 'group turn-guide' },
    element('ol', {}, ['행동을 고릅니다', '영어 문제를 풉니다', '내 행동 뒤 살아남은 적이 공격합니다'].map(step => element('li', {}, step))),
    paragraph('이 턴에 적을 쓰러뜨리면 예고된 공격이 오지 않습니다.'),
    link('전투 규칙과 용어 찾기', '#combat'))),
    element('div', { class: 'numbers' }, entries.map(([name, total, target, note]) => element('div', { class: 'stat' },
    element(target ? 'a' : 'span', target ? { href: target } : {}, name, element('strong', {}, count(total))), paragraph(note, 'meta')))),
    section('영어 문항 분포', questionMatrix(data.bank), paragraph('문항은 게임 안에서만 볼 수 있습니다.', 'meta')),
    data.bank.grammar_counts && section('문법 항목별 분포', grammarMatrix(data.bank),
      paragraph('표는 문항은행의 보유 수량입니다. 새 작전에서는 같은 수준의 여러 문법 항목을 고르게 뽑습니다.', 'meta'))].filter(Boolean)
}

function storyView({ story }) {
  if (!story) return section('작전 서사', paragraph('이 작전의 서사 자료가 없습니다.'))
  return [section('마지막 송신', card(element('h3', {}, story.title), paragraph(story.premise),
    paragraph(story.mission, 'meta'))),
    ...(story.language ? [section('정거장의 말', paragraph(story.language.origin),
      paragraph(story.language.combat), paragraph(story.language.records))] : []),
    section('구역 기록', element('div', { class: 'columns' }, Object.values(story.regions).map(region =>
      card(element('h3', {}, region.title), paragraph(region.intro)))),
    details('기록 보관실의 단서', paragraph(story.secret))),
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
  const art = new URL(`../assets/items/${item.id}.webp?art=24`, import.meta.url)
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

function routeView({ routes, regions, nodes, protocols, expedition }) {
  const stops = routes.map(({ depth, nodes }) => card(element('h3', {}, depth === 0 ? '출발' : `${depth}구역`),
    element('ul', { class: 'route-nodes' }, nodes.map(node => element('li', {},
      `${node.label}${node.count > 1 ? ` ×${node.count}` : ''}`,
      element('span', {}, [node.name, node.band.join('–')].filter(Boolean).join(' · ')))))))
  return [section('구역별 등장 후보', paragraph('이전 규칙으로 A1부터 C2까지 설정한 작전의 예시입니다.', 'meta'),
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

// Fused pieces keep their names until a player makes them, so this page only says how many there are.
const pictures = (src, name, description, kind, unit) => {
  const trigger = element('button', {type:'button',class:'inspect','data-kind':kind,'aria-haspopup':'dialog','aria-label':name+' 그림 크게 보기'},
    element('img',{src,alt:'',width:kind==='enemy'?112:88,height:kind==='enemy'?112:88}),
    element('span',{'aria-hidden':'true'},'↗'))
  trigger.addEventListener('click',()=>{
    const dialog = element('dialog',{class:'detail-art','aria-label':name+' 그림'})
    const close = element('button',{type:'button'},'닫기 ×')
    close.onclick=()=>dialog.close()
    dialog.append(element('div',{class:'bar'},element('b',{},name),close),
      element('figure',{},element('img',{src,alt:name})),paragraph(description))
    if(unit&&unit!=='eclipse'){
      const side='../assets/duel/'+unit+'.webp?art=20'
      const photo=dialog.querySelector('figure img')
      const toggle=element('button',{type:'button',class:'view-switch','aria-pressed':'false'},'전투 측면 보기')
      toggle.onclick=()=>{
        const active=toggle.getAttribute('aria-pressed')!=='true'
        photo.src=active?side:src
        photo.alt=name+(active?' · 전투 측면':' · 식별 사진')
        toggle.setAttribute('aria-pressed',String(active))
        toggle.textContent=active?'식별 사진 보기':'전투 측면 보기'
      }
      dialog.querySelector('figure').append(toggle)
    }
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
    dialog.onclose=()=>dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
  })
  return trigger
}

const tracks={burst:'연사',guard:'방어',repair:'정비',cargo:'회수',heat:'과열',optic:'광학',link:'동기',power:'축전'}
const trackOf=id=>/^(fx|mk2?)_/.test(id)?tracks[id.split('_')[1]]:''
function equipment({ surge: all, surge_lore = {}, surge_rarity: { items, tiers: every }, lantern }) {
  const secret = new Set(lantern.fused), tiers = every.filter(([, share]) => share)
  const surge = Object.fromEntries(Object.entries(all).filter(([id]) => !secret.has(id)))
  const grade = id => every[items[id]][0]
  const [field, input] = search('장비 검색', '이름, 등급, 효과, 연사, 실드 등')
  const list = element('div', {class:'entries'})
  const strip = element('div',{class:'builds',role:'group','aria-label':'보급 계열'})
  const caption = element('p',{class:'match-count',role:'status'})
  let selected = ''
  for(const [id,name] of Object.entries({'':'전체',...tracks})){
    const button = element('button',{type:'button','aria-pressed':id===''},
      element('img',{src:'../assets/horizon/'+(id?'track-'+id:'locker')+'.webp',alt:''}),element('span',{},name))
    button.onclick=()=>{
      selected=id
      for(const item of strip.children)item.setAttribute('aria-pressed', String(item===button))
      render()
    }
    strip.append(button)
  }
  function render(){
    const found = Object.entries(surge).filter(([id,row])=>(!selected||trackOf(id)===tracks[selected])&&normalize([grade(id),trackOf(id),...row].join(' ')).includes(normalize(input.value)))
    caption.textContent=(tracks[selected]||'전체')+' · '+found.length+'종'
    list.replaceChildren(...found.map(([id,[name,text]])=>card(
      pictures('../assets/items/'+id+'.webp?art=24',name,[grade(id),trackOf(id),text,surge_lore[id]].filter(Boolean).join(' · '),'part'),
      element('h3',{},element('span',{class:'sg-grade','data-grade':items[id]},grade(id)),name),paragraph(text),
      ...(id.startsWith('fx_optic_')?[paragraph('광학 장비 1~4종 · 서로 다른 장비 수에 따라 정답마다 발당 +2, 발당 +2, 공격 +1회, 발당 +2가 차례로 누적됩니다. 원래 효과가 발동하지 않아도 받습니다.', 'meta')]:[]),
      ...(id.startsWith('fx_link_')?[paragraph('동기 장비 1~4종 · 전투 첫 정답에 발당 +4, 공격 +1회, 발당 +4, 실드 +4가 차례로 누적됩니다. 2연속 정답부터는 2종일 때 발당 +4, 3종부터 공격 +1회, 4종부터 실드 +4가 차례로 더해집니다. 같은 장비는 한 종류로 셉니다.', 'meta')]:[]),
      ...(surge_lore[id] ? [paragraph(surge_lore[id], 'meta')] : []))))
    if(!found.length) list.append(paragraph('일치하는 장비가 없습니다.'))
  }
  input.addEventListener('input',render)
  render()
  return section('자동 전투 장비 · '+Object.keys(surge).length+'종',
    details('보상 확률과 합체 규칙',paragraph('일반 보상은 현재 장비와 연계되는 후보, 무작위 후보, 다른 계열 후보를 차례로 찾습니다. 등급을 먼저 뽑기 때문에 해당 등급에 원하는 조합이 없을 수도 있습니다.'),
    paragraph('한 칸당 기본 확률 · '+tiers.map(([name,p])=>name+' '+p+'%').join(' · ')),
    paragraph('첫 출격의 첫 보상은 고정입니다. 후보가 없는 등급은 제외하고 남은 비율로 뽑습니다.'),
    paragraph('짝이 맞는 장비 둘이나 셋이 모이면 저절로 합체합니다. 보관한 장비도 짝이 됩니다. 같은 분야의 일반·희귀 장비 둘은 조합 장비가 되고, 같은 조합 장비 둘은 이중 조합 장비가 됩니다. 합체한 장비끼리 한 번 더 합치면 최종 장비 '+lantern.last+'종이 됩니다. 합체 장비 '+secret.size+'종의 이름과 효과는 처음 만들 때 장비 화면의 합체 도감에 적힙니다.')),strip,field,caption,list)
}
const guide = ({ lantern }) => [section('전투 규칙',
  paragraph('정답을 맞히면 기체가 자동으로 공격하고, 배율이 하나씩 곱해집니다. 틀리면 내 체력이 줄고, 실드가 있으면 실드가 먼저 막습니다. 일부만 맞으면 절반만 줄어듭니다. 시간 제한은 없고, 체력이 0이 되면 출격이 끝납니다. 첫 출격에서는 쓰러지지 않습니다.'),
  paragraph('맞히면 게이지가 한 칸 찹니다. 세 칸이면 필살기를 켤 수 있고, 켜고 맞히면 공격이 2배입니다. 틀리면 사라집니다. 틀린 직후에 한 칸을 쓰면 한 번 더 고를 수 있습니다.'),
  paragraph('강한 적과 보스는 가끔 영어로 말합니다. 지쳤다는 말이면 이번 공격이 2배, 단단히 막았다는 말이면 절반, 겨눈다는 말이면 틀렸을 때 1.5배로 다칩니다.'),
  paragraph('일반 출격 8구역부터는 적 최대 체력의 65%를 넘는 피해의 일부를 장갑이 흡수합니다. 보스는 더 일찍 흡수하고, 마지막 보스는 11%부터입니다. 필살기가 더 잘 관통합니다. 빈틈과 방어 배율은 장갑 계산 뒤에 적용됩니다.'),
  paragraph('힌트 쪽지는 지금 푸는 문제의 힌트를 열고 보기를 둘만 남깁니다. 공격과 콤보는 그대로입니다. 구급약은 체력 10을, 실드 배터리는 실드 10을 더하고, 전투 자극제는 다음 정답의 공격력을 3배로 높입니다. 소모품은 3개까지 가지고 다닙니다.'),
  paragraph('첫 출격 외에는 틀린 문제와 힌트를 본 문제가 다른 문장으로 돌아옵니다. 맞히면 피해가 2배입니다.')),
  section('처음 하는 사람에게', paragraph('처음 두 번의 출격에서는 규칙이 하나씩 나옵니다. 5구역 관문을 넘기 전까지는 적이 약하고, 한 전투에서 두 번 이어 틀리면 실드를 받습니다. 앞쪽 구역에서 지면 다음 출격의 공격과 최대 체력이 오릅니다. 모두 전투 난이도 ‘기본’에서, 거친 항로를 켜지 않았을 때 받습니다.')),
  section('콤보', paragraph('정답을 이으면 올라가고 전투가 끝나도 이어집니다. 틀리면 한 단계 내려갑니다.'),
    pairs(lantern.chain.map(([need, name, factor]) => [name, need+'콤보부터 내 공격 '+factor+'배']))),
  section('기체', paragraph('출격할 때 하나를 고릅니다. 새 기체는 불빛을 모으면 열립니다.'),
    pairs(lantern.hulls.map(([id, name, text, price]) => [name, (lantern.specials?.[id] ? '필살기 · '+lantern.specials[id]+' / ' : '')+text+(price ? ' / '+price : '')]))),
  section('능력', paragraph('출발할 때와 관문을 지날 때 셋 중 하나를 고릅니다. 얻는 것과 대가가 모두 있고 출격이 끝날 때까지 이어집니다.'),
    pairs(lantern.cores.map(([, name, gain, price]) => [name, gain+' / 대가 · '+price]))),
  section('계열 보너스', paragraph('같은 계열 장비가 '+lantern.steps.join(' · ')+'개가 되면 켜집니다.'),
    pairs(lantern.families.map(([name, ...rows]) => [name, rows.map((text, index) => lantern.steps[index]+'개 '+text).join(' / ')])))]
// The identification plate and the side-on battle render are two views of the same unit.
const contacts={
  sentry:['aurora','적색 추적 렌즈'],assembler:['shipyard','유압 절단 집게'],
  hullbreaker:['shipyard','선수 충격 장갑'],warden:['threshold','회전포 2문'],
  resonator:['cylinder','공진 안테나'],skimmer:['ice','쌍날 절단익'],
  interdictor:['uplink','지향성 교란 안테나'],custodian:['stacks','다층 기록 코어'],
  sovereign:['uplink','쌍발 광선포'],terminus:['vigil','동심원 소거 장치'],
  specter:['abyss','심층 감청 안테나'],eclipse:['abyss','중력 특이점'],
  moth:['aurora','집속 렌즈와 태양 전지판'],cartographer:['cylinder','궤도 투영기']
}
function contactCard(e){
  const [scene,system]=contacts[e.id]
  const picture=pictures('../assets/enemies/'+e.id+'.webp?art=20',e.name,e.lore||e.area,'enemy',e.id)
  picture.style.setProperty('--scene','url("../assets/horizon/'+scene+'.webp")')
  const category=e.id==='eclipse'?'심층 수호자':e.id==='specter'?'심층 전투':e.label
  picture.append(element('small',{},category))
  return card(picture,element('h3',{},e.name),paragraph(system,'subsystem'),
    ...(e.say?[paragraph('“'+e.say+'” '+e.say_ko,'meta')]:[]),paragraph(e.lore||e.area),
    ...(e.trait?[paragraph('예전 규칙의 전투 특성 · '+e.trait,'meta')]:[]))
}
const pages = {
  overview: data=>[section('이렇게 이어집니다',paragraph('문제를 맞혀 싸우고, 장비를 모아 합체하고, 콤보를 이어 점수를 냅니다. 이기든 지든 가져온 불빛이 선단의 창문을 하나씩 켭니다. 창문이 켜지면 새 기체와 능력, 항로가 열립니다.')),section('출격 준비',paragraph('첫 출격은 3구역, 짧은 출격은 4구역, 일반 출격은 15구역입니다. 일반·짧은 출격에서는 영어 난이도 한 단계를 고릅니다. 보스와 복습, 이벤트도 같은 단계입니다. 전투 난이도는 따로 고릅니다.'),
    paragraph('영어 문제 '+count(data.bank.total)+'개 · 장비 '+(Object.keys(data.surge).length-data.lantern.fused.length)+'종 · 합체 '+data.lantern.fused.length+'종 · 적 '+data.enemies.length+'종'))],
  story: storyView, combat:guide, items:equipment,
  enemies:({enemies})=>section('정거장의 적',paragraph('적의 체력은 구역과 전투 난이도에 따라 달라집니다. 경로를 고를 때 확인하세요.'),
    element('div',{class:'entries'},enemies.map(contactCard))),
  route:()=>section('경로 선택',pairs([
    ['전투','장비 하나와 8 크레딧. 강한 적과 중간·숨은 보스는 16 크레딧. 장비 대신 8 크레딧을 받을 수도 있습니다. 강한 적의 첫 장비 후보는 희귀 이상입니다.'],
    ['상점','장비 가격은 등급마다 다릅니다. 일반 10 · 희귀 15 · 영웅 24 · 전설 38 · 신화 56 크레딧이고 판매는 6 크레딧입니다. 상점 방문마다 장비를 3개까지 살 수 있습니다. 소모품은 별도입니다.'],
    ['교환대','가진 장비 하나를 같은 등급 이상의 다른 장비로 바꿉니다. 후보 셋이 나오고 돈은 들지 않습니다. 후보가 부족한 장비는 제외됩니다.'],
    ['휴식 · 연결 통로','셋 중 하나만 고릅니다. 체력과 게이지 가득, 이번 출격 내내 내 공격 +70%, 크레딧(20에서 시작해 구역마다 +5)입니다.'],
    ['미확인 신호','영어 문제, 복제, 구조 등 10가지 중 하나가 등장합니다. 같은 출격에서는 중복되지 않습니다.'],
    ['오래된 녹음','1문제 정답은 희귀, 2연속은 영웅, 3연속은 전설입니다. 다음 문제에 실패하면 이번 보상을 잃습니다.'],
    ['관제사의 방','선택한 영어 단계의 한 문제에 정답을 맞히면 전설 이상 장비를 받습니다.'],
    ['장비 상자 · 잠긴 방','장비 하나를 선택합니다. 잠긴 방의 문은 영어 단어 하나로 열리고, 열리면 후보가 영웅 이상으로 바뀝니다. 잠긴 방에서 숨은 보스를 만날 수 있습니다.'],
    ['이야기 기록','노라의 조각, 일지, 기계의 사연은 이야기 기록에 모입니다. 설정에서 ‘이야기 보기’를 켜면 볼 수 있습니다. 두 번 이상의 출격에서 쓰러뜨린 기계는 마지막 전투에 나타나 피해를 3%씩 더합니다.'],
    ['심층 구역','5구역 관문을 한 번 넘고 나면, 일반 출격 4구역과 10구역 전투에서 이겼을 때 들어갈지 고릅니다. 1층 심층 전투(희귀 이상 장비) → 2층 미확인 신호 → 3층 심층 수호자(영웅 이상 장비)이고, 1층과 2층 뒤에는 돌아올 수 있습니다. 들어갈 때마다 이후 만나는 모든 적의 체력이 6배가 됩니다. 돌아와도 내려가지 않습니다.']])),
  legacy:data=>[section('이전 규칙으로 시작한 세이브 전용',paragraph('아래 자료는 예전에 시작한 출격을 이어할 때만 적용됩니다.')),
    ...[overview,combatView,itemsView,enemiesView,routeView,craftView].flatMap(render=>render(data))],
  craft:craftView
}

async function start() {
  const response = await fetch(new URL('data.json?catalog=31', import.meta.url), { cache: 'no-cache' })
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
    document.querySelector('.detail-art[open]')?.close()
    document.body.dataset.page=name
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
