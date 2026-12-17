import { harmonies } from './colors.js';

const KEY = 'color-studio-palettes-v1';
const MAX_PALETTES = 200;
const COLOR_COUNT = 5;
const DEFAULT_ASSIGNMENTS = [0, 1, 3, 2, 4];
const VALID_ROOMS = new Set(['living', 'bedroom']);
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function normalizePalette(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    const { id, name, category, colors } = value;

    if (
        typeof id !== 'string' || !id.trim() || id.length > 100 ||
        typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60 ||
        typeof category !== 'string' || !category.trim() || category.length > 60 ||
        !Array.isArray(colors) || colors.length !== COLOR_COUNT ||
        !colors.every(color => typeof color === 'string' && HEX_COLOR.test(color))
    ) {
        return null;
    }

    const room = VALID_ROOMS.has(value.room) ? value.room : 'living';
    const assignments = Array.isArray(value.assignments) &&
        value.assignments.length === COLOR_COUNT &&
        value.assignments.every(index => Number.isInteger(index) && index >= 0 && index < COLOR_COUNT)
        ? [...value.assignments]
        : [...DEFAULT_ASSIGNMENTS];
    const date = Number.isFinite(value.date) && value.date > 0 ? value.date : Date.now();

    return {
        id: id.trim(),
        name: name.trim(),
        category: category.trim(),
        colors: colors.map(color => color.toUpperCase()),
        room,
        // В старых записях эти поля отсутствуют: не угадываем их значения.
        harmony: typeof value.harmony === 'string' && Object.hasOwn(harmonies, value.harmony)
            ? value.harmony : null,
        baseHex: typeof value.baseHex === 'string' && HEX_COLOR.test(value.baseHex)
            ? value.baseHex.toUpperCase() : null,
        assignments,
        date
    };
}

export function loadPalettes() {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return [];

        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];

        const seen = new Set();
        return data
            .map(normalizePalette)
            .filter(palette => {
                if (!palette || seen.has(palette.id)) return false;
                seen.add(palette.id);
                return true;
            })
            .slice(0, MAX_PALETTES);
    } catch {
        // Повреждённые данные или недоступное хранилище не должны ломать запуск приложения.
        return [];
    }
}

export function savePalettes(palettes) {
    if (!Array.isArray(palettes)) {
        throw new TypeError('Ожидался список палитр.');
    }
    if (palettes.length > MAX_PALETTES) {
        throw new RangeError(`Можно сохранить не более ${MAX_PALETTES} палитр.`);
    }

    const normalized = palettes.map(normalizePalette);
    if (normalized.some(palette => !palette)) {
        throw new TypeError('Список содержит некорректную палитру.');
    }

    const ids = normalized.map(palette => palette.id);
    if (new Set(ids).size !== ids.length) {
        throw new TypeError('Идентификаторы палитр должны быть уникальными.');
    }

    try {
        localStorage.setItem(KEY, JSON.stringify(normalized));
    } catch (error) {
        // Передаём ошибку вызывающему коду: интерфейс покажет уведомление пользователю.
        throw new Error('Не удалось записать палитры в localStorage.', { cause: error });
    }
}
