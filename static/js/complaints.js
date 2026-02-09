// ЗАМЕНИТЕ ВЕСЬ СОДЕРЖИМЫЙ ФАЙЛ complaints.js на этот код:

let isSubmitting = false; // Флаг для предотвращения двойной отправки

document.addEventListener('DOMContentLoaded', function() {
    console.log('Complaints system initializing...');

    // Загружаем статистику
    loadStats();

    // Загружаем обращения
    loadComplaints();

    // Обработка формы обращения - ТОЛЬКО ОДИН ОБРАБОТЧИК
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        // Удаляем все существующие обработчики
        contactForm.removeEventListener('submit', handleComplaintSubmit);
        // Добавляем новый обработчик
        contactForm.addEventListener('submit', handleComplaintSubmit);
        console.log('Form handler attached');
    }

    // Обработка фильтров - ТОЛЬКО для вкладки обращений
    document.querySelectorAll('#complaints-tab .filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const filter = this.getAttribute('data-filter');
            setActiveFilter(filter);
            loadComplaints(filter);
        });
    });

    // Обработка сортировки
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', function() {
            loadComplaints(getActiveFilter(), this.value);
        });
    }

    // Обработка кнопки обновления
    const refreshBtn = document.getElementById('refresh-complaints');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', function() {
            loadStats();
            loadComplaints();
        });
    }

    // Проверяем авторизацию при загрузке
    checkAuthAndFillForm();
});

// Проверка авторизации и заполнение формы
async function checkAuthAndFillForm() {
    try {
        const response = await fetch('/api/current_user');
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.user) {
                const nameField = document.getElementById('contact-name');
                const addressField = document.getElementById('contact-address');

                if (nameField && data.user.full_name) {
                    nameField.value = data.user.full_name;
                }

                if (addressField && data.user.address) {
                    addressField.value = data.user.address;
                }
                console.log('Form autofilled for user');
            }
        }
    } catch (error) {
        console.log('Пользователь не авторизован или ошибка проверки');
    }
}

// Установка активного фильтра
function setActiveFilter(filter) {
    document.querySelectorAll('#complaints-tab .filter-btn').forEach(btn => {
        if (btn.getAttribute('data-filter') === filter) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// Получение активного фильтра
function getActiveFilter() {
    const activeBtn = document.querySelector('#complaints-tab .filter-btn.active');
    return activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
}

// Загрузка статистики
async function loadStats() {
    try {
        console.log('Loading stats...');
        const response = await fetch('/api/stats');
        const data = await response.json();

        if (data.success) {
            document.getElementById('total-complaints').textContent = data.stats.total;
            document.getElementById('today-complaints').textContent = data.stats.today;
            document.getElementById('popular-problem').textContent = data.stats.popular_problem;
        }
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
    }
}

// Загрузка обращений с правильным фильтром
async function loadComplaints(filter = null, sort = null, page = 1) {
    try {
        if (filter === null) {
            filter = getActiveFilter();
        }

        if (sort === null) {
            sort = document.getElementById('sort-select')?.value || 'newest';
        }

        console.log(`Loading complaints: filter=${filter}, sort=${sort}, page=${page}`);

        const response = await fetch(`/api/complaints?filter=${filter}&sort=${sort}&page=${page}&per_page=5`);
        const data = await response.json();

        const complaintsList = document.getElementById('complaints-list');
        const noComplaints = document.getElementById('no-complaints');
        const pagination = document.getElementById('complaints-pagination');

        if (data.success) {
            console.log(`Loaded ${data.data.length} complaints`);

            if (data.data.length === 0) {
                complaintsList.innerHTML = '';
                if (noComplaints) noComplaints.style.display = 'block';
                if (pagination) pagination.style.display = 'none';
                return;
            }

            if (noComplaints) noComplaints.style.display = 'none';
            complaintsList.innerHTML = '';

            data.data.forEach(complaint => {
                const complaintCard = createComplaintCard(complaint);
                complaintsList.appendChild(complaintCard);
            });

            // Обновление пагинации
            updatePagination(data.pagination, filter, sort);
        }
    } catch (error) {
        console.error('Ошибка загрузки обращений:', error);
        const complaintsList = document.getElementById('complaints-list');
        if (complaintsList) {
            complaintsList.innerHTML = `
                <div class="no-data">
                    <div class="empty-state">
                        <i class="fas fa-exclamation-triangle"></i>
                        <h3>Ошибка загрузки</h3>
                        <p>Не удалось загрузить обращения. Попробуйте обновить страницу.</p>
                    </div>
                </div>
            `;
        }
    }
}

// Создание карточки обращения
function createComplaintCard(complaint) {
    const card = document.createElement('div');
    card.className = 'complaint-card';

    // Форматирование даты
    let formattedDate = 'Дата не указана';
    if (complaint.date_app) {
        const date = new Date(complaint.date_app);
        formattedDate = date.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Получение иконки в зависимости от типа проблемы
    const problemIcons = {
        'plumbing': 'fa-faucet',
        'electricity': 'fa-bolt',
        'heating': 'fa-fire',
        'elevator': 'fa-arrow-up',
        'cleaning': 'fa-broom',
        'repair': 'fa-tools',
        'other': 'fa-question-circle'
    };

    const problemNames = {
        'plumbing': 'Водоснабжение',
        'electricity': 'Электрика',
        'heating': 'Отопление',
        'elevator': 'Лифт',
        'cleaning': 'Уборка',
        'repair': 'Ремонт',
        'other': 'Другое'
    };

    const typeApp = complaint.type_app || 'other';
    const iconClass = problemIcons[typeApp] || 'fa-question-circle';
    const problemName = problemNames[typeApp] || typeApp;

    card.innerHTML = `
        <div class="complaint-header">
            <div class="complaint-meta">
                <div class="complaint-problem">
                    <i class="fas ${iconClass}"></i>
                    <span>${problemName}</span>
                </div>
                <div class="complaint-date">
                    <i class="far fa-clock"></i>
                    <span>${formattedDate}</span>
                </div>
            </div>
            <div class="complaint-address">
                <i class="fas fa-map-marker-alt"></i>
                <span>${complaint.adress_app_user || 'Адрес не указан'}</span>
            </div>
        </div>

        <div class="complaint-body">
            <h3 class="complaint-title">${complaint.header_app || 'Без названия'}</h3>
            <p class="complaint-text">${complaint.details_app || 'Без описания'}</p>
            <div class="complaint-author">
                <i class="fas fa-user"></i>
                <span>${complaint.name_app_user || 'Аноним'}</span>
            </div>
        </div>
    `;

    return card;
}

// Обновление пагинации
function updatePagination(pagination, filter, sort) {
    const paginationDiv = document.getElementById('complaints-pagination');
    const prevBtn = document.getElementById('complaints-prev-btn');
    const nextBtn = document.getElementById('complaints-next-btn');
    const pageInfo = document.getElementById('complaints-page-info');

    if (!paginationDiv || !prevBtn || !nextBtn || !pageInfo) return;

    if (pagination.pages <= 1) {
        paginationDiv.style.display = 'none';
        return;
    }

    paginationDiv.style.display = 'flex';
    pageInfo.textContent = `Страница ${pagination.page} из ${pagination.pages}`;

    // Обработчики для кнопок пагинации
    prevBtn.onclick = () => {
        if (pagination.page > 1) {
            loadComplaints(filter, sort, pagination.page - 1);
        }
    };

    nextBtn.onclick = () => {
        if (pagination.page < pagination.pages) {
            loadComplaints(filter, sort, pagination.page + 1);
        }
    };

    // Обновление состояний кнопок
    prevBtn.disabled = pagination.page <= 1;
    nextBtn.disabled = pagination.page >= pagination.pages;

    // Обновляем стили кнопок
    if (prevBtn.disabled) {
        prevBtn.style.opacity = '0.5';
        prevBtn.style.cursor = 'not-allowed';
    } else {
        prevBtn.style.opacity = '1';
        prevBtn.style.cursor = 'pointer';
    }

    if (nextBtn.disabled) {
        nextBtn.style.opacity = '0.5';
        nextBtn.style.cursor = 'not-allowed';
    } else {
        nextBtn.style.opacity = '1';
        nextBtn.style.cursor = 'pointer';
    }
}

// Обработка отправки формы обращения
async function handleComplaintSubmit(e) {
    e.preventDefault();

    // Предотвращаем двойную отправку
    if (isSubmitting) {
        console.log('Already submitting, please wait...');
        return;
    }

    isSubmitting = true;

    // Получаем кнопку отправки
    const submitButton = e.target.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;

    // Меняем состояние кнопки
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Отправка...';

    const formData = {
        name: document.getElementById('contact-name').value.trim(),
        address: document.getElementById('contact-address').value.trim(),
        problem: document.getElementById('contact-problem').value,
        title: document.getElementById('contact-title').value.trim(),
        message: document.getElementById('contact-message').value.trim()
    };

    // Валидация
    if (!formData.name || !formData.address || !formData.problem || !formData.title || !formData.message) {
        alert('Пожалуйста, заполните все обязательные поля!');

        // Восстанавливаем кнопку
        submitButton.disabled = false;
        submitButton.innerHTML = originalText;
        isSubmitting = false;
        return;
    }

    try {
        console.log('Submitting complaint:', formData);

        const response = await fetch('/api/complaints', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (data.success) {
            // Успешно - показываем сообщение
            showNotification('Обращение успешно опубликовано!', 'success');

            // Очищаем форму
            e.target.reset();

            // Заново заполняем форму для авторизованных пользователей
            setTimeout(() => checkAuthAndFillForm(), 100);

            // Обновляем статистику и список обращений
            setTimeout(() => {
                loadStats();
                loadComplaints();
            }, 500);

        } else {
            showNotification('Ошибка: ' + data.error, 'error');
        }
    } catch (error) {
        console.error('Ошибка отправки:', error);
        showNotification('Ошибка при создании обращения. Пожалуйста, попробуйте еще раз.', 'error');
    } finally {
        // Всегда восстанавливаем кнопку
        submitButton.disabled = false;
        submitButton.innerHTML = originalText;
        isSubmitting = false;
    }
}

// Функция для показа уведомлений
function showNotification(message, type = 'info') {
    // Создаем элемент уведомления
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="notification-close">&times;</button>
    `;

    // Добавляем на страницу
    document.body.appendChild(notification);

    // Анимация появления
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);

    // Автоматическое скрытие через 5 секунд
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 5000);

    // Кнопка закрытия
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    });
}

// Экспорт функций для глобального использования
window.loadComplaints = loadComplaints;
window.loadStats = loadStats;