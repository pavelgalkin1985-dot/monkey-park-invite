const STORAGE_KEY = 'monkey-park-invite-state-v4';
const DEFAULT_FONT_SIZE = 23;
const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 28;
const PREVIEW_BG_SRC = './assets/invitation-back.png';

const LINE_SPECS = [
  { x: 44, y: 856, width: 764 },
  { x: 94, y: 916, width: 716 },
  { x: 94, y: 976, width: 716 },
  { x: 55, y: 1035, width: 754 },
  { x: 148, y: 1094, width: 658 },
  { x: 176, y: 1152, width: 628 }
];

const form = document.getElementById('inviteForm');
const statusEl = document.getElementById('status');
const fitHintEl = document.getElementById('fitHint');
const fontSizeValueEl = document.getElementById('fontSizeValue');
const messageField = form.elements.message;
const autoTextField = form.elements.autoText;
const fontSizeField = form.elements.fontSize;
const autoFitField = form.elements.autoFit;
const canvas = document.getElementById('inviteCanvas');
const ctx = canvas.getContext('2d');

const backgroundImage = new Image();
backgroundImage.src = PREVIEW_BG_SRC;

const demoState = {
  salutation: 'Дорогой',
  guestName: 'Вова',
  birthdayPerson: 'Алина',
  age: '7',
  date: '25 мая',
  time: '15:00',
  place: 'Monkey Park',
  address: 'Москва, ул. Поречная, д. 10, 2 этаж, ТРК «МАРИ»',
  extra: 'Будет весело, игры, торт и сюрпризы!',
  signature: 'Ждём тебя! Алина и родители',
  autoText: true,
  fontSize: String(DEFAULT_FONT_SIZE),
  autoFit: true,
  message: ''
};

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? '#d42656' : '#5f7092';
}

function getFormState() {
  return {
    salutation: form.elements.salutation.value.trim(),
    guestName: form.elements.guestName.value.trim(),
    birthdayPerson: form.elements.birthdayPerson.value.trim(),
    age: form.elements.age.value.trim(),
    date: form.elements.date.value.trim(),
    time: form.elements.time.value.trim(),
    place: form.elements.place.value.trim(),
    address: form.elements.address.value.trim(),
    extra: form.elements.extra.value.trim(),
    signature: form.elements.signature.value.trim(),
    autoText: form.elements.autoText.checked,
    fontSize: String(Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Number(form.elements.fontSize.value) || DEFAULT_FONT_SIZE))),
    autoFit: form.elements.autoFit.checked,
    message: form.elements.message.value.trim()
  };
}

function setFormState(state) {
  Object.entries(state).forEach(([key, value]) => {
    const field = form.elements[key];
    if (!field) return;
    if (field.type === 'checkbox') {
      field.checked = Boolean(value);
      return;
    }
    field.value = value ?? '';
  });
}

function generateMessage(state) {
  const salutation = state.salutation || 'Дорогой';
  const guest = state.guestName || 'друг';
  const birthdayPerson = state.birthdayPerson || 'имениннику';
  const agePart = state.age ? `, которому исполняется ${state.age}` : '';
  const place = state.place || 'Monkey Park';
  const datePart = state.date || 'в этот день';
  const timePart = state.time ? ` в ${state.time}` : '';
  const addressPart = state.address ? ` Адрес: ${state.address}.` : '';
  const extraPart = state.extra ? ` ${state.extra}` : '';
  const signaturePart = state.signature ? ` ${state.signature}` : '';

  return `${salutation} ${guest}! Приглашаем тебя на день рождения к ${birthdayPerson}${agePart}. Ждём тебя ${datePart}${timePart} в ${place}.${addressPart}${extraPart}${signaturePart}`
    .replace(/\s+/g, ' ')
    .replace(/ \./g, '.')
    .trim();
}

function getFontString(fontSize) {
  return `800 ${fontSize}px "Nunito", "Trebuchet MS", sans-serif`;
}

function splitLongWord(word, maxWidth, measure) {
  let chunk = '';
  const pieces = [];

  for (const char of word) {
    const test = chunk + char;
    if (measure(test) <= maxWidth || !chunk) {
      chunk = test;
    } else {
      pieces.push(chunk);
      chunk = char;
    }
  }

  if (chunk) pieces.push(chunk);
  return pieces;
}

function normalizeTextSegments(text) {
  return (text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((segment) => segment.trim())
    .filter(Boolean);
}

function buildLayout(text, fontSize) {
  const segments = normalizeTextSegments(text.length ? text : '');
  const measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = getFontString(fontSize);
  const measure = (value) => measureCtx.measureText(value).width;

  if (!segments.length) {
    return {
      fontSize,
      lines: Array(LINE_SPECS.length).fill(''),
      overflow: false,
      truncated: false
    };
  }

  const preparedWords = [];
  segments.forEach((segment, segmentIndex) => {
    segment.split(/\s+/).forEach((word) => {
      if (word) preparedWords.push(word);
    });
    if (segmentIndex < segments.length - 1) preparedWords.push('__FORCED_BREAK__');
  });

  const lines = [];
  let current = '';
  let lineIndex = 0;
  let overflow = false;

  const pushCurrent = () => {
    lines.push(current.trim());
    current = '';
    lineIndex += 1;
  };

  for (let i = 0; i < preparedWords.length; i += 1) {
    const token = preparedWords[i];

    if (token === '__FORCED_BREAK__') {
      if (lineIndex >= LINE_SPECS.length) {
        overflow = true;
        break;
      }
      pushCurrent();
      continue;
    }

    if (lineIndex >= LINE_SPECS.length) {
      overflow = true;
      break;
    }

    const maxWidth = LINE_SPECS[lineIndex].width;
    const test = current ? `${current} ${token}` : token;

    if (measure(test) <= maxWidth) {
      current = test;
      continue;
    }

    if (!current) {
      const parts = splitLongWord(token, maxWidth, measure);
      current = parts.shift() || '';
      if (parts.length) {
        preparedWords.splice(i + 1, 0, ...parts);
      }
      pushCurrent();
      continue;
    }

    pushCurrent();
    if (lineIndex >= LINE_SPECS.length) {
      overflow = true;
      break;
    }
    i -= 1;
  }

  if (current) {
    if (lineIndex < LINE_SPECS.length) {
      lines.push(current.trim());
    } else {
      overflow = true;
    }
  }

  const safeLines = [...lines].slice(0, LINE_SPECS.length);
  while (safeLines.length < LINE_SPECS.length) safeLines.push('');

  if (overflow) {
    const lastIndex = LINE_SPECS.length - 1;
    const ellipsis = '…';
    let lastLine = safeLines[lastIndex] || '';
    while (lastLine && measure(`${lastLine}${ellipsis}`) > LINE_SPECS[lastIndex].width) {
      lastLine = lastLine.slice(0, -1).trimEnd();
    }
    safeLines[lastIndex] = lastLine ? `${lastLine}${ellipsis}` : ellipsis;
  }

  return {
    fontSize,
    lines: safeLines,
    overflow,
    truncated: overflow
  };
}

function getLayout(text, preferredFontSize, autoFit) {
  const safeFontSize = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Number(preferredFontSize) || DEFAULT_FONT_SIZE));

  if (!autoFit) {
    return buildLayout(text, safeFontSize);
  }

  for (let size = safeFontSize; size >= MIN_FONT_SIZE; size -= 1) {
    const layout = buildLayout(text, size);
    if (!layout.overflow) return layout;
  }

  return buildLayout(text, MIN_FONT_SIZE);
}

function updateFitHint(layout, preferredFontSize, autoFit) {
  if (!messageField.value.trim()) {
    fitHintEl.textContent = 'Введите текст или оставьте автогенерацию включённой — приглашение сразу появится на макете.';
    fitHintEl.classList.remove('warning');
    return;
  }

  if (!autoFit && layout.overflow) {
    fitHintEl.textContent = 'Текст не помещается в 6 линий. Включите автоподбор или сократите текст.';
    fitHintEl.classList.add('warning');
    return;
  }

  if (autoFit && layout.fontSize < preferredFontSize) {
    fitHintEl.textContent = `Автоподбор уменьшил текст до ${layout.fontSize}px, чтобы он встал в линии.`;
    fitHintEl.classList.remove('warning');
    return;
  }

  if (layout.overflow) {
    fitHintEl.textContent = 'Текст слишком длинный даже для минимального размера. Последняя строка сокращена.';
    fitHintEl.classList.add('warning');
    return;
  }

  fitHintEl.textContent = `Текущий размер текста: ${layout.fontSize}px. Всё помещается корректно.`;
  fitHintEl.classList.remove('warning');
}

function drawInvitation(layout) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (backgroundImage.complete) {
    ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
  }

  ctx.fillStyle = '#6f4327';
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.42)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;
  ctx.font = getFontString(layout.fontSize);

  layout.lines.forEach((line, index) => {
    if (!line) return;
    const spec = LINE_SPECS[index];
    ctx.fillText(line, spec.x, spec.y, spec.width);
  });

  ctx.shadowColor = 'transparent';
}

function renderPreview() {
  const preferredFontSize = Number(fontSizeField.value) || DEFAULT_FONT_SIZE;
  const autoFit = autoFitField.checked;
  const layout = getLayout(messageField.value, preferredFontSize, autoFit);

  fontSizeValueEl.textContent = String(preferredFontSize);
  drawInvitation(layout);
  updateFitHint(layout, preferredFontSize, autoFit);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(getFormState()));
}

function updateMessageIfNeeded() {
  if (!autoTextField.checked) return;
  messageField.value = generateMessage(getFormState());
}

function syncAndRender() {
  updateMessageIfNeeded();
  renderPreview();
  saveState();
}

function fillDemo() {
  const nextState = { ...demoState, message: generateMessage(demoState) };
  setFormState(nextState);
  renderPreview();
  saveState();
  showStatus('Пример заполнен.');
}

function clearForm() {
  setFormState({
    salutation: 'Дорогой',
    guestName: '',
    birthdayPerson: '',
    age: '',
    date: '',
    time: '',
    place: 'Monkey Park',
    address: 'Москва, ул. Поречная, д. 10, 2 этаж, ТРК «МАРИ»',
    extra: '',
    signature: '',
    autoText: true,
    fontSize: String(DEFAULT_FONT_SIZE),
    autoFit: true,
    message: ''
  });
  syncAndRender();
  showStatus('Форма очищена.');
}

function hydrateFromSources() {
  const params = new URLSearchParams(window.location.search);
  const paramState = {};
  let hasParams = false;

  Array.from(form.elements).forEach((field) => {
    if (!field.name) return;
    if (!params.has(field.name)) return;
    hasParams = true;
    paramState[field.name] = field.type === 'checkbox'
      ? params.get(field.name) === '1'
      : params.get(field.name);
  });

  if (hasParams) {
    setFormState(paramState);
    if (!messageField.value) messageField.value = generateMessage(getFormState());
    renderPreview();
    saveState();
    showStatus('Данные загружены из ссылки.');
    return;
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const state = JSON.parse(stored);
      setFormState(state);
      if (!messageField.value) messageField.value = generateMessage(getFormState());
      renderPreview();
      showStatus('Черновик восстановлен из браузера.');
      return;
    } catch (error) {
      console.warn('Не удалось восстановить состояние', error);
    }
  }

  fillDemo();
}

function buildShareUrl() {
  const state = getFormState();
  const params = new URLSearchParams();
  Object.entries(state).forEach(([key, value]) => {
    if (typeof value === 'boolean') {
      params.set(key, value ? '1' : '0');
      return;
    }
    if (value) params.set(key, value);
  });
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(buildShareUrl());
    showStatus('Ссылка скопирована в буфер обмена.');
  } catch (error) {
    showStatus('Не удалось скопировать ссылку. Проверьте разрешения браузера.', true);
  }
}

function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function downloadPNG() {
  try {
    downloadDataUrl(canvas.toDataURL('image/png'), 'monkey-park-invitation.png');
    showStatus('PNG сохранён.');
  } catch (error) {
    console.error(error);
    showStatus('Не удалось сохранить PNG.', true);
  }
}

async function downloadPDF() {
  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [canvas.height, canvas.width]
    });

    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width, canvas.height);
    pdf.save('monkey-park-invitation.pdf');
    showStatus('PDF сохранён.');
  } catch (error) {
    console.error(error);
    showStatus('Не удалось собрать PDF.', true);
  }
}

function printInvitation() {
  const dataUrl = canvas.toDataURL('image/png');
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    showStatus('Браузер заблокировал окно печати.', true);
    return;
  }

  printWindow.document.write(`
    <html lang="ru">
      <head>
        <title>Печать приглашения</title>
        <style>
          html, body { margin: 0; padding: 0; background: white; }
          img { display: block; width: 100%; max-width: 898px; margin: 0 auto; }
          @page { size: auto; margin: 0; }
        </style>
      </head>
      <body>
        <img src="${dataUrl}" alt="Приглашение" />
        <script>
          window.onload = () => { window.print(); window.onafterprint = () => window.close(); };
        <\/script>
      </body>
    </html>
  `);
  printWindow.document.close();
  showStatus('Открылось окно печати.');
}

form.addEventListener('input', (event) => {
  const isManualMessageChange = event.target === messageField;

  if (event.target === fontSizeField) {
    fontSizeValueEl.textContent = String(fontSizeField.value);
  }

  if (isManualMessageChange) {
    renderPreview();
    saveState();
    return;
  }

  syncAndRender();
});

form.addEventListener('change', () => {
  syncAndRender();
});

form.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;

  switch (action) {
    case 'generate':
      messageField.value = generateMessage(getFormState());
      renderPreview();
      saveState();
      showStatus('Текст сгенерирован.');
      break;
    case 'demo':
      fillDemo();
      break;
    case 'clear':
      clearForm();
      break;
    case 'copy-link':
      copyLink();
      break;
    case 'download-png':
      downloadPNG();
      break;
    case 'download-pdf':
      downloadPDF();
      break;
    case 'print':
      printInvitation();
      break;
    default:
      break;
  }
});

backgroundImage.onload = () => {
  hydrateFromSources();
  renderPreview();
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => renderPreview());
  }
};

if (backgroundImage.complete) {
  hydrateFromSources();
  renderPreview();
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => renderPreview());
  }
}
