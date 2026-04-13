const STORAGE_KEY = 'monkey-park-invite-state-v3';
const DEFAULT_FONT_SIZE = 27;
const MIN_FONT_SIZE = 16;
const MAX_FONT_SIZE = 30;
const lineWidths = [745, 745, 745, 730, 618, 532];
const lineElements = Array.from(document.querySelectorAll('.line'));
const form = document.getElementById('inviteForm');
const statusEl = document.getElementById('status');
const fitHintEl = document.getElementById('fitHint');
const fontSizeValueEl = document.getElementById('fontSizeValue');
const messageField = form.elements.message;
const autoTextField = form.elements.autoText;
const fontSizeField = form.elements.fontSize;
const autoFitField = form.elements.autoFit;
const backCard = document.getElementById('backCard');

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
  const timePart = state.time ? `в ${state.time}` : '';
  const addressPart = state.address ? ` Адрес: ${state.address}.` : '';
  const extraPart = state.extra ? ` ${state.extra}` : '';
  const signaturePart = state.signature ? ` ${state.signature}` : '';

  return `${salutation} ${guest}! Приглашаем тебя на день рождения к ${birthdayPerson}${agePart}. Ждём тебя ${datePart} ${timePart} в ${place}.${addressPart}${extraPart}${signaturePart}`
    .replace(/\s+/g, ' ')
    .replace(/ \./g, '.')
    .trim();
}

function getMeasureContext(fontSize) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = `700 ${fontSize}px "Segoe Print", "Comic Sans MS", "Trebuchet MS", sans-serif`;
  return ctx;
}

function truncateToWidth(text, maxWidth, ctx) {
  const value = (text || '').trim();
  if (!value) return '';
  if (ctx.measureText(value).width <= maxWidth) return value;

  const ellipsis = '…';
  let result = value;
  while (result.length > 1 && ctx.measureText(result + ellipsis).width > maxWidth) {
    result = result.slice(0, -1).trimEnd();
  }
  return `${result}${ellipsis}`;
}

function buildLinesForFont(text, fontSize) {
  const cleanText = (text || '').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  const ctx = getMeasureContext(fontSize);

  if (!cleanText) {
    return {
      lines: Array(6).fill(''),
      fontSize,
      overflow: false,
      truncated: false
    };
  }

  const words = cleanText.split(' ');
  const lines = [];
  let currentLine = '';
  let index = 0;
  let overflow = false;
  let truncated = false;

  while (index < words.length) {
    const word = words[index];
    const lineIndex = Math.min(lines.length, lineWidths.length - 1);
    const maxWidth = lineWidths[lineIndex];
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
      index += 1;
      continue;
    }

    if (!currentLine) {
      lines.push(truncateToWidth(word, maxWidth, ctx));
      truncated = true;
      index += 1;
    } else if (lines.length === 5) {
      const remainder = [currentLine, ...words.slice(index)].join(' ');
      lines.push(truncateToWidth(remainder, lineWidths[5], ctx));
      overflow = true;
      truncated = true;
      currentLine = '';
      break;
    } else {
      lines.push(currentLine.trim());
      currentLine = '';
    }

    if (lines.length >= 6) {
      overflow = index < words.length;
      truncated = truncated || overflow;
      break;
    }
  }

  if (currentLine && lines.length < 6) {
    lines.push(currentLine.trim());
  }

  return {
    lines: [...lines, ...Array(Math.max(0, 6 - lines.length)).fill('')].slice(0, 6),
    fontSize,
    overflow,
    truncated
  };
}

function splitTextToLines(text, preferredFontSize = DEFAULT_FONT_SIZE, autoFit = true) {
  const safeFontSize = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Number(preferredFontSize) || DEFAULT_FONT_SIZE));

  if (!autoFit) {
    return buildLinesForFont(text, safeFontSize);
  }

  for (let fontSize = safeFontSize; fontSize >= MIN_FONT_SIZE; fontSize -= 1) {
    const layout = buildLinesForFont(text, fontSize);
    if (!layout.overflow) {
      return layout;
    }
  }

  return buildLinesForFont(text, MIN_FONT_SIZE);
}

function updateFitHint(layout, preferredFontSize, autoFit) {
  if (!messageField.value.trim()) {
    fitHintEl.textContent = 'Введите текст или оставьте автогенерацию включённой — приглашение сразу появится на макете.';
    fitHintEl.classList.remove('warning');
    return;
  }

  if (!autoFit && layout.overflow) {
    fitHintEl.textContent = 'Текст длиннее доступной области. Уменьшите размер шрифта или сократите текст, иначе последняя строка будет обрезана.';
    fitHintEl.classList.add('warning');
    return;
  }

  if (autoFit && layout.fontSize < preferredFontSize) {
    fitHintEl.textContent = `Автоподбор уменьшил текст до ${layout.fontSize}px, чтобы он полностью поместился в шаблон.`;
    fitHintEl.classList.remove('warning');
    return;
  }

  fitHintEl.textContent = `Текущий размер текста: ${layout.fontSize}px. Приглашение помещается в доступную область.`;
  fitHintEl.classList.remove('warning');
}

function renderPreview() {
  const preferredFontSize = Number(fontSizeField.value) || DEFAULT_FONT_SIZE;
  const autoFit = autoFitField.checked;
  const layout = splitTextToLines(messageField.value, preferredFontSize, autoFit);

  fontSizeValueEl.textContent = String(preferredFontSize);

  lineElements.forEach((element, index) => {
    element.textContent = layout.lines[index] || '';
    element.style.fontSize = `${layout.fontSize}px`;
  });

  updateFitHint(layout, preferredFontSize, autoFit);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(getFormState()));
}

function updateMessageIfNeeded() {
  if (!autoTextField.checked) return;
  const state = getFormState();
  messageField.value = generateMessage(state);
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
    if (!messageField.value) {
      messageField.value = generateMessage(getFormState());
    }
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
      if (!messageField.value) {
        messageField.value = generateMessage(getFormState());
      }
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
    if (value) {
      params.set(key, value);
    }
  });
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
}

async function copyLink() {
  try {
    const url = buildShareUrl();
    await navigator.clipboard.writeText(url);
    showStatus('Ссылка скопирована в буфер обмена.');
  } catch (error) {
    showStatus('Не удалось скопировать ссылку. Проверьте разрешения браузера.', true);
  }
}

async function captureElement(element, scale = 2.6) {
  return html2canvas(element, {
    backgroundColor: null,
    useCORS: true,
    scale
  });
}

function downloadCanvas(canvas, filename) {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}

async function downloadPNG() {
  try {
    showStatus('Готовлю PNG...');
    const canvas = await captureElement(backCard, 2.8);
    downloadCanvas(canvas, 'monkey-park-invitation.png');
    showStatus('PNG сохранён: одна заполненная страница.');
  } catch (error) {
    console.error(error);
    showStatus('Не удалось собрать PNG.', true);
  }
}

async function downloadPDF() {
  try {
    showStatus('Готовлю PDF...');
    const canvas = await captureElement(backCard, 2.6);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [canvas.height, canvas.width]
    });

    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width, canvas.height);
    pdf.save('monkey-park-invitation.pdf');
    showStatus('PDF сохранён: одна заполненная страница.');
  } catch (error) {
    console.error(error);
    showStatus('Не удалось собрать PDF.', true);
  }
}

function printInvitation() {
  window.print();
  showStatus('Открылось системное окно печати.');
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

form.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const action = button.dataset.action;

  switch (action) {
    case 'generate':
      messageField.value = generateMessage(getFormState());
      renderPreview();
      saveState();
      showStatus('Текст приглашения обновлён.');
      break;
    case 'demo':
      fillDemo();
      break;
    case 'clear':
      clearForm();
      break;
    case 'copy-link':
      await copyLink();
      break;
    case 'download-png':
      await downloadPNG();
      break;
    case 'download-pdf':
      await downloadPDF();
      break;
    case 'print':
      printInvitation();
      break;
    default:
      break;
  }
});

hydrateFromSources();
renderPreview();
