/* =====================================================================
   ШТАБ ЗДОРОВЬЕ ДГТУ — Календарь медицинских дат
   Все события хранятся в events.json (общий файл в репозитории GitHub)
   ===================================================================== */

// Резервный список на случай, если events.json недоступен (например, открыто с диска)
const FALLBACK_EVENTS = [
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

let allEvents = FALLBACK_EVENTS.slice();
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

const githubModal = document.getElementById('githubModal');
const githubText = document.getElementById('githubText');

const GITHUB_REPO = 'Lowvet/zdorove-calendar';
const GITHUB_FILE = 'events.json';
const TOKEN_KEY = 'zdorove_github_token';

function getGithubToken() {
    try {
        return localStorage.getItem(TOKEN_KEY) || '';
    } catch (e) {
        return '';
    }
}

function updateSaveStatus() {
    const el = document.getElementById('saveStatus');
    if (!el) return;
    el.textContent = getGithubToken()
        ? 'Автопубликация включена — новые мероприятия сразу видны всем'
        : 'Все мероприятия хранятся в events.json и видны всем по этой ссылке';
}

document.addEventListener('DOMContentLoaded', () => {
    loadEvents().finally(() => {
        renderCalendar();
        loadTheme();
        setupNav();
        updateSaveStatus();
    });
});

/* ---------- Загрузка общего файла событий ---------- */

async function loadEvents() {
    try {
        const resp = await fetch('events.json', { cache: 'no-store' });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const data = await resp.json();
        if (Array.isArray(data) && data.length) allEvents = data;
    } catch (e) {
        console.info('events.json недоступен, используется резервный список');
    }
}

/* ---------- Форма добавления: генерируем запись для GitHub ---------- */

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
    closeAddModal();

    if (getGithubToken()) {
        publishToGithub(ev);
    } else {
        githubText.value = JSON.stringify(ev, null, 2);
        githubModal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
});

/* ---------- Автоматическая публикация через GitHub API ---------- */

function utf8ToBase64(str) {
    return btoa(unescape(encodeURIComponent(str)));
}

async function publishToGithub(ev) {
    const token = getGithubToken();
    const api = 'https://api.github.com/repos/' + GITHUB_REPO + '/contents/' + GITHUB_FILE;
    const headers = {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
    };

    showToast('Публикуем мероприятие...');

    try {
        const current = await fetch(api, { headers: headers, cache: 'no-store' });
        if (!current.ok) throw new Error('Не удалось прочитать events.json: ' + current.status);
        const file = await current.json();

        const events = JSON.parse(new TextDecoder().decode(
            Uint8Array.from(atob(file.content), c => c.charCodeAt(0))
        ));
        if (!Array.isArray(events)) throw new Error('Неверный формат events.json');

        events.push(ev);
        const content = utf8ToBase64(JSON.stringify(events, null, 2) + '\n');

        const resp = await fetch(api, {
            method: 'PUT',
            headers: headers,
            body: JSON.stringify({
                message: 'Add event: ' + ev.title,
                content: content,
                sha: file.sha
            })
        });

        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            throw new Error((err.message || 'Ошибка GitHub API') + ' (' + resp.status + ')');
        }

        await loadEvents();
        selectedDate = null;
        renderCalendar();
        document.getElementById('events').scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('Мероприятие опубликовано — теперь его видят все');
    } catch (e) {
        console.warn('Автопубликация не удалась:', e);
        githubText.value = JSON.stringify(ev, null, 2);
        githubModal.classList.add('open');
        document.body.style.overflow = 'hidden';
        showToast('Не удалось опубликовать автоматически — проверьте токен');
    }
}

/* ---------- Настройка токена ---------- */

const tokenModal = document.getElementById('tokenModal');
document.getElementById('tokenSettings').addEventListener('click', () => {
    document.getElementById('githubToken').value = getGithubToken();
    tokenModal.classList.add('open');
    document.body.style.overflow = 'hidden';
});

function closeTokenModal() {
    tokenModal.classList.remove('open');
    document.body.style.overflow = '';
}

document.getElementById('tokenModalClose').addEventListener('click', closeTokenModal);
document.getElementById('tokenCancel').addEventListener('click', closeTokenModal);
tokenModal.addEventListener('click', (e) => { if (e.target === tokenModal) closeTokenModal(); });

document.getElementById('tokenSave').addEventListener('click', () => {
    const token = document.getElementById('githubToken').value.trim();
    try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {
        showToast('Браузер запретил сохранение токена');
        return;
    }
    closeTokenModal();
    updateSaveStatus();
    showToast(token ? 'Токен сохранён — автопубликация включена' : 'Токен удалён');
});

function closeGithubModal() {
    githubModal.classList.remove('open');
    document.body.style.overflow = '';
}

document.getElementById('githubModalClose').addEventListener('click', closeGithubModal);
document.getElementById('githubCancel').addEventListener('click', closeGithubModal);
githubModal.addEventListener('click', (e) => { if (e.target === githubModal) closeGithubModal(); });

document.getElementById('githubCopy').addEventListener('click', () => {
    githubText.select();
    document.execCommand('copy');
    showToast('Запись скопирована — вставьте её в events.json на GitHub');
});

/* ---------- Навигация ---------- */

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

    const inMonth = allEvents.filter(e => {
        const d = new Date(e.date);
        return d.getMonth() === month && d.getFullYear() === year;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    const official = inMonth.filter(e => e.type !== 'custom');
    const custom = inMonth.filter(e => e.type === 'custom');
    const monthEvents = official.concat(custom);

    if (monthEvents.length === 0) {
        eventsItems.innerHTML = '<div class="empty-events"><p>В этом месяце медицинских дат нет.</p></div>';
        return;
    }

    monthEvents.forEach(event => {
        const d = new Date(event.date);
        const card = document.createElement('div');
        card.className = 'event-card ' + (event.type || 'lecture');
        card.innerHTML =
            '<div class="event-header">' +
                '<div class="event-date-badge">' +
                    '<span class="event-month">' + MONTHS_NOM[d.getMonth()].toUpperCase() + '</span>' +
                    '<span class="event-day">' + d.getDate() + '</span>' +
                '</div>' +
                '<div class="event-info">' +
                    '<div class="event-title">' + event.title + '</div>' +
                    '<span class="event-type ' + (event.type || 'lecture') + '">' +
                        getEventTypeLabel(event.type) + '</span>' +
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

/* ---------- Модальное окно события ---------- */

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
        event.desc || 'Официально отмечаемая медицинская дата. Информацию о мероприятиях штаба Здоровья ДГТУ публикуют волонтёры.';

    const tag = document.getElementById('modalTag');
    tag.className = 'modal-tag';
    if (event.type === 'donor') tag.style.background = 'rgba(239, 68, 68, 0.1)';
    if (event.type === 'aids') tag.style.background = 'rgba(124, 58, 237, 0.1)';
    if (event.type === 'lecture') tag.style.background = 'rgba(30, 58, 138, 0.1)';
    if (event.type === 'volunteer') tag.style.background = 'rgba(16, 185, 129, 0.1)';
    if (event.type === 'custom') tag.style.background = 'rgba(124, 58, 237, 0.1)';

    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
}

/* ---------- Навигация месяцев и прочее ---------- */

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
    if (e.key === 'Escape') { closeModal(); closeAddModal(); closeGithubModal(); closeTokenModal(); }
});

btnAddCalendar.addEventListener('click', () => {
    showToast('Чтобы добавить событие для всех — нажмите на день в календаре');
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
