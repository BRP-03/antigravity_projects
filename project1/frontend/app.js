const API_BASE = 'http://localhost:5000/api';

class App {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('user')) || null;
        this.currentTheme = localStorage.getItem('theme') || 'dark';
        this.currentRoute = 'home';
        this.quillInstance = null;
        this.currentQuestionId = null;
        this.notifications = [];
        this.currentSearch = '';
        this.currentTag = '';
        this.currentSort = 'newest';
        
        this.applyTheme(this.currentTheme);
        lucide.createIcons();
        this.updateUIForUser();
        this.navigate('home');
        
        document.addEventListener('click', (e) => {
            const container = document.getElementById('notificationContainer');
            const dropdown = document.getElementById('notificationDropdown');
            if (container && !container.contains(e.target) && dropdown && dropdown.style.display === 'block') {
                dropdown.style.display = 'none';
            }
        });

        setInterval(() => this.fetchNotifications(), 10000);
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'info';
        if(type==='success') icon = 'check-circle';
        if(type==='error') icon = 'alert-circle';

        toast.innerHTML = `<i data-lucide="${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);
        lucide.createIcons();
        
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Router
    async navigate(route, id = null) {
        this.currentRoute = route;
        this.quillInstance = null;
        const main = document.getElementById('mainContent');
        main.innerHTML = '';
        
        const template = document.getElementById(`tpl-${route}`);
        if (!template) {
            main.innerHTML = `<div class="empty-state"><i data-lucide="alert-triangle"></i><h2>404 Not Found</h2></div>`;
            lucide.createIcons();
            return;
        }

        const clone = template.content.cloneNode(true);
        main.appendChild(clone);
        lucide.createIcons();

        // Update sidebar
        document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
        const activeLink = document.getElementById(`nav-${route}`);
        if(activeLink) activeLink.classList.add('active');

        if (route === 'home') {
            await this.loadQuestions();
        } else if (route === 'ask') {
            if (!this.currentUser) return this.navigate('login');
            this.initQuill('qEditor');
        } else if (route === 'question-detail') {
            this.currentQuestionId = id;
            await this.loadQuestionDetail(id);
        } else if (route === 'login') {
            this.toggleLoginFields();
        } else if (route === 'profile') {
            await this.loadProfile(id);
        } else if (route === 'tags') {
            this.loadTagsView();
        }
        
        this.updateUIForUser();
    }

    initQuill(elementId, content = '') {
        this.quillInstance = new Quill(`#${elementId}`, {
            theme: 'snow',
            modules: {
                toolbar: [
                    ['bold', 'italic', 'strike'],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    ['link', 'image', 'code-block'],
                    [{ 'align': [] }],
                    ['clean']
                ]
            },
            placeholder: 'Write here...'
        });
        if (content) {
            this.quillInstance.root.innerHTML = content;
        }
    }

    // Theme & Settings
    applyTheme(theme) {
        if (theme === 'light') {
            document.body.classList.add('light-mode');
            const icon = document.getElementById('themeIcon');
            if(icon) icon.setAttribute('data-lucide', 'sun');
        } else {
            document.body.classList.remove('light-mode');
            const icon = document.getElementById('themeIcon');
            if(icon) icon.setAttribute('data-lucide', 'moon');
        }
        lucide.createIcons();
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', this.currentTheme);
        this.applyTheme(this.currentTheme);
    }

    toggleSettings() {
        const modal = document.getElementById('settingsModal');
        modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
        
        const authSet = document.getElementById('authSettings');
        const guestPrompt = document.getElementById('guestSettingsPrompt');
        
        if (this.currentUser) {
            authSet.style.display = 'block';
            guestPrompt.style.display = 'none';
            document.getElementById('setReqUsername').value = this.currentUser.username;
        } else {
            authSet.style.display = 'none';
            guestPrompt.style.display = 'block';
        }
    }

    async saveSettings() {
        if (!this.currentUser) return;
        const newUsername = document.getElementById('setReqUsername').value;
        const newPassword = document.getElementById('setReqPassword').value;
        const confirm = document.getElementById('setReqConfirm').value;

        if (newPassword && newPassword !== confirm) {
            return this.showToast('Passwords do not match!', 'error');
        }

        const data = {};
        if (newUsername && newUsername !== this.currentUser.username) data.username = newUsername;
        if (newPassword) data.password = newPassword;

        if (Object.keys(data).length === 0) {
            this.toggleSettings();
            return;
        }

        try {
            const user = await this.apiPut(`/users/${this.currentUser.id}`, data);
            this.currentUser = user;
            localStorage.setItem('user', JSON.stringify(user));
            this.updateUIForUser();
            this.toggleSettings();
            this.showToast('Settings updated successfully!', 'success');
            if(this.currentRoute === 'home') this.loadQuestions();
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('user');
        this.updateUIForUser();
        this.toggleSettings();
        this.showToast('Logged out successfully', 'success');
        this.navigate('home');
    }

    updateUIForUser() {
        const loginNavBtn = document.getElementById('loginNavBtn');
        const loggedInUserDisplay = document.getElementById('loggedInUserDisplay');
        const userAvatar = document.getElementById('userAvatar');
        const askBtn = document.getElementById('askBtn');
        const notifContainer = document.getElementById('notificationContainer');
        const navProfile = document.getElementById('nav-profile');
        
        if (this.currentUser) {
            if (loginNavBtn) loginNavBtn.style.display = 'none';
            if (loggedInUserDisplay) loggedInUserDisplay.style.display = 'flex';
            if (userAvatar) {
                userAvatar.textContent = this.currentUser.username.charAt(0).toUpperCase();
                userAvatar.onclick = () => this.navigate('profile', this.currentUser.id);
            }
            if (askBtn) askBtn.style.display = 'inline-flex';
            if (notifContainer) notifContainer.style.display = 'block';
            if (navProfile) navProfile.onclick = () => this.navigate('profile', this.currentUser.id);
            this.fetchNotifications();
        } else {
            if (loginNavBtn) loginNavBtn.style.display = 'inline-flex';
            if (loggedInUserDisplay) loggedInUserDisplay.style.display = 'none';
            if (askBtn) askBtn.style.display = 'none';
            if (notifContainer) notifContainer.style.display = 'none';
            if (navProfile) navProfile.onclick = () => this.navigate('login');
        }

        const addAnswerSec = document.getElementById('addAnswerSection');
        const loginPrompt = document.getElementById('loginPrompt');
        
        if (addAnswerSec && loginPrompt) {
            if (this.currentUser) {
                addAnswerSec.style.display = 'block';
                loginPrompt.style.display = 'none';
                if (!this.quillInstance) this.initQuill('aEditor');
            } else {
                addAnswerSec.style.display = 'none';
                loginPrompt.style.display = 'block';
            }
        }
    }

    toggleLoginFields() {
        const role = document.getElementById('loginRole').value;
        const usernameField = document.getElementById('usernameField');
        const registerPrompt = document.getElementById('registerPrompt');
        
        if (role === 'Admin') {
            usernameField.style.display = 'none';
            registerPrompt.style.display = 'none';
        } else {
            usernameField.style.display = 'block';
            registerPrompt.style.display = 'block';
        }
    }

    async submitLogin() {
        const role = document.getElementById('loginRole').value;
        const password = document.getElementById('loginPassword').value;
        const username = role === 'User' ? document.getElementById('loginUsername').value : 'admin';
        
        if (!password || (role === 'User' && !username)) {
            return this.showToast('Please fill in all fields', 'error');
        }

        try {
            const user = await this.apiPost('/auth/login', { username, password, role_type: role });
            this.currentUser = user;
            localStorage.setItem('user', JSON.stringify(user));
            this.showToast('Welcome back!', 'success');
            this.navigate('home');
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    async submitRegister() {
        const username = document.getElementById('regUsername').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const confirm = document.getElementById('regConfirm').value;
        
        if (!username || !email || !password || !confirm) return this.showToast('Please fill in all fields', 'error');
        if (password !== confirm) return this.showToast('Passwords do not match', 'error');

        try {
            const user = await this.apiPost('/auth/register', { username, email, password });
            this.currentUser = user;
            localStorage.setItem('user', JSON.stringify(user));
            this.showToast('Account created successfully!', 'success');
            this.navigate('home');
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    togglePassword(fieldId) {
        const field = document.getElementById(fieldId);
        if (field) {
            field.type = field.type === 'password' ? 'text' : 'password';
        }
    }

    // API Helpers
    async apiGet(path) {
        const res = await fetch(`${API_BASE}${path}`);
        if (!res.ok) throw new Error('API Error');
        return res.json();
    }

    async apiPost(path, data) {
        const res = await fetch(`${API_BASE}${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'API Error');
        }
        return res.json();
    }

    async apiPut(path, data) {
        const res = await fetch(`${API_BASE}${path}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'API Error');
        }
        return res.json();
    }
    
    async apiDelete(path) {
        const res = await fetch(`${API_BASE}${path}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('API Error');
        return res.json();
    }

    // Data Loaders
    searchQuestions(query) {
        this.currentSearch = query;
        if(this.currentRoute !== 'home') this.navigate('home');
        else this.loadQuestions();
    }
    
    filterTag(tag) {
        this.currentTag = tag;
        if(this.currentRoute !== 'home') this.navigate('home');
        else this.loadQuestions();
    }
    
    filterSort(sortType, element) {
        this.currentSort = sortType;
        document.querySelectorAll('.sort-tab').forEach(el => el.classList.remove('active'));
        if(element) element.classList.add('active');
        this.loadQuestions();
    }

    async loadQuestions() {
        try {
            const params = new URLSearchParams();
            if(this.currentSearch) params.append('search', this.currentSearch);
            if(this.currentTag) params.append('tag', this.currentTag);
            if(this.currentSort) params.append('sort', this.currentSort);
            
            const questions = await this.apiGet(`/questions?${params.toString()}`);
            const list = document.getElementById('questionList');
            list.innerHTML = '';
            
            if (questions.length === 0) {
                list.innerHTML = `
                    <div class="empty-state">
                        <i data-lucide="inbox" style="width: 64px; height: 64px;"></i>
                        <h3>No questions found</h3>
                        <p>Be the first to ask or try a different search!</p>
                    </div>`;
                lucide.createIcons();
                return;
            }

            questions.forEach(q => {
                const el = document.createElement('div');
                el.className = 'question-card glassmorphism';
                
                const tagsHtml = q.tags.map(t => `<span class="tag" onclick="event.stopPropagation(); app.filterTag('${t}')">${t}</span>`).join('');
                
                const tmp = document.createElement('div');
                tmp.innerHTML = q.description;
                const text = tmp.textContent || tmp.innerText || "";
                
                let controls = '';
                if (this.currentUser && this.currentUser.role === 'Admin') {
                    controls += `<button class="icon-btn danger-hover" style="position: absolute; top: 10px; right: 10px;" onclick="event.stopPropagation(); app.deleteQuestion(${q.id})" title="Delete Question"><i data-lucide="trash-2"></i></button>`;
                }

                el.innerHTML = `
                    <div class="q-stats" onclick="app.navigate('question-detail', ${q.id})">
                        <div class="stat-value">${q.answer_count}</div>
                        <div>answers</div>
                        <div style="font-size: 0.75rem; margin-top:5px;">${q.views} views</div>
                        ${q.accepted_answer_id ? `<div style="color:var(--accent-color); margin-top:5px;"><i data-lucide="check-circle" width="16"></i></div>` : ''}
                    </div>
                    <div class="q-content" onclick="app.navigate('question-detail', ${q.id})" style="cursor: pointer;">
                        <div class="q-title">${q.title}</div>
                        <div class="q-excerpt">${text}</div>
                        <div class="tags">${tagsHtml}</div>
                        <div class="q-meta">asked by <span class="comment-author" onclick="event.stopPropagation(); app.navigate('profile', ${q.author_id})">${q.author_name}</span></div>
                        ${controls}
                    </div>
                `;
                list.appendChild(el);
            });
            lucide.createIcons();
        } catch (e) {
            this.showToast('Failed to load questions', 'error');
        }
    }

    async loadQuestionDetail(id) {
        try {
            const q = await this.apiGet(`/questions/${id}`);
            document.getElementById('detailTitle').textContent = q.title;
            const authorLink = document.getElementById('detailAuthor');
            authorLink.textContent = q.author_name;
            authorLink.onclick = () => this.navigate('profile', q.author_id);
            
            document.getElementById('detailDate').textContent = new Date(q.created_at).toLocaleDateString();
            document.getElementById('detailViews').textContent = q.views;
            document.getElementById('detailBody').innerHTML = q.description;
            document.getElementById('detailTags').innerHTML = q.tags.map(t => `<span class="tag" onclick="app.filterTag('${t}')">${t}</span>`).join('');
            
            if (this.currentUser && this.currentUser.username === q.author_name) {
                const editBtn = document.createElement('button');
                editBtn.className = 'btn';
                editBtn.style.cssText = 'background: rgba(255,255,255,0.1); color: var(--text-primary); margin-left: 15px; font-size: 0.8rem;';
                editBtn.innerHTML = '<i data-lucide="edit-2" style="width: 14px;"></i> Edit';
                editBtn.onclick = () => this.startEditQuestion(q);
                document.getElementById('detailTitle').appendChild(editBtn);
            }

            document.getElementById('answersCount').textContent = `${q.answers.length} Answers`;
            const list = document.getElementById('answersList');
            list.innerHTML = '';
            
            q.answers.forEach(a => {
                const score = a.upvotes - a.downvotes;
                const isAccepted = q.accepted_answer_id === a.id;
                
                const el = document.createElement('div');
                el.className = `answer-card glassmorphism ${isAccepted ? 'accepted' : ''}`;
                
                let acceptBtnHtml = '';
                if (isAccepted) {
                    acceptBtnHtml = `<button class="accept-btn accepted-mark" title="Accepted Answer"><i data-lucide="check"></i></button>`;
                } else if (this.currentUser && this.currentUser.id === q.author_id) {
                    acceptBtnHtml = `<button class="accept-btn" onclick="app.acceptAnswer(${a.id})" title="Mark as accepted"><i data-lucide="check"></i></button>`;
                }
                
                let controls = '';
                if (this.currentUser) {
                    if (this.currentUser.role === 'Admin') {
                        controls += `<button class="icon-btn danger-hover" style="position: absolute; top: 10px; right: 10px;" onclick="app.deleteAnswer(${a.id})" title="Delete"><i data-lucide="trash-2"></i></button>`;
                    }
                    if (this.currentUser.username === a.author_name) {
                        controls += `<button class="icon-btn" style="position: absolute; top: 10px; right: 40px;" onclick="app.startEditAnswer(${a.id}, \`${btoa(encodeURIComponent(a.description))}\`)" title="Edit"><i data-lucide="edit-2"></i></button>`;
                    }
                }

                const commentsHtml = a.comments.map(c => `
                    <div class="comment">
                        ${c.content} - <span class="comment-author" onclick="app.navigate('profile', ${c.user_id})">${c.author_name}</span> <span style="opacity:0.6; font-size:0.75rem;">${new Date(c.created_at).toLocaleString()}</span>
                    </div>
                `).join('');

                const addCommentHtml = this.currentUser ? `
                    <div class="add-comment">
                        <input type="text" id="commentInput-${a.id}" class="input-field" placeholder="Add a comment...">
                        <button class="btn primary-btn" onclick="app.submitComment(${a.id})">Comment</button>
                    </div>
                ` : '';

                el.innerHTML = `
                    <div class="vote-controls">
                        <button class="vote-btn" onclick="app.voteAnswer(${a.id}, 'up')"><i data-lucide="chevron-up"></i></button>
                        <div class="vote-score">${score}</div>
                        <button class="vote-btn" onclick="app.voteAnswer(${a.id}, 'down')"><i data-lucide="chevron-down"></i></button>
                        ${acceptBtnHtml}
                    </div>
                    <div class="q-content" style="position: relative;" id="answerBlock-${a.id}">
                        <div class="q-body">${a.description}</div>
                        <div class="q-meta">answered by <span class="comment-author" onclick="app.navigate('profile', ${a.author_id})">${a.author_name}</span></div>
                        ${controls}
                        <div class="comments-section">
                            ${commentsHtml}
                            ${addCommentHtml}
                        </div>
                    </div>
                `;
                list.appendChild(el);
            });
            lucide.createIcons();
            this.updateUIForUser();
        } catch (e) {
            this.showToast('Failed to load question', 'error');
        }
    }

    async loadProfile(id) {
        try {
            const p = await this.apiGet(`/users/${id}/profile`);
            document.getElementById('profAvatar').textContent = p.username.charAt(0).toUpperCase();
            document.getElementById('profName').textContent = p.username;
            document.getElementById('profRep').textContent = p.reputation;

            const qList = document.getElementById('profQuestions');
            qList.innerHTML = p.questions.length ? p.questions.map(q => `
                <div style="margin-bottom: 10px;">
                    <a onclick="app.navigate('question-detail', ${q.id})">${q.title}</a>
                    <div style="font-size:0.8rem; color:var(--text-secondary)">${new Date(q.created_at).toLocaleDateString()}</div>
                </div>
            `).join('') : '<span style="color:var(--text-secondary)">No questions asked.</span>';

            const aList = document.getElementById('profAnswers');
            aList.innerHTML = p.answers.length ? p.answers.map(a => `
                <div style="margin-bottom: 10px;">
                    <a onclick="app.navigate('question-detail', ${a.question_id})">Re: ${a.question_title}</a>
                    <div style="font-size:0.8rem; color:var(--text-secondary)">Score: ${a.upvotes - a.downvotes} &bull; ${new Date(a.created_at).toLocaleDateString()}</div>
                </div>
            `).join('') : '<span style="color:var(--text-secondary)">No answers provided.</span>';

        } catch(e) {
            this.showToast('Profile not found', 'error');
            this.navigate('home');
        }
    }

    loadTagsView() {
        const main = document.getElementById('mainContent');
        main.innerHTML = `
            <h1>Popular Tags</h1>
            <p style="color:var(--text-secondary); margin-bottom: 20px;">Click a tag to filter questions.</p>
            <div class="tags" style="font-size: 1.1rem;">
                <span class="tag" onclick="app.filterTag('React')">React</span>
                <span class="tag" onclick="app.filterTag('JavaScript')">JavaScript</span>
                <span class="tag" onclick="app.filterTag('Python')">Python</span>
                <span class="tag" onclick="app.filterTag('HTML')">HTML</span>
                <span class="tag" onclick="app.filterTag('CSS')">CSS</span>
                <span class="tag" onclick="app.filterTag('Node.js')">Node.js</span>
            </div>
        `;
    }

    // Actions
    async submitQuestion() {
        if (!this.currentUser) return this.showToast('Please login to ask a question', 'error');
        
        const title = document.getElementById('qTitle').value;
        const description = this.quillInstance.root.innerHTML;
        const tagsRaw = document.getElementById('qTags').value;
        const tags = tagsRaw.split(',').map(t => t.trim()).filter(t => t);
        
        if (!title || this.quillInstance.getText().trim() === '') {
            return this.showToast('Title and description are required', 'error');
        }

        try {
            const res = await this.apiPost('/questions', {
                title, description, tags, author_id: this.currentUser.id
            });
            this.showToast('Question posted!', 'success');
            this.navigate('question-detail', res.id);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    startEditQuestion(q) {
        document.getElementById('detailBody').innerHTML = `
            <div id="editQEditor" class="rich-editor" style="background:var(--surface-color)"></div>
            <div style="margin-top:10px;">
                <input type="text" id="editQTags" class="input-field" value="${q.tags.join(', ')}">
                <button class="btn primary-btn mt-4" onclick="app.submitEditQuestion(${q.id})">Save Changes</button>
                <button class="btn mt-4" style="background:rgba(255,255,255,0.1); color:var(--text-primary)" onclick="app.loadQuestionDetail(${q.id})">Cancel</button>
            </div>`;
        this.initQuill('editQEditor', q.description);
    }

    async submitEditQuestion(id) {
        const title = document.getElementById('detailTitle').innerText.replace('Edit', '').trim();
        const description = this.quillInstance.root.innerHTML;
        const tagsRaw = document.getElementById('editQTags').value;
        const tags = tagsRaw.split(',').map(t => t.trim()).filter(t => t);
        
        try {
            await this.apiPut(`/questions/${id}`, { title, description, tags });
            this.showToast('Question updated', 'success');
            this.loadQuestionDetail(id);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    async submitAnswer() {
        if (!this.currentUser) return this.showToast('Please login to answer', 'error');
        const description = this.quillInstance.root.innerHTML;
        if (this.quillInstance.getText().trim() === '') return this.showToast('Answer cannot be empty', 'error');

        try {
            await this.apiPost('/answers', { question_id: this.currentQuestionId, description, author_id: this.currentUser.id });
            this.quillInstance.root.innerHTML = '';
            this.showToast('Answer posted!', 'success');
            this.loadQuestionDetail(this.currentQuestionId);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    startEditAnswer(id, base64Desc) {
        const desc = decodeURIComponent(atob(base64Desc));
        const block = document.getElementById(`answerBlock-${id}`);
        block.innerHTML = `
            <div id="editAEditor-${id}" class="rich-editor" style="background:var(--surface-color)"></div>
            <button class="btn primary-btn mt-4" onclick="app.submitEditAnswer(${id})">Save Changes</button>
            <button class="btn mt-4" style="background:rgba(255,255,255,0.1); color:var(--text-primary)" onclick="app.loadQuestionDetail(app.currentQuestionId)">Cancel</button>
        `;
        const tempQuill = new Quill(`#editAEditor-${id}`, { theme: 'snow', modules: { toolbar: [['bold', 'italic', 'strike'], [{'list': 'ordered'}, {'list': 'bullet'}], ['link', 'clean']] } });
        tempQuill.root.innerHTML = desc;
        window[`tempQuill_${id}`] = tempQuill;
    }

    async submitEditAnswer(id) {
        const tempQuill = window[`tempQuill_${id}`];
        if (!tempQuill) return;
        try {
            await this.apiPut(`/answers/${id}`, { description: tempQuill.root.innerHTML });
            this.showToast('Answer updated', 'success');
            this.loadQuestionDetail(this.currentQuestionId);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    async submitComment(answerId) {
        const content = document.getElementById(`commentInput-${answerId}`).value;
        if(!content) return;
        try {
            await this.apiPost(`/answers/${answerId}/comments`, { user_id: this.currentUser.id, content });
            this.showToast('Comment added', 'success');
            this.loadQuestionDetail(this.currentQuestionId);
        } catch(e) {
            this.showToast(e.message, 'error');
        }
    }

    async voteAnswer(id, type) {
        if (!this.currentUser) return this.showToast('Please login to vote', 'error');
        try {
            await this.apiPost(`/answers/${id}/vote`, { user_id: this.currentUser.id, vote_type: type });
            this.loadQuestionDetail(this.currentQuestionId);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    async acceptAnswer(answerId) {
        try {
            await this.apiPost(`/questions/${this.currentQuestionId}/accept`, { answer_id: answerId });
            this.showToast('Answer accepted!', 'success');
            this.loadQuestionDetail(this.currentQuestionId);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }
    
    async deleteQuestion(id) {
        if (!confirm('Are you sure you want to delete this question?')) return;
        try {
            await this.apiDelete(`/questions/${id}`);
            this.showToast('Question deleted', 'success');
            if (this.currentRoute === 'home') this.loadQuestions();
            else this.navigate('home');
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }
    
    async deleteAnswer(id) {
        if (!confirm('Are you sure you want to delete this answer?')) return;
        try {
            await this.apiDelete(`/answers/${id}`);
            this.showToast('Answer deleted', 'success');
            this.loadQuestionDetail(this.currentQuestionId);
        } catch (e) {
            this.showToast(e.message, 'error');
        }
    }

    async fetchNotifications() {
        if (!this.currentUser) {
            const badge = document.getElementById('notificationBadge');
            if (badge) badge.style.display = 'none';
            return;
        }
        try {
            const notifs = await this.apiGet(`/notifications/${this.currentUser.id}`);
            this.notifications = notifs;
            const unreadCount = notifs.filter(n => !n.is_read).length;
            
            const badge = document.getElementById('notificationBadge');
            if (badge) {
                badge.textContent = unreadCount;
                badge.style.display = unreadCount > 0 ? 'flex' : 'none';
            }
            this.renderNotifications();
        } catch (e) {
            // silent
        }
    }

    renderNotifications() {
        const list = document.getElementById('notificationList');
        if (!list) return;
        if (this.notifications.length === 0) {
            list.innerHTML = '<div style="padding: 16px; text-align: center; color: var(--text-secondary);">No notifications</div>';
            return;
        }
        list.innerHTML = this.notifications.map(n => `
            <div class="notification-item ${n.is_read ? '' : 'unread'}" onclick="app.readNotification(${n.id})">
                ${n.message}
                <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">${new Date(n.created_at).toLocaleString()}</div>
            </div>`).join('');
    }

    toggleNotifications() {
        const dropdown = document.getElementById('notificationDropdown');
        if (dropdown) dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    }

    async readNotification(id) {
        try {
            await this.apiPost(`/notifications/${id}/read`, {});
            this.fetchNotifications();
        } catch (e) {
            // silent
        }
    }
}

const app = new App();
