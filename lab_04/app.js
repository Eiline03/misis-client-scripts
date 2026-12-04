const STORAGE_KEY = "readingList";
const FILTER_KEY = "readingFilter";
const DRAFT_KEY = "readingDraft";

let books = [
    {
        id: "1",
        title: "Мастер и Маргарита",
        read: true
    },
    {
        id: "2",
        title: "Преступление и наказание",
        read: false
    },
    {
        id: "3",
        title: "1984",
        read: false
    }
];

let currentFilter = "all";

const form = document.getElementById("bookForm");
const input = document.getElementById("bookInput");
const list = document.getElementById("bookList");
const message = document.getElementById("message");
const filterButtons = document.querySelectorAll(".filter");

// Работа с сообщения
function showMsg(msg) {
    message.textContent = msg;
}

function clearMsg() {
    message.textContent = "";
}


// Валидация
function isValidBook(book) {
    return book &&
        typeof book.id === "string" &&
        typeof book.title === "string" &&
        book.title.trim() !== "" &&
        typeof book.read === "boolean";
}


// Работа с LocalStorage
function loadBooks() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved === null) {
            saveBooks();
            return;
        }

        const parsed = JSON.parse(saved);

        if (!Array.isArray(parsed) || !parsed.every(isValidBook)) {
            throw new Error("Некорректный формат списка");
        }

        books = parsed;
    } catch (err) {
        books = [];
        showMsg("Не удалось прочитать сохранённый список. Открыт пустой список.");
    }
}

function saveBooks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch (err) {
        showMsg("Не удалось сохранить список. Работа продолжается в памяти.");
    }
}


// Работа с фильтром
function loadFilter() {
    try {
        const saved = localStorage.getItem(FILTER_KEY);

        if (["all", "read", "unread"].includes(saved)) {
            currentFilter = saved;
        } else {
            currentFilter = "all"
        }
    } catch (err) {
        currentFilter = "all";
        showMsg("Не удалось прочитать сохранённый фильтр.");
    }
}

function saveFilter() {
    try {
        localStorage.setItem(FILTER_KEY, currentFilter);
    } catch (err) {
        showMsg("Не удалось сохранить выбранный фильтр.");
    }
}

function getFilteredBooks() {
    if (currentFilter === "read") {
        return books.filter(book => book.read);
    }

    if (currentFilter === "unread") {
        return books.filter(book => !book.read);
    }

    return books;
}


// Работа с черновиками
function loadDraft() {
    try {
        const draft = sessionStorage.getItem(DRAFT_KEY);

        if (draft !== null) {
            input.value = draft;
        } else {
            input.value = "";
        }
    } catch (err) {
        showMsg("Не удалось восстановить черновик.");
    }
}

function saveDraft() {
    try {
        if (input.value.length > 0) {
            sessionStorage.setItem(DRAFT_KEY, input.value);
        } else {
            sessionStorage.removeItem(DRAFT_KEY);
        }
    } catch (err) {
        showMsg("Не удалось сохранить черновик.");
    }
}

function removeDraft() {
    try {
        sessionStorage.removeItem(DRAFT_KEY);
    } catch (err) {
        showMsg("Не удалось удалить черновик.");
    }
}


// Рендер
function render() {
    list.textContent = "";

    filterButtons.forEach(button => {
        button.classList.toggle("active", button.dataset.filter === currentFilter);
    });

    const visibleBooks = getFilteredBooks();
    if (visibleBooks.length === 0) {
        const empty = document.createElement("li");

        empty.className = "empty";
        empty.textContent = "В этом режиме записей нет.";

        list.appendChild(empty);

        return;
    }

    visibleBooks.forEach(book => {
        const item = document.createElement("li");
        item.className = "book-item";
        if (book.read) {
            item.classList.add("read");
        }

        const title = document.createElement("span");
        title.className = "book-title";
        title.textContent = book.title;

        const toggleButton = document.createElement("button");
        toggleButton.type = "button";
        toggleButton.className = "toggle";
        toggleButton.dataset.action = "toggle";
        toggleButton.dataset.id = book.id;
        toggleButton.textContent = book.read ? "Отметить для прочтения" : "Отметить как прочитанное";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = book.id;
        deleteButton.textContent = "Удалить";

        item.append(title, toggleButton, deleteButton);

        list.appendChild(item);
    });
}


// Работа с записями
function getNextId(records) {
    if (records.length === 0)
        return "1";

    const maxId = Math.max(...records.map(r => r.id));
    return String(maxId + 1);
}

function addBook(title) {
    const book = {
        id: getNextId(books),
        title: title,
        read: false
    };

    books.push(book);

    saveBooks();
    render();
}

function toggleBook(book) {
    book.read = !book.read;
}

function deleteBook(id) {
    books = books.filter(function (book) {
        return book.id !== id;
    });
}


// Хендлеры
function handleSubmit(event) {
    event.preventDefault();

    const title = input.value.trim();

    if (!title) {
        showMsg("Введите название книги.");
        return;
    }

    addBook(title);

    input.value = "";

    removeDraft();
    clearMsg();

    input.focus();
}

function handleInput() {
    saveDraft();
}

function handleFilterClick(event) {
    currentFilter = event.currentTarget.dataset.filter;

    saveFilter();
    render();
    clearMsg();
}

function handleListClick(event) {
    const button = event.target.closest("button");

    if (!button) {
        return;
    }

    const id = button.dataset.id;
    const action = button.dataset.action;

    const book = books.find(function (item) {
        return item.id === id;
    });

    if (!book) {
        return;
    }

    if (action === "toggle") {
        toggleBook(book);
    }

    if (action === "delete") {
        deleteBook(id);
    }

    saveBooks();
    render();
}


// EventListener
form.addEventListener("submit", handleSubmit);
input.addEventListener("input", handleInput);
filterButtons.forEach(function (button) {
    button.addEventListener("click", handleFilterClick);
});
list.addEventListener("click", handleListClick);


// Запуск
loadBooks();
loadFilter();
loadDraft();
render();