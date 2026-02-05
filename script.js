const form = document.getElementById('search-form');
const input = document.getElementById('username');
const errorEl = document.getElementById('error');
const loadingEl = document.getElementById('loading');
const resultEl = document.getElementById('result');
const historyList = document.getElementById('history-list');

function setLoading(isLoading) {
  loadingEl.hidden = !isLoading;
}

function showError(message) {
  errorEl.textContent = message || '';
}

function sanitizeUsername(value) {
  if (!value) return '';
  let v = value.trim();
  while (v.endsWith('.') || v.endsWith(',') || v.endsWith(';') || v.endsWith(':')) {
    v = v.slice(0, -1);
  }
  return v;
}

function renderUser(user) {
  const name = user.name || 'Без имени';
  const login = user.login || '';
  const bio = user.bio || 'Био отсутствует';
  const repos = user.public_repos ?? 0;
  const followers = user.followers ?? 0;
  const avatar = user.avatar_url || '';
  const url = user.html_url || '#';
  resultEl.innerHTML = `
    <article class="user-card">
      <img class="avatar" src="${avatar}" alt="${login}">
      <div>
        <div class="card-header">
          <div>
            <div class="name">${name}</div>
            <div class="login">@${login}</div>
          </div>
          <div class="actions">
            <a class="link" href="${url}" target="_blank" rel="noopener noreferrer">Открыть профиль</a>
          </div>
        </div>
        <div class="bio">${bio}</div>
        <div class="stats">
          <div class="stat">Репозитории: ${repos}</div>
          <div class="stat">Подписчики: ${followers}</div>
        </div>
      </div>
    </article>
  `;
}

async function searchUser(username) {
  const clean = sanitizeUsername(username);
  if (!clean) {
    showError('Введите имя пользователя');
    resultEl.innerHTML = '';
    return;
  }
  showError('');
  setLoading(true);
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`);
    if (!res.ok) {
      if (res.status === 404) {
        showError('Пользователь не найден');
        resultEl.innerHTML = '';
      } else {
        showError(`Ошибка запроса: ${res.status}`);
        resultEl.innerHTML = '';
      }
      return;
    }
    const user = await res.json();
    renderUser(user);
    pushHistory(clean);
    renderHistory();
  } catch (e) {
    showError('Сетевой сбой. Попробуйте позже.');
    resultEl.innerHTML = '';
  } finally {
    setLoading(false);
  }
}

function getHistory() {
  try {
    const raw = localStorage.getItem('gh-user-history');
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function pushHistory(username) {
  const arr = getHistory();
  const withoutDup = [username, ...arr.filter((u) => u !== username)];
  const sliced = withoutDup.slice(0, 5);
  localStorage.setItem('gh-user-history', JSON.stringify(sliced));
}

function renderHistory() {
  const arr = getHistory();
  historyList.innerHTML = '';
  arr.forEach((u) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    li.className = 'history-item';
    btn.type = 'button';
    btn.textContent = u;
    btn.addEventListener('click', () => {
      input.value = u;
      searchUser(u);
    });
    li.appendChild(btn);
    historyList.appendChild(li);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  searchUser(input.value);
});

document.addEventListener('DOMContentLoaded', () => {
  renderHistory();
});
