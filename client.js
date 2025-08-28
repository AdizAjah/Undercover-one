const socket = io();

const lobbyScreen = document.getElementById('lobby-screen');
const gameScreen = document.getElementById('game-screen');
const playerNameInput = document.getElementById('playerNameInput');
const joinGameBtn = document.getElementById('joinGameBtn');
const waitingArea = document.getElementById('waiting-area');
const playerListLobby = document.getElementById('playerListLobby');
const startGameBtn = document.getElementById('startGameBtn');

const yourRoleDisplay = document.getElementById('yourRoleDisplay');
const yourWordDisplay = document.getElementById('yourWordDisplay');
const turnInfo = document.getElementById('turnInfo');
const descriptionInputArea = document.getElementById('description-input-area');
const descriptionInput = document.getElementById('descriptionInput');
const submitDescriptionBtn = document.getElementById('submitDescriptionBtn');
const descriptionsListArea = document.getElementById('descriptions-list-area');
const descriptionsList = document.getElementById('descriptionsList');
const votingArea = document.getElementById('voting-area');
const playerVoteList = document.getElementById('playerVoteList');
const resultsArea = document.getElementById('results-area');
const eliminatedPlayerInfo = document.getElementById('eliminatedPlayerInfo');
const mrWhiteGuessArea = document.getElementById('mr-white-guess-area');
const mrWhiteGuessInput = document.getElementById('mrWhiteGuessInput');
const submitMrWhiteGuessBtn = document.getElementById('submitMrWhiteGuessBtn');
const finalResult = document.getElementById('finalResult');

const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChatBtn');
const chatMessages = document.getElementById('chat-messages');

let players = [];
let myId = '';

// --- Event Listeners ---
joinGameBtn.addEventListener('click', () => {
    const playerName = playerNameInput.value.trim();
    if (playerName) {
        socket.emit('joinGame', playerName);
        joinGameBtn.disabled = true;
        playerNameInput.disabled = true;
        waitingArea.style.display = 'block';
    }
});

startGameBtn.addEventListener('click', () => {
    socket.emit('startGame');
});

submitDescriptionBtn.addEventListener('click', () => {
    const description = descriptionInput.value.trim();
    if (description) {
        socket.emit('submitDescription', description);
        descriptionInput.value = '';
        descriptionInputArea.style.display = 'none';
    }
});

submitMrWhiteGuessBtn.addEventListener('click', () => {
    const guess = mrWhiteGuessInput.value.trim();
    if (guess) {
        socket.emit('mrWhiteGuess', guess);
    }
});

sendChatBtn.addEventListener('click', () => {
    const message = chatInput.value.trim();
    if (message) {
        socket.emit('sendMessage', {
            message: message,
            playerName: players.find(p => p.id === myId).name
        });
        chatInput.value = '';
    }
});

chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendChatBtn.click();
    }
});

// --- Socket.IO Events ---
socket.on('connect', () => {
    myId = socket.id;
});

socket.on('updatePlayers', (updatedPlayers) => {
    players = updatedPlayers;
    
    // Update lobby list
    playerListLobby.innerHTML = '';
    updatedPlayers.forEach(player => {
        const li = document.createElement('li');
        li.textContent = player.name;
        playerListLobby.appendChild(li);
    });

    // Show start button only for the host (first player to join)
    if (updatedPlayers.length > 0 && updatedPlayers[0].id === myId) {
        startGameBtn.style.display = 'block';
    } else {
        startGameBtn.style.display = 'none';
    }
});

socket.on('gameStarted', () => {
    lobbyScreen.style.display = 'none';
    gameScreen.style.display = 'block';
});

socket.on('yourRole', (data) => {
    yourRoleDisplay.textContent = `Peran Kamu: ${data.role.toUpperCase()}`;
    yourWordDisplay.textContent = `Kata Kamu: ${data.word}`;
});

socket.on('startTurn', (playerName) => {
    turnInfo.textContent = `Giliran: ${playerName}`;
    descriptionInputArea.style.display = (playerName === players.find(p => p.id === myId).name) ? 'block' : 'none';
});

socket.on('receiveDescription', (data) => {
    descriptionsListArea.style.display = 'block';
    const li = document.createElement('li');
    li.textContent = `${data.player}: ${data.description}`;
    descriptionsList.appendChild(li);
});

socket.on('votingTime', () => {
    turnInfo.style.display = 'none';
    descriptionsListArea.style.display = 'block';
    descriptionInputArea.style.display = 'none';
    votingArea.style.display = 'block';
    
    playerVoteList.innerHTML = '';
    players.forEach(player => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.textContent = `Vote ${player.name}`;
        button.addEventListener('click', () => {
            socket.emit('submitVote', player.id);
            votingArea.style.display = 'none';
        });
        li.appendChild(button);
        playerVoteList.appendChild(li);
    });
});

socket.on('voteResult', (data) => {
    resultsArea.style.display = 'block';
    eliminatedPlayerInfo.textContent = `Pemain yang tereliminasi: ${data.eliminatedPlayer}`;
});

socket.on('mrWhiteEliminated', () => {
    mrWhiteGuessArea.style.display = 'block';
});

socket.on('gameOver', (data) => {
    finalResult.textContent = data.winner;
    mrWhiteGuessArea.style.display = 'none';
    
    setTimeout(() => {
        window.location.reload();
    }, 5000);
});

socket.on('receiveMessage', (data) => {
    const p = document.createElement('p');
    p.innerHTML = `<strong>${data.playerName}:</strong> ${data.message}`;
    chatMessages.appendChild(p);
    chatMessages.scrollTop = chatMessages.scrollHeight;
});

socket.on('error', (message) => {
    alert(message);
    window.location.reload();
});