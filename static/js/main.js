// Функция для показа страницы
function showPage(pageId) {
    // Скрыть все страницы
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });

    // Показать выбранную страницу
    const activePage = document.getElementById(pageId);
    if (activePage) {
        activePage.classList.add('active');
    }

    // Обновить активный пункт меню
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('href') === `#${pageId}`) {
            item.classList.add('active');
        }
    });

    // Закрыть сайдбар на мобильных устройствах
    closeSideBar();
}

// Функции для сайдбара
function openSideBar() {
    document.getElementById('side-bar').classList.add('open');
}

function closeSideBar() {
    document.getElementById('side-bar').classList.remove('open');
}

// Обработчик отправки формы
document.addEventListener('DOMContentLoaded', function () {
    const contactForm = document.getElementById('contact-form');

    if (contactForm) {
        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();
            sendForm();
        });
    }
});

// Функция отправки формы
function sendForm() {
    const form = document.getElementById('contact-form');
    const formData = new FormData(form);

    // Собираем данные формы в объект
    const data = {
        name: formData.get('name'),
        email: formData.get('email'),
        subject: formData.get('subject'),
        message: formData.get('message')
    };

    // В реальном приложении здесь был бы fetch запрос к серверу
    console.log('Данные формы:', data);

    // Показываем уведомление об успешной отправке
    alert('Сообщение отправлено! Я свяжусь с вами в ближайшее время.');

    // Очищаем форму
    form.reset();
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function () {
    // Показываем главную страницу по умолчанию
    showPage('home');

    // Обработчик для закрытия сайдбара при клике вне его
    document.addEventListener('click', function (e) {
        const sideBar = document.getElementById('side-bar');
        const menuIcon = document.querySelector('.menu-icon');

        if (sideBar.classList.contains('open') &&
            !sideBar.contains(e.target) &&
            e.target !== menuIcon) {
            closeSideBar();
        }
    });
});
// Добавьте этот код в main.js после существующего кода

// Функция для загрузки событий на главной странице
async function loadHomeCalendar() {
    try {
        console.log('Загрузка календаря для главной страницы...');

        // Загружаем события через API
        const response = await fetch('/api/events');
        const data = await response.json();

        if (data.success) {
            console.log('События загружены:', data.events.length);
            displayHomeEvents(data.events);
        }
    } catch (error) {
        console.error('Ошибка загрузки событий:', error);
        displayHomeEvents([]);
    }
}

// Функция для отображения событий на главной странице
function displayHomeEvents(events) {
    const eventsList = document.getElementById('home-events-list');
    if (!eventsList) return;

    if (events.length === 0) {
        eventsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-alt"></i>
                <p>Нет предстоящих событий</p>
                <p>Будьте первым, кто добавит событие!</p>
            </div>
        `;
        return;
    }

    // Ограничиваем количество событий для показа
    const upcomingEvents = events.slice(0, 5);

    eventsList.innerHTML = '';

    upcomingEvents.forEach(event => {
        const eventElement = createHomeEventElement(event);
        eventsList.appendChild(eventElement);
    });
}

// Функция для создания элемента события
function createHomeEventElement(event) {
    const div = document.createElement('div');
    div.className = 'event-item-home';

    const startDate = new Date(event.start_date);
    const formattedDate = startDate.toLocaleDateString('ru-RU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
    });

    // Иконка в зависимости от типа события
    const eventIcons = {
        'subotnik': 'fas fa-broom',
        'meeting': 'fas fa-users',
        'holiday': 'fas fa-glass-cheers',
        'payment': 'fas fa-credit-card',
        'repair': 'fas fa-tools'
    };

    const eventColors = {
        'subotnik': '#10b981',
        'meeting': '#3b82f6',
        'holiday': '#f59e0b',
        'payment': '#ef4444',
        'repair': '#8b5cf6'
    };

    const iconClass = eventIcons[event.type] || 'fas fa-calendar';
    const eventColor = eventColors[event.type] || '#6b7280';

    div.innerHTML = `
        <div class="event-date-home">
            <i class="fas fa-calendar-day" style="color: ${eventColor}"></i>
            <span>${formattedDate}</span>
            <span style="margin-left: auto;">
                <i class="${iconClass}"></i>
                ${event.type === 'subotnik' ? 'Субботник' :
                  event.type === 'meeting' ? 'Встреча' :
                  event.type === 'holiday' ? 'Праздник' :
                  event.type === 'payment' ? 'Оплата' : 'Ремонт'}
            </span>
        </div>
        <div class="event-title-home">${event.title}</div>
        ${event.location ? `
            <div class="event-location-home">
                <i class="fas fa-map-marker-alt"></i>
                ${event.location}
            </div>
        ` : ''}
    `;

    // Добавляем обработчик клика для просмотра деталей
    div.addEventListener('click', () => {
        showEventDetails(event);
    });

    div.style.cursor = 'pointer';

    return div;
}

// Функция для показа деталей события
function showEventDetails(event) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'block';

    const startDate = new Date(event.start_date);
    const formattedDate = startDate.toLocaleDateString('ru-RU', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">
                <h3>${event.title}</h3>
                <span class="close-modal" onclick="this.parentElement.parentElement.parentElement.remove()">&times;</span>
            </div>
            <div class="modal-body">
                <div class="event-details">
                    <p><strong><i class="fas fa-calendar"></i> Дата:</strong> ${formattedDate}</p>
                    ${event.location ? `<p><strong><i class="fas fa-map-marker-alt"></i> Место:</strong> ${event.location}</p>` : ''}
                    ${event.description ? `<p><strong><i class="fas fa-info-circle"></i> Описание:</strong> ${event.description}</p>` : ''}
                    <p><strong><i class="fas fa-tag"></i> Тип:</strong>
                        ${event.type === 'subotnik' ? 'Субботник' :
                          event.type === 'meeting' ? 'Встреча с УК' :
                          event.type === 'holiday' ? 'Праздник' :
                          event.type === 'payment' ? 'Срок оплаты' : 'Ремонтные работы'}
                    </p>
                </div>
                <div class="modal-actions">
                    <button class="btn btn-secondary" onclick="this.parentElement.parentElement.parentElement.remove()">
                        Закрыть
                    </button>
                    <a href="${window.location.origin}/events" class="btn btn-primary">
                        <i class="fas fa-calendar-alt"></i> Весь календарь
                    </a>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Закрытие по клику вне модального окна
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Функция для показа формы добавления события
function showAddEventForm() {
    // Проверяем авторизацию
    fetch('/api/current_user')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Пользователь авторизован - переходим на страницу событий
                window.location.href = '/events';
            } else {
                // Пользователь не авторизован - показываем форму входа
                alert('Для добавления события необходимо войти в систему');
                window.location.href = '/personal';
            }
        })
        .catch(error => {
            console.error('Ошибка проверки авторизации:', error);
            window.location.href = '/personal';
        });
}

// Инициализация календаря при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    // Загружаем события для главной страницы
    loadHomeCalendar();

    // Обновляем события каждые 5 минут
    setInterval(loadHomeCalendar, 5 * 60 * 1000);

    // Обработчик для закрытия модальных окон
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('close-modal')) {
            e.target.closest('.modal').remove();
        }
    });
});