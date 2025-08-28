const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// List of word pairs for the game
const wordPairs = [
    { civilian: 'Kucing', undercover: 'Harimau' },
    { civilian: 'Air', undercover: 'Laut' },
    { civilian: 'Bulan', undercover: 'Matahari' },
    { civilian: 'Bunga', undercover: 'Pohon' }
];

let players = {};
let roles = {};
let wordSet = {};
let turn = 0;
let isGameStarted = false;
let descriptions = {};

app.use(express.static(__dirname));

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

io.on('connection', (socket) => {
    console.log('a user connected:', socket.id);

    socket.on('joinGame', (playerName) => {
        if (isGameStarted) {
            socket.emit('error', 'Game sudah dimulai. Silakan coba lagi nanti.');
            return;
        }

        players[socket.id] = { id: socket.id, name: playerName, isEliminated: false };
        io.emit('updatePlayers', Object.values(players));
    });

    socket.on('startGame', () => {
        if (Object.keys(players).length < 3) {
            socket.emit('error', 'Butuh minimal 3 pemain untuk memulai.');
            return;
        }

        isGameStarted = true;
        
        // Randomly select a word pair
        wordSet = wordPairs[Math.floor(Math.random() * wordPairs.length)];
        
        // Assign roles randomly
        const playerIds = Object.keys(players);
        const rolesToAssign = ['civilian', 'civilian', 'undercover', 'mrWhite'];
        
        // Ensure roles match player count
        let rolesAvailable = [...rolesToAssign];
        while (rolesAvailable.length < playerIds.length) {
            rolesAvailable.push('civilian');
        }
        
        // Shuffle and assign
        rolesAvailable.sort(() => 0.5 - Math.random());
        
        roles = {};
        playerIds.forEach((id, index) => {
            roles[id] = rolesAvailable[index];
        });

        io.emit('gameStarted');
        io.emit('updatePlayers', Object.values(players));

        // Send roles and words to each player
        for (let id in players) {
            const role = roles[id];
            let word = '';
            if (role === 'civilian') {
                word = wordSet.civilian;
            } else if (role === 'undercover') {
                word = wordSet.undercover;
            } else { // Mr. White
                word = 'Tidak ada kata.';
            }
            io.to(id).emit('yourRole', { role: role, word: word });
        }

        // Start the first turn
        turn = 0;
        io.emit('startTurn', players[playerIds[turn]].name);
    });

    socket.on('submitDescription', (description) => {
        if (!isGameStarted || socket.id !== Object.keys(players)[turn]) {
            return; // Not your turn or game not started
        }

        descriptions[socket.id] = description;
        io.emit('receiveDescription', { player: players[socket.id].name, description: description });
        
        turn++;
        const playerIds = Object.keys(players);
        if (turn < playerIds.length) {
            io.emit('startTurn', players[playerIds[turn]].name);
        } else {
            io.emit('votingTime');
        }
    });

    socket.on('submitVote', (votedPlayerId) => {
        // Simple vote logic for demonstration
        io.emit('voteResult', { eliminatedPlayer: players[votedPlayerId].name });
        isGameStarted = false; // End the game for simplicity
        
        const eliminatedRole = roles[votedPlayerId];
        if (eliminatedRole === 'mrWhite') {
            io.emit('mrWhiteEliminated');
        } else {
            io.emit('gameOver', { winner: 'Civilian/Undercover menang' });
        }
    });

    socket.on('mrWhiteGuess', (guess) => {
        if (guess.toLowerCase() === wordSet.civilian.toLowerCase()) {
            io.emit('gameOver', { winner: 'Mr. White menang!' });
        } else {
            io.emit('gameOver', { winner: 'Mr. White kalah. Civilian menang!' });
        }
        isGameStarted = false;
    });

    // --- Tambahkan event listener untuk chat ---
    socket.on('sendMessage', (data) => {
        io.emit('receiveMessage', data);
    });

    socket.on('disconnect', () => {
        console.log('user disconnected:', socket.id);
        delete players[socket.id];
        delete roles[socket.id];
        io.emit('updatePlayers', Object.values(players));
        
        if (Object.keys(players).length < 2 && isGameStarted) {
            io.emit('error', 'Pemain tidak cukup, game berakhir.');
            isGameStarted = false;
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`listening on http://localhost:${PORT}`);
});