import { products } from './data.js';
import {
    getCategories,
    fillCategorySelect,
    filterProducts,
    sortProducts,
    renderProducts,
    toggleEmptyState,
    updateCounter
} from './ui.js';

const searchInput = document.getElementById('search-input');
const categorySelect = document.getElementById('category-select');
const sortSelect = document.getElementById('sort-select');
const productList = document.getElementById('product-list');
const emptyState = document.getElementById('empty-state');
const counter = document.getElementById('counter');

const state = {
    search: '',
    category: 'all',
    sort: 'none'
};

function render() {
    const filtered = filterProducts(products, state);
    const sorted = sortProducts(filtered, state.sort);

    renderProducts(productList, sorted);
    toggleEmptyState(emptyState, sorted.length === 0);
    updateCounter(counter, sorted.length);
}

function handleSearch(event) {
    state.search = event.target.value;
    render();
}

function handleCategoryChange(event) {
    state.category = event.target.value;
    render();
}

function handleSortChange(event) {
    state.sort = event.target.value;
    render();
}

function init() {
    fillCategorySelect(categorySelect, getCategories(products));

    searchInput.addEventListener('input', handleSearch);
    categorySelect.addEventListener('change', handleCategoryChange);
    sortSelect.addEventListener('change', handleSortChange);

    render();
}

init();
