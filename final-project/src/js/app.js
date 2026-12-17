import { fetchHarmony } from './api.js';
import { DEFAULT_COLORS, harmonies, validHex, randomHex, localHarmony } from './colors.js';
import { loadPalettes, savePalettes } from './storage.js';
import { rooms, renderInterior } from './interior.js';
import { element, renderSwatches, renderLibrary } from './ui.js';

const $ = id => document.getElementById(id);
const categories = ['Гостиная', 'Спальня', 'Природные', 'Тёплые', 'Холодные', 'Другое'];

const state = {
    page: 'builder',
    colors: [...DEFAULT_COLORS],
    palettes: loadPalettes(),
    room: 'living',
    assignments: [0, 1, 3, 2, 4],
    harmony: 'analogic',
    baseHex: DEFAULT_COLORS[2],
    editingId: null
};

let busy = false;
let lockedControls = [];
let renameId = null;

// Пока запрос выполняется, рабочая палитра не может быть заменена или сохранена.
function setBusy(value) {
    busy = value;
    $('builder').setAttribute('aria-busy', String(value));
    if (value) {
        lockedControls = [...document.querySelectorAll('nav button, #builder button, #builder input, #builder select')]
            .filter(control => !control.disabled);
        lockedControls.forEach(control => { control.disabled = true; });
    } else {
        lockedControls.forEach(control => { control.disabled = false; });
        lockedControls = [];
    }
}

// Уведомления и навигация
function notice(text, error = false) {
    $('notice').textContent = text;
    $('notice').classList.toggle('error', error);
}

function showPage(page) {
    state.page = page;

    document.querySelectorAll('.page').forEach(el => {
        el.hidden = el.id !== page;
    });

    document.querySelectorAll('nav button').forEach(btn => {
        const active = btn.dataset.page === page;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    });

    renderPage();
}

async function copyColor(color) {
    try {
        await navigator.clipboard.writeText(color);
        notice(`Скопировано: ${color}`);
    } catch {
        notice(`Код цвета: ${color}`);
    }
}

// Интерьерная примерочная
function updateScene() {
    const colors = state.assignments.map(i => state.colors[i]);
    renderInterior($('scene'), state.room, colors);
}

function renderRoomControls() {
    const fragment = document.createDocumentFragment();

    rooms[state.room].forEach((name, index) => {
        const row = element('div', undefined, 'room-row');
        const label = element('span', name);
        const select = element('select');
        select.setAttribute('aria-label', name);

        state.colors.forEach((color, i) => {
            const option = element('option', color);
            option.value = i;
            select.append(option);
        });

        select.value = state.assignments[index];
        select.style.borderLeft = `12px solid ${state.colors[state.assignments[index]]}`;

        select.addEventListener('change', () => {
            state.assignments[index] = Number(select.value);
            select.style.borderLeftColor = state.colors[Number(select.value)];
            updateScene();
        });

        row.append(label, select);
        fragment.append(row);
    });

    $('room-controls').replaceChildren(fragment);
    updateScene();
}

// Обновление интерфейса
function renderPage() {
    if (state.page === 'library') {
        refreshLibrary();
        return;
    }

    const target = $(`${state.page}-colors`);
    renderSwatches(target, state.colors, (i, color) => {
        state.colors[i] = color;

        if (state.page === 'interior') {
            renderRoomControls();
        }
    }, copyColor);

    if (state.page === 'interior') {
        renderRoomControls();
    }
}

function updateTheory() {
    const [title, text] = harmonies[state.harmony] || [
        'Исходная гармония неизвестна',
        'Для этой палитры не сохранён тип гармонии. Выберите цвет и гармонию для новой генерации.'
    ];
    $('theory-title').textContent = title;
    $('theory-text').textContent = text;
}

// Генерация цветовой гармонии
async function generate() {
    if (busy) {
        return;
    }

    const hex = $('hex').value.trim().toUpperCase();

    if (!validHex(hex)) {
        notice('Введите HEX-код в формате #A1B2C3.', true);
        return;
    }

    const mode = $('harmony').value;
    setBusy(true);
    notice('Загрузка цветовой гармонии…');

    try {
        state.colors = await fetchHarmony(hex, mode);
        notice('Палитра получена из The Color API.');
    } catch (error) {
        state.colors = localHarmony(hex, mode);
        notice(`${error?.message || 'Ошибка API.'} Палитра рассчитана локально.`, true);
    } finally {
        setBusy(false);
        state.harmony = mode;
        state.baseHex = hex;
        state.editingId = null;
        updateTheory();
        renderPage();
    }
}

function setBase(hex) {
    $('hex').value = hex.toUpperCase();
    $('base-picker').value = hex;
}

// Поиск, фильтрация и сортировка палитр
function refreshLibrary() {
    const search = $('search').value.trim().toLowerCase();
    const category = $('filter').value;
    const sort = $('sort').value;

    const filtered = state.palettes.filter(p =>
        p.name.toLowerCase().includes(search) &&
        (category === 'all' || p.category === category)
    );

    filtered.sort((a, b) => {
        if (sort === 'name') {
            return a.name.localeCompare(b.name, 'ru');
        }
        if (sort === 'old') {
            return a.date - b.date;
        }
        return b.date - a.date;
    });

    $('counter').textContent =
        `Всего палитр: ${state.palettes.length} · Найдено: ${filtered.length}`;

    renderLibrary(
        $('library-list'),
        filtered,
        p => {
            state.colors = [...p.colors];
            state.room = rooms[p.room] ? p.room : 'living';
            state.assignments =
                Array.isArray(p.assignments) &&
                p.assignments.length === 5 &&
                p.assignments.every(i => Number.isInteger(i) && i >= 0 && i < 5)
                    ? [...p.assignments]
                    : [0, 1, 3, 2, 4];

            $('room').value = state.room;
            state.harmony = p.harmony;
            state.baseHex = p.baseHex;
            $('harmony').value = p.harmony || 'analogic';
            setBase(p.baseHex || p.colors[2]);
            updateTheory();
            state.editingId = p.id;
            showPage('interior');
            notice(`Открыта палитра «${p.name}».`);
        },
        p => {
            if (!confirm(`Удалить «${p.name}»?`)) {
                return;
            }

            if (persist(state.palettes.filter(x => x.id !== p.id))) {
                if (state.editingId === p.id) {
                    state.editingId = null;
                }
                refreshLibrary();
                notice('Палитра удалена.');
            }
        },
        p => {
            openRename(p);
        }
    );
}

// Сохранение данных
function persist(next) {
    try {
        savePalettes(next);
        state.palettes = next;
        return true;
    } catch {
        notice('Не удалось сохранить данные в браузере.', true);
        return false;
    }
}

function openDialog(existing, renaming = false) {
    renameId = renaming ? existing.id : null;
    $('save-title').textContent = renaming ? 'Переименовать палитру' : 'Сохранить палитру';
    $('palette-name').value = existing?.name || '';
    $('category').value = categories.includes(existing?.category) ? existing.category : categories[0];
    $('category-label').hidden = renaming;
    $('category').hidden = renaming;
    $('save-new').hidden = renaming || !existing;
    $('save-submit').textContent = renaming ? 'Переименовать' : existing ? 'Сохранить изменения' : 'Сохранить';
    $('save-error').textContent = '';
    $('save-dialog').showModal();
    $('palette-name').focus();
}

function openSave() {
    openDialog(state.palettes.find(p => p.id === state.editingId));
}

function openRename(palette) {
    openDialog(palette, true);
}

// Инициализация приложения
function init() {
    categories.forEach(c => {
        const option = element('option', c);
        option.value = c;
        $('category').append(option);
        $('filter').append(option.cloneNode(true));
    });

    // Навигация
    document.querySelectorAll('nav button').forEach(btn => {
        btn.addEventListener('click', () => {
            notice('');
            showPage(btn.dataset.page);
        });
    });

    document.querySelectorAll('[data-preview]').forEach(btn => {
        btn.addEventListener('click', () => showPage('interior'));
    });

    document.querySelectorAll('[data-save]').forEach(btn => {
        btn.addEventListener('click', openSave);
    });

    // Конструктор палитр
    $('generate-form').addEventListener('submit', e => {
        e.preventDefault();
        generate();
    });

    $('base-picker').addEventListener('input', e => setBase(e.target.value));

    $('hex').addEventListener('input', e => {
        if (validHex(e.target.value)) {
            $('base-picker').value = e.target.value;
        }
    });

    $('random').addEventListener('click', () => {
        setBase(randomHex());
        generate();
    });

    // Управление интерьерной сценой
    $('room').addEventListener('change', e => {
        state.room = e.target.value;
        renderRoomControls();
    });

    $('reset-room').addEventListener('click', () => {
        state.assignments = [0, 1, 3, 2, 4];
        renderRoomControls();
    });

    // Библиотека
    $('search').addEventListener('input', refreshLibrary);
    $('filter').addEventListener('change', refreshLibrary);
    $('sort').addEventListener('change', refreshLibrary);

    $('new-palette').addEventListener('click', () => {
        state.colors = [...DEFAULT_COLORS];
        state.editingId = null;
        state.assignments = [0, 1, 3, 2, 4];
        state.harmony = 'analogic';
        state.baseHex = DEFAULT_COLORS[2];
        $('harmony').value = 'analogic';
        setBase(DEFAULT_COLORS[2]);
        updateTheory();
        showPage('builder');
    });

    // Форма сохранения палитры
    $('cancel-save').addEventListener('click', () => $('save-dialog').close());

    $('save-form').addEventListener('submit', e => {
        e.preventDefault();
        const name = $('palette-name').value.trim();

        if (name.length < 2 || name.length > 60) {
            $('save-error').textContent = 'Название должно содержать от 2 до 60 символов.';
            return;
        }

        if (renameId !== null) {
            const next = state.palettes.map(p => p.id === renameId ? { ...p, name } : p);
            if (persist(next)) {
                $('save-dialog').close();
                refreshLibrary();
                notice('Палитра переименована.');
            } else {
                $('save-error').textContent = 'Не удалось сохранить название.';
            }
            return;
        }

        const existing = e.submitter?.id === 'save-new'
            ? undefined
            : state.palettes.find(p => p.id === state.editingId);
        const palette = {
            id: existing?.id || crypto.randomUUID(),
            name,
            category: $('category').value,
            colors: [...state.colors],
            room: state.room,
            harmony: state.harmony,
            baseHex: state.baseHex,
            assignments: [...state.assignments],
            date: existing?.date || Date.now()
        };

        const next = existing
            ? state.palettes.map(p => p.id === existing.id ? palette : p)
            : [...state.palettes, palette];

        if (persist(next)) {
            state.editingId = palette.id;
            $('save-dialog').close();
            notice('Палитра сохранена.');

            if (state.page === 'library') {
                refreshLibrary();
            }
        } else {
            $('save-error').textContent = 'Не удалось сохранить данные.';
        }
    });

    updateTheory();
    showPage('builder');
}

init();
