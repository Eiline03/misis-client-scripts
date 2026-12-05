export function getCategories(products) {
    return [...new Set(products.map((p) => p.category))];
}

export function fillCategorySelect(select, categories) {
    categories.forEach((category) => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        select.appendChild(option);
    });
}

export function filterProducts(products, { search, category }) {
    const query = search.trim().toLowerCase();

    const filtered = products.filter((product) => {
        const matchesSearch = product.name.toLowerCase().includes(query);
        const matchesCategory = category === 'all' || product.category === category;
        return matchesSearch && matchesCategory;
    });

    return filtered;
}

export function sortProducts(products, sort) {
    if (sort === 'asc') {
        return [...products].sort((a, b) => a.price - b.price);
    }

    if (sort === 'desc') {
        return [...products].sort((a, b) => b.price - a.price);
    }

    return products;
}

export function formatPrice(price) {
    return price.toLocaleString('ru-RU') + ' ₽';
}

function createProductCard(product) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const name = document.createElement('h2');
    name.className = 'product-name';
    name.textContent = product.name;

    const category = document.createElement('p');
    category.className = 'product-category';
    category.textContent = product.category;

    const price = document.createElement('p');
    price.className = 'product-price';
    price.textContent = formatPrice(product.price);

    card.append(name, category, price);
    return card;
}

export function renderProducts(container, products) {
    const fragment = document.createDocumentFragment();
    products.forEach((product) => {
        fragment.appendChild(createProductCard(product));
    });

    container.replaceChildren(fragment);
}

export function toggleEmptyState(emptyElement, isEmpty) {
    emptyElement.classList.toggle('hidden', !isEmpty);
}

export function updateCounter(counterElement, count) {
    counterElement.textContent = `Найдено товаров: ${count}`;
}
