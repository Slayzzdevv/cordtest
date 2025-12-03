const socket = io();

let currentUser = null;

const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const submitBtn = loginForm.querySelector('.btn-primary');

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    const errorDiv = document.getElementById('errorMessage');
    
    if (!username) {
        showError('Le nom d\'utilisateur est requis');
        return;
    }

    if (username.length < 3) {
        showError('Le nom d\'utilisateur doit contenir au moins 3 caractères');
        return;
    }

    errorDiv.classList.remove('show');
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-text').textContent = 'Connexion...';
    
    socket.emit('login', { username });
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        loginForm.dispatchEvent(new Event('submit'));
    }
});

socket.on('loginSuccess', (data) => {
    currentUser = data;
    localStorage.setItem('slayzzcord_user', JSON.stringify(data));
    
    submitBtn.querySelector('.btn-text').textContent = 'Connecté !';
    submitBtn.style.background = 'linear-gradient(135deg, #43b581, #2d8659)';
    
    setTimeout(() => {
        window.location.href = '/chat.html';
    }, 500);
});

socket.on('loginError', (data) => {
    showError(data.message);
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-text').textContent = 'Se connecter';
});

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
    
    usernameInput.style.borderColor = 'rgba(240, 71, 71, 0.5)';
    
    setTimeout(() => {
        usernameInput.style.borderColor = '';
    }, 3000);
}

