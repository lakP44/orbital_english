function SavePanel({
  h, account, cloud, sync, slot, slots, summaries, busy, chooseSlot, chooseSource,
  progress, resume, launchBusy, openSettings, canCopy, copy, copyBusy, copyError,
}) {
  const syncMessages = {
    loading: '계정 세이브를 불러오는 중…',
    offline: '동기화 대기 · 이 기기에 저장 중',
    conflict: '이어 갈 기록을 선택해 주세요.',
  };
  const storageMessage = cloud
    ? syncMessages[sync.phase] ?? (sync.savedAt ? '계정에 동기화됨' : 'Google 계정에 저장')
    : '이 브라우저에 저장';
  const error = copyError || account.error;

  return h('section', { className: 'operation-panel operation-saves', 'aria-labelledby': 'operation-saves-title' },
    h('div', { className: 'operation-panel-heading' },
      h('h2', { id: 'operation-saves-title' }, '세이브'),
      h('span', { className: 'operation-storage-status', 'data-phase': cloud ? sync.phase : undefined, role: 'status' }, storageMessage),
    ),
    account.enabled && h('div', { className: 'operation-save-sources', role: 'group', 'aria-label': '저장 위치' },
      h('button', {
        type: 'button', 'aria-pressed': !cloud, disabled: busy,
        onClick: () => chooseSource(false),
      }, '이 기기'),
      account.user
        ? h('button', {
          type: 'button', 'aria-pressed': cloud, disabled: busy,
          onClick: () => chooseSource(true),
        }, 'Google 계정')
        : h('button', {
          type: 'button', disabled: busy || account.working || !account.ready,
          onClick: account.signIn,
        }, account.ready ? 'Google로 로그인' : '계정 확인 중…'),
    ),
    h('div', { className: 'save-slot-list', role: 'group', 'aria-label': '세이브 슬롯' },
      slots.map((number, index) => h('button', {
        type: 'button', className: 'save-slot', key: number, 'aria-pressed': slot === number,
        disabled: busy, onClick: () => chooseSlot(number),
      },
      h('strong', null, `${number}번`),
      h('span', null, summaries[index]),
      )),
    ),
    h('div', { className: 'operation-current' },
      progress
        ? [h('div', { className: 'operation-progress', key: 'progress' }, progress),
          h('button', { type: 'button', className: 'button primary', disabled: launchBusy, onClick: resume, key: 'resume' }, '이어하기')]
        : h('p', null, cloud && sync.phase === 'loading' ? '세이브 확인 중' : '이어 할 작전이 없습니다.'),
    ),
    cloud && sync.phase === 'offline' && h('button', {
      type: 'button', className: 'button ghost small operation-save-utility', onClick: sync.retry,
    }, '다시 동기화'),
    cloud && sync.phase === 'conflict' && h('button', {
      type: 'button', className: 'button ghost small operation-save-utility', onClick: openSettings,
    }, '이어 갈 기록 고르기'),
    !cloud && account.user && canCopy && h('button', {
      type: 'button', className: 'button ghost small operation-save-utility', disabled: busy, onClick: copy,
      'aria-label': `이 기기 ${slot}번을 계정 ${slot}번에 복사`,
    }, copyBusy ? '복사하는 중…' : `${slot}번을 계정에 복사`),
    error && h('p', { className: 'operation-save-error', role: 'alert' }, error),
  );
}

export function OperationRoom({
  react: { createElement: h }, workMode, openSettings, saveOptions, launchPanel, briefing, records, share,
}) {
  return h('section', { className: 'operation-room', 'aria-labelledby': 'operation-room-title' },
    h('header', { className: 'operation-header' },
      h('div', null,
        !workMode && h('div', { className: 'challenge-brand' }, 'ORBITAL'),
        h('h1', { id: 'operation-room-title' }, workMode ? '세션 설정' : '작전실'),
      ),
      !workMode && h('button', {
        type: 'button', className: 'button ghost operation-settings-link', onClick: openSettings,
      }, '설정'),
    ),
    h('div', { className: 'operation-columns' },
      h(SavePanel, { ...saveOptions, h, openSettings }),
      h('section', { className: 'operation-panel operation-setup', 'aria-labelledby': 'operation-launch-title' },
        h('div', { className: 'operation-panel-heading' },
          h('h2', { id: 'operation-launch-title' }, workMode ? '세션 준비' : '작전 준비'),
          h('span', { className: 'operation-storage-status' }, `${saveOptions.cloud ? 'Google 계정' : '이 기기'} ${saveOptions.slot}번에 저장`),
        ),
        launchPanel,
      ),
      (briefing || records || share) && h('div', { className: 'operation-room-details' },
        briefing && h('details', null, h('summary', null, '작전 브리핑'), briefing),
        records && h('details', null, h('summary', null, '도전 기록'), records),
        share && h('details', null, h('summary', null, '작전 공유'), share),
      ),
    ),
  );
}
