// Создание HTML-элементов с безопасным отображением текста
export function element(tag, text, className) {
    const el = document.createElement(tag);

    if (text !== undefined) {
        el.textContent = text;
    }
    if (className) {
        el.className = className;
    }

    return el;
}

export function renderSwatches(container, colors, onEdit, onCopy) {
    const fragment = document.createDocumentFragment();

    colors.forEach((color, index) => {
        const card = element('div', undefined, 'swatch');
        const input = element('input');
        input.type = 'color';
        input.value = color;
        input.setAttribute('aria-label', `Цвет ${index + 1}`);

        const bottom = element('div', undefined, 'swatch-bottom');
        const code = element('span', color);
        const copy = element('button', '⧉');
        copy.title = 'Копировать ' + color;
        copy.setAttribute('aria-label', copy.title);

        input.addEventListener('input', () => {
            code.textContent = input.value.toUpperCase();
            copy.title = 'Копировать ' + code.textContent;
            copy.setAttribute('aria-label', copy.title);
            onEdit(index, code.textContent);
        });

        copy.addEventListener('click', () => onCopy(code.textContent));

        bottom.append(code, copy);
        card.append(input, bottom);
        fragment.append(card);
    });

    container.replaceChildren(fragment);
}

export function renderLibrary(container, palettes, onOpen, onDelete, onRename) {
    const fragment = document.createDocumentFragment();

    if (!palettes.length) {
        fragment.append(element(
            'p',
            'Палитры не найдены. Создайте новую или измените фильтры.',
            'muted'
        ));
    }

    palettes.forEach(p => {
        const card = element('div', undefined, 'palette-card');
        card.append(element('h2', p.name));

        const colors = element('div', undefined, 'mini-colors');
        p.colors.forEach(c => {
            const sw = element('span');
            sw.style.backgroundColor = c;
            sw.title = c;
            colors.append(sw);
        });
        card.append(colors);

        const date = new Date(p.date).toLocaleDateString('ru-RU');
        card.append(element('p', `${p.category} · ${date}`, 'muted'));

        const actions = element('div', undefined, 'actions');
        [
            ['Открыть', () => onOpen(p)],
            ['Переименовать', () => onRename(p)],
            ['Удалить', () => onDelete(p)]
        ].forEach(([name, fn]) => {
            const btn = element('button', name);
            btn.addEventListener('click', fn);
            actions.append(btn);
        });

        card.append(actions);
        fragment.append(card);
    });

    container.replaceChildren(fragment);
}
