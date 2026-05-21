import sqlite3
from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import datetime

app = Flask(__name__)
CORS(app)
DATABASE = 'stackit.db'

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with app.app_context():
        db = get_db()
        db.executescript('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT,
                password TEXT NOT NULL,
                role TEXT NOT NULL,
                reputation INTEGER DEFAULT 0
            );
            
            CREATE TABLE IF NOT EXISTS questions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                tags TEXT NOT NULL,
                author_id INTEGER,
                accepted_answer_id INTEGER,
                views INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(author_id) REFERENCES users(id) ON DELETE CASCADE
            );
            
            CREATE TABLE IF NOT EXISTS answers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                question_id INTEGER,
                description TEXT NOT NULL,
                author_id INTEGER,
                upvotes INTEGER DEFAULT 0,
                downvotes INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE,
                FOREIGN KEY(author_id) REFERENCES users(id) ON DELETE CASCADE
            );
            
            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                answer_id INTEGER,
                user_id INTEGER,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(answer_id) REFERENCES answers(id) ON DELETE CASCADE,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                message TEXT NOT NULL,
                is_read BOOLEAN DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            
            CREATE TABLE IF NOT EXISTS votes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                answer_id INTEGER,
                user_id INTEGER,
                vote_type TEXT,
                UNIQUE(answer_id, user_id),
                FOREIGN KEY(answer_id) REFERENCES answers(id) ON DELETE CASCADE
            );
        ''')
        
        try:
            db.execute("INSERT INTO users (username, email, password, role, reputation) VALUES ('admin', 'admin@stackit.com', 'admin123', 'Admin', 1000)")
            db.commit()
        except sqlite3.IntegrityError:
            pass
        
        db.close()

init_db()

# --- Auth Routes ---
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if not username or not password or not email:
        return jsonify({'message': 'Username, email and password are required'}), 400
        
    db = get_db()
    try:
        cur = db.execute("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, 'User')", (username, email, password))
        db.commit()
        return jsonify({'id': cur.lastrowid, 'username': username, 'role': 'User', 'reputation': 0}), 201
    except sqlite3.IntegrityError:
        return jsonify({'message': 'Username already exists'}), 400

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    role_type = data.get('role_type')
    
    db = get_db()
    
    if role_type == 'Admin':
        user = db.execute("SELECT * FROM users WHERE role = 'Admin' AND password = ?", (password,)).fetchone()
        if user:
            return jsonify({'id': user['id'], 'username': user['username'], 'role': user['role'], 'reputation': user['reputation']}), 200
        else:
            return jsonify({'message': 'Invalid Admin Password'}), 401
    else:
        user = db.execute("SELECT * FROM users WHERE username = ? AND password = ? AND role = 'User'", (username, password)).fetchone()
        if user:
            return jsonify({'id': user['id'], 'username': user['username'], 'role': user['role'], 'reputation': user['reputation']}), 200
        else:
            return jsonify({'message': 'Invalid Username or Password'}), 401

# --- User Profile ---
@app.route('/api/users/<int:id>', methods=['PUT'])
def update_user(id):
    data = request.json
    username = data.get('username')
    password = data.get('password')
    db = get_db()
    if username:
        try:
            db.execute("UPDATE users SET username = ? WHERE id = ?", (username, id))
        except sqlite3.IntegrityError:
            return jsonify({'message': 'Username already taken'}), 400
    if password:
        db.execute("UPDATE users SET password = ? WHERE id = ?", (password, id))
    db.commit()
    user = db.execute("SELECT id, username, role, reputation FROM users WHERE id = ?", (id,)).fetchone()
    return jsonify(dict(user)), 200

@app.route('/api/users/<int:id>/profile', methods=['GET'])
def get_user_profile(id):
    db = get_db()
    user = db.execute("SELECT id, username, role, reputation FROM users WHERE id = ?", (id,)).fetchone()
    if not user:
        return jsonify({'message': 'User not found'}), 404
        
    questions = db.execute('SELECT * FROM questions WHERE author_id = ? ORDER BY created_at DESC', (id,)).fetchall()
    answers = db.execute('''
        SELECT a.*, q.title as question_title 
        FROM answers a 
        JOIN questions q ON a.question_id = q.id 
        WHERE a.author_id = ? 
        ORDER BY a.created_at DESC
    ''', (id,)).fetchall()
    
    res = dict(user)
    res['questions'] = [dict(q) for q in questions]
    res['answers'] = [dict(a) for a in answers]
    return jsonify(res), 200

# --- Questions ---
@app.route('/api/questions', methods=['GET'])
def get_questions():
    search = request.args.get('search', '')
    tag = request.args.get('tag', '')
    sort = request.args.get('sort', 'newest')
    
    db = get_db()
    
    query = '''
        SELECT q.*, u.username as author_name, 
        (SELECT COUNT(*) FROM answers WHERE question_id = q.id) as answer_count
        FROM questions q
        LEFT JOIN users u ON q.author_id = u.id
        WHERE 1=1
    '''
    params = []
    
    if search:
        query += ' AND (q.title LIKE ? OR q.description LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%'])
        
    if tag:
        query += ' AND q.tags LIKE ?'
        params.append(f'%"{tag}"%')
        
    if sort == 'newest':
        query += ' ORDER BY q.created_at DESC'
    elif sort == 'unanswered':
        query += ' AND answer_count = 0 ORDER BY q.created_at DESC'
    elif sort == 'most_answered':
        query += ' ORDER BY answer_count DESC, q.created_at DESC'
        
    questions = db.execute(query, params).fetchall()
    res = []
    for q in questions:
        qd = dict(q)
        qd['tags'] = json.loads(qd['tags'])
        res.append(qd)
    return jsonify(res)

@app.route('/api/questions/<int:id>', methods=['GET'])
def get_question(id):
    db = get_db()
    # Increment views
    db.execute('UPDATE questions SET views = views + 1 WHERE id = ?', (id,))
    db.commit()
    
    q = db.execute('''
        SELECT q.*, u.username as author_name 
        FROM questions q
        LEFT JOIN users u ON q.author_id = u.id
        WHERE q.id = ?
    ''', (id,)).fetchone()
    
    if not q:
        return jsonify({'error': 'Question not found'}), 404
        
    qd = dict(q)
    qd['tags'] = json.loads(qd['tags'])
    
    answers = db.execute('''
        SELECT a.*, u.username as author_name 
        FROM answers a
        LEFT JOIN users u ON a.author_id = u.id
        WHERE a.question_id = ?
        ORDER BY a.upvotes - a.downvotes DESC, a.created_at ASC
    ''', (id,)).fetchall()
    
    answers_list = []
    for a in answers:
        ad = dict(a)
        # Fetch comments for this answer
        comments = db.execute('''
            SELECT c.*, u.username as author_name 
            FROM comments c 
            JOIN users u ON c.user_id = u.id 
            WHERE c.answer_id = ? 
            ORDER BY c.created_at ASC
        ''', (a['id'],)).fetchall()
        ad['comments'] = [dict(c) for c in comments]
        answers_list.append(ad)
        
    qd['answers'] = answers_list
    return jsonify(qd)

@app.route('/api/questions', methods=['POST'])
def create_question():
    data = request.json
    db = get_db()
    cur = db.execute(
        'INSERT INTO questions (title, description, tags, author_id) VALUES (?, ?, ?, ?)',
        (data['title'], data['description'], json.dumps(data['tags']), data['author_id'])
    )
    db.commit()
    return jsonify({'id': cur.lastrowid}), 201

@app.route('/api/questions/<int:id>', methods=['PUT'])
def update_question(id):
    data = request.json
    db = get_db()
    db.execute(
        'UPDATE questions SET title = ?, description = ?, tags = ? WHERE id = ?',
        (data['title'], data['description'], json.dumps(data['tags']), id)
    )
    db.commit()
    return jsonify({'message': 'Question updated'}), 200

# --- Answers & Comments ---
@app.route('/api/answers', methods=['POST'])
def create_answer():
    data = request.json
    db = get_db()
    cur = db.execute(
        'INSERT INTO answers (question_id, description, author_id) VALUES (?, ?, ?)',
        (data['question_id'], data['description'], data['author_id'])
    )
    q = db.execute('SELECT author_id FROM questions WHERE id = ?', (data['question_id'],)).fetchone()
    if q and q['author_id'] != data['author_id']:
        db.execute('INSERT INTO notifications (user_id, message) VALUES (?, ?)', (q['author_id'], f"Someone answered your question."))
    db.commit()
    return jsonify({'id': cur.lastrowid}), 201

@app.route('/api/answers/<int:id>', methods=['PUT'])
def update_answer(id):
    data = request.json
    db = get_db()
    db.execute('UPDATE answers SET description = ? WHERE id = ?', (data['description'], id))
    db.commit()
    return jsonify({'message': 'Answer updated'}), 200

@app.route('/api/answers/<int:id>/comments', methods=['POST'])
def create_comment(id):
    data = request.json
    db = get_db()
    db.execute(
        'INSERT INTO comments (answer_id, user_id, content) VALUES (?, ?, ?)',
        (id, data['user_id'], data['content'])
    )
    
    # Notify answer author
    a = db.execute('SELECT author_id FROM answers WHERE id = ?', (id,)).fetchone()
    if a and a['author_id'] != data['user_id']:
        db.execute('INSERT INTO notifications (user_id, message) VALUES (?, ?)', (a['author_id'], f"Someone commented on your answer."))
        
    db.commit()
    return jsonify({'message': 'Comment added'}), 201

@app.route('/api/answers/<int:id>/vote', methods=['POST'])
def vote_answer(id):
    data = request.json
    user_id = data['user_id']
    vote_type = data['vote_type']
    
    db = get_db()
    existing = db.execute('SELECT vote_type FROM votes WHERE answer_id = ? AND user_id = ?', (id, user_id)).fetchone()
    a = db.execute('SELECT author_id FROM answers WHERE id = ?', (id,)).fetchone()
    author_id = a['author_id']
    
    if existing:
        if existing['vote_type'] == vote_type:
            return jsonify({'message': 'Already voted'}), 400
        else:
            db.execute('UPDATE votes SET vote_type = ? WHERE answer_id = ? AND user_id = ?', (vote_type, id, user_id))
            if vote_type == 'up':
                db.execute('UPDATE answers SET upvotes = upvotes + 1, downvotes = downvotes - 1 WHERE id = ?', (id,))
                db.execute('UPDATE users SET reputation = reputation + 12 WHERE id = ?', (author_id,)) # +10 for up, +2 reversed down
            else:
                db.execute('UPDATE answers SET upvotes = upvotes - 1, downvotes = downvotes + 1 WHERE id = ?', (id,))
                db.execute('UPDATE users SET reputation = reputation - 12 WHERE id = ?', (author_id,))
    else:
        db.execute('INSERT INTO votes (answer_id, user_id, vote_type) VALUES (?, ?, ?)', (id, user_id, vote_type))
        if vote_type == 'up':
            db.execute('UPDATE answers SET upvotes = upvotes + 1 WHERE id = ?', (id,))
            db.execute('UPDATE users SET reputation = reputation + 10 WHERE id = ?', (author_id,))
        else:
            db.execute('UPDATE answers SET downvotes = downvotes + 1 WHERE id = ?', (id,))
            db.execute('UPDATE users SET reputation = reputation - 2 WHERE id = ?', (author_id,))
            
    db.commit()
    return jsonify({'message': 'Vote recorded'}), 200

@app.route('/api/questions/<int:id>/accept', methods=['POST'])
def accept_answer(id):
    data = request.json
    answer_id = data['answer_id']
    db = get_db()
    
    q = db.execute('SELECT accepted_answer_id FROM questions WHERE id = ?', (id,)).fetchone()
    old_answer_id = q['accepted_answer_id']
    
    if old_answer_id != answer_id:
        db.execute('UPDATE questions SET accepted_answer_id = ? WHERE id = ?', (answer_id, id))
        
        # Give rep to new accepted answer author
        new_a = db.execute('SELECT author_id FROM answers WHERE id = ?', (answer_id,)).fetchone()
        db.execute('UPDATE users SET reputation = reputation + 15 WHERE id = ?', (new_a['author_id'],))
        
        # Remove rep from old if it existed
        if old_answer_id:
            old_a = db.execute('SELECT author_id FROM answers WHERE id = ?', (old_answer_id,)).fetchone()
            db.execute('UPDATE users SET reputation = reputation - 15 WHERE id = ?', (old_a['author_id'],))
            
        db.commit()
    return jsonify({'message': 'Answer accepted'}), 200

# --- Notifications & Admin ---
@app.route('/api/notifications/<int:user_id>', methods=['GET'])
def get_notifications(user_id):
    db = get_db()
    nots = db.execute('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC', (user_id,)).fetchall()
    return jsonify([dict(n) for n in nots])

@app.route('/api/notifications/<int:id>/read', methods=['POST'])
def read_notification(id):
    db = get_db()
    db.execute('UPDATE notifications SET is_read = 1 WHERE id = ?', (id,))
    db.commit()
    return jsonify({'message': 'Marked as read'}), 200

@app.route('/api/questions/<int:id>', methods=['DELETE'])
def delete_question(id):
    db = get_db()
    db.execute('DELETE FROM votes WHERE answer_id IN (SELECT id FROM answers WHERE question_id = ?)', (id,))
    db.execute('DELETE FROM comments WHERE answer_id IN (SELECT id FROM answers WHERE question_id = ?)', (id,))
    db.execute('DELETE FROM answers WHERE question_id = ?', (id,))
    db.execute('DELETE FROM questions WHERE id = ?', (id,))
    db.commit()
    return jsonify({'message': 'Question deleted'}), 200

@app.route('/api/answers/<int:id>', methods=['DELETE'])
def delete_answer(id):
    db = get_db()
    db.execute('DELETE FROM votes WHERE answer_id = ?', (id,))
    db.execute('DELETE FROM comments WHERE answer_id = ?', (id,))
    db.execute('DELETE FROM answers WHERE id = ?', (id,))
    db.execute('UPDATE questions SET accepted_answer_id = NULL WHERE accepted_answer_id = ?', (id,))
    db.commit()
    return jsonify({'message': 'Answer deleted'}), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
