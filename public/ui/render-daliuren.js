import { elementClass, escapeHtml } from './dom.js';

// 每步停留时长（毫秒），按「定月将 → 立天地盘 → 起四课 → 定三传 → 布天将 → 配神煞」顺序。
const DLR_STEP_DELAYS = [1400, 2100, 2000, 2200, 1600, 1600];

const BRANCH_SLUG = {
  子: 'zi',
  丑: 'chou',
  寅: 'yin',
  卯: 'mao',
  辰: 'chen',
  巳: 'si',
  午: 'wu',
  未: 'wei',
  申: 'shen',
  酉: 'you',
  戌: 'xu',
  亥: 'hai',
};

export function createDaLiuRenController(container, { reducedMotion = false } = {}) {
  const state = {
    timer: null,
    index: 0,
    total: 0,
    playing: false,
    daLiuRen: null,
  };

  function clearTimer() {
    if (state.timer) {
      clearTimeout(state.timer);
      state.timer = null;
    }
  }

  function stop() {
    clearTimer();
    state.playing = false;
  }

  function applyStep(index) {
    const card = container.querySelector('.daliuren-card');
    if (!card || !state.total) return;
    const clamped = Math.max(0, Math.min(index, state.total - 1));
    state.index = clamped;

    for (const node of card.querySelectorAll('[data-dlr-stage]')) {
      const stage = Number(node.dataset.dlrStage);
      const shouldHide = stage > clamped + 1;
      const wasHidden = node.classList.contains('is-hidden');
      node.classList.toggle('is-hidden', shouldHide);
      if (shouldHide) node.classList.remove('is-reveal');
      else if (wasHidden) node.classList.add('is-reveal');
    }

    for (const item of card.querySelectorAll('[data-dlr-step-item]')) {
      const stepIndex = Number(item.dataset.dlrStepItem);
      const shouldHide = stepIndex > clamped;
      const wasHidden = item.classList.contains('is-hidden');
      item.classList.toggle('is-hidden', shouldHide);
      item.classList.toggle('is-active', stepIndex === clamped);
      if (shouldHide) item.classList.remove('is-reveal');
      else if (wasHidden) item.classList.add('is-reveal');
    }

    for (const chip of card.querySelectorAll('[data-dlr-go]')) {
      const chipIndex = Number(chip.dataset.dlrGo);
      chip.classList.toggle('is-done', chipIndex < clamped);
      chip.classList.toggle('is-active', chipIndex === clamped);
      chip.setAttribute('aria-current', chipIndex === clamped ? 'step' : 'false');
    }

    const label = card.querySelector('[data-dlr-current-label]');
    if (label) label.textContent = `${clamped + 1} / ${state.total}`;
    const title = card.querySelector('[data-dlr-current-title]');
    if (title && state.daLiuRen) title.textContent = state.daLiuRen.steps[clamped]?.title || '';
    const isFinished = clamped >= state.total - 1 && !state.playing;
    const toggle = card.querySelector('[data-dlr-action="toggle"]');
    if (toggle) {
      toggle.hidden = isFinished;
      toggle.textContent = state.playing ? '暂停' : '播放';
    }
    const replayBtn = card.querySelector('[data-dlr-action="replay"]');
    if (replayBtn) {
      replayBtn.classList.toggle('primary', isFinished);
    }
    const prevBtn = card.querySelector('[data-dlr-action="prev"]');
    if (prevBtn) prevBtn.disabled = clamped <= 0;
    const nextBtn = card.querySelector('[data-dlr-action="next"]');
    if (nextBtn) nextBtn.disabled = clamped >= state.total - 1;
    const finishBtn = card.querySelector('[data-dlr-action="finish"]');
    if (finishBtn) finishBtn.hidden = clamped >= state.total - 1;
  }

  function scheduleAdvance() {
    clearTimer();
    if (!state.playing) return;
    if (state.index >= state.total - 1) {
      state.playing = false;
      applyStep(state.index);
      return;
    }
    const delay = DLR_STEP_DELAYS[state.index] ?? 1800;
    state.timer = setTimeout(() => {
      state.timer = null;
      if (!state.playing) return;
      applyStep(state.index + 1);
      scheduleAdvance();
    }, delay);
  }

  function start(daLiuRen) {
    clearTimer();
    state.total = daLiuRen.steps.length;
    state.daLiuRen = daLiuRen;
    state.index = 0;
    if (reducedMotion) {
      state.playing = false;
      applyStep(state.total - 1);
      return;
    }
    state.playing = true;
    applyStep(0);
    scheduleAdvance();
  }

  function finish() {
    if (!state.total) return;
    stop();
    applyStep(state.total - 1);
  }

  function togglePlay() {
    if (state.playing) {
      stop();
      applyStep(state.index);
      return;
    }
    if (state.index >= state.total - 1) {
      state.index = 0;
      applyStep(0);
    }
    state.playing = true;
    applyStep(state.index);
    scheduleAdvance();
  }

  function replay() {
    clearTimer();
    state.playing = true;
    state.index = 0;
    applyStep(0);
    scheduleAdvance();
  }

  function handleAction(action) {
    if (action === 'toggle') return togglePlay();
    if (action === 'replay') return replay();
    if (action === 'finish') return finish();
    if (!state.total) return;
    if (action === 'prev') {
      stop();
      applyStep(Math.max(0, state.index - 1));
    } else if (action === 'next') {
      stop();
      applyStep(Math.min(state.total - 1, state.index + 1));
    }
  }

  function handleClick(event) {
    const actionButton = event.target.closest('[data-dlr-action]');
    if (actionButton) {
      handleAction(actionButton.dataset.dlrAction);
      return;
    }
    const stepButton = event.target.closest('[data-dlr-go]');
    if (stepButton) {
      stop();
      applyStep(Number(stepButton.dataset.dlrGo));
    }
  }

  function render(daLiuRen) {
    stop();
    if (!daLiuRen || !daLiuRen.transmissions?.initial) {
      state.total = 0;
      state.daLiuRen = null;
      container.innerHTML = `
        <div class="daliuren-card">
          <div class="chart-heading">
            <div>
              <p class="mini-title">大六壬 · 月将加时</p>
              <p>${daLiuRen?.error ? escapeHtml(daLiuRen.error) : '本次未能生成大六壬课式。'}</p>
            </div>
          </div>
        </div>
      `;
      return;
    }

    const total = daLiuRen.steps.length;
    const stepChips = daLiuRen.steps.map((step, index) => `
      <button type="button" class="dlr-step-dot" data-dlr-go="${index}">
        <span>${index + 1}</span>${escapeHtml(step.short || step.title)}
      </button>
    `).join('');

    const transmissionMarksByHeaven = new Map();
    const shortLabels = ['初', '中', '末'];
    daLiuRen.transmissions.list.forEach((item, idx) => {
      const list = transmissionMarksByHeaven.get(item.branch) || [];
      list.push(shortLabels[idx]);
      transmissionMarksByHeaven.set(item.branch, list);
    });

    const plate = daLiuRen.plate.map((cell) => {
      const slug = BRANCH_SLUG[cell.earth] || 'zi';
      const isHour = cell.earth === daLiuRen.hourBranch;
      const transMarks = transmissionMarksByHeaven.get(cell.heaven) || [];
      const cornerBadges = [];
      if (cell.isDayStemLodge) cornerBadges.push('<span class="dlr-cell-tag is-lodge" data-dlr-stage="3">寄</span>');
      if (cell.isDayBranch) cornerBadges.push('<span class="dlr-cell-tag is-branch" data-dlr-stage="3">支</span>');
      if (isHour) cornerBadges.push('<span class="dlr-cell-tag is-hour" data-dlr-stage="2">占</span>');
      if (transMarks.length) {
        cornerBadges.push(`<span class="dlr-cell-tag is-trans" data-dlr-stage="4">${escapeHtml(transMarks.join(''))}</span>`);
      }

      return `
        <div class="dlr-palace dlr-pos-${slug}${cell.isDayBranch ? ' is-day-branch' : ''}${cell.isDayStemLodge ? ' is-lodge' : ''}${isHour ? ' is-hour-palace' : ''}">
          <div class="dlr-palace-top">
            <span class="dlr-earth">地${escapeHtml(cell.earth)}</span>
            <div class="dlr-palace-badges">${cornerBadges.join('')}</div>
          </div>
          <strong class="dlr-heaven">${escapeHtml(cell.heaven)}<sup class="el-text ${elementClass(cell.heavenElement)}">${escapeHtml(cell.heavenElement)}</sup></strong>
          <small class="dlr-general" data-dlr-stage="5">${escapeHtml(cell.general)}</small>
        </div>
      `;
    }).join('');

    const hourLabel = daLiuRen.isLivingHour
      ? `活时${daLiuRen.hourBranch}时`
      : `${daLiuRen.hourBranch}时`;
    const centerCourt = `
      <div class="dlr-center">
        <span class="dlr-center-eyebrow">天地盘中宫 · ${escapeHtml(daLiuRen.transmissions.method)}</span>
        <strong class="dlr-center-formula" data-dlr-stage="1">${escapeHtml(daLiuRen.monthGeneral.branch)}将${escapeHtml(daLiuRen.monthGeneral.name)} <em data-dlr-stage="2">加 ${escapeHtml(hourLabel)}</em></strong>
        <div class="dlr-center-pillars" data-dlr-stage="1">
          <span>${escapeHtml(daLiuRen.calendar.yearGanZhi)}</span>
          <span>${escapeHtml(daLiuRen.calendar.monthGanZhi)}</span>
          <span class="is-day">${escapeHtml(daLiuRen.calendar.dayGanZhi)}</span>
          <span>${escapeHtml(daLiuRen.calendar.hourGanZhi)}</span>
        </div>
        <div class="dlr-center-facts">
          <span data-dlr-stage="3">日干${escapeHtml(daLiuRen.dayStem)}寄${escapeHtml(daLiuRen.lodge)} · 日支${escapeHtml(daLiuRen.dayBranch)}</span>
          <span data-dlr-stage="5">${escapeHtml(daLiuRen.generals.dayNight)}贵${escapeHtml(daLiuRen.generals.nobleBranch)} · ${escapeHtml(daLiuRen.generals.directionLabel)}</span>
          <span data-dlr-stage="6">旬空 ${escapeHtml(daLiuRen.xunKong.join(''))} · 驿马 ${escapeHtml(daLiuRen.yima)}</span>
        </div>
      </div>
    `;

    const courses = daLiuRen.courses.map((course) => {
      const general = daLiuRen.generals.byBranch[course.upper];
      return `
        <div class="dlr-course">
          <span class="dlr-course-name">${escapeHtml(course.name)} · ${escapeHtml(course.kind)}</span>
          <span class="dlr-course-general" data-dlr-stage="5">${escapeHtml(general)}</span>
          <strong class="dlr-course-upper">${escapeHtml(course.upper)}</strong>
          <span class="dlr-course-upper-meta"><em class="el-text ${elementClass(course.upperElement)}">${escapeHtml(course.upperElement)}</em> · ${escapeHtml(course.upperRelative)}</span>
          <span class="dlr-course-divider" aria-hidden="true"></span>
          <span class="dlr-course-lower">${escapeHtml(course.lowerDisplay)}</span>
          <em class="dlr-relation dlr-relation-${course.relation.tone}">${escapeHtml(course.relation.label)}</em>
        </div>
      `;
    }).join('');

    const transmissions = daLiuRen.transmissions.list.map((item, index) => `
      <div class="dlr-transmission">
        <span>${escapeHtml(item.label)}</span>
        <strong>${escapeHtml(item.branch)}</strong>
        <small><em class="el-text ${elementClass(item.element)}">${escapeHtml(item.element)}</em> · ${escapeHtml(item.relative)}</small>
        <small class="dlr-trans-general" data-dlr-stage="5">${escapeHtml(item.general)}</small>
        <div class="dlr-tags">
          ${item.void ? '<span class="tag void" data-dlr-stage="6">旬空</span>' : ''}
          ${item.yima ? '<span class="tag clash" data-dlr-stage="6">驿马</span>' : ''}
        </div>
      </div>
      ${index < daLiuRen.transmissions.list.length - 1 ? '<div class="dlr-arrow" aria-hidden="true"><span>→</span></div>' : ''}
    `).join('');

    const steps = daLiuRen.steps.map((step, index) => `
      <li data-dlr-step-item="${index}">
        <strong>${escapeHtml(step.title)}</strong>
        <p>${escapeHtml(step.detail)}</p>
      </li>
    `).join('');

    container.innerHTML = `
      <div class="daliuren-card">
        <div class="chart-heading">
          <div>
            <p class="mini-title">${escapeHtml(daLiuRen.methodLabel || '大六壬 · 月将加时')}</p>
            <p>南巳午未申、北寅丑子亥立传统式盘；可逐步演示、暂停回看或一键展开全课。</p>
          </div>
          <div class="method-badge">${daLiuRen.isLivingHour ? '三式 · 活时' : '三式 · 壬'}</div>
        </div>

        <div class="dlr-playbar">
          <div class="dlr-progress-row">
            <span class="dlr-progress-label">推演演示 <strong data-dlr-current-label>1 / ${total}</strong> · <span data-dlr-current-title>${escapeHtml(daLiuRen.steps[0].title)}</span></span>
            <div class="dlr-controls">
              <button type="button" class="dlr-control" data-dlr-action="prev">‹ 上一步</button>
              <button type="button" class="dlr-control primary" data-dlr-action="toggle">暂停</button>
              <button type="button" class="dlr-control" data-dlr-action="next">下一步 ›</button>
              <button type="button" class="dlr-control" data-dlr-action="finish">全部展开</button>
              <button type="button" class="dlr-control" data-dlr-action="replay">重播</button>
            </div>
          </div>
          <div class="dlr-step-track" role="group" aria-label="推演步骤">${stepChips}</div>
        </div>

        <div class="dlr-meta">
          <span data-dlr-stage="1">四柱 <strong>${escapeHtml(daLiuRen.calendar.yearGanZhi)} ${escapeHtml(daLiuRen.calendar.monthGanZhi)} ${escapeHtml(daLiuRen.calendar.dayGanZhi)} ${escapeHtml(daLiuRen.calendar.hourGanZhi)}</strong></span>
          <span data-dlr-stage="1">月将 <strong>${escapeHtml(daLiuRen.monthGeneral.branch)}将${escapeHtml(daLiuRen.monthGeneral.name)}（${escapeHtml(daLiuRen.monthGeneral.term)}后）</strong></span>
          <span data-dlr-stage="2">${daLiuRen.isLivingHour ? '活时占时' : '占时'} <strong>${escapeHtml(daLiuRen.hourBranch)}时${daLiuRen.isLivingHour ? `（正时${escapeHtml(daLiuRen.calendar.hourBranch)}时）` : ''}</strong></span>
          <span data-dlr-stage="3">日干 <strong>${escapeHtml(daLiuRen.dayStem)}寄${escapeHtml(daLiuRen.lodge)}</strong></span>
          <span data-dlr-stage="5">贵人 <strong>${escapeHtml(daLiuRen.generals.dayNight)}贵${escapeHtml(daLiuRen.generals.nobleBranch)} · ${escapeHtml(daLiuRen.generals.directionLabel)}</strong></span>
          <span data-dlr-stage="6">旬空 <strong>${escapeHtml(daLiuRen.xunKong.join(''))}</strong></span>
          <span data-dlr-stage="6">驿马 <strong>${escapeHtml(daLiuRen.yima)}</strong></span>
        </div>

        <div class="dlr-plate-wrap" data-dlr-stage="2">
          <div class="dlr-plate" aria-label="天地盘十二宫式盘">
            ${plate}
            ${centerCourt}
          </div>
          <div class="dlr-plate-legend" aria-label="式盘标记说明">
            <span><strong>寄</strong> 日干寄宫</span>
            <span><strong>支</strong> 日支本位</span>
            <span><strong>占</strong> 占时地盘</span>
            <span data-dlr-stage="4"><strong>初/中/末</strong> 三传天盘落宫</span>
          </div>
        </div>

        <div class="dlr-grid">
          <section class="dlr-section" data-dlr-stage="3">
            <h3>四课</h3>
            <div class="dlr-courses">${courses}</div>
          </section>
          <section class="dlr-section" data-dlr-stage="4">
            <h3>三传</h3>
            <div class="dlr-transmissions">${transmissions}</div>
            <p class="dlr-method"><strong>${escapeHtml(daLiuRen.transmissions.rule)} · ${escapeHtml(daLiuRen.transmissions.method)}</strong>　${escapeHtml(daLiuRen.transmissions.note)}</p>
          </section>
        </div>

        <div class="dlr-trace">
          <h3>推演过程</h3>
          <ol class="dlr-steps">${steps}</ol>
        </div>
      </div>
    `;

    start(daLiuRen);
  }

  function clear() {
    stop();
    state.total = 0;
    state.daLiuRen = null;
    state.index = 0;
    container.innerHTML = '';
  }

  container.addEventListener('click', handleClick);

  return { render, finish, stop, clear };
}
