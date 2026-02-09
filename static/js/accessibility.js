class AccessibilityManager {
    constructor() {
        this.settings = {
            largeFont: false,
            highContrast: false,
            reduceMotion: false,
            underlineLinks: false,
            highlightFocus: true
        };

        this.init();
    }

    init() {
        this.loadSettings();
        this.setupControls();
        this.applySettings();
        this.setupKeyboardShortcuts();
    }

    loadSettings() {
        const saved = localStorage.getItem('accessibilitySettings');
        if (saved) {
            this.settings = JSON.parse(saved);
        }
    }

    saveSettings() {
        localStorage.setItem('accessibilitySettings', JSON.stringify(this.settings));
    }

    setupControls() {
        // Создаем панель доступности
        const panel = document.createElement('div');
        panel.className = 'accessibility-panel';
        panel.setAttribute('aria-label', 'Панель настроек доступности');
        panel.innerHTML = `
            <h3 style="margin-bottom: 1rem; color: #333;">
                <i class="fas fa-universal-access"></i> Настройки доступности
            </h3>

            <div class="accessibility-control">
                <label for="font-size">
                    <i class="fas fa-text-height"></i> Крупный шрифт
                </label>
                <label class="switch">
                    <input type="checkbox" id="font-size" ${this.settings.largeFont ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
            </div>

            <div class="accessibility-control">
                <label for="contrast">
                    <i class="fas fa-adjust"></i> Высокая контрастность
                </label>
                <label class="switch">
                    <input type="checkbox" id="contrast" ${this.settings.highContrast ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
            </div>

            <div class="accessibility-control">
                <label for="motion">
                    <i class="fas fa-running"></i> Уменьшить анимацию
                </label>
                <label class="switch">
                    <input type="checkbox" id="motion" ${this.settings.reduceMotion ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
            </div>

            <div class="accessibility-control">
                <label for="underline">
                    <i class="fas fa-underline"></i> Подчеркивать ссылки
                </label>
                <label class="switch">
                    <input type="checkbox" id="underline" ${this.settings.underlineLinks ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
            </div>

            <div class="accessibility-presets">
                <div class="accessibility-preset" data-preset="default" tabindex="0">
                    <i class="fas fa-redo"></i> Стандартный вид
                </div>
                <div class="accessibility-preset" data-preset="vision" tabindex="0">
                    <i class="fas fa-eye"></i> Для слабовидящих
                </div>
            </div>

            <div style="margin-top: 1rem; font-size: 0.9rem; color: #666; border-top: 1px solid #eee; padding-top: 1rem;">
                <p><strong>Горячие клавиши:</strong></p>
                <p>Ctrl+Alt+A - открыть панель</p>
                <p>Ctrl+Alt+F - крупный шрифт</p>
                <p>Ctrl+Alt+C - высокая контрастность</p>
            </div>
        `;

        document.body.appendChild(panel);

        // Обработчик кнопки переключения
        const toggleBtn = document.getElementById('accessibility-toggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.togglePanel();
            });

            // Добавляем подсказку
            toggleBtn.setAttribute('aria-label', 'Открыть настройки доступности');
            toggleBtn.setAttribute('title', 'Версия для слабовидящих (Ctrl+Alt+A)');
        }

        // Обработчики переключателей
        panel.querySelector('#font-size').addEventListener('change', (e) => {
            this.settings.largeFont = e.target.checked;
            this.applySettings();
        });

        panel.querySelector('#contrast').addEventListener('change', (e) => {
            this.settings.highContrast = e.target.checked;
            this.applySettings();
        });

        panel.querySelector('#motion').addEventListener('change', (e) => {
            this.settings.reduceMotion = e.target.checked;
            this.applySettings();
        });

        panel.querySelector('#underline').addEventListener('change', (e) => {
            this.settings.underlineLinks = e.target.checked;
            this.applySettings();
        });

        // Обработчики пресетов
        panel.querySelectorAll('.accessibility-preset').forEach(preset => {
            preset.addEventListener('click', (e) => {
                const presetType = e.currentTarget.dataset.preset;
                this.applyPreset(presetType);
            });

            // Поддержка клавиатуры
            preset.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const presetType = e.currentTarget.dataset.preset;
                    this.applyPreset(presetType);
                }
            });
        });

        // Закрытие при клике вне панели
        document.addEventListener('click', (e) => {
            if (!panel.contains(e.target) && e.target !== toggleBtn) {
                panel.classList.remove('active');
            }
        });

        // Закрытие по Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && panel.classList.contains('active')) {
                panel.classList.remove('active');
            }
        });

        this.panel = panel;
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Alt+A - открыть/закрыть панель
            if (e.ctrlKey && e.altKey && e.key === 'a') {
                e.preventDefault();
                this.togglePanel();
            }

            // Ctrl+Alt+F - переключить крупный шрифт
            if (e.ctrlKey && e.altKey && e.key === 'f') {
                e.preventDefault();
                this.settings.largeFont = !this.settings.largeFont;
                this.applySettings();
                this.updatePanelControls();
                this.showNotification('Крупный шрифт ' + (this.settings.largeFont ? 'включен' : 'выключен'));
            }

            // Ctrl+Alt+C - переключить контрастность
            if (e.ctrlKey && e.altKey && e.key === 'c') {
                e.preventDefault();
                this.settings.highContrast = !this.settings.highContrast;
                this.applySettings();
                this.updatePanelControls();
                this.showNotification('Высокая контрастность ' + (this.settings.highContrast ? 'включена' : 'выключена'));
            }
        });
    }

    updatePanelControls() {
        if (this.panel) {
            this.panel.querySelector('#font-size').checked = this.settings.largeFont;
            this.panel.querySelector('#contrast').checked = this.settings.highContrast;
            this.panel.querySelector('#motion').checked = this.settings.reduceMotion;
            this.panel.querySelector('#underline').checked = this.settings.underlineLinks;
        }
    }

    togglePanel() {
        this.panel.classList.toggle('active');

        // Фокусировка на первом элементе при открытии
        if (this.panel.classList.contains('active')) {
            setTimeout(() => {
                const firstControl = this.panel.querySelector('.accessibility-control input');
                if (firstControl) {
                    firstControl.focus();
                }
            }, 100);
        }
    }

    applySettings() {
        const body = document.body;
        const html = document.documentElement;

        // Большие шрифты
        if (this.settings.largeFont) {
            body.classList.add('large-font');
            html.classList.add('large-font');
        } else {
            body.classList.remove('large-font');
            html.classList.remove('large-font');
        }

        // Высокая контрастность
        if (this.settings.highContrast) {
            body.classList.add('accessibility-mode');
            html.classList.add('accessibility-mode');
        } else {
            body.classList.remove('accessibility-mode');
            html.classList.remove('accessibility-mode');
        }

        // Уменьшение анимаций
        if (this.settings.reduceMotion) {
            body.classList.add('reduce-motion');
            html.classList.add('reduce-motion');
            html.style.scrollBehavior = 'auto';
        } else {
            body.classList.remove('reduce-motion');
            html.classList.remove('reduce-motion');
            html.style.scrollBehavior = 'smooth';
        }

        // Подчеркивание ссылок
        if (this.settings.underlineLinks) {
            body.classList.add('underline-links');
            const links = document.querySelectorAll('a');
            links.forEach(link => {
                link.style.textDecoration = 'underline';
            });
        } else {
            body.classList.remove('underline-links');
            const links = document.querySelectorAll('a');
            links.forEach(link => {
                link.style.textDecoration = '';
            });
        }

        // Подсветка фокуса
        if (this.settings.highlightFocus) {
            const styleId = 'accessibility-focus-style';
            if (!document.getElementById(styleId)) {
                const style = document.createElement('style');
                style.id = styleId;
                style.textContent = `
                    *:focus {
                        outline: 3px solid #2563eb !important;
                        outline-offset: 2px !important;
                    }

                    .accessibility-mode *:focus {
                        outline: 3px solid #ffff00 !important;
                    }
                `;
                document.head.appendChild(style);
            }
        }

        this.saveSettings();
        this.emitSettingsChanged();
    }

    applyPreset(preset) {
        switch(preset) {
            case 'default':
                this.settings = {
                    largeFont: false,
                    highContrast: false,
                    reduceMotion: false,
                    underlineLinks: false,
                    highlightFocus: true
                };
                this.showNotification('Включен стандартный вид');
                break;

            case 'vision':
                this.settings = {
                    largeFont: true,
                    highContrast: true,
                    reduceMotion: true,
                    underlineLinks: true,
                    highlightFocus: true
                };
                this.showNotification('Включена версия для слабовидящих');
                break;
        }

        this.updatePanelControls();
        this.applySettings();
    }

    showNotification(message) {
        // Удаляем старое уведомление
        const oldNotification = document.querySelector('.accessibility-notification');
        if (oldNotification) {
            oldNotification.remove();
        }

        // Создаем новое уведомление
        const notification = document.createElement('div');
        notification.className = 'accessibility-notification';
        notification.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: #2563eb;
                color: white;
                padding: 1rem 1.5rem;
                border-radius: 8px;
                box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                z-index: 10001;
                animation: slideIn 0.3s ease;
                display: flex;
                align-items: center;
                gap: 0.75rem;
            ">
                <i class="fas fa-info-circle"></i>
                <span>${message}</span>
            </div>
        `;

        // Стиль для анимации
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }

            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(notification);

        // Удаляем уведомление через 3 секунды
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                notification.remove();
                style.remove();
            }, 300);
        }, 3000);
    }

    emitSettingsChanged() {
        const event = new CustomEvent('accessibilitySettingsChanged', {
            detail: this.settings
        });
        document.dispatchEvent(event);
    }

    // Геттеры для проверки состояния
    isLargeFont() { return this.settings.largeFont; }
    isHighContrast() { return this.settings.highContrast; }
    isMotionReduced() { return this.settings.reduceMotion; }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.accessibilityManager = new AccessibilityManager();

    // Добавляем стили для кнопки слабовидящих
    const style = document.createElement('style');
    style.textContent = `
        #accessibility-toggle {
            position: relative;
            background: none;
            border: none;
            cursor: pointer;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            transition: all 0.3s ease;
            color: #2563eb;
        }

        #accessibility-toggle:hover {
            background-color: rgba(37, 99, 235, 0.1);
            transform: scale(1.1);
        }

        #accessibility-toggle:active {
            transform: scale(0.95);
        }

        #accessibility-toggle i {
            font-size: 1.2rem;
        }

        /* Анимация для привлечения внимания */
        @keyframes accessibilityPulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
        }

        #accessibility-toggle.pulse {
            animation: accessibilityPulse 1s ease-in-out;
        }
    `;
    document.head.appendChild(style);
});

// Экспорт для использования в других модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AccessibilityManager;
}