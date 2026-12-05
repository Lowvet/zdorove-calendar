/* =====================================================================
   ШТАБ ЗДОРОВЬЕ ДГТУ — Календарь официальных медицинских дат
   ===================================================================== */

// Только официально отмечаемые медицинские даты. Места, время и описания
// добавляются волонтёрами штаба самостоятельно через /
const EVENTS = [
    {id: 1,  title: "Всемирный день борьбы с раком",            date: "2027-02-04", type: "lecture"},
    {id: 2,  title: "День иммунитета",                          date: "2027-03-01", type: "lecture"},
    {id: 3,  title: "Всемирный день борьбы с туберкулёзом",     date: "2027-03-24", type: "lecture"},
    {id: 4,  title: "Всемирный день здоровья",                  date: "2027-04-07", type: "volunteer"},
    {id: 5,  title: "День донора крови в России",               date: "2027-04-20", type: "donor"},
    {id: 6,  title: "Всемирный день артериальной гипертензии",  date: "2027-05-17", type: "lecture"},
    {id: 7,  title: "День памяти умерших от СПИДа",             date: "2027-05-19", type: "aids"},
    {id: 8,  title: "Всемирный день без табака",                date: "2027-05-31", type: "lecture"},
    {id: 9,  title: "Всемирный день борьбы с гепатитом",        date: "2027-07-28", type: "lecture"},
    {id: 10, title: "Всемирный день сердца",                    date: "2027-09-29", type: "lecture"},
    {id: 11, title: "Всемирный день психического здоровья",     date: "2027-10-10", type: "lecture"},
    {id: 12, title: "Всемирный день донорства костного мозга",  date: "2027-10-14", type: "donor"},
    {id: 13, title: "Всемирный день диабета",                   date: "2027-11-14", type: "lecture"},
    {id: 14, title: "День отказа от курения",                   date: "2027-11-17", type: "lecture"},
    {id: 15, title: "Всемирный день борьбы со СПИДом",          date: "2027-12-01", type: "aids"},
    {id: 16, title: "День волонтёра (Россия)",                  date: "2027-12-05", type: "volunteer"}
];

const USER_EVENTS_KEY = 'stab_zdorove_user_events';

function loadUserEvents() {
    try {
        const raw = localStorage.getItem(USER_EVENTS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function saveUserEvents(events) {
    try {
        localStorage.setItem(USER_EVENTS_KEY, JSON.stringify(events));
        updateSaveStatus();
    } catch (e) {
        console.warn('Не удалось сохранить в localStorage', e);
    }
}

function updateSaveStatus() {
    const el = document.getElementById('saveStatus');
    if (!el) return;
    const d = new Date();
    const time = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    el.textContent = 'Сохранено в ' + time;
}

// Дополнительная страховка: при закрытии / перезагрузке / уходе вкладки в фон
window.addEventListener('pagehide', () => saveUserEvents(userEvents));
window.addEventListener('beforeunload', () => saveUserEvents(userEvents));
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveUserEvents(userEvents);
});

let userEvents = loadUserEvents();
let allEvents = EVENTS.concat(userEvents);

let currentDate = new Date();
let selectedDate = null;

const calendarGrid = document.getElementById('calendarGrid');
const monthYearDisplay = document.getElementById('monthYearDisplay');
const eventsTitle = document.getElementById('eventsTitle');
const eventsItems = document.getElementById('eventsItems');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const todayBtn = document.getElementById('btnToday');

const modalOverlay = document.getElementById('eventModal');
const modalClose = document.getElementById('modalClose');
const btnModalClose = document.getElementById('btnModalClose');
const btnAddCalendar = document.getElementById('btnAddCalendar');
const themeToggle = document.getElementById('themeToggle');
const btnPrint = document.getElementById('btnPrint');

const addModal = document.getElementById('addModal');
const addTitle = document.getElementById('addTitle');
const addDate = document.getElementById('addDate');
const addTime = document.getElementById('addTime');
const addPlace = document.getElementById('addPlace');
const addDesc = document.getElementById('addDesc');

document.addEventListener('DOMContentLoaded', () => {
    renderCalendar();
    loadTheme();
    setupNav();
    updateSaveStatus();
});

function openAddModal(year, month, day) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    addDate.value = year + '-' + mm + '-' + dd;
    addTitle.value = '';
    addTime.value = '';
    addPlace.value = '';
    addDesc.value = '';
    addModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    addTitle.focus();
}

function closeAddModal() {
    addModal.classList.remove('open');
    document.body.style.overflow = '';
}

document.getElementById('addModalClose').addEventListener('click', closeAddModal);
document.getElementById('addCancel').addEventListener('click', closeAddModal);
addModal.addEventListener('click', (e) => { if (e.target === addModal) closeAddModal(); });

document.getElementById('addSubmit').addEventListener('click', () => {
    const title = addTitle.value.trim();
    const date = addDate.value;
    if (!title || !date) {
        showToast('Заполните название и дату');
        return;
    }
    const ev = {
        id: Date.now(),
        title: title,
        date: date,
        time: addTime.value.trim(),
        place: addPlace.value.trim(),
        desc: addDesc.value.trim(),
        type: 'custom'
    };
    userEvents.push(ev);
    saveUserEvents(userEvents);
    allEvents = EVENTS.concat(userEvents);
    selectedDate = null;
    closeAddModal();
    renderCalendar();
    document.getElementById('events').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Мероприятие добавлено');
});

document.getElementById('exportEvents').addEventListener('click', () => {
    if (userEvents.length === 0) {
        showToast('Нет добавленных мероприятий для экспорта');
        return;
    }
    const blob = new Blob([JSON.stringify(userEvents, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moi_meropriyatiya.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Файл с вашими мероприятиями скачан');
});

const importFile = document.getElementById('importFile');
document.getElementById('importEvents').addEventListener('click', () => importFile.click());

importFile.addEventListener('change', () => {
    const file = importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (!Array.isArray(data)) throw new Error('Неверный формат');
            data.forEach(ev => {
                if (!ev.title || !ev.date) throw new Error('Неверные данные');
            });
            data.forEach(ev => {
                ev.id = ev.id || Date.now() + Math.random();
                ev.type = 'custom';
            });
            userEvents = data;
            saveUserEvents(userEvents);
            allEvents = EVENTS.concat(userEvents);
            renderCalendar();
            showToast('Импортировано мероприятий: ' + data.length);
        } catch (e) {
            showToast('Ошибка импорта: неверный файл');
        }
        importFile.value = '';
    };
    reader.readAsText(file);
});

function setupNav() {
    const links = document.querySelectorAll('.nav-link');
    links.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('data-nav');
            const target = document.getElementById(targetId);
            if (!target) return;
            e.preventDefault();
            const headerHeight = document.querySelector('.header').offsetHeight;
            const top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 16;
            window.scrollTo({ top: top, behavior: 'smooth' });
            links.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

/* ---------- Календарь ---------- */

const MONTHS_NOM = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];
const MONTHS_GEN = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthYearDisplay.textContent = MONTHS_NOM[month] + ' ' + year;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;

    calendarGrid.innerHTML = '';

    ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].forEach(day => {
        const el = document.createElement('div');
        el.className = 'calendar-weekday';
        el.textContent = day;
        calendarGrid.appendChild(el);
    });

    for (let i = startOffset; i > 0; i--) {
        calendarGrid.appendChild(createDayEl(prevMonthDays - i + 1, true));
    }

    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = day === today.getDate() &&
                        month === today.getMonth() &&
                        year === today.getFullYear();
        const hasEvent = allEvents.some(e => {
            const d = new Date(e.date);
            return d.getDate() === day && d.getMonth() === month && d.getFullYear() === year;
        });
        const isSelected = selectedDate &&
            selectedDate.getDate() === day &&
            selectedDate.getMonth() === month &&
            selectedDate.getFullYear() === year;

        const el = createDayEl(day, false, isToday, hasEvent, isSelected);
        el.addEventListener('click', () => {
            document.querySelectorAll('.calendar-day.selected').forEach(e => e.classList.remove('selected'));
            el.classList.add('selected');
            selectedDate = new Date(year, month, day);
            renderEventsForMonth(year, month);
            openAddModal(year, month, day);
        });
        calendarGrid.appendChild(el);
    }

    const remaining = 42 - calendarGrid.children.length;
    for (let i = 1; i <= remaining; i++) {
        calendarGrid.appendChild(createDayEl(i, true));
    }

    renderEventsForMonth(year, month);
}

function createDayEl(day, isOtherMonth, isToday = false, hasEvent = false, isSelected = false) {
    const el = document.createElement('div');
    el.className = 'calendar-day';
    if (isOtherMonth) el.classList.add('other-month');
    if (isToday) el.classList.add('today');
    if (hasEvent) el.classList.add('has-event');
    if (isSelected) el.classList.add('selected');
    el.textContent = day;
    return el;
}

/* ---------- Список мероприятий ---------- */

function renderEventsForMonth(year, month) {
    eventsItems.innerHTML = '';
    eventsTitle.textContent = 'Мероприятия ' + MONTHS_GEN[month] + ' ' + year;

    const official = EVENTS.filter(e => {
        const d = new Date(e.date);
        return d.getMonth() === month && d.getFullYear() === year;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    const custom = userEvents.filter(e => {
        const d = new Date(e.date);
        return d.getMonth() === month && d.getFullYear() === year;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    let monthEvents = official.concat(custom);

    if (monthEvents.length === 0) {
        eventsItems.innerHTML = '<div class="empty-events"><p>В этом месяце официальных медицинских дат нет.</p></div>';
        return;
    }

    monthEvents.forEach(event => {
        const d = new Date(event.date);
        const card = document.createElement('div');
        card.className = 'event-card ' + event.type;
        card.innerHTML =
            '<div class="event-header">' +
                '<div class="event-date-badge">' +
                    '<span class="event-month">' + MONTHS_NOM[d.getMonth()].toUpperCase() + '</span>' +
                    '<span class="event-day">' + d.getDate() + '</span>' +
                '</div>' +
                '<div class="event-info">' +
                    '<div class="event-title">' + event.title + '</div>' +
                    '<span class="event-type ' + event.type + '">' + getEventTypeLabel(event.type) + '</span>' +
                    (event.time || event.place || event.desc
                        ? '<div class="event-desc">' +
                          [event.time, event.place, event.desc].filter(Boolean).join(' · ') +
                          '</div>'
                        : '') +
                '</div>' +
            '</div>';
        card.addEventListener('click', () => openEventModal(event));
        eventsItems.appendChild(card);
    });
}

function getEventTypeLabel(type) {
    const labels = {
        donor: 'Донорство',
        lecture: 'Информационная дата',
        aids: 'ВИЧ / СПИД',
        volunteer: 'Волонтёрство',
        custom: 'Своё мероприятие'
    };
    return labels[type] || 'Мероприятие';
}

/* ---------- Модальное окно ---------- */

function openEventModal(event) {
    const d = new Date(event.date);
    const formatted = d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear();

    document.getElementById('modalTitle').textContent = event.title;
    document.getElementById('modalTag').textContent = getEventTypeLabel(event.type);
    document.getElementById('modalDate').textContent = formatted;
    document.getElementById('modalLocation').textContent =
        event.time || event.place
            ? [event.time, event.place].filter(Boolean).join(' · ')
            : 'Место и время уточняются организаторами';
    document.getElementById('modalDescription').textContent =
        event.desc || 'Официально отмечаемая медицинская дата. Информацию о мероприятиях штаба Здоровье ДГТУ публикуют волонтёры.';

    const tag = document.getElementById('modalTag');
    tag.className = 'modal-tag';
    if (event.type === 'donor') tag.style.background = 'rgba(239, 68, 68, 0.1)';
    if (event.type === 'aids') tag.style.background = 'rgba(124, 58, 237, 0.1)';
    if (event.type === 'lecture') tag.style.background = 'rgba(30, 58, 138, 0.1)';
    if (event.type === 'volunteer') tag.style.background = 'rgba(16, 185, 129, 0.1)';

    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
}

/* ---------- Навигация ---------- */

prevBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    selectedDate = null;
    renderCalendar();
});

nextBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    selectedDate = null;
    renderCalendar();
});

todayBtn.addEventListener('click', () => {
    currentDate = new Date();
    selectedDate = new Date();
    renderCalendar();
});

modalClose.addEventListener('click', closeModal);
btnModalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeAddModal(); }
});

btnAddCalendar.addEventListener('click', () => {
    showToast('Если вы планируете мероприятие — добавьте его через Telegram-бота штаба (/add)');
});

themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('stab_zdorove_theme', isDark ? 'dark' : 'light');
});

function loadTheme() {
    if (localStorage.getItem('stab_zdorove_theme') === 'dark') {
        document.body.classList.add('dark-theme');
    }
}

btnPrint.addEventListener('click', () => window.print());

function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toastMessage').textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
}
