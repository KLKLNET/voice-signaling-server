// server.js
const WebSocket = require('ws');
const http = require('http');

const server = http.createServer();
const wss = new WebSocket.Server({ server });

const clients = {}; // { userId: ws }

wss.on('connection', (ws) => {
  let currentUserId = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const { type, to, payload } = data;

      if (type === 'register') {
        currentUserId = payload.userId;
        clients[currentUserId] = ws;
        console.log(`User registered: ${currentUserId}`);
        return;
      }

      if (to && clients[to]) {
        clients[to].send(JSON.stringify({ ...data, from: currentUserId }));
      }
    } catch (err) {
      console.error('Invalid message', err);
    }
  });

  ws.on('close', () => {
    if (currentUserId) delete clients[currentUserId];
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
});
