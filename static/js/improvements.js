// static/js/improvements.js
// ЗАМЕНИТЕ ВЕСЬ ФАЙЛ на этот код:

class ImprovementsSystem {
    constructor() {
        this.currentFilter = 'all';
        this.currentSort = 'votes';
        this.currentStatus = 'all';
        this.currentPage = 1;
        this.perPage = 6;
        this.isSubmitting = false; // Флаг для предотвращения двойной отправки
        this.init();
    }

    init() {
        // Инициализация только если находимся на странице контактов
        if (!document.getElementById('improvements-tab')) {
            console.log('Improvements tab not found, skipping initialization');
            return;
        }

        console.log('Initializing Improvements System...');

        // Настройка обработчиков формы
        this.setupFormHandlers();

        // Настройка фильтров и сортировки
        this.setupFilterHandlers();

        // Настройка модальных окон
        this.setupModalHandlers();

        // Загрузка статистики и идей
        this.loadStats();
        this.loadIdeas();

        // Автозаполнение формы для авторизованных пользователей
        this.checkAuthAndFillForm();
    }

    setupFormHandlers() {
        const form = document.getElementById('improvement-form');
        if (form) {
            // Удаляем все существующие обработчики
            form.removeEventListener('submit', (e) => this.handleSubmitIdea(e));
            // Добавляем наш обработчик
            form.addEventListener('submit', (e) => this.handleSubmitIdea(e));
            console.log('Form handler set up');
        }
    }

    async checkAuthAndFillForm() {
        try {
            const response = await fetch('/api/current_user');
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.user) {
                    const nameField = document.getElementById('improvement-name');
                    const addressField = document.getElementById('improvement-address');
                    const phoneField = document.getElementById('improvement-phone');

                    if (nameField) nameField.value = data.user.name || data.user.full_name || '';
                    if (addressField) addressField.value = data.user.address || '';
                    if (phoneField && data.user.phone) phoneField.value = data.user.phone;

                    console.log('Form autofilled for authorized user');
                }
            }
        } catch (error) {
            console.log('Пользователь не авторизован или ошибка проверки');
        }
    }

    setupFilterHandlers() {
        // Фильтры по категориям
        const filterBtns = document.querySelectorAll('.ideas-filter .filter-btn');
        if (filterBtns.length > 0) {
            filterBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const filter = e.currentTarget.dataset.filter;
                    this.setActiveFilter(filter);
                    this.loadIdeas();
                });
            });
            console.log('Filter handlers set up');
        }

        // Сортировка
        const sortSelect = document.getElementById('ideas-sort');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.loadIdeas();
            });
            console.log('Sort handler set up');
        }

        // Фильтр по статусу
        const statusFilter = document.getElementById('ideas-status-filter');
        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                this.currentStatus = e.target.value;
                this.loadIdeas();
            });
            console.log('Status filter handler set up');
        }

        // Кнопка обновления
        const refreshBtn = document.getElementById('refresh-ideas');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadStats();
                this.loadIdeas();
            });
            console.log('Refresh handler set up');
        }

        // Кнопка "Мои идеи"
        const myIdeasBtn = document.getElementById('view-my-ideas');
        if (myIdeasBtn) {
            myIdeasBtn.addEventListener('click', () => {
                this.showUserIdeas();
            });
            console.log('My ideas handler set up');
        }

        // Кнопка "Популярные"
        const popularBtn = document.getElementById('view-popular');
        if (popularBtn) {
            popularBtn.addEventListener('click', () => {
                this.showPopularIdeas();
            });
            console.log('Popular ideas handler set up');
        }

        // Пагинация
        const prevBtn = document.getElementById('ideas-prev-btn');
        const nextBtn = document.getElementById('ideas-next-btn');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    this.loadIdeas();
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.currentPage++;
                this.loadIdeas();
            });
            console.log('Pagination handlers set up');
        }
    }

    setupModalHandlers() {
        // Закрытие модальных окон уже настроено в основном скрипте
        console.log('Modal handlers set up');
    }

    setActiveFilter(filter) {
        this.currentFilter = filter;
        const filterBtns = document.querySelectorAll('.ideas-filter .filter-btn');
        filterBtns.forEach(btn => {
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    async showUserIdeas() {
        try {
            const response = await fetch('/api/user/improvements');
            if (!response.ok) {
                if (response.status === 401) {
                    this.showNotification('Для просмотра ваших идей необходимо авторизоваться', 'error');
                    return;
                }
                throw new Error('Ошибка загрузки идей');
            }

            const data = await response.json();
            if (data.success) {
                this.displayUserIdeas(data.data);
                this.showNotification('Загружены ваши идеи', 'success');
            }
        } catch (error) {
            console.error('Ошибка загрузки пользовательских идей:', error);
            this.showNotification('Ошибка загрузки ваших идей', 'error');
        }
    }

    async showPopularIdeas() {
        this.currentSort = 'votes';
        this.currentStatus = 'all';
        this.currentFilter = 'all';
        this.currentPage = 1;

        const sortSelect = document.getElementById('ideas-sort');
        const statusFilter = document.getElementById('ideas-status-filter');

        if (sortSelect) sortSelect.value = 'votes';
        if (statusFilter) statusFilter.value = 'all';

        this.setActiveFilter('all');

        this.loadIdeas();
        this.showNotification('Показаны самые популярные идеи', 'info');
    }

    async loadStats() {
        try {
            const response = await fetch('/api/improvements/stats');
            const data = await response.json();

            if (data.success) {
                document.getElementById('total-ideas').textContent = data.stats.total_ideas;
                document.getElementById('total-votes').textContent = data.stats.total_votes;
                document.getElementById('implemented-ideas').textContent = data.stats.implemented;
                document.getElementById('top-idea-votes').textContent = data.stats.top_votes;
                console.log('Stats loaded:', data.stats);
            }
        } catch (error) {
            console.error('Ошибка загрузки статистики:', error);
        }
    }

    async loadIdeas() {
        try {
            const ideasList = document.getElementById('ideas-list');
            if (!ideasList) return;

            ideasList.innerHTML = `
                <div class="loading-ideas">
                    <div class="spinner"></div>
                    <p>Загружаем идеи...</p>
                </div>
            `;

            console.log(`Loading ideas: filter=${this.currentFilter}, sort=${this.currentSort}, status=${this.currentStatus}, page=${this.currentPage}`);

            const response = await fetch(
                `/api/improvements?filter=${this.currentFilter}&sort=${this.currentSort}&status=${this.currentStatus}&page=${this.currentPage}&per_page=${this.perPage}`
            );

            const data = await response.json();

            const noIdeas = document.getElementById('no-ideas');
            const pagination = document.getElementById('ideas-pagination');

            if (data.success) {
                console.log(`Loaded ${data.data.length} ideas`);

                if (data.data.length === 0) {
                    ideasList.innerHTML = '';
                    if (noIdeas) noIdeas.style.display = 'block';
                    if (pagination) pagination.style.display = 'none';
                    return;
                }

                if (noIdeas) noIdeas.style.display = 'none';
                ideasList.innerHTML = '';

                // Получаем максимальное количество голосов для прогресс-баров
                const maxVotes = Math.max(...data.data.map(idea => idea.votes));

                data.data.forEach(idea => {
                    const ideaCard = this.createIdeaCard(idea, maxVotes);
                    ideasList.appendChild(ideaCard);
                });

                // Обновление пагинации
                this.updatePagination(data.pagination);
            }
        } catch (error) {
            console.error('Ошибка загрузки идей:', error);
            const ideasList = document.getElementById('ideas-list');
            if (ideasList) {
                ideasList.innerHTML = `
                    <div class="no-data">
                        <div class="empty-state">
                            <i class="fas fa-exclamation-triangle"></i>
                            <h3>Ошибка загрузки</h3>
                            <p>Не удалось загрузить идеи. Попробуйте обновить страницу.</p>
                        </div>
                    </div>
                `;
            }
        }
    }

    createIdeaCard(idea, maxVotes = 1) {
        const card = document.createElement('div');
        card.className = `idea-card ${idea.votes >= 10 ? 'featured' : ''}`;

        // Форматирование даты
        const date = new Date(idea.created_at);
        const formattedDate = date.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });

        // Иконки категорий
        const categoryIcons = {
            'playground': 'fa-child',
            'bench': 'fa-chair',
            'flowers': 'fa-seedling',
            'lighting': 'fa-lightbulb',
            'parking': 'fa-car',
            'security': 'fa-shield-alt',
            'playground_equipment': 'fa-running',
            'waste': 'fa-trash-alt',
            'repair': 'fa-tools',
            'other': 'fa-lightbulb'
        };

        const categoryNames = {
            'playground': 'Детская площадка',
            'bench': 'Лавочки',
            'flowers': 'Озеленение',
            'lighting': 'Освещение',
            'parking': 'Парковка',
            'security': 'Безопасность',
            'playground_equipment': 'Спорт оборудование',
            'waste': 'Уборка мусора',
            'repair': 'Ремонт',
            'other': 'Другое'
        };

        const statusNames = {
            'new': 'Новая',
            'approved': 'Одобрена',
            'in_progress': 'В работе',
            'completed': 'Реализована',
            'rejected': 'Отклонена'
        };

        const statusClasses = {
            'new': 'status-new',
            'approved': 'status-approved',
            'in_progress': 'status-in_progress',
            'completed': 'status-completed',
            'rejected': 'status-rejected'
        };

        const iconClass = categoryIcons[idea.category] || 'fa-lightbulb';
        const categoryName = categoryNames[idea.category] || idea.category;
        const statusName = statusNames[idea.status] || idea.status;
        const statusClass = statusClasses[idea.status] || 'status-new';

        // Расчет процента голосов для прогресс-бара
        const votePercentage = maxVotes > 0 ? (idea.votes / maxVotes * 100) : 0;

        card.innerHTML = `
            <div class="idea-header">
                <div class="idea-category">
                    <i class="fas ${iconClass}"></i>
                    <span>${categoryName}</span>
                </div>
                <div class="idea-status ${statusClass}">${statusName}</div>
            </div>

            <h3 class="idea-title">${idea.title}</h3>
            <p class="idea-description">${idea.description.length > 150 ? idea.description.substring(0, 150) + '...' : idea.description}</p>

            <div class="votes-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${votePercentage}%"></div>
                </div>
                <div class="progress-text">
                    <span>${idea.votes} голос${this.getRussianPlural(idea.votes, ['', 'а', 'ов'])}</span>
                    <span class="progress-date">${formattedDate}</span>
                </div>
            </div>

            <div class="idea-footer">
                <div class="idea-votes">
                    <button class="vote-btn ${idea.has_voted ? 'voted' : ''}"
                            data-idea-id="${idea.id}"
                            onclick="window.improvementsSystem.voteForIdea(${idea.id})">
                        <i class="fas fa-thumbs-up"></i>
                        <span class="vote-count">${idea.votes}</span>
                    </button>
                </div>

                <button class="view-details-btn" onclick="window.improvementsSystem.showIdeaDetail(${idea.id})">
                    <i class="fas fa-info-circle"></i> Подробнее
                </button>
            </div>
        `;

        return card;
    }

    getRussianPlural(number, endings) {
        number = Math.abs(number) % 100;
        if (number >= 5 && number <= 20) {
            return endings[2];
        }
        number = number % 10;
        if (number === 1) {
            return endings[0];
        }
        if (number >= 2 && number <= 4) {
            return endings[1];
        }
        return endings[2];
    }

    updatePagination(pagination) {
        const paginationDiv = document.getElementById('ideas-pagination');
        const prevBtn = document.getElementById('ideas-prev-btn');
        const nextBtn = document.getElementById('ideas-next-btn');
        const pageInfo = document.getElementById('ideas-page-info');

        if (!paginationDiv || !prevBtn || !nextBtn || !pageInfo) return;

        if (pagination.pages <= 1) {
            paginationDiv.style.display = 'none';
            return;
        }

        paginationDiv.style.display = 'flex';
        pageInfo.textContent = `Страница ${pagination.page} из ${pagination.pages}`;

        this.currentPage = pagination.page;

        prevBtn.disabled = pagination.page <= 1;
        nextBtn.disabled = pagination.page >= pagination.pages;

        // Обновляем стили кнопок
        if (prevBtn.disabled) {
            prevBtn.style.opacity = '0.5';
            prevBtn.style.cursor = 'not-allowed';
            prevBtn.style.pointerEvents = 'none';
        } else {
            prevBtn.style.opacity = '1';
            prevBtn.style.cursor = 'pointer';
            prevBtn.style.pointerEvents = 'auto';
        }

        if (nextBtn.disabled) {
            nextBtn.style.opacity = '0.5';
            nextBtn.style.cursor = 'not-allowed';
            nextBtn.style.pointerEvents = 'none';
        } else {
            nextBtn.style.opacity = '1';
            nextBtn.style.cursor = 'pointer';
            nextBtn.style.pointerEvents = 'auto';
        }
    }

    async handleSubmitIdea(e) {
        e.preventDefault();

        // Предотвращаем двойную отправку
        if (this.isSubmitting) {
            console.log('Already submitting, please wait...');
            return;
        }

        this.isSubmitting = true;

        const form = e.target;
        const submitButton = form.querySelector('button[type="submit"]');
        const originalText = submitButton.innerHTML;

        // Меняем состояние кнопки
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Отправка...';

        const formData = {
            title: document.getElementById('improvement-title').value,
            description: document.getElementById('improvement-description').value,
            category: document.getElementById('improvement-category').value,
            author_name: document.getElementById('improvement-name').value,
            author_address: document.getElementById('improvement-address').value,
            phone: document.getElementById('improvement-phone').value
        };

        // Валидация
        const requiredFields = ['title', 'description', 'category', 'author_name', 'author_address'];
        for (const field of requiredFields) {
            if (!formData[field]) {
                this.showNotification(`Пожалуйста, заполните поле: ${field}`, 'error');

                // Восстанавливаем кнопку
                submitButton.disabled = false;
                submitButton.innerHTML = originalText;
                this.isSubmitting = false;
                return;
            }
        }

        if (formData.title.length < 5) {
            this.showNotification('Название идеи должно содержать минимум 5 символов', 'error');

            // Восстанавливаем кнопку
            submitButton.disabled = false;
            submitButton.innerHTML = originalText;
            this.isSubmitting = false;
            return;
        }

        if (formData.description.length < 20) {
            this.showNotification('Описание должно содержать минимум 20 символов', 'error');

            // Восстанавливаем кнопку
            submitButton.disabled = false;
            submitButton.innerHTML = originalText;
            this.isSubmitting = false;
            return;
        }

        try {
            const response = await fetch('/api/improvements', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (data.success) {
                this.showNotification('Идея успешно опубликована!', 'success');
                form.reset();

                // Сбрасываем фильтры к значениям по умолчанию
                this.currentFilter = 'all';
                this.currentSort = 'votes';
                this.currentStatus = 'all';
                this.currentPage = 1;

                // Обновляем UI фильтров
                this.setActiveFilter('all');
                document.getElementById('ideas-sort').value = 'votes';
                document.getElementById('ideas-status-filter').value = 'all';

                // Перезагружаем данные
                this.loadStats();
                this.loadIdeas();
            } else {
                this.showNotification('Ошибка: ' + data.error, 'error');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            this.showNotification('Ошибка при публикации идеи. Пожалуйста, попробуйте еще раз.', 'error');
        } finally {
            // Всегда восстанавливаем кнопку
            submitButton.disabled = false;
            submitButton.innerHTML = originalText;
            this.isSubmitting = false;
        }
    }

    async voteForIdea(ideaId) {
        try {
            console.log(`Voting for idea ${ideaId}`);

            const response = await fetch(`/api/improvements/${ideaId}/vote`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                // Обновляем счетчик голосов на кнопке
                const voteBtn = document.querySelector(`.vote-btn[data-idea-id="${ideaId}"]`);
                if (voteBtn) {
                    voteBtn.classList.add('voted');
                    const voteCount = voteBtn.querySelector('.vote-count');
                    if (voteCount) {
                        voteCount.textContent = data.votes;
                    }
                }

                // Обновляем прогресс-бар
                this.updateProgressBar(ideaId, data.votes);

                this.showNotification('Ваш голос учтен!', 'success');

                // Обновляем статистику
                this.loadStats();

                // Перезагружаем список идей для обновления прогресс-баров
                this.loadIdeas();
            } else {
                this.showNotification(data.error, 'error');
            }
        } catch (error) {
            console.error('Ошибка голосования:', error);
            this.showNotification('Ошибка при голосовании', 'error');
        }
    }

    updateProgressBar(ideaId, votes) {
        // Находим все карточки с этой идеей
        const allCards = document.querySelectorAll('.idea-card');
        let maxVotes = 0;

        // Сначала находим максимальное количество голосов среди всех карточек
        allCards.forEach(card => {
            const voteCountElement = card.querySelector('.vote-count');
            if (voteCountElement) {
                const cardVotes = parseInt(voteCountElement.textContent);
                if (cardVotes > maxVotes) {
                    maxVotes = cardVotes;
                }
            }
        });

        // Если текущие голоса больше максимальных, обновляем максимум
        if (votes > maxVotes) {
            maxVotes = votes;
        }

        // Обновляем прогресс-бар для нужной карточки
        allCards.forEach(card => {
            const voteBtn = card.querySelector(`.vote-btn[data-idea-id="${ideaId}"]`);
            if (voteBtn) {
                const progressFill = card.querySelector('.progress-fill');
                if (progressFill && maxVotes > 0) {
                    const percentage = (votes / maxVotes) * 100;
                    progressFill.style.width = `${percentage}%`;

                    // Обновляем текст с количеством голосов
                    const progressText = card.querySelector('.progress-text span');
                    if (progressText) {
                        progressText.textContent = `${votes} голос${this.getRussianPlural(votes, ['', 'а', 'ов'])}`;
                    }
                }
            }
        });
    }

    async showIdeaDetail(ideaId) {
        try {
            console.log(`Loading details for idea ${ideaId}`);

            const response = await fetch(`/api/improvements/${ideaId}`);
            const data = await response.json();

            if (data.success) {
                this.displayIdeaDetail(data.data);
            } else {
                this.showNotification(data.error, 'error');
            }
        } catch (error) {
            console.error('Ошибка загрузки деталей идеи:', error);
            this.showNotification('Ошибка загрузки деталей идеи', 'error');
        }
    }

    displayIdeaDetail(idea) {
        const modal = document.getElementById('idea-detail-modal');
        if (!modal) return;

        const date = new Date(idea.created_at);
        const formattedDate = date.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });

        // Иконки категорий
        const categoryIcons = {
            'playground': 'fa-child',
            'bench': 'fa-chair',
            'flowers': 'fa-seedling',
            'lighting': 'fa-lightbulb',
            'parking': 'fa-car',
            'security': 'fa-shield-alt',
            'playground_equipment': 'fa-running',
            'waste': 'fa-trash-alt',
            'repair': 'fa-tools',
            'other': 'fa-lightbulb'
        };

        const categoryNames = {
            'playground': 'Детская площадка',
            'bench': 'Лавочки и места отдыха',
            'flowers': 'Клумбы и озеленение',
            'lighting': 'Освещение двора',
            'parking': 'Парковочные места',
            'security': 'Безопасность и охрана',
            'playground_equipment': 'Спортивное оборудование',
            'waste': 'Уборка и вывоз мусора',
            'repair': 'Ремонтные работы',
            'other': 'Другое'
        };

        const statusNames = {
            'new': 'Новая',
            'approved': 'Одобрена',
            'in_progress': 'В работе',
            'completed': 'Реализована',
            'rejected': 'Отклонена'
        };

        const statusClasses = {
            'new': 'status-new',
            'approved': 'status-approved',
            'in_progress': 'status-in_progress',
            'completed': 'status-completed',
            'rejected': 'status-rejected'
        };

        const iconClass = categoryIcons[idea.category] || 'fa-lightbulb';
        const categoryName = categoryNames[idea.category] || idea.category;
        const statusName = statusNames[idea.status] || idea.status;
        const statusClass = statusClasses[idea.status] || 'status-new';

        // Заполняем модальное окно
        document.getElementById('idea-detail-title').textContent = idea.title;
        document.getElementById('idea-detail-category').innerHTML = `
            <i class="fas ${iconClass}"></i> ${categoryName}
        `;
        document.getElementById('idea-detail-status').textContent = statusName;
        document.getElementById('idea-detail-status').className = `idea-status ${statusClass}`;
        document.getElementById('idea-detail-votes').innerHTML = `
            <i class="fas fa-thumbs-up"></i> ${idea.votes} голосов
        `;
        document.getElementById('idea-detail-description').textContent = idea.description;
        document.getElementById('idea-detail-date').textContent = formattedDate;
        document.getElementById('idea-current-votes').textContent = idea.votes;

        // Расчет прогресса голосования (максимум 50 голосов за 100%)
        const progressPercentage = Math.min((idea.votes / 50) * 100, 100);
        document.getElementById('idea-progress-bar').style.width = `${progressPercentage}%`;

        // Настройка кнопки голосования
        const voteBtn = document.getElementById('vote-for-idea');
        if (idea.has_voted) {
            voteBtn.innerHTML = '<i class="fas fa-check"></i> Вы уже проголосовали';
            voteBtn.classList.add('voted');
            voteBtn.disabled = true;
        } else {
            voteBtn.innerHTML = '<i class="fas fa-thumbs-up"></i> Поддержать эту идею';
            voteBtn.classList.remove('voted');
            voteBtn.disabled = false;
            voteBtn.onclick = () => this.voteForIdeaInModal(idea.id);
        }

        // Показываем модальное окно
        modal.style.display = 'block';
    }

    async voteForIdeaInModal(ideaId) {
        try {
            console.log(`Voting for idea ${ideaId} from modal`);

            const response = await fetch(`/api/improvements/${ideaId}/vote`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                // Обновляем счетчик голосов
                const votesElement = document.getElementById('idea-current-votes');
                const votesTextElement = document.getElementById('idea-detail-votes');

                votesElement.textContent = data.votes;
                votesTextElement.innerHTML = `<i class="fas fa-thumbs-up"></i> ${data.votes} голосов`;

                // Обновляем прогресс-бар
                const progressPercentage = Math.min((data.votes / 50) * 100, 100);
                document.getElementById('idea-progress-bar').style.width = `${progressPercentage}%`;

                // Отключаем кнопку
                const voteBtn = document.getElementById('vote-for-idea');
                voteBtn.innerHTML = '<i class="fas fa-check"></i> Вы уже проголосовали';
                voteBtn.classList.add('voted');
                voteBtn.disabled = true;

                // Показываем уведомление
                this.showNotification('Ваш голос успешно учтен!', 'success');

                // Обновляем статистику и список идей
                this.loadStats();
                this.loadIdeas();
            } else {
                this.showNotification(data.error, 'error');
            }
        } catch (error) {
            console.error('Ошибка голосования:', error);
            this.showNotification('Ошибка при голосовании', 'error');
        }
    }

    displayUserIdeas(ideas) {
        const ideasList = document.getElementById('ideas-list');
        if (!ideasList) return;

        if (ideas.length === 0) {
            ideasList.innerHTML = `
                <div class="no-data">
                    <div class="empty-state">
                        <i class="fas fa-lightbulb"></i>
                        <h3>У вас пока нет идей</h3>
                        <p>Предложите первую идею для улучшения вашего двора!</p>
                        <button class="btn btn-primary" onclick="document.getElementById('improvement-form').scrollIntoView()">
                            <i class="fas fa-plus"></i> Предложить идею
                        </button>
                    </div>
                </div>
            `;
            return;
        }

        ideasList.innerHTML = '';

        // Получаем максимальное количество голосов для прогресс-баров
        const maxVotes = Math.max(...ideas.map(idea => idea.votes));

        ideas.forEach(idea => {
            const ideaCard = this.createIdeaCard(idea, maxVotes);
            ideasList.appendChild(ideaCard);
        });

        // Скрываем пагинацию для пользовательских идей
        const pagination = document.getElementById('ideas-pagination');
        if (pagination) {
            pagination.style.display = 'none';
        }
    }

    showNotification(message, type = 'info') {
        // Проверяем, нет ли уже уведомления
        const existingNotification = document.querySelector('.notification.show');
        if (existingNotification) {
            existingNotification.remove();
        }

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

        // Автоматическое скрытие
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
}

// Инициализация системы при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    // Создаем только один экземпляр
    if (typeof window.improvementsSystem === 'undefined') {
        window.improvementsSystem = new ImprovementsSystem();
        console.log('ImprovementsSystem initialized');
    }
});