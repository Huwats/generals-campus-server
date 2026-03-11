// server.js
// 1. Setup Express and Socket.IO
const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);

const port = 3000; // The port our server will run on

const players = {};

// 2. Listen for New Player Connections
io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);

    // Create a new player object with added Sitting states
    players[socket.id] = {
        id: socket.id,
        x: 200,
        y: 200,
        map: 'Environment/Maps/2ndfloor.tmx', 
        name: 'Student', 
        isSitting: false, // NEW: Track sitting state
        dir: 'DOWN'       // NEW: Track facing direction
    };

    // --- SOCKET EVENT LISTENERS ---

    socket.on('playerReady', (name) => {
        if (name) {
            players[socket.id].name = name;
        }
        // Send the full player list to the new player
        socket.emit('currentPlayers', players);

        // Tell all *other* players that a new player has joined
        socket.broadcast.emit('newPlayer', players[socket.id]);
    });

    socket.on('playerMoved', (movementData) => {
        if (players[socket.id]) {
            players[socket.id].x = movementData.x;
            players[socket.id].y = movementData.y;
            players[socket.id].map = movementData.map;
            
            // Broadcast the movement to all other players
            socket.broadcast.emit('playerMoved', players[socket.id]);
        }
    });

    // NEW: Sync Sitting State across the network
    socket.on('playerSit', (sitData) => {
        if (players[socket.id]) {
            players[socket.id].isSitting = sitData.isSitting;
            players[socket.id].dir = sitData.dir;
            
            // Lock position specifically to the chair coordinates
            if (sitData.isSitting) {
                players[socket.id].x = sitData.x;
                players[socket.id].y = sitData.y;
            }
            
            // Broadcast to everyone else that this player sat down/stood up
            socket.broadcast.emit('playerSit', { 
                id: socket.id, 
                isSitting: sitData.isSitting, 
                dir: sitData.dir, 
                x: sitData.x, 
                y: sitData.y 
            });
        }
    });

    // Chat Message Listener
    socket.on('chatMessage', (message) => {
        io.emit('chatMessage', { id: socket.id, text: message });
    });

    // Emote Listener
    socket.on('playerEmote', (emoteName) => {
        io.emit('playerEmote', { id: socket.id, emote: emoteName });
    });

    socket.on('disconnect', () => {
        console.log(`Player disconnected: ${socket.id}`);
        delete players[socket.id];
        io.emit('playerDisconnected', socket.id);
    });
});

// 3. Start the Server
server.listen(port, () => {
    console.log(`Server is listening on port ${port}`);
});