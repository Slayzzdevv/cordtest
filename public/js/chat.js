const socket = io();
window.socket = socket;

let currentUser = null;
let currentChat = null;
let currentChatType = null;

window.currentChat = currentChat;
window.currentChatType = currentChatType;

const userData = JSON.parse(localStorage.getItem('slayzzcord_user'));
if (!userData) {
    window.location.href = '/';
} else {
    currentUser = userData;
    document.getElementById('currentUsername').textContent = currentUser.username;
    socket.emit('login', { username: currentUser.username });
}

socket.on('loginSuccess', (data) => {
    currentUser = data;
    localStorage.setItem('slayzzcord_user', JSON.stringify(data));
    loadFriends();
    loadGroups();
});

socket.on('friendsList', (friends) => {
    renderFriends(friends);
});

socket.on('groupsList', (groups) => {
    renderGroups(groups);
});

socket.on('newMessage', (data) => {
    if (currentChat && currentChatType) {
        if (currentChatType === 'private' && data.from.id === currentChat) {
            addMessageToChat(data);
        } else if (currentChatType === 'group' && data.groupId === currentChat) {
            addMessageToChat(data);
        }
    }
});

socket.on('addFriendSuccess', (friend) => {
    loadFriends();
    closeModal();
});

socket.on('addFriendError', (data) => {
    alert(data.message);
});

socket.on('createGroupSuccess', (group) => {
    loadGroups();
    closeModal();
    selectGroup(group.id);
});

socket.on('createGroupError', (data) => {
    alert(data.message);
});

socket.on('joinGroupSuccess', (group) => {
    loadGroups();
    closeModal();
    selectGroup(group.id);
});

socket.on('joinGroupError', (data) => {
    alert(data.message);
});

socket.on('friendAdded', (friend) => {
    loadFriends();
});

socket.on('userOnline', (data) => {
    loadFriends();
});

socket.on('userOffline', (data) => {
    loadFriends();
});

socket.on('messagesHistory', (data) => {
    if (data.targetId === currentChat && data.type === currentChatType) {
        renderMessages(data.messages);
    }
});

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        const tabId = btn.dataset.tab;
        document.getElementById(`${tabId}-tab`).classList.add('active');
    });
});

document.getElementById('addFriendBtn').addEventListener('click', () => {
    showAddFriendModal();
});

document.getElementById('createGroupBtn').addEventListener('click', () => {
    showCreateGroupModal();
});

document.getElementById('messageForm').addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage();
});

document.querySelector('.close-modal').addEventListener('click', closeModal);

function loadFriends() {
    socket.emit('getFriends');
}

function loadGroups() {
    socket.emit('getGroups');
}

function renderFriends(friends) {
    const container = document.getElementById('friendsList');
    container.innerHTML = '';
    
    if (friends.length === 0) {
        container.innerHTML = '<div class="list-item"><span class="list-item-status">Aucun ami</span></div>';
        return;
    }
    
    friends.forEach(friend => {
        const item = document.createElement('div');
        item.className = 'list-item';
        item.dataset.userId = friend.id;
        item.innerHTML = `
            <div>
                <span class="${friend.online ? 'online-indicator' : 'offline-indicator'}"></span>
                <span class="list-item-name">${escapeHtml(friend.username)}</span>
            </div>
            <span class="list-item-status">${friend.online ? 'En ligne' : 'Hors ligne'}</span>
        `;
        item.addEventListener('click', () => selectFriend(friend.id, friend.username));
        container.appendChild(item);
    });
}

function renderGroups(groups) {
    const container = document.getElementById('groupsList');
    container.innerHTML = '';
    
    if (groups.length === 0) {
        container.innerHTML = '<div class="list-item"><span class="list-item-status">Aucun groupe</span></div>';
        return;
    }
    
    groups.forEach(group => {
        const item = document.createElement('div');
        item.className = 'list-item';
        item.dataset.groupId = group.id;
        item.innerHTML = `
            <div>
                <span class="list-item-name">${escapeHtml(group.name)}</span>
            </div>
            <span class="list-item-status">${group.members} membre${group.members > 1 ? 's' : ''}</span>
        `;
        item.addEventListener('click', () => selectGroup(group.id));
        container.appendChild(item);
    });
}

function selectFriend(userId, username) {
    currentChat = userId;
    currentChatType = 'private';
    window.currentChat = currentChat;
    window.currentChatType = currentChatType;
    
    document.querySelectorAll('.list-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.userId === userId) {
            item.classList.add('active');
        }
    });
    
    document.getElementById('chatTitle').textContent = username;
    document.getElementById('noChatSelected').classList.add('hidden');
    document.getElementById('chatArea').classList.remove('hidden');
    
    document.getElementById('voiceCallBtn').style.display = 'inline-block';
    document.getElementById('screenShareBtn').style.display = 'inline-block';
    
    document.getElementById('messagesContainer').innerHTML = '';
    socket.emit('getMessages', { type: 'private', targetId: userId });
}

function selectGroup(groupId) {
    currentChat = groupId;
    currentChatType = 'group';
    window.currentChat = currentChat;
    window.currentChatType = currentChatType;
    
    document.querySelectorAll('.list-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.groupId === groupId) {
            item.classList.add('active');
        }
    });
    
    const groupItem = document.querySelector(`[data-group-id="${groupId}"]`);
    const groupName = groupItem ? groupItem.querySelector('.list-item-name').textContent : 'Groupe';
    
    document.getElementById('chatTitle').textContent = groupName;
    document.getElementById('noChatSelected').classList.add('hidden');
    document.getElementById('chatArea').classList.remove('hidden');
    
    document.getElementById('voiceCallBtn').style.display = 'none';
    document.getElementById('screenShareBtn').style.display = 'none';
    
    document.getElementById('messagesContainer').innerHTML = '';
    socket.emit('getMessages', { type: 'group', targetId: groupId });
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    
    if (!message || !currentChat || !currentChatType) return;
    
    socket.emit('sendMessage', {
        type: currentChatType,
        targetId: currentChat,
        message: message
    });
    
    input.value = '';
}

function renderMessages(messages) {
    const container = document.getElementById('messagesContainer');
    container.innerHTML = '';
    
    messages.forEach(msg => {
        addMessageToChat(msg);
    });
    
    container.scrollTop = container.scrollHeight;
}

function addMessageToChat(data) {
    const container = document.getElementById('messagesContainer');
    const messageDiv = document.createElement('div');
    const isOwn = data.from.id === currentUser.userId;
    
    messageDiv.className = `message ${isOwn ? 'own' : ''}`;
    
    const time = new Date(data.timestamp).toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    const messageText = escapeHtml(data.message);
    const processedMessage = processMessage(messageText);
    
    messageDiv.innerHTML = `
        <div class="message-header">
            <span class="message-author">${escapeHtml(data.from.username)}</span>
            <span class="message-time">${time}</span>
        </div>
        <div class="message-content">${processedMessage}</div>
    `;
    
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
    
    if (!isOwn) {
        showNotification(data.from.username, data.message);
    }
}

function processMessage(text) {
    const emojiMap = {
        ':)': '😊',
        ':(': '😢',
        ':D': '😃',
        ':P': '😛',
        ';)': '😉',
        '<3': '❤️',
        ':o': '😮',
        ':/': '😕',
        ':|': '😐'
    };
    
    let processed = text;
    for (const [key, emoji] of Object.entries(emojiMap)) {
        const regex = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
        processed = processed.replace(regex, emoji);
    }
    
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    processed = processed.replace(urlRegex, '<a href="$1" target="_blank" style="color: inherit; text-decoration: underline;">$1</a>');
    
    return processed;
}

function showNotification(username, message) {
    if (document.hidden) return;
    
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <div class="notification-content">
            <strong>${escapeHtml(username)}</strong>
            <p>${escapeHtml(message.substring(0, 50))}${message.length > 50 ? '...' : ''}</p>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

function showAddFriendModal() {
    const modal = document.getElementById('modal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    
    title.textContent = 'Ajouter un ami';
    body.innerHTML = `
        <input type="text" id="friendUsername" class="modal-input" placeholder="Nom d'utilisateur">
        <div class="modal-actions">
            <button class="btn-secondary" onclick="closeModal()">Annuler</button>
            <button class="btn-primary" onclick="addFriend()">Ajouter</button>
        </div>
    `;
    
    modal.classList.remove('hidden');
    document.getElementById('friendUsername').focus();
    
    document.getElementById('friendUsername').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addFriend();
        }
    });
}

function showCreateGroupModal() {
    const modal = document.getElementById('modal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    
    title.textContent = 'Créer un groupe';
    body.innerHTML = `
        <input type="text" id="groupName" class="modal-input" placeholder="Nom du groupe">
        <div class="modal-actions">
            <button class="btn-secondary" onclick="closeModal()">Annuler</button>
            <button class="btn-primary" onclick="createGroup()">Créer</button>
        </div>
    `;
    
    modal.classList.remove('hidden');
    document.getElementById('groupName').focus();
    
    document.getElementById('groupName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            createGroup();
        }
    });
}

function addFriend() {
    const username = document.getElementById('friendUsername').value.trim();
    if (!username) {
        alert('Le nom d\'utilisateur est requis');
        return;
    }
    socket.emit('addFriend', { username });
}

function createGroup() {
    const name = document.getElementById('groupName').value.trim();
    if (!name) {
        alert('Le nom du groupe est requis');
        return;
    }
    socket.emit('createGroup', { name });
}

function closeModal() {
    document.getElementById('modal').classList.add('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

window.addFriend = addFriend;
window.createGroup = createGroup;
window.closeModal = closeModal;

