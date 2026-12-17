// Работа с The Color API: проверка параметров, тайм-аут и кэширование.
const API_URL = 'https://www.thecolorapi.com/scheme';
const REQUEST_TIMEOUT = 10000;
const CACHE_LIMIT = 100;
const COLOR_COUNT = 5;
const cache = new Map();
const allowedModes = new Set([
    'analogic',
    'monochrome',
    'complement',
    'analogic-complement',
    'triad',
    'quad'
]);

function validateParams(hex, mode) {
    if (typeof hex !== 'string' || !/^#[0-9A-F]{6}$/i.test(hex)) {
        throw new Error('Некорректный исходный цвет. Используйте HEX в формате #A1B2C3.');
    }

    if (!allowedModes.has(mode)) {
        throw new Error('Неизвестный тип цветовой гармонии.');
    }
}

function readColors(data) {
    if (Array.isArray(data?.colors) && data.colors.length === 0) {
        throw new Error('Сервис не вернул подходящих цветов.');
    }

    if (!data || !Array.isArray(data.colors) || data.colors.length !== COLOR_COUNT) {
        throw new Error('Сервис вернул палитру неверного формата.');
    }

    const colors = data.colors.map(item => item?.hex?.value);
    if (!colors.every(color => typeof color === 'string' && /^#[0-9A-F]{6}$/i.test(color))) {
        throw new Error('Сервис вернул некорректные HEX-коды.');
    }

    return colors.map(color => color.toUpperCase());
}

export async function fetchHarmony(hex, mode) {
    validateParams(hex, mode);

    const normalizedHex = hex.toUpperCase();
    const key = `${normalizedHex}-${mode}`;

    if (cache.has(key)) {
        // Обновляем порядок ключа: недавно использованные записи остаются в кэше.
        const cached = cache.get(key);
        cache.delete(key);
        cache.set(key, cached);
        return [...cached];
    }

    const url = new URL(API_URL);
    url.searchParams.set('hex', normalizedHex.slice(1));
    url.searchParams.set('mode', mode);
    url.searchParams.set('count', String(COLOR_COUNT));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
        let response;
        try {
            response = await fetch(url, {
                method: 'GET',
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
        } catch (error) {
            if (controller.signal.aborted) {
                throw new Error('Сервис не ответил за 10 секунд.');
            }
            throw new Error('Не удалось связаться с The Color API. Проверьте подключение к интернету.');
        }

        if (!response.ok) {
            throw new Error(`The Color API вернул ошибку HTTP ${response.status}.`);
        }

        let data;
        try {
            data = await response.json();
        } catch {
            if (controller.signal.aborted) {
                throw new Error('Сервис не ответил за 10 секунд.');
            }
            throw new Error('The Color API вернул ответ, который не удалось прочитать.');
        }

        const colors = readColors(data);

        // Ограничиваем размер кэша, чтобы он не рос бесконечно.
        if (cache.size >= CACHE_LIMIT) {
            const oldestKey = cache.keys().next().value;
            cache.delete(oldestKey);
        }
        cache.set(key, colors);

        return [...colors];
    } finally {
        clearTimeout(timeoutId);
    }
}
