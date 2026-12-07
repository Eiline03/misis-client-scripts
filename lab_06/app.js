const NAME_MIN = 2;
const NAME_MAX = 30;
const COMMENT_MIN = 1;
const COMMENT_MAX = 200;

const form = document.getElementById('comment-form');
const nameInput = document.getElementById('name-input');
const commentInput = document.getElementById('comment-input');
const errorMessage = document.getElementById('error-message');
const commentsList = document.getElementById('comments-list');
const counter = document.getElementById('counter');
const emptyState = document.getElementById('empty-state');

const comments = [];

function showErr(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
}

function hideErr() {
    errorMessage.textContent = '';
    errorMessage.classList.add('hidden');
}

function validate(name, comment) {
    if (name.length < NAME_MIN || name.length > NAME_MAX) {
        return `Имя должно содержать от ${NAME_MIN} до ${NAME_MAX} символов.`;
    }

    if (comment.length < COMMENT_MIN || comment.length > COMMENT_MAX) {
        return `Комментарий должен содержать от ${COMMENT_MIN} до ${COMMENT_MAX} символов.`;
    }

    return null;
}

function formatDate(date) {
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function createCommentElement(comment) {
    const item = document.createElement('li');
    item.className = 'comment-item';
    item.dataset.id = String(comment.id);

    const body = document.createElement('div');
    body.className = 'comment-body';

    const meta = document.createElement('p');
    meta.className = 'comment-meta';

    const author = document.createElement('span');
    author.className = 'comment-author';
    author.textContent = comment.name;

    const dateSpan = document.createElement('span');
    dateSpan.textContent = ` · ${formatDate(comment.createdAt)}`;

    meta.append(author, dateSpan);

    const text = document.createElement('p');
    text.className = 'comment-text';
    text.textContent = comment.text;

    body.append(meta, text);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => removeComment(comment.id));

    item.append(body, deleteBtn);
    return item;
}

function updateList() {
    const fragment = document.createDocumentFragment();
    comments.forEach((comment) => {
        fragment.appendChild(createCommentElement(comment));
    });

    commentsList.replaceChildren(fragment);
    counter.textContent = `Всего: ${comments.length}`;
    emptyState.classList.toggle('hidden', comments.length > 0);
}

function addComment(name, text) {
    const comment = {
        id: Date.now() + Math.random(),
        name,
        text,
        createdAt: new Date()
    };
    comments.unshift(comment);
    updateList();
}

function removeComment(id) {
    const index = comments.findIndex((c) => c.id === id);
    if (index === -1)
        return;

    comments.splice(index, 1);
    updateList();
}

function handleSubmit(event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const comment = commentInput.value.trim();

    const error = validate(name, comment);
    if (error) {
        showErr(error);
        return;
    }

    hideErr();
    addComment(name, comment);

    form.reset();
    nameInput.focus();
}

form.addEventListener('submit', handleSubmit);
updateList();
