// static/js/events.js

document.addEventListener('DOMContentLoaded', function() {
    // Инициализация календаря
    const calendarEl = document.getElementById('calendar');
    const calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'dayGridMonth',
        locale: 'ru',
        headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
        },
        buttonText: {
            today: 'Сегодня',
            month: 'Месяц',
            week: 'Неделя',
            day: 'День'
        },
        events: [
            {
                title: 'Общий субботник',
                start: new Date(new Date().getFullYear(), new Date().getMonth(), 15),
                end: new Date(new Date().getFullYear(), new Date().getMonth(), 15, 14),
                color: '#10b981',
                extendedProps: {
                    type: 'subotnik',
                    location: 'Двор дома №15',
                    description: 'Уборка территории, посадка цветов'
                }
            },
            {
                title: 'Встреча с УК',
                start: new Date(new Date().getFullYear(), new Date().getMonth(), 20, 18),
                end: new Date(new Date().getFullYear(), new Date().getMonth(), 20, 20),
                color: '#3b82f6',
                extendedProps: {
                    type: 'meeting',
                    location: 'Клубная комната',
                    description: 'Обсуждение планов на следующий квартал'
                }
            },
            {
                title: 'Срок оплаты за ЖКУ',
                start: new Date(new Date().getFullYear(), new Date().getMonth(), 10),
                color: '#ef4444',
                extendedProps: {
                    type: 'payment',
                    description: 'Крайний срок оплаты коммунальных услуг'
                }
            },
            {
                title: 'Новогодний праздник',
                start: new Date(new Date().getFullYear(), 11, 31, 19),
                end: new Date(new Date().getFullYear(), 11, 31, 23),
                color: '#f59e0b',
                extendedProps: {
                    type: 'holiday',
                    location: 'Двор дома',
                    description: 'Новогодняя ёлка для детей'
                }
            }
        ],
        eventClick: function(info) {
            showEventDetails(info.event);
        },
        eventMouseEnter: function(info) {
            info.el.style.cursor = 'pointer';
        }
    });

    calendar.render();

    // Загрузка ближайших событий
    loadUpcomingEvents();

    // Управление событиями
    document.getElementById('add-event-btn').addEventListener('click', function() {
        document.getElementById('add-event-form').style.display = 'block';
        this.style.display = 'none';
    });

    document.getElementById('cancel-event-btn').addEventListener('click', function() {
        document.getElementById('add-event-form').style.display = 'none';
        document.getElementById('add-event-btn').style.display = 'block';
        document.getElementById('event-form').reset();
    });

    // Обработка формы добавления события
    document.getElementById('event-form').addEventListener('submit', function(e) {
        e.preventDefault();

        const eventData = {
            title: document.getElementById('event-title').value,
            type: document.getElementById('event-type').value,
            start: document.getElementById('event-start').value,
            end: document.getElementById('event-end').value,
            description: document.getElementById('event-description').value,
            location: document.getElementById('event-location').value
        };

        addEventToCalendar(eventData);

        // Скрываем форму
        document.getElementById('add-event-form').style.display = 'none';
        document.getElementById('add-event-btn').style.display = 'block';
        this.reset();
    });

    // Фильтры событий
    document.getElementById('show-subotniki').addEventListener('click', function(e) {
        e.preventDefault();
        filterEvents('subotnik');
    });

    document.getElementById('show-meetings').addEventListener('click', function(e) {
        e.preventDefault();
        filterEvents('meeting');
    });

    document.getElementById('show-payments').addEventListener('click', function(e) {
        e.preventDefault();
        filterEvents('payment');
    });

    // Функция добавления события в календарь
    function addEventToCalendar(eventData) {
        const colors = {
            'subotnik': '#10b981',
            'meeting': '#3b82f6',
            'holiday': '#f59e0b',
            'payment': '#ef4444',
            'repair': '#8b5cf6'
        };

        calendar.addEvent({
            title: eventData.title,
            start: eventData.start,
            end: eventData.end,
            color: colors[eventData.type] || '#3b82f6',
            extendedProps: {
                type: eventData.type,
                description: eventData.description,
                location: eventData.location
            }
        });

        // Добавляем в список ближайших событий
        addToUpcomingEvents(eventData);

        // Показываем уведомление
        showNotification('Событие добавлено в календарь!', 'success');
    }

    // Функция показа деталей события
    function showEventDetails(event) {
        const modal = document.getElementById('event-detail-modal');
        const startDate = new Date(event.start);
        const endDate = event.end ? new Date(event.end) : null;

        document.getElementById('event-detail-title').textContent = event.title;
        document.getElementById('event-detail-date').textContent =
            `${startDate.toLocaleDateString('ru-RU')} ${startDate.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'})}` +
            (endDate ? ` - ${endDate.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'})}` : '');

        document.getElementById('event-detail-location').textContent =
            event.extendedProps.location || 'Не указано';
        document.getElementById('event-detail-description').textContent =
            event.extendedProps.description || 'Описание отсутствует';

        // Кнопка "Добавить в мой календарь"
        document.getElementById('add-to-calendar-btn').onclick = function() {
            addToPersonalCalendar(event);
        };

        modal.style.display = 'block';
    }

    // Функция добавления в персональный календарь
    function addToPersonalCalendar(event) {
        // Здесь можно интегрировать с Google Calendar, Outlook и т.д.
        // Пока просто сохраняем в localStorage
        const personalEvents = JSON.parse(localStorage.getItem('personalEvents') || '[]');

        personalEvents.push({
            title: event.title,
            start: event.start.toISOString(),
            end: event.end ? event.end.toISOString() : null,
            description: event.extendedProps.description,
            location: event.extendedProps.location
        });

        localStorage.setItem('personalEvents', JSON.stringify(personalEvents));

        showNotification('Событие добавлено в ваш календарь!', 'success');

        // Закрываем модальное окно
        document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
    }

    // Функция загрузки ближайших событий
    function loadUpcomingEvents() {
        const today = new Date();
        const upcoming = document.getElementById('upcoming-events-list');

        // Получаем события из календаря
        const events = calendar.getEvents();

        // Фильтруем ближайшие (в течение 30 дней)
        const upcomingEvents = events.filter(event => {
            const eventDate = new Date(event.start);
            const diffTime = eventDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays >= 0 && diffDays <= 30;
        });

        // Сортируем по дате
        upcomingEvents.sort((a, b) => new Date(a.start) - new Date(b.start));

        // Отображаем
        if (upcomingEvents.length === 0) {
            upcoming.innerHTML = `
                <div class="empty-state">
                    <i class="far fa-calendar"></i>
                    <p>Ближайшие события отсутствуют</p>
                </div>
            `;
            return;
        }

        upcoming.innerHTML = '';
        upcomingEvents.slice(0, 5).forEach(event => {
            const eventDate = new Date(event.start);
            const eventCard = document.createElement('div');
            eventCard.className = 'upcoming-event-card';
            eventCard.innerHTML = `
                <div class="event-date-badge">
                    ${eventDate.toLocaleDateString('ru-RU')}
                </div>
                <h4>${event.title}</h4>
                <p>${event.extendedProps.description || ''}</p>
                <small><i class="fas fa-map-marker-alt"></i> ${event.extendedProps.location || 'Место уточняется'}</small>
            `;

            eventCard.addEventListener('click', () => showEventDetails(event));
            upcoming.appendChild(eventCard);
        });
    }

    // Функция добавления в список ближайших событий
    function addToUpcomingEvents(eventData) {
        const upcoming = document.getElementById('upcoming-events-list');
        const eventCard = document.createElement('div');
        eventCard.className = 'upcoming-event-card';
        eventCard.innerHTML = `
            <div class="event-date-badge">
                ${new Date(eventData.start).toLocaleDateString('ru-RU')}
            </div>
            <h4>${eventData.title}</h4>
            <p>${eventData.description || ''}</p>
            <small><i class="fas fa-map-marker-alt"></i> ${eventData.location || 'Место уточняется'}</small>
        `;

        upcoming.prepend(eventCard);
    }

    // Функция фильтрации событий
    function filterEvents(type) {
        const events = calendar.getEvents();

        events.forEach(event => {
            if (event.extendedProps.type === type) {
                event.setProp('display', 'auto');
            } else {
                event.setProp('display', 'none');
            }
        });

        showNotification(`Показаны только события: ${getEventTypeName(type)}`, 'info');
    }

    // Вспомогательная функция
    function getEventTypeName(type) {
        const names = {
            'subotnik': 'Субботники',
            'meeting': 'Встречи с УК',
            'holiday': 'Праздники',
            'payment': 'Сроки оплат',
            'repair': 'Ремонтные работы'
        };
        return names[type] || type;
    }

    // Функция показа уведомлений
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        `;

        document.body.appendChild(notification);

        setTimeout(() => notification.classList.add('show'), 10);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 5000);

        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        });
    }
});