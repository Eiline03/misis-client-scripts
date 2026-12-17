import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Тесты логики приложения с имитацией DOM, API и localStorage.
// Не заменяют проверку интерфейса в реальном браузере.
const storageKey = 'color-studio-palettes-v1';

// Упрощённая модель DOM-элемента
class MockElement {
    constructor(tag = 'div', id = '') {
        this.tagName = tag;
        this.id = id;
        this.children = [];
        this.value = '';
        this.disabled = false;
        this.hidden = false;
        this.textContent = '';
        this.dataset = {};
        this.style = {};
        this.attrs = {};
        this.listeners = {};
        this.classList = { toggle() {} };
    }

    append(...elements) {
        for (const element of elements) {
            if (element.tagName === 'fragment') {
                this.children.push(...element.children);
            } else {
                this.children.push(element);
            }
        }
    }

    replaceChildren(...elements) {
        this.children = [];
        this.append(...elements);
    }

    setAttribute(name, value) {
        this.attrs[name] = value;
    }

    addEventListener(event, handler) {
        (this.listeners[event] ??= []).push(handler);
    }

    cloneNode() {
        const node = new MockElement(this.tagName);
        node.value = this.value;
        node.textContent = this.textContent;
        return node;
    }

    showModal() {
        this.open = true;
    }

    close() {
        this.open = false;
    }

    focus() {}

    fire(event, extra = {}) {
        if (this.disabled) {
            return;
        }

        for (const handler of this.listeners[event] ?? []) {
            handler({ target: this, preventDefault() {}, ...extra });
        }
    }
}

// Подготовка тестового интерфейса
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ids = Object.fromEntries(
    [...html.matchAll(/<([\w-]+)[^>]*\bid="([^"]+)"[^>]*>/g)]
        .map(match => [match[2], new MockElement(match[1], match[2])])
);
const $ = id => ids[id];
const pages = ['builder', 'interior', 'library'];
const nav = pages.map(page => Object.assign(new MockElement('button'), {
    dataset: { page }
}));
const preview = [new MockElement('button')];
const saves = [new MockElement('button'), new MockElement('button')];

function walk(element) {
    return [element, ...element.children.flatMap(walk)];
}

globalThis.document = {
    getElementById: $,
    createElement: tag => new MockElement(tag),
    createDocumentFragment: () => new MockElement('fragment'),
    querySelectorAll(selector) {
        if (selector === '.page') {
            return pages.map($);
        }
        if (selector === 'nav button') {
            return nav;
        }
        if (selector === '[data-preview]') {
            return preview;
        }
        if (selector === '[data-save]') {
            return saves;
        }
        if (selector.startsWith('nav button,')) {
            return [
                ...nav,
                ...['generate', 'random', 'base-picker', 'hex', 'harmony'].map($),
                preview[0],
                saves[0],
                ...walk($('builder-colors')).filter(el => ['button', 'input'].includes(el.tagName))
            ];
        }

        throw new Error(selector);
    }
};

$('hex').value = '#8A9B7A';
$('harmony').value = 'analogic';
$('room').value = 'living';
$('sort').value = 'new';
$('filter').value = 'all';

// Имитация хранилища и старой записи
const db = new Map();
globalThis.localStorage = {
    getItem: key => db.get(key) ?? null,
    setItem: (key, value) => db.set(key, value)
};
globalThis.confirm = () => true;

const legacy = {
    id: 'legacy',
    name: 'Старая палитра',
    category: 'Гостиная',
    colors: ['#112233', '#223344', '#334455', '#445566', '#556677'],
    room: 'bedroom',
    assignments: [0, 1, 2, 3, 4],
    date: 1
};
db.set(storageKey, JSON.stringify([legacy]));

// Имитация ответов API
let requests = 0;
let responseMode = 'success';
let release;
const remote = ['#AABBCC', '#112233', '#445566', '#778899', '#CCDDEE'];

globalThis.fetch = async () => {
    requests++;

    if (responseMode === 'delay') {
        await new Promise(resolve => { release = resolve; });
    }
    if (responseMode === 'network') {
        throw new Error('offline');
    }

    return {
        ok: responseMode !== 'http',
        status: 503,
        json: async () => ({
            colors: responseMode === 'empty' ? [] : remote.map(value => ({ hex: { value } }))
        })
    };
};

// Загружаем модули после подготовки тестового окружения
const storage = await import('../js/storage.js');
assert.equal(storage.loadPalettes()[0].harmony, null);
assert.equal(storage.loadPalettes()[0].baseHex, null);
await import('../js/app.js');

// Вспомогательные функции для пользовательских действий
function tick() {
    return new Promise(resolve => setImmediate(resolve));
}

async function submit() {
    $('generate-form').fire('submit');
    await tick();
}

function showPage(page) {
    nav.find(button => button.dataset.page === page).fire('click');
}

function getColors() {
    return walk($('builder-colors'))
        .filter(el => el.tagName === 'span')
        .map(el => el.textContent);
}

function getStoredPalettes() {
    return JSON.parse(db.get(storageKey));
}

function getCard(name) {
    return $('library-list').children.find(el => el.children[0]?.textContent === name);
}

function clickCardAction(name, label) {
    walk(getCard(name))
        .find(el => el.tagName === 'button' && el.textContent === label)
        .fire('click');
}

function save(name, newCopy = false) {
    saves[0].fire('click');
    $('palette-name').value = name;
    $('save-form').fire('submit', {
        submitter: $(newCopy ? 'save-new' : 'save-submit')
    });
}

function check(name, test) {
    test();
    console.log('PASS', name);
}

// Генерация, валидация и кэширование
$('hex').value = '#ZZZZZZ';
await submit();
check('invalid HEX / no request', () => {
    assert.equal(requests, 0);
    assert.match($('notice').textContent, /Введите HEX/);
});

$('hex').value = '#123456';
$('harmony').value = 'triad';
responseMode = 'delay';
await submit();
check('busy locks nav, save, input, swatches', () => {
    assert(nav.every(el => el.disabled));
    assert(saves[0].disabled);
    assert($('hex').disabled);
    assert(walk($('builder-colors'))
        .filter(el => el.tagName === 'input')
        .every(el => el.disabled));
    assert.equal($('builder').attrs['aria-busy'], 'true');
});

release();
await tick();
check('API success, controls restored', () => {
    assert.deepEqual(getColors(), remote);
    assert(nav.every(el => !el.disabled));
    assert.equal($('builder').attrs['aria-busy'], 'false');
    assert.match($('notice').textContent, /получена/);
});

await submit();
check('cache', () => {
    assert.equal(requests, 1);
});

// Сохранение палитры и создание копии
save('Триада');
check('saved metadata', () => {
    const palette = getStoredPalettes().find(p => p.name === 'Триада');
    assert.equal(palette.harmony, 'triad');
    assert.equal(palette.baseHex, '#123456');
    assert.deepEqual(palette.colors, remote);
});

save('Копия', true);
check('save as copy', () => {
    const palettes = getStoredPalettes();
    assert.equal(palettes.length, 3);
    assert.notEqual(palettes[1].id, palettes[2].id);
});

// Переименование и безопасное отображение пользовательского текста
showPage('library');
clickCardAction('Старая палитра', 'Переименовать');
$('cancel-save').fire('click');
showPage('builder');
check('cancel rename leaves working palette', () => {
    assert.deepEqual(getColors(), remote);
});

const unsafeName = '<img src=x onerror=alert(1)>';
showPage('library');
clickCardAction('Старая палитра', 'Переименовать');
$('palette-name').value = unsafeName;
$('save-form').fire('submit', { submitter: $('save-submit') });
check('rename preserves data / text-only name', () => {
    const palette = getStoredPalettes().find(p => p.id === 'legacy');
    assert.deepEqual(palette.colors, legacy.colors);
    assert.equal(palette.name, unsafeName);
    assert.equal(getCard(palette.name).children[0].textContent, palette.name);
});

showPage('builder');
check('rename leaves active palette', () => {
    assert.deepEqual(getColors(), remote);
});

// Восстановление палитры и совместимость со старыми записями
showPage('library');
clickCardAction('Триада', 'Открыть');
showPage('builder');
check('restore base and harmony', () => {
    assert.equal($('hex').value, '#123456');
    assert.equal($('harmony').value, 'triad');
    assert.match($('theory-title').textContent, /Триадная/);
});

showPage('library');
clickCardAction(unsafeName, 'Открыть');
showPage('builder');
check('legacy unknown metadata', () => {
    assert.match($('theory-title').textContent, /неизвестна/);
    assert.deepEqual(getColors(), legacy.colors);
});

// Резервная генерация при ошибках API
const errorCases = [
    ['empty', '#111111', /не вернул подходящих/],
    ['network', '#222222', /Не удалось связаться/],
    ['http', '#333333', /HTTP 503/]
];

for (const [mode, hex, expected] of errorCases) {
    responseMode = mode;
    $('hex').value = hex;
    await submit();

    check('fallback ' + mode, () => {
        assert.match($('notice').textContent, expected);
        assert.match($('notice').textContent, /рассчитана локально/);
        assert(getColors().every(color => /^#[0-9A-F]{6}$/.test(color)));
        assert.equal(getColors().length, 5);
        assert(nav.every(el => !el.disabled));
    });
}

check('storage reload', () => {
    const palettes = storage.loadPalettes();
    assert.equal(palettes.length, 3);
    assert.equal(palettes.find(p => p.name === 'Триада').harmony, 'triad');
});

// Проверяем тайм-аут, ускоряя только тестовый таймер.
const originalSetTimeout = globalThis.setTimeout;
const api = await import('../js/api.js');

try {
    globalThis.setTimeout = (fn, ms, ...args) =>
        originalSetTimeout(fn, ms === 10000 ? 5 : ms, ...args);

    globalThis.fetch = async (url, { signal }) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    });
    await assert.rejects(api.fetchHarmony('#444444', 'triad'), /не ответил за 10 секунд/);
    console.log('PASS API timeout');

    globalThis.fetch = async (url, { signal }) => ({
        ok: true,
        json: () => new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
        })
    });
    await assert.rejects(api.fetchHarmony('#555555', 'triad'), /не ответил за 10 секунд/);
    console.log('PASS API body timeout');
} finally {
    globalThis.setTimeout = originalSetTimeout;
}
