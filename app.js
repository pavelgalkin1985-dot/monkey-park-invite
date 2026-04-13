const STORAGE_KEY = 'monkey-park-invite-state-v1';
const lineWidths = [745, 745, 745, 730, 618, 532];
const lineElements = Array.from(document.querySelectorAll('.line'));
const form = document.getElementById('inviteForm');
const statusEl = document.getElementById('status');
const messageField = form.elements.message;
const autoTextField = form.elements.autoText;
const frontCard = document.getElementById('frontCard');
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

function splitTextToLines(text) {
  const cleanText = (text || '').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleanText) {
    return { lines: Array(6).fill(''), fontSize: 27 };
  }

  for (let fontSize = 27; fontSize >= 20; fontSize -= 1) {
    const ctx = getMeasureContext(fontSize);
    const words = cleanText.split(' ');
    const lines = [];
    let currentLine = '';

    const pushLine = () => {
      if (currentLine) {
        lines.push(currentLine.trim());
        currentLine = '';
      }
    };

    for (const word of words) {
      const lineIndex = Math.min(lines.length, lineWidths.length - 1);
      const test = currentLine ? `${currentLine} ${word}` : word;
      const maxWidth = lineWidths[lineIndex];

      if (ctx.measureText(test).width <= maxWidth) {
        currentLine = test;
        continue;
      }

      if (!currentLine) {
        currentLine = word;
        pushLine();
        continue;
      }

      pushLine();
      currentLine = word;
      if (lines.length > 5) break;
    }

    pushLine();

    if (lines.length <= 6) {
      return {
        lines: [...lines, ...Array(6 - lines.length).fill('')].slice(0, 6),
        fontSize
      };
    }
  }

  const compactText = cleanText.slice(0, 205).trim() + '…';
  return splitTextToLines(compactText);
}

function renderPreview() {
  const { lines, fontSize } = splitTextToLines(messageField.value);
  lineElements.forEach((element, index) => {
    element.textContent = lines[index] || '';
    element.style.fontSize = `${fontSize}px`;
  });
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

async function captureElement(element, scale = 2) {
  return html2canvas(element, {
    backgroundColor: null,
    useCORS: true,
    scale
  });
}

async function downloadPNG() {
  try {
    showStatus('Готовлю PNG...');
    const canvas = await captureElement(backCard, 2.4);
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'monkey-park-invitation-back.png';
    link.click();
    showStatus('PNG сохранён.');
  } catch (error) {
    console.error(error);
    showStatus('Не удалось собрать PNG.', true);
  }
}

async function downloadPDF() {
  try {
    showStatus('Готовлю PDF...');
    const [frontCanvas, backCanvas] = await Promise.all([
      captureElement(frontCard, 2.2),
      captureElement(backCard, 2.2)
    ]);

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [frontCanvas.height, frontCanvas.width]
    });

    pdf.addImage(frontCanvas.toDataURL('image/png'), 'PNG', 0, 0, frontCanvas.width, frontCanvas.height);
    pdf.addPage([backCanvas.height, backCanvas.width], 'portrait');
    pdf.addImage(backCanvas.toDataURL('image/png'), 'PNG', 0, 0, backCanvas.width, backCanvas.height);
    pdf.save('monkey-park-invitation.pdf');
    showStatus('PDF сохранён.');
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
  if (isManualMessageChange) {
    renderPreview();
    saveState();
    return;
  }

  syncAndRender();
});

form.addEventListener('click', async (event) => {
  const action = event.target?.dataset?.action;
  if (!action) return;

  if (action === 'generate') {
    const state = getFormState();
    messageField.value = generateMessage(state);
    renderPreview();
    saveState();
    showStatus('Текст приглашения обновлён.');
  }

  if (action === 'demo') fillDemo();
  if (action === 'clear') clearForm();
  if (action === 'copy-link') await copyLink();
  if (action === 'download-png') await downloadPNG();
  if (action === 'download-pdf') await downloadPDF();
  if (action === 'print') printInvitation();
});

window.addEventListener('load', () => {
  hydrateFromSources();
  renderPreview();
});
