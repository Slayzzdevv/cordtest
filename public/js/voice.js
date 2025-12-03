let voicePeerConnection = null;
let localAudioStream = null;
let remoteAudioStream = null;
let isInCall = false;
let isMuted = false;
let isAudioMuted = false;
let callTargetId = null;

const voiceConfiguration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
    ]
};

document.getElementById('voiceCallBtn').addEventListener('click', () => {
    const currentChat = window.currentChat;
    const currentChatType = window.currentChatType;
    
    if (!currentChat || currentChatType !== 'private') {
        alert('Les appels vocaux sont disponibles uniquement pour les conversations privées');
        return;
    }
    
    if (isInCall) {
        endCall();
    } else {
        startCall();
    }
});

document.getElementById('endCallBtn').addEventListener('click', () => {
    endCall();
});

document.getElementById('muteMicBtn').addEventListener('click', () => {
    toggleMute();
});

document.getElementById('muteAudioBtn').addEventListener('click', () => {
    toggleAudioMute();
});

document.getElementById('acceptCallBtn').addEventListener('click', () => {
    acceptCall();
});

document.getElementById('rejectCallBtn').addEventListener('click', () => {
    rejectCall();
});

window.socket.on('voiceCallSignal', async (data) => {
    if (data.type === 'offer') {
        showIncomingCall(data.from, data.fromUsername);
        window.incomingCallData = data;
    } else if (data.type === 'answer' && isInCall) {
        try {
            await voicePeerConnection.setRemoteDescription(new RTCSessionDescription(data.signal));
        } catch (error) {
            console.error('Erreur lors de la réponse:', error);
        }
    } else if (data.type === 'ice-candidate' && isInCall) {
        try {
            await voicePeerConnection.addIceCandidate(new RTCIceCandidate(data.signal));
        } catch (error) {
            console.error('Erreur ICE candidate:', error);
        }
    } else if (data.type === 'end') {
        endCall();
    }
});

async function startCall() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false
        });
        
        localAudioStream = stream;
        callTargetId = window.currentChat;
        isInCall = true;
        
        createVoicePeerConnection();
        stream.getAudioTracks().forEach(track => {
            voicePeerConnection.addTrack(track, stream);
        });
        
        const offer = await voicePeerConnection.createOffer();
        await voicePeerConnection.setLocalDescription(offer);
        
        window.socket.emit('voiceCall', {
            type: 'offer',
            targetId: callTargetId,
            signal: offer
        });
        
        showCallInterface();
        updateCallButton();
    } catch (error) {
        console.error('Erreur lors du démarrage de l\'appel:', error);
        alert('Impossible d\'accéder au microphone');
    }
}

function createVoicePeerConnection() {
    voicePeerConnection = new RTCPeerConnection(voiceConfiguration);
    
    voicePeerConnection.onicecandidate = (event) => {
        if (event.candidate && callTargetId) {
            window.socket.emit('voiceCall', {
                type: 'ice-candidate',
                targetId: callTargetId,
                signal: event.candidate
            });
        }
    };
    
    voicePeerConnection.ontrack = (event) => {
        remoteAudioStream = event.streams[0];
        const remoteAudio = new Audio();
        remoteAudio.srcObject = remoteAudioStream;
        remoteAudio.autoplay = true;
        remoteAudio.volume = isAudioMuted ? 0 : 1;
        window.remoteAudioElement = remoteAudio;
    };
    
    voicePeerConnection.onconnectionstatechange = () => {
        if (voicePeerConnection.connectionState === 'connected') {
            document.getElementById('callStatus').textContent = 'Connecté';
        } else if (voicePeerConnection.connectionState === 'disconnected' || 
                   voicePeerConnection.connectionState === 'failed') {
            document.getElementById('callStatus').textContent = 'Connexion perdue';
        }
    };
}

async function acceptCall() {
    if (!window.incomingCallData) return;
    
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false
        });
        
        localAudioStream = stream;
        callTargetId = window.incomingCallData.from;
        isInCall = true;
        
        createVoicePeerConnection();
        stream.getAudioTracks().forEach(track => {
            voicePeerConnection.addTrack(track, stream);
        });
        
        await voicePeerConnection.setRemoteDescription(new RTCSessionDescription(window.incomingCallData.signal));
        const answer = await voicePeerConnection.createAnswer();
        await voicePeerConnection.setLocalDescription(answer);
        
        window.socket.emit('voiceCall', {
            type: 'answer',
            targetId: callTargetId,
            signal: answer
        });
        
        hideIncomingCall();
        showCallInterface();
        updateCallButton();
        window.incomingCallData = null;
    } catch (error) {
        console.error('Erreur lors de l\'acceptation:', error);
        alert('Impossible d\'accéder au microphone');
        rejectCall();
    }
}

function rejectCall() {
    if (window.incomingCallData) {
        window.socket.emit('voiceCall', {
            type: 'end',
            targetId: window.incomingCallData.from
        });
        window.incomingCallData = null;
    }
    hideIncomingCall();
}

function endCall() {
    if (localAudioStream) {
        localAudioStream.getTracks().forEach(track => track.stop());
        localAudioStream = null;
    }
    
    if (voicePeerConnection) {
        voicePeerConnection.close();
        voicePeerConnection = null;
    }
    
    if (window.remoteAudioElement) {
        window.remoteAudioElement.pause();
        window.remoteAudioElement = null;
    }
    
    if (callTargetId) {
        window.socket.emit('voiceCall', {
            type: 'end',
            targetId: callTargetId
        });
    }
    
    isInCall = false;
    callTargetId = null;
    isMuted = false;
    isAudioMuted = false;
    
    hideCallInterface();
    updateCallButton();
}

function toggleMute() {
    if (!localAudioStream) return;
    
    isMuted = !isMuted;
    localAudioStream.getAudioTracks().forEach(track => {
        track.enabled = !isMuted;
    });
    
    const micIcon = document.getElementById('micIcon');
    micIcon.textContent = isMuted ? '🎤🚫' : '🎤';
    micIcon.parentElement.style.opacity = isMuted ? '0.5' : '1';
}

function toggleAudioMute() {
    isAudioMuted = !isAudioMuted;
    
    if (window.remoteAudioElement) {
        window.remoteAudioElement.volume = isAudioMuted ? 0 : 1;
    }
    
    const audioIcon = document.getElementById('audioIcon');
    audioIcon.textContent = isAudioMuted ? '🔇' : '🔊';
    audioIcon.parentElement.style.opacity = isAudioMuted ? '0.5' : '1';
}

function showCallInterface() {
    document.getElementById('voiceCallContainer').classList.remove('hidden');
    const chatTitle = document.getElementById('chatTitle').textContent;
    document.getElementById('voiceCallTitle').textContent = `Appel avec ${chatTitle}`;
}

function hideCallInterface() {
    document.getElementById('voiceCallContainer').classList.add('hidden');
}

function showIncomingCall(fromId, fromUsername) {
    document.getElementById('incomingCallFrom').textContent = `Appel entrant de ${fromUsername}`;
    document.getElementById('incomingCallModal').classList.remove('hidden');
}

function hideIncomingCall() {
    document.getElementById('incomingCallModal').classList.add('hidden');
}

function updateCallButton() {
    const btn = document.getElementById('voiceCallBtn');
    if (isInCall) {
        btn.textContent = '📞 Raccrocher';
        btn.style.background = 'var(--danger)';
    } else {
        btn.textContent = '📞';
        btn.style.background = '';
    }
}

window.endCall = endCall;
window.isInCall = () => isInCall;

