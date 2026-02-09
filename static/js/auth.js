// static/js/auth.js

// Функция для переключения между вкладками входа и регистрации
function showAuthTab(tabName) {
    // Переключение активной вкладки
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.classList.remove('active');
    });

    // Добавляем active класс выбранной вкладке
    const tabs = document.querySelectorAll('.auth-tab');
    if (tabName === 'login') {
        tabs[0].classList.add('active');
    } else {
        tabs[1].classList.add('active');
    }

    // Переключение форм
    document.getElementById('login-form').style.display = tabName === 'login' ? 'block' : 'none';
    document.getElementById('register-form').style.display = tabName === 'register' ? 'block' : 'none';
}

// Обработка формы входа
document.getElementById('login-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    // Валидация
    if (!email || !password) {
        alert('Пожалуйста, заполните все поля');
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (data.success) {
            // Показываем личный кабинет
            showPersonalCabinet(data.user);
        } else {
            alert('Ошибка входа: ' + data.error);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка при входе. Проверьте подключение к серверу.');
    }
});

// Обработка формы регистрации
document.getElementById('register-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();

    const userData = {
        name: document.getElementById('register-name').value,
        email: document.getElementById('register-email').value,
        phone: document.getElementById('register-phone').value,
        address: document.getElementById('register-address').value,
        password: document.getElementById('register-password').value,
        confirm: document.getElementById('register-confirm').value
    };

    // Валидация на клиенте
    const requiredFields = ['name', 'email', 'phone', 'address', 'password', 'confirm'];
    for (const field of requiredFields) {
        if (!userData[field]) {
            alert(`Пожалуйста, заполните поле: ${field}`);
            return;
        }
    }

    if (userData.password !== userData.confirm) {
        alert('Пароли не совпадают!');
        return;
    }

    if (userData.password.length < 6) {
        alert('Пароль должен содержать минимум 6 символов!');
        return;
    }

    // Проверка email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email)) {
        alert('Пожалуйста, введите корректный email адрес');
        return;
    }

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Регистрация успешна! Вы вошли в систему.');
            // Показываем личный кабинет
            showPersonalCabinet(data.user);
        } else {
            alert('Ошибка регистрации: ' + data.error);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка при регистрации. Проверьте подключение к серверу.');
    }
});

// Проверка авторизации при загрузке страницы
document.addEventListener('DOMContentLoaded', async function() {
    try {
        const response = await fetch('/api/current_user');
        const data = await response.json();

        if (data.success) {
            // Пользователь уже авторизован, показываем личный кабинет
            showPersonalCabinet(data.user);
        }
    } catch (error) {
        console.error('Ошибка при проверке авторизации:', error);
        // Ошибка 401 нормальна для неавторизованных пользователей
        if (error.status !== 401) {
            console.error('Неожиданная ошибка:', error);
        }
    }
});

// Функция показа личного кабинета
function showPersonalCabinet(user) {
    const authContainer = document.getElementById('auth-container');
    const personalContainer = document.getElementById('personal-container');

    if (authContainer && personalContainer) {
        authContainer.style.display = 'none';
        personalContainer.style.display = 'block';

        // Устанавливаем приветствие
        const greeting = document.getElementById('user-greeting');
        if (greeting) {
            greeting.textContent = `Добро пожаловать, ${user.name || user.full_name}!`;
        }

        // Заполняем форму профиля
        if (document.getElementById('profile-name')) {
            document.getElementById('profile-name').value = user.name || user.full_name || '';
            document.getElementById('profile-email').value = user.email || '';
            document.getElementById('profile-phone').value = user.phone || '';
            document.getElementById('profile-address').value = user.address || '';
        }

        // Обновляем статус аккаунта
        if (document.getElementById('account-status')) {
            document.getElementById('account-status').textContent = 'Активен';
        }
    }
}

// Функция для переключения секций в личном кабинете
async function showSection(sectionId) {
    // Скрываем все секции
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Убираем активный класс у всех ссылок
    document.querySelectorAll('.sidebar-link').forEach(link => {
        link.classList.remove('active');
    });

    // Показываем выбранную секцию
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add('active');
    }

    // Делаем активной соответствующую ссылку
    const activeLink = document.querySelector(`.sidebar-link[onclick*="${sectionId}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }

    // Если открываем профиль, загружаем актуальные данные
    if (sectionId === 'profile') {
        await loadUserData();
    }
}

// Функция для загрузки данных пользователя
async function loadUserData() {
    try {
        console.log('Загрузка данных пользователя...');

        // Загружаем текущего пользователя
        const response = await fetch('/api/current_user');
        const data = await response.json();

        if (data.success) {
            // Обновляем поля формы профиля
            if (document.getElementById('profile-name')) {
                document.getElementById('profile-name').value = data.user.full_name || '';
                document.getElementById('profile-email').value = data.user.email || '';
                document.getElementById('profile-phone').value = data.user.phone || '';
                document.getElementById('profile-address').value = data.user.address || '';
            }

            // Обновляем приветствие
            const greeting = document.getElementById('user-greeting');
            if (greeting && data.user.full_name) {
                greeting.textContent = `Добро пожаловать, ${data.user.full_name}!`;
            }
        }

        // Загрузка статистики (если нужно)
        await loadUserStats();

    } catch (error) {
        console.error('Ошибка загрузки данных:', error);
    }
}

// Загрузка статистики пользователя
async function loadUserStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();

        if (data.success) {
            console.log('Статистика загружена:', data.stats);
        }
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
    }
}

// Функция выхода
async function logout() {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });

        const data = await response.json();

        if (data.success) {
            // Перезагружаем страницу для показа формы входа
            window.location.reload();
        }
    } catch (error) {
        console.error('Ошибка выхода:', error);
    }
}

// Обработка формы профиля
document.getElementById('profile-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();

    const userData = {
        name: document.getElementById('profile-name').value,
        email: document.getElementById('profile-email').value,
        phone: document.getElementById('profile-phone').value,
        address: document.getElementById('profile-address').value
    };

    // Валидация
    if (!userData.name || !userData.email) {
        alert('Пожалуйста, заполните обязательные поля: ФИО и Email');
        return;
    }

    try {
        const response = await fetch('/api/update_profile', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Изменения профиля сохранены!');

            // Обновляем приветствие
            const greeting = document.getElementById('user-greeting');
            if (greeting && userData.name) {
                greeting.textContent = `Добро пожаловать, ${userData.name}!`;
            }

            console.log('Профиль обновлен:', data.user);
        } else {
            alert('Ошибка сохранения: ' + data.error);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка при сохранении. Проверьте подключение к серверу.');
    }
});

// Обработка формы показаний счетчиков
document.getElementById('meters-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();

    const waterMeter = document.getElementById('water-meter').value;
    const hotWaterMeter = document.getElementById('hot-water-meter').value;
    const electricityMeter = document.getElementById('electricity-meter').value;

    if (!waterMeter || !hotWaterMeter || !electricityMeter) {
        alert('Пожалуйста, заполните все показания счетчиков');
        return;
    }

    // Проверка на корректность значений
    if (parseFloat(waterMeter) < 0 || parseFloat(hotWaterMeter) < 0 || parseFloat(electricityMeter) < 0) {
        alert('Показания не могут быть отрицательными');
        return;
    }

    // Имитация отправки данных
    setTimeout(() => {
        alert('Показания успешно переданы! Спасибо.');

        // Очищаем форму
        resetMetersForm();
    }, 500);
});

// Функция очистки формы счетчиков
function resetMetersForm() {
    document.getElementById('water-meter').value = '';
    document.getElementById('hot-water-meter').value = '';
    document.getElementById('electricity-meter').value = '';
}

// Инициализация при загрузке страницы
function init() {
    // Устанавливаем текущую дату для формы платежей (если нужно)
    const today = new Date().toLocaleDateString('ru-RU');

    // Инициализация быстрых кнопок оплаты
    document.querySelectorAll('.payment-option').forEach(button => {
        button.addEventListener('click', function() {
            const method = this.querySelector('i').className;
            alert(`Выбран способ оплаты: ${this.textContent.trim()}`);
        });
    });
}

// Вызываем инициализацию при загрузке DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
// Добавить в конец auth.js или создать новый файл reminders.js

async function loadPaymentReminders() {
    try {
        const response = await fetch('/api/payment_reminders');
        const data = await response.json();

        const remindersList = document.getElementById('reminders-list');
        if (!remindersList) return;

        if (data.success && data.reminders.length > 0) {
            remindersList.innerHTML = '';

            data.reminders.forEach(reminder => {
                const reminderCard = createReminderCard(reminder);
                remindersList.appendChild(reminderCard);
            });
        } else {
            remindersList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check-circle"></i>
                    <p>Нет предстоящих платежей</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Ошибка загрузки напоминаний:', error);
    }
}

function createReminderCard(reminder) {
    const card = document.createElement('div');
    card.className = 'reminder-card';

    const dueDate = new Date(reminder.due_date);
    const today = new Date();
    const daysLeft = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

    // Определяем тип уведомления
    if (daysLeft <= 3) {
        card.classList.add('urgent');
    } else if (daysLeft <= 7) {
        card.classList.add('warning');
    } else {
        card.classList.add('info');
    }

    card.innerHTML = `
        <div class="reminder-content">
            <h4>${reminder.title}</h4>
            <p>${reminder.description}</p>
            <div class="reminder-date">
                <i class="far fa-calendar"></i>
                <span>До ${dueDate.toLocaleDateString('ru-RU')} (осталось ${daysLeft} ${getDaysWord(daysLeft)})</span>
            </div>
        </div>
        <div class="reminder-amount">${reminder.amount.toLocaleString('ru-RU')} ₽</div>
        <div class="reminder-actions">
            <button class="btn btn-sm btn-primary" onclick="payNow(${reminder.amount}, '${reminder.title}')">
                <i class="fas fa-credit-card"></i> Оплатить
            </button>
        </div>
    `;

    return card;
}

function getDaysWord(days) {
    if (days % 10 === 1 && days % 100 !== 11) return 'день';
    if (days % 10 >= 2 && days % 10 <= 4 && (days % 100 < 10 || days % 100 >= 20)) return 'дня';
    return 'дней';
}

function payNow(amount, title) {
    showSection('payments');
    // Здесь можно добавить логику для автоматического заполнения формы оплаты
    showNotification(`Переход к оплате: ${title} на сумму ${amount} ₽`, 'info');
}

// Добавить вызов в функцию showSection в auth.js
// После строки "activeLink.classList.add('active');" добавить:
if (sectionId === 'dashboard') {
    loadPaymentReminders();
}