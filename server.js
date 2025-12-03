const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const users = new Map();
const groups = new Map();
const messages = new Map();

function generateId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function getMessageKey(userId1, userId2) {
  return [userId1, userId2].sort().join('_');
}

io.on('connection', (socket) => {
  console.log('Utilisateur connecté:', socket.id);

  socket.on('login', (data) => {
    const { username } = data;
    if (!username || username.trim() === '') {
      socket.emit('loginError', { message: 'Le nom d\'utilisateur est requis' });
      return;
    }

    const userId = generateId();
    const userData = {
      id: userId,
      username: username.trim(),
      socketId: socket.id,
      friends: [],
      groups: [],
      online: true
    };

    users.set(userId, userData);
    socket.userId = userId;
    socket.username = username.trim();

    socket.emit('loginSuccess', {
      userId: userId,
      username: username.trim()
    });

    io.emit('userOnline', {
      userId: userId,
      username: username.trim()
    });

    socket.emit('friendsList', userData.friends.map(friendId => {
      const friend = users.get(friendId);
      return friend ? { id: friend.id, username: friend.username, online: friend.online } : null;
    }).filter(Boolean));

    socket.emit('groupsList', userData.groups.map(groupId => {
      const group = groups.get(groupId);
      return group ? { id: group.id, name: group.name, members: group.members.length } : null;
    }).filter(Boolean));
  });

  socket.on('getFriends', () => {
    const user = users.get(socket.userId);
    if (user) {
      const friendsList = user.friends.map(friendId => {
        const friend = users.get(friendId);
        return friend ? { id: friend.id, username: friend.username, online: friend.online } : null;
      }).filter(Boolean);
      socket.emit('friendsList', friendsList);
    }
  });

  socket.on('getGroups', () => {
    const user = users.get(socket.userId);
    if (user) {
      const groupsList = user.groups.map(groupId => {
        const group = groups.get(groupId);
        return group ? { id: group.id, name: group.name, members: group.members.length } : null;
      }).filter(Boolean);
      socket.emit('groupsList', groupsList);
    }
  });

  socket.on('addFriend', (data) => {
    const { username } = data;
    const user = users.get(socket.userId);
    
    if (!user) {
      socket.emit('addFriendError', { message: 'Utilisateur non connecté' });
      return;
    }

    const friend = Array.from(users.values()).find(u => u.username.toLowerCase() === username.toLowerCase() && u.id !== user.id);
    
    if (!friend) {
      socket.emit('addFriendError', { message: 'Utilisateur introuvable' });
      return;
    }

    if (user.friends.includes(friend.id)) {
      socket.emit('addFriendError', { message: 'Cet utilisateur est déjà dans vos amis' });
      return;
    }

    user.friends.push(friend.id);
    if (!friend.friends.includes(user.id)) {
      friend.friends.push(user.id);
    }

    socket.emit('addFriendSuccess', {
      id: friend.id,
      username: friend.username,
      online: friend.online
    });

    const friendSocket = io.sockets.sockets.get(friend.socketId);
    if (friendSocket) {
      friendSocket.emit('friendAdded', {
        id: user.id,
        username: user.username,
        online: user.online
      });
    }
  });

  socket.on('createGroup', (data) => {
    const { name } = data;
    const user = users.get(socket.userId);
    
    if (!user) {
      socket.emit('createGroupError', { message: 'Utilisateur non connecté' });
      return;
    }

    if (!name || name.trim() === '') {
      socket.emit('createGroupError', { message: 'Le nom du groupe est requis' });
      return;
    }

    const groupId = generateId();
    const groupData = {
      id: groupId,
      name: name.trim(),
      members: [socket.userId],
      messages: [],
      createdBy: socket.userId
    };

    groups.set(groupId, groupData);
    user.groups.push(groupId);

    socket.emit('createGroupSuccess', {
      id: groupId,
      name: name.trim(),
      members: 1
    });

    socket.join(`group_${groupId}`);
  });

  socket.on('joinGroup', (data) => {
    const { groupId } = data;
    const user = users.get(socket.userId);
    const group = groups.get(groupId);
    
    if (!user) {
      socket.emit('joinGroupError', { message: 'Utilisateur non connecté' });
      return;
    }

    if (!group) {
      socket.emit('joinGroupError', { message: 'Groupe introuvable' });
      return;
    }

    if (group.members.includes(socket.userId)) {
      socket.emit('joinGroupError', { message: 'Vous êtes déjà dans ce groupe' });
      return;
    }

    group.members.push(socket.userId);
    user.groups.push(groupId);
    socket.join(`group_${groupId}`);

    socket.emit('joinGroupSuccess', {
      id: groupId,
      name: group.name,
      members: group.members.length
    });

    socket.to(`group_${groupId}`).emit('userJoinedGroup', {
      userId: socket.userId,
      username: socket.username,
      groupId: groupId
    });
  });

  socket.on('sendMessage', (data) => {
    const { type, targetId, message } = data;
    const user = users.get(socket.userId);
    
    if (!user) {
      socket.emit('sendMessageError', { message: 'Utilisateur non connecté' });
      return;
    }

    if (!message || message.trim() === '') {
      return;
    }

    const messageData = {
      id: generateId(),
      from: {
        id: socket.userId,
        username: socket.username
      },
      message: message.trim(),
      timestamp: new Date().toISOString()
    };

    if (type === 'private') {
      const messageKey = getMessageKey(socket.userId, targetId);
      if (!messages.has(messageKey)) {
        messages.set(messageKey, []);
      }
      messages.get(messageKey).push(messageData);

      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('newMessage', {
            type: 'private',
            from: messageData.from,
            message: messageData.message,
            timestamp: messageData.timestamp
          });
        }
      }

      socket.emit('messageSent', {
        type: 'private',
        to: targetId,
        message: messageData
      });
    } else if (type === 'group') {
      const group = groups.get(targetId);
      if (group && group.members.includes(socket.userId)) {
        group.messages.push(messageData);
        
        io.to(`group_${targetId}`).emit('newMessage', {
          type: 'group',
          groupId: targetId,
          from: messageData.from,
          message: messageData.message,
          timestamp: messageData.timestamp
        });
      }
    }
  });

  socket.on('getMessages', (data) => {
    const { type, targetId } = data;
    const user = users.get(socket.userId);
    
    if (!user) return;

    if (type === 'private') {
      const messageKey = getMessageKey(socket.userId, targetId);
      const messageHistory = messages.get(messageKey) || [];
      socket.emit('messagesHistory', {
        type: 'private',
        targetId: targetId,
        messages: messageHistory
      });
    } else if (type === 'group') {
      const group = groups.get(targetId);
      if (group && group.members.includes(socket.userId)) {
        socket.emit('messagesHistory', {
          type: 'group',
          targetId: targetId,
          messages: group.messages
        });
      }
    }
  });

  socket.on('screenShare', (data) => {
    const { type, targetId, signal } = data;
    
    if (type === 'offer') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('screenShareSignal', {
            type: 'offer',
            from: socket.userId,
            signal: signal
          });
        }
      }
    } else if (type === 'answer') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('screenShareSignal', {
            type: 'answer',
            from: socket.userId,
            signal: signal
          });
        }
      }
    } else if (type === 'ice-candidate') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('screenShareSignal', {
            type: 'ice-candidate',
            from: socket.userId,
            signal: signal
          });
        }
      }
    }
  });

  socket.on('voiceCall', (data) => {
    const { type, targetId, signal } = data;
    
    if (type === 'offer') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('voiceCallSignal', {
            type: 'offer',
            from: socket.userId,
            fromUsername: socket.username,
            signal: signal
          });
        }
      }
    } else if (type === 'answer') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('voiceCallSignal', {
            type: 'answer',
            from: socket.userId,
            signal: signal
          });
        }
      }
    } else if (type === 'ice-candidate') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('voiceCallSignal', {
            type: 'ice-candidate',
            from: socket.userId,
            signal: signal
          });
        }
      }
    } else if (type === 'end') {
      const targetUser = users.get(targetId);
      if (targetUser) {
        const targetSocket = io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('voiceCallSignal', {
            type: 'end',
            from: socket.userId
          });
        }
      }
    }
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.userId);
    if (user) {
      user.online = false;
      io.emit('userOffline', {
        userId: socket.userId,
        username: socket.username
      });
      users.delete(socket.userId);
    }
    console.log('Utilisateur déconnecté:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Le port ${PORT} est déjà utilisé.`);
    console.log(`💡 Solutions:`);
    console.log(`   1. Fermez l'autre application qui utilise le port ${PORT}`);
    console.log(`   2. Utilisez un autre port: PORT=3001 node server.js`);
    console.log(`   3. Sur Windows, tuez le processus: netstat -ano | findstr :${PORT}`);
    process.exit(1);
  } else {
    throw err;
  }
});

server.listen(PORT, () => {
  console.log(`✅ Serveur SlayzCord démarré sur le port ${PORT}`);
  console.log(`🌐 Accédez à l'application: http://localhost:${PORT}`);
});

