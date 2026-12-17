export const POSITION_CHARS = ['初', '二', '三', '四', '五', '上'];

const ELEMENT_CLASS_MAP = {
  木: 'el-wood',
  火: 'el-fire',
  土: 'el-earth',
  金: 'el-metal',
  水: 'el-water',
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function elementClass(element) {
  return ELEMENT_CLASS_MAP[element] || '';
}

export function formatDateShort(calendar) {
  const date = calendar.date;
  const shifted = new Date(date.getTime() + 8 * 3600000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hour = String(shifted.getUTCHours()).padStart(2, '0');
  const minute = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${year}.${month}.${day} ${hour}:${minute}`;
}

export function renderYaoMark(yinYang, moving = false, extraClass = '') {
  const kind = yinYang === '阳' ? 'yang' : 'yin';
  const movingClass = moving ? ' moving' : '';
  const extra = extraClass ? ` ${extraClass}` : '';
  return `
    <span class="yao-mark${extra}${movingClass}">
      <span class="yao-bar ${kind}"></span>
      ${moving ? `<span class="moving-marker" aria-label="动爻">${kind === 'yang' ? '○' : '×'}</span>` : ''}
    </span>
  `;
}

/**
 * 渲染六爻小卦象（自上爻至初爻），支持标注动爻与上下卦分界。
 */
export function renderMiniHexagram(bits, { movingPosition = null, upperTag = '', lowerTag = '' } = {}) {
  const chars = String(bits || '').split('');
  if (chars.length !== 6) return '';

  const renderHalf = (indices, roleTag) => {
    const lines = indices.map((idx) => {
      const pos = idx + 1;
      const isYang = chars[idx] === '1';
      const isMoving = movingPosition === pos;
      return `
        <span class="hex-line ${isYang ? 'yang' : 'yin'}${isMoving ? ' is-moving' : ''}" title="${POSITION_CHARS[idx]}爻${isYang ? '阳' : '阴'}${isMoving ? '（动）' : ''}">
          ${isMoving ? '<i class="hex-dot" aria-hidden="true"></i>' : ''}
        </span>
      `;
    }).join('');
    const tag = roleTag ? `<span class="hex-role-tag${roleTag === '用' ? ' is-use' : ''}">${escapeHtml(roleTag)}</span>` : '';
    return `<div class="hex-trigram">${tag}<div class="hex-lines">${lines}</div></div>`;
  };

  return `
    <div class="mini-hexagram" aria-hidden="true">
      ${renderHalf([5, 4, 3], upperTag)}
      ${renderHalf([2, 1, 0], lowerTag)}
    </div>
  `;
}
