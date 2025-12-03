let localStream = null;
let peerConnection = null;
let isSharing = false;
let targetUserId = null;

const configuration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
    ]
};

document.getElementById('screenShareBtn').addEventListener('click', () => {
    const currentChat = window.currentChat;
    const currentChatType = window.currentChatType;
    
    if (!currentChat || currentChatType !== 'private') {
        alert('Le partage d\'écran est disponible uniquement pour les conversations privées');
        return;
    }
    
    if (isSharing) {
        stopScreenShare();
    } else {
        startScreenShare();
    }
});

document.getElementById('stopScreenShare').addEventListener('click', () => {
    stopScreenShare();
});

window.socket.on('screenShareSignal', async (data) => {
    if (data.from !== window.currentChat) return;
    
    try {
        if (data.type === 'offer') {
            if (!peerConnection) {
                createPeerConnection();
            }
            
            await peerConnection.setRemoteDescription(new RTCSessionDescription(data.signal));
            const answer = await peerConnection.createAnswer();
            await peerConnection.setLocalDescription(answer);
            
            window.socket.emit('screenShare', {
                type: 'answer',
                targetId: data.from,
                signal: answer
            });
        } else if (data.type === 'answer') {
            await peerConnection.setRemoteDescription(new RTCSessionDescription(data.signal));
        } else if (data.type === 'ice-candidate') {
            await peerConnection.addIceCandidate(new RTCIceCandidate(data.signal));
        }
    } catch (error) {
        console.error('Erreur WebRTC:', error);
    }
});

async function startScreenShare() {
    try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false
        });
        
        localStream = stream;
        targetUserId = window.currentChat;
        isSharing = true;
        
        createPeerConnection();
        stream.getTracks().forEach(track => {
            peerConnection.addTrack(track, stream);
        });
        
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        
        window.socket.emit('screenShare', {
            type: 'offer',
            targetId: targetUserId,
            signal: offer
        });
        
        document.getElementById('screenShareContainer').classList.remove('hidden');
        document.getElementById('screenShareBtn').textContent = 'Arrêter';
        
        stream.getVideoTracks()[0].addEventListener('ended', () => {
            stopScreenShare();
        });
    } catch (error) {
        console.error('Erreur lors du partage d\'écran:', error);
        alert('Impossible de démarrer le partage d\'écran');
    }
}

function createPeerConnection() {
    peerConnection = new RTCPeerConnection(configuration);
    
    peerConnection.onicecandidate = (event) => {
        if (event.candidate && targetUserId) {
            window.socket.emit('screenShare', {
                type: 'ice-candidate',
                targetId: targetUserId,
                signal: event.candidate
            });
        }
    };
    
    peerConnection.ontrack = (event) => {
        const remoteVideo = document.getElementById('remoteScreen');
        remoteVideo.srcObject = event.streams[0];
    };
}

function stopScreenShare() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
    
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }
    
    isSharing = false;
    targetUserId = null;
    
    document.getElementById('screenShareContainer').classList.add('hidden');
    document.getElementById('screenShareBtn').textContent = '📺';
    document.getElementById('remoteScreen').srcObject = null;
}

