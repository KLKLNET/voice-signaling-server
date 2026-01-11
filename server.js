// server.js
const WebSocket = require('ws');
const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Voice Signaling Server Running');
});

const wss = new WebSocket.Server({ server });

const clients = {}; // { userId: ws }
const rooms = {}; // { channelId: [userId1, userId2, ...] }

wss.on('connection', (ws) => {
  let currentUserId = null;
  let currentChannel = null;

  console.log('New connection');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const { type, to, payload, channelId } = data;

      // تسجيل المستخدم
      if (type === 'register') {
        currentUserId = payload.userId;
        currentChannel = channelId;
        clients[currentUserId] = ws;
        
        // إضافة للروم
        if (!rooms[currentChannel]) rooms[currentChannel] = [];
        if (!rooms[currentChannel].includes(currentUserId)) {
          rooms[currentChannel].push(currentUserId);
        }
        
        console.log(`User ${currentUserId} joined channel ${currentChannel}`);
        
        // إبلاغ الأعضاء الموجودين
        rooms[currentChannel].forEach(userId => {
          if (userId !== currentUserId && clients[userId]) {
            clients[userId].send(JSON.stringify({
              type: 'user-joined',
              userId: currentUserId
            }));
          }
        });
        
        return;
      }

      // إرسال رسالة لمستخدم معين
      if (to && clients[to]) {
        clients[to].send(JSON.stringify({ ...data, from: currentUserId }));
      }
    } catch (err) {
      console.error('Invalid message', err);
    }
  });

  ws.on('close', () => {
    if (currentUserId) {
      delete clients[currentUserId];
      
      // إزالة من الروم
      if (currentChannel && rooms[currentChannel]) {
        rooms[currentChannel] = rooms[currentChannel].filter(id => id !== currentUserId);
        
        // إبلاغ الباقين
        rooms[currentChannel].forEach(userId => {
          if (clients[userId]) {
            clients[userId].send(JSON.stringify({
              type: 'user-left',
              userId: currentUserId
            }));
          }
        });
      }
      
      console.log(`User ${currentUserId} disconnected`);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Signaling server running on port ${PORT}`);
});
