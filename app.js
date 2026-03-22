/* ==========================================
   AssetPlan – Prototipo Solicitar Visita
   ========================================== */

// ── Estado global ──────────────────────────
const state = {
  answers: { q1: 'si', q2: 'no', q3: 'si' },
  captchaDone: false,
  selectedDate: null,
  selectedTime: null,
  currentMonth: new Date().getMonth(),
  currentYear: new Date().getFullYear(),
};

// ── Navegación entre pantallas ─────────────
function goTo(screenId) {
  const current = document.querySelector('.screen.active');
  const next = document.getElementById(screenId);
  if (!next || current === next) return;

  const isGoingForward = getScreenOrder(screenId) > getScreenOrder(current.id);

  if (isGoingForward) {
    current.classList.add('exit-left');
    next.style.transform = 'translateX(100%)';
    next.classList.add('active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        next.style.transform = '';
        setTimeout(() => {
          current.classList.remove('active', 'exit-left');
        }, 350);
      });
    });
  } else {
    next.style.transform = 'translateX(-30%)';
    next.classList.add('active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        next.style.transform = '';
        current.style.transform = 'translateX(100%)';
        setTimeout(() => {
          current.classList.remove('active');
          current.style.transform = '';
        }, 350);
      });
    });
  }

  // Disparar animación de éxito si va a confirmación
  if (screenId === 'screen-confirmacion') {
    updateConfirmCard();
  }
}

const SCREEN_ORDER = [
  'screen-preeval',
  'screen-pasa',
  'screen-no-pasa',
  'screen-agendar',
  'screen-confirmacion',
];

function getScreenOrder(id) {
  return SCREEN_ORDER.indexOf(id);
}

// ── Botones Sí/No ──────────────────────────
document.querySelectorAll('.decision-group').forEach(group => {
  const question = group.dataset.question;
  const buttons = group.querySelectorAll('.btn-decision');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
        b.style.width = '74px';
        b.style.border = '1px solid #cdd1d7';
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      btn.style.width = '72px';
      btn.style.border = '2px solid #2563eb';
      state.answers[question] = btn.dataset.value;
      checkContinuar();
    });
  });
});

// ── reCAPTCHA ──────────────────────────────
const captchaCheck = document.getElementById('captcha-check');
const captchaBox = document.getElementById('captcha-box');

function toggleCaptcha() {
  state.captchaDone = !state.captchaDone;
  captchaCheck.classList.toggle('checked', state.captchaDone);
  const tick = captchaCheck.querySelector('.captcha-tick');
  tick.classList.toggle('hidden', !state.captchaDone);
  captchaCheck.setAttribute('aria-checked', state.captchaDone);
  checkContinuar();
}

captchaBox.addEventListener('click', toggleCaptcha);
captchaCheck.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleCaptcha(); }
});

// ── Botón Continuar ────────────────────────
function checkContinuar() {
  const allAnswered = Object.keys(state.answers).length === 3;
  const btn = document.getElementById('btn-continuar-preeval');
  btn.disabled = !(allAnswered && state.captchaDone);
}

document.getElementById('btn-continuar-preeval').addEventListener('click', () => {
  const pasa = state.answers.q1 === 'si'
    && state.answers.q2 === 'si'
    && state.answers.q3 === 'si';

  if (pasa) {
    goTo('screen-pasa');
  } else {
    buildFailChecklist();
    goTo('screen-no-pasa');
  }
});

function buildFailChecklist() {
  const container = document.getElementById('fail-checklist');
  container.innerHTML = '';
  const checks = [
    { q: 'q1', label: 'Fecha de mudanza dentro del plazo' },
    { q: 'q2', label: 'Ingresos suficientes (≥ $1.840.000)' },
    { q: 'q3', label: 'Cuenta con aval' },
  ];
  checks.forEach(({ q, label }) => {
    const ok = state.answers[q] === 'si';
    const div = document.createElement('div');
    div.className = `check-item ${ok ? 'ok' : 'fail'}`;
    div.innerHTML = `<span class="check-icon">${ok ? '✓' : '✕'}</span> ${label}`;
    container.appendChild(div);
  });
}

// ── Calendario ─────────────────────────────
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function renderCalendar() {
  const label = document.getElementById('cal-label');
  const daysContainer = document.getElementById('calendar-days');
  const { currentMonth: m, currentYear: y } = state;

  label.textContent = `${MESES[m]} ${y}`;
  daysContainer.innerHTML = '';

  const firstDay = new Date(y, m, 1).getDay(); // 0=Dom
  const offset = (firstDay === 0) ? 6 : firstDay - 1; // Lu=0
  const totalDays = new Date(y, m + 1, 0).getDate();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Celdas vacías
  for (let i = 0; i < offset; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day empty';
    daysContainer.appendChild(empty);
  }

  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(y, m, d);
    const btn = document.createElement('button');
    btn.className = 'cal-day';
    btn.textContent = d;

    const isPast = date < today;
    const isToday = date.toDateString() === today.toDateString();
    const isSelected = state.selectedDate && date.toDateString() === state.selectedDate.toDateString();
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;

    if (isPast || isWeekend) {
      btn.classList.add('disabled');
      btn.disabled = true;
    } else {
      if (isToday) btn.classList.add('today');
      if (isSelected) btn.classList.add('selected');
      btn.addEventListener('click', () => selectDate(date));
    }

    daysContainer.appendChild(btn);
  }
}

function selectDate(date) {
  state.selectedDate = date;
  state.selectedTime = null;
  renderCalendar();

  // Mostrar horarios
  const timeSection = document.getElementById('time-section');
  timeSection.style.display = 'block';
  timeSection.style.animation = 'none';
  timeSection.offsetHeight; // reflow
  timeSection.style.animation = '';

  // Limpiar selección de horario
  document.querySelectorAll('.btn-time').forEach(b => b.classList.remove('selected'));
  updateConfirmarBtn();
}

// ── Navegación del mes ──────────────────────
document.getElementById('cal-prev').addEventListener('click', () => {
  const today = new Date();
  if (state.currentYear === today.getFullYear() && state.currentMonth === today.getMonth()) return;
  state.currentMonth--;
  if (state.currentMonth < 0) { state.currentMonth = 11; state.currentYear--; }
  renderCalendar();
});

document.getElementById('cal-next').addEventListener('click', () => {
  state.currentMonth++;
  if (state.currentMonth > 11) { state.currentMonth = 0; state.currentYear++; }
  renderCalendar();
});

// ── Horarios ───────────────────────────────
document.querySelectorAll('.btn-time').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-time').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    state.selectedTime = btn.dataset.time;
    updateConfirmarBtn();
  });
});

function updateConfirmarBtn() {
  const btn = document.getElementById('btn-confirmar');
  btn.disabled = !(state.selectedDate && state.selectedTime);
}

document.getElementById('btn-confirmar').addEventListener('click', () => {
  goTo('screen-confirmacion');
});

// ── Pantalla de confirmación ────────────────
function updateConfirmCard() {
  const dateEl = document.getElementById('confirm-date');
  const timeEl = document.getElementById('confirm-time');

  if (state.selectedDate) {
    const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateEl.textContent = state.selectedDate.toLocaleDateString('es-CL', opts);
  }
  if (state.selectedTime) {
    timeEl.textContent = `${state.selectedTime} hrs`;
  }
}

// ── Inicialización ──────────────────────────
renderCalendar();
checkContinuar();
