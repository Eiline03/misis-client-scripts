export const DEFAULT_COLORS = ['#E6DECB', '#C5C8A8', '#8A9B7A', '#6F8C85', '#3F5B56'];

export const harmonies = {
    analogic: [
        'Аналоговая гармония',
        'Соседние оттенки на цветовом круге создают мягкое, естественное сочетание.'
    ],
    monochrome: [
        'Монохромная гармония',
        'Один цвет с разной светлотой и насыщенностью создаёт спокойную глубину.'
    ],
    complement: [
        'Комплементарная гармония',
        'Противоположные оттенки усиливают друг друга. Один удобно использовать как акцент.'
    ],
    'analogic-complement': [
        'Раздельно-комплементарная гармония',
        'Основной цвет сочетается с двумя оттенками рядом с противоположным цветом.'
    ],
    triad: [
        'Триадная гармония',
        'Три равноудалённых оттенка создают выразительный цветовой баланс.'
    ],
    quad: [
        'Тетрадная гармония',
        'Две пары противоположных цветов дают богатую палитру.'
    ]
};

export function validHex(value) {
    return /^#[0-9a-f]{6}$/i.test(value);
}

export function randomHex() {
    return '#' + Math.floor(Math.random() * 16777216)
        .toString(16)
        .padStart(6, '0')
        .toUpperCase();
}

// Преобразование HEX в HSL
function toHsl(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;
    let h = 0;

    if (d) {
        if (max === r) {
            h = ((g - b) / d + 6) % 6;
        } else if (max === g) {
            h = (b - r) / d + 2;
        } else {
            h = (r - g) / d + 4;
        }
    }

    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}

// Преобразование HSL в HEX
function fromHsl(h, s, l) {
    h = (h % 360 + 360) % 360;
    const a = s * Math.min(l, 1 - l);

    return '#' + [0, 8, 4].map(n => {
        const k = (n + h / 30) % 12;
        return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
            .toString(16)
            .padStart(2, '0');
    }).join('').toUpperCase();
}

// Резервная генерация палитры при недоступности API
export function localHarmony(hex, mode) {
    const [h, s, l] = toHsl(hex);
    const offsets = {
        analogic: [-40, -20, 0, 20, 40],
        monochrome: [0, 0, 0, 0, 0],
        complement: [0, 0, 0, 180, 180],
        'analogic-complement': [0, 0, 0, 150, 210],
        triad: [0, 0, 0, 120, 240],
        quad: [90, 180, 0, 270, 90]
    }[mode];

    return offsets.map((offset, i) =>
        fromHsl(h + offset, s, Math.max(0.06, Math.min(0.94, l + [0.25, 0.12, 0, -0.08, -0.2][i])))
    );
}
