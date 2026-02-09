from flask import Flask, render_template, jsonify, request, session
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from datetime import datetime, timedelta
import hashlib
import os
import secrets
from functools import wraps
import json

app = Flask(__name__)
app.secret_key = os.urandom(24)
CORS(app, supports_credentials=True)

# Конфигурация базы данных
DB_CONFIG = {
    'host': 'localhost',
    'database': 'jkx',
    'user': 'root',
    'password': '08012005',
    'port': 3306
}


def get_db_connection():
    """Создает подключение к MySQL"""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        print(f"Ошибка подключения к MySQL: {e}")
        return None


def hash_password(password):
    """Хеширование пароля с использованием sha256 и соли"""
    salt = secrets.token_hex(16)
    password_hash = hashlib.sha256((password + salt).encode()).hexdigest()
    return f"{salt}:{password_hash}"


def check_password(password, stored_hash):
    """Проверка пароля"""
    try:
        salt, original_hash = stored_hash.split(':')
        input_hash = hashlib.sha256((password + salt).encode()).hexdigest()
        return input_hash == original_hash
    except:
        return False


# Декоратор для проверки авторизации
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'success': False, 'error': 'Требуется авторизация'}), 401
        return f(*args, **kwargs)

    return decorated_function


# HTML страницы
@app.route('/')
def index():
    return render_template('index.html')


@app.route('/contacts')
def contacts():
    return render_template('contacts.html')


@app.route('/services')
def services():
    return render_template('services.html')


@app.route('/tariffs')
def tariffs():
    return render_template('tariffs.html')


@app.route('/personal')
def personal():
    return render_template('personal.html')


@app.route('/events')
def events():
    return render_template('events.html')


# API endpoints для аутентификации
@app.route('/api/register', methods=['POST'])
def register():
    """Регистрация нового пользователя"""
    try:
        data = request.get_json()

        # Валидация данных
        required_fields = ['name', 'email', 'phone', 'address', 'password', 'confirm']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'error': f'Поле {field} обязательно'}), 400

        if data['password'] != data['confirm']:
            return jsonify({'success': False, 'error': 'Пароли не совпадают'}), 400

        if len(data['password']) < 6:
            return jsonify({'success': False, 'error': 'Пароль должен содержать минимум 6 символов'}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id FROM users WHERE email = %s", (data['email'],))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Пользователь с таким email уже существует'}), 400

        password_hash = hash_password(data['password'])

        query = """
            INSERT INTO users (full_name, email, phone, address, password_hash)
            VALUES (%s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            data['name'],
            data['email'],
            data['phone'],
            data['address'],
            password_hash
        ))

        conn.commit()
        user_id = cursor.lastrowid

        cursor.execute("SELECT id, full_name, email, phone, address FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()

        cursor.close()
        conn.close()

        # Создаем сессию
        session['user_id'] = user['id']
        session['user_name'] = user['full_name']
        session['user_email'] = user['email']

        return jsonify({
            'success': True,
            'message': 'Регистрация успешна',
            'user': user
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/login', methods=['POST'])
def login():
    """Авторизация пользователя"""
    try:
        data = request.get_json()

        if 'email' not in data or 'password' not in data:
            return jsonify({'success': False, 'error': 'Email и пароль обязательны'}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id, full_name, email, phone, address, password_hash FROM users WHERE email = %s",
                       (data['email'],))
        user = cursor.fetchone()

        if not user:
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Неверный email или пароль'}), 401

        if not check_password(data['password'], user['password_hash']):
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Неверный email или пароль'}), 401

        cursor.close()
        conn.close()


        session['user_id'] = user['id']
        session['user_name'] = user['full_name']
        session['user_email'] = user['email']

        return jsonify({
            'success': True,
            'message': 'Вход выполнен успешно',
            'user': {
                'id': user['id'],
                'name': user['full_name'],
                'email': user['email'],
                'phone': user['phone'],
                'address': user['address']
            }
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/logout', methods=['POST'])
def logout():
    """Выход из системы"""
    session.clear()
    return jsonify({'success': True, 'message': 'Выход выполнен успешно'})


@app.route('/api/current_user', methods=['GET'])
def get_current_user():
    """Получение информации о текущем пользователе"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401

    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id, full_name, email, phone, address FROM users WHERE id = %s", (session['user_id'],))
    user = cursor.fetchone()

    cursor.close()
    conn.close()

    if user:
        return jsonify({
            'success': True,
            'user': user
        })
    else:
        session.clear()
        return jsonify({'success': False, 'error': 'Пользователь не найден'}), 404


# API endpoint для обновления профиля
@app.route('/api/update_profile', methods=['POST'])
def update_profile():
    """Обновление профиля пользователя"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401

    try:
        data = request.get_json()

        # Валидация данных
        required_fields = ['name', 'email', 'phone', 'address']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Поле {field} обязательно'}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        # Проверяем, не занят ли email другим пользователем
        cursor.execute(
            "SELECT id FROM users WHERE email = %s AND id != %s",
            (data['email'], session['user_id'])
        )
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Пользователь с таким email уже существует'}), 400

        # Обновляем данные пользователя
        query = """
            UPDATE users 
            SET full_name = %s, email = %s, phone = %s, address = %s
            WHERE id = %s
        """

        cursor.execute(query, (
            data['name'],
            data['email'],
            data['phone'],
            data['address'],
            session['user_id']
        ))

        conn.commit()

        # Получаем обновленные данные
        cursor.execute(
            "SELECT id, full_name, email, phone, address FROM users WHERE id = %s",
            (session['user_id'],)
        )
        user = cursor.fetchone()

        cursor.close()
        conn.close()

        # Обновляем сессию
        session['user_name'] = user['full_name']
        session['user_email'] = user['email']

        return jsonify({
            'success': True,
            'message': 'Профиль успешно обновлен',
            'user': user
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# API endpoints для обращений
@app.route('/api/complaints', methods=['GET'])
def get_complaints():
    """Получить все обращения"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        filter_type = request.args.get('filter', 'all')
        sort_by = request.args.get('sort', 'newest')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 5))
        offset = (page - 1) * per_page

        query = "SELECT * FROM application"
        params = []

        if filter_type != 'all':
            query += " WHERE type_app = %s"
            params.append(filter_type)

        if sort_by == 'newest':
            query += " ORDER BY date_app DESC"
        elif sort_by == 'oldest':
            query += " ORDER BY date_app ASC"

        query += " LIMIT %s OFFSET %s"
        params.extend([per_page, offset])

        cursor.execute(query, params)
        complaints = cursor.fetchall()

        for complaint in complaints:
            if complaint['date_app']:
                complaint['date_app'] = complaint['date_app'].isoformat()

        count_query = "SELECT COUNT(*) as total FROM application"
        if filter_type != 'all':
            count_query += " WHERE type_app = %s"

        cursor.execute(count_query, params[:1] if filter_type != 'all' else [])
        total = cursor.fetchone()['total']

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'data': complaints,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': total,
                'pages': (total + per_page - 1) // per_page
            }
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/complaints', methods=['POST'])
def create_complaint():
    """Создать новое обращение"""
    try:
        data = request.get_json()

        # Валидация данных
        required_fields = ['name', 'address', 'problem', 'title', 'message']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'error': f'Поле {field} обязательно'}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        user_id = session.get('user_id')

        query = """
            INSERT INTO application (type_app, name_app_user, adress_app_user, header_app, details_app, user_id)
            VALUES (%s, %s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            data['problem'],
            data['name'],
            data['address'],
            data['title'],
            data['message'],
            user_id
        ))

        conn.commit()

        complaint_id = cursor.lastrowid
        cursor.execute("SELECT * FROM application WHERE id_app = %s", (complaint_id,))
        new_complaint = cursor.fetchone()

        if new_complaint and new_complaint['date_app']:
            new_complaint['date_app'] = new_complaint['date_app'].isoformat()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'message': 'Обращение успешно создано',
            'data': new_complaint
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Получить статистику по обращениям"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) as total FROM application")
        total = cursor.fetchone()['total']

        cursor.execute("""
            SELECT COUNT(*) as today 
            FROM application 
            WHERE DATE(date_app) = CURDATE()
        """)
        today = cursor.fetchone()['today']

        cursor.execute("""
            SELECT type_app, COUNT(*) as count 
            FROM application 
            GROUP BY type_app 
            ORDER BY count DESC 
            LIMIT 1
        """)
        most_common = cursor.fetchone()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'stats': {
                'total': total,
                'today': today,
                'popular_problem': most_common['type_app'] if most_common else 'Нет данных'
            }
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# API endpoints для краудсорсинга улучшений
@app.route('/api/improvements', methods=['GET'])
def get_improvements():
    """Получить все идеи по улучшению двора"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        filter_category = request.args.get('filter', 'all')
        sort_by = request.args.get('sort', 'votes')
        status_filter = request.args.get('status', 'all')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 6))
        offset = (page - 1) * per_page

        query = "SELECT * FROM improvements WHERE 1=1"
        params = []

        if filter_category != 'all':
            query += " AND category = %s"
            params.append(filter_category)

        if status_filter != 'all':
            query += " AND status = %s"
            params.append(status_filter)

        if sort_by == 'votes':
            query += " ORDER BY votes DESC, created_at DESC"
        elif sort_by == 'newest':
            query += " ORDER BY created_at DESC"
        elif sort_by == 'oldest':
            query += " ORDER BY created_at ASC"

        query += " LIMIT %s OFFSET %s"
        params.extend([per_page, offset])

        cursor.execute(query, params)
        improvements = cursor.fetchall()

        for idea in improvements:
            if idea['created_at']:
                idea['created_at'] = idea['created_at'].isoformat()
            if idea['updated_at']:
                idea['updated_at'] = idea['updated_at'].isoformat()

        # Получаем информацию о голосовании пользователя
        user_id = session.get('user_id')
        for idea in improvements:
            if user_id:
                cursor.execute(
                    "SELECT id FROM improvement_votes WHERE improvement_id = %s AND user_id = %s",
                    (idea['id'], user_id)
                )
                idea['has_voted'] = cursor.fetchone() is not None
            else:
                idea['has_voted'] = False

        count_query = "SELECT COUNT(*) as total FROM improvements WHERE 1=1"
        if filter_category != 'all':
            count_query += " AND category = %s"
        if status_filter != 'all':
            count_query += " AND status = %s"

        cursor.execute(count_query, params[:2] if filter_category != 'all' or status_filter != 'all' else [])
        total = cursor.fetchone()['total']

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'data': improvements,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': total,
                'pages': (total + per_page - 1) // per_page
            }
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/improvements', methods=['POST'])
def create_improvement():
    """Создать новую идею улучшения"""
    try:
        data = request.get_json()

        required_fields = ['title', 'description', 'category', 'author_name', 'author_address']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'error': f'Поле {field} обязательно'}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        user_id = session.get('user_id')

        query = """
            INSERT INTO improvements 
            (title, description, category, author_name, author_address, author_phone, user_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            data['title'],
            data['description'],
            data['category'],
            data['author_name'],
            data['author_address'],
            data.get('phone'),
            user_id
        ))

        conn.commit()
        idea_id = cursor.lastrowid

        cursor.execute("SELECT * FROM improvements WHERE id = %s", (idea_id,))
        new_idea = cursor.fetchone()

        if new_idea and new_idea['created_at']:
            new_idea['created_at'] = new_idea['created_at'].isoformat()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'message': 'Идея успешно опубликована!',
            'data': new_idea
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/improvements/<int:idea_id>/vote', methods=['POST'])
def vote_improvement(idea_id):
    """Проголосовать за идею"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        # Проверяем, существует ли идея
        cursor.execute("SELECT id, status FROM improvements WHERE id = %s", (idea_id,))
        idea = cursor.fetchone()

        if not idea:
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Идея не найдена'}), 404

        if idea['status'] == 'rejected':
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'За эту идею нельзя голосовать'}), 400

        user_id = session.get('user_id')
        user_ip = request.remote_addr
        user_agent = request.headers.get('User-Agent', '')

        # Создаем хеш браузера для идентификации неавторизованных пользователей
        browser_hash = hashlib.md5(user_agent.encode()).hexdigest() if user_agent else ''

        # Проверяем, не голосовал ли уже пользователь
        vote_check_query = """
            SELECT id FROM improvement_votes 
            WHERE improvement_id = %s AND (
                user_id = %s OR 
                (user_ip = %s AND user_browser_hash = %s)
            )
        """

        cursor.execute(vote_check_query, (idea_id, user_id, user_ip, browser_hash))

        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Вы уже голосовали за эту идею'}), 400

        # Добавляем голос
        cursor.execute(
            "INSERT INTO improvement_votes (improvement_id, user_id, user_ip, user_browser_hash) VALUES (%s, %s, %s, %s)",
            (idea_id, user_id, user_ip, browser_hash)
        )

        # Обновляем счетчик голосов
        cursor.execute(
            "UPDATE improvements SET votes = votes + 1 WHERE id = %s",
            (idea_id,)
        )

        conn.commit()

        # Получаем обновленное количество голосов
        cursor.execute("SELECT votes FROM improvements WHERE id = %s", (idea_id,))
        votes = cursor.fetchone()['votes']

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'message': 'Ваш голос учтен!',
            'votes': votes
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/improvements/<int:idea_id>', methods=['GET'])
def get_improvement_detail(idea_id):
    """Получить детальную информацию об идее"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT i.*, u.full_name as user_full_name, u.email as user_email
            FROM improvements i
            LEFT JOIN users u ON i.user_id = u.id
            WHERE i.id = %s
        """, (idea_id,))

        idea = cursor.fetchone()

        if not idea:
            cursor.close()
            conn.close()
            return jsonify({'success': False, 'error': 'Идея не найдена'}), 404

        if idea['created_at']:
            idea['created_at'] = idea['created_at'].isoformat()
        if idea['updated_at']:
            idea['updated_at'] = idea['updated_at'].isoformat()

        # Получаем статистику голосов
        cursor.execute("""
            SELECT 
                COUNT(*) as total_votes,
                COUNT(DISTINCT user_id) as unique_users
            FROM improvement_votes 
            WHERE improvement_id = %s
        """, (idea_id,))

        stats = cursor.fetchone()
        idea['vote_stats'] = stats

        # Проверяем, голосовал ли текущий пользователь
        user_id = session.get('user_id')
        if user_id:
            cursor.execute(
                "SELECT id FROM improvement_votes WHERE improvement_id = %s AND user_id = %s",
                (idea_id, user_id)
            )
            idea['has_voted'] = cursor.fetchone() is not None
        else:
            idea['has_voted'] = False

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'data': idea
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/improvements/stats', methods=['GET'])
def get_improvements_stats():
    """Получить статистику по улучшениям"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        # Общая статистика
        cursor.execute("SELECT COUNT(*) as total FROM improvements WHERE status != 'rejected'")
        total_ideas = cursor.fetchone()['total']

        cursor.execute("SELECT SUM(votes) as total_votes FROM improvements")
        total_votes = cursor.fetchone()['total_votes'] or 0

        cursor.execute("SELECT MAX(votes) as top_votes FROM improvements")
        top_votes = cursor.fetchone()['top_votes'] or 0

        cursor.execute("SELECT COUNT(*) as implemented FROM improvements WHERE status = 'completed'")
        implemented = cursor.fetchone()['implemented']

        # Статистика по категориям
        cursor.execute("""
            SELECT 
                category,
                COUNT(*) as count,
                SUM(votes) as votes,
                AVG(votes) as avg_votes
            FROM improvements 
            WHERE status != 'rejected'
            GROUP BY category
            ORDER BY votes DESC
        """)

        category_stats = cursor.fetchall()

        # Самые популярные идеи
        cursor.execute("""
            SELECT title, votes, category, status
            FROM improvements 
            WHERE status != 'rejected'
            ORDER BY votes DESC 
            LIMIT 5
        """)

        top_ideas = cursor.fetchall()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'stats': {
                'total_ideas': total_ideas,
                'total_votes': total_votes,
                'top_votes': top_votes,
                'implemented': implemented,
                'category_stats': category_stats,
                'top_ideas': top_ideas
            }
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/improvements/categories', methods=['GET'])
def get_improvement_categories():
    """Получить список категорий улучшений"""
    categories = [
        {'id': 'playground', 'name': 'Детские площадки', 'icon': 'fa-child'},
        {'id': 'bench', 'name': 'Лавочки и места отдыха', 'icon': 'fa-chair'},
        {'id': 'flowers', 'name': 'Клумбы и озеленение', 'icon': 'fa-seedling'},
        {'id': 'lighting', 'name': 'Освещение двора', 'icon': 'fa-lightbulb'},
        {'id': 'parking', 'name': 'Парковочные места', 'icon': 'fa-car'},
        {'id': 'security', 'name': 'Безопасность и охрана', 'icon': 'fa-shield-alt'},
        {'id': 'playground_equipment', 'name': 'Спортивное оборудование', 'icon': 'fa-running'},
        {'id': 'waste', 'name': 'Уборка и вывоз мусора', 'icon': 'fa-trash-alt'},
        {'id': 'repair', 'name': 'Ремонтные работы', 'icon': 'fa-tools'},
        {'id': 'other', 'name': 'Другое', 'icon': 'fa-lightbulb'}
    ]

    return jsonify({
        'success': True,
        'categories': categories
    })


@app.route('/api/user/improvements', methods=['GET'])
@login_required
def get_user_improvements():
    """Получить идеи текущего пользователя"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT * FROM improvements 
            WHERE user_id = %s 
            ORDER BY created_at DESC
        """, (session['user_id'],))

        improvements = cursor.fetchall()

        for idea in improvements:
            if idea['created_at']:
                idea['created_at'] = idea['created_at'].isoformat()
            if idea['updated_at']:
                idea['updated_at'] = idea['updated_at'].isoformat()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'data': improvements
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# API endpoints для событий
@app.route('/api/events', methods=['GET'])
def get_events():
    """Получить все события"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT * FROM events 
            WHERE start_date >= CURDATE() 
            ORDER BY start_date ASC
        """)

        events = cursor.fetchall()

        for event in events:
            if event['start_date']:
                event['start_date'] = event['start_date'].isoformat()
            if event['end_date']:
                event['end_date'] = event['end_date'].isoformat()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'events': events
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/events', methods=['POST'])
@login_required
def create_event():
    """Создать новое событие"""
    try:
        data = request.get_json()

        required_fields = ['title', 'type', 'start_date', 'end_date']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'error': f'Поле {field} обязательно'}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        query = """
            INSERT INTO events (title, type, start_date, end_date, description, location, created_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            data['title'],
            data['type'],
            data['start_date'],
            data['end_date'],
            data.get('description', ''),
            data.get('location', ''),
            session['user_id']
        ))

        conn.commit()
        event_id = cursor.lastrowid

        cursor.execute("SELECT * FROM events WHERE id = %s", (event_id,))
        new_event = cursor.fetchone()

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'message': 'Событие успешно создано',
            'event': new_event
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/payment_reminders', methods=['GET'])
@login_required
def get_payment_reminders():
    """Получить напоминания о платежах"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        # Получаем текущего пользователя
        cursor.execute("SELECT address FROM users WHERE id = %s", (session['user_id'],))
        user = cursor.fetchone()

        if not user:
            return jsonify({'success': False, 'error': 'Пользователь не найден'}), 404

        # Здесь можно добавить логику для получения напоминаний о платежах
        # Пока возвращаем тестовые данные

        reminders = [
            {
                'id': 1,
                'title': 'Оплата за коммунальные услуги',
                'amount': 4500.00,
                'due_date': (datetime.now() + timedelta(days=5)).isoformat(),
                'type': 'housing',
                'description': 'Ежемесячный платеж за содержание жилья'
            },
            {
                'id': 2,
                'title': 'Капитальный ремонт',
                'amount': 1200.00,
                'due_date': (datetime.now() + timedelta(days=12)).isoformat(),
                'type': 'repair',
                'description': 'Взнос на капитальный ремонт'
            }
        ]

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'reminders': reminders
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/home_events', methods=['GET'])
def get_home_events():
    """Получить события для главной страницы (упрощенный формат)"""
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500

        cursor = conn.cursor(dictionary=True)

        # Получаем ближайшие события (на ближайшие 30 дней)
        cursor.execute("""
            SELECT * FROM events 
            WHERE start_date >= CURDATE() 
            AND start_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
            ORDER BY start_date ASC
            LIMIT 10
        """)

        events = cursor.fetchall()

        for event in events:
            if event['start_date']:
                event['start_date'] = event['start_date'].isoformat()
            if event['end_date']:
                event['end_date'] = event['end_date'].isoformat()

            # Добавляем понятное название типа
            type_names = {
                'subotnik': 'Субботник',
                'meeting': 'Встреча с УК',
                'holiday': 'Праздник',
                'payment': 'Срок оплаты',
                'repair': 'Ремонтные работы'
            }
            event['type_name'] = type_names.get(event['type'], event['type'])

        cursor.close()
        conn.close()

        return jsonify({
            'success': True,
            'events': events
        })

    except Error as e:
        return jsonify({'success': False, 'error': str(e)}), 500


if __name__ == '__main__':
    print("Зарегистрированные маршруты:")
    for rule in app.url_map.iter_rules():
        print(f"{rule.endpoint}: {rule.rule}")

    app.run(debug=True, port=5000)