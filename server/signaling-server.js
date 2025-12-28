// server/signaling-server.js
const WebSocket = require('ws');
const http = require('http');

const server = http.createServer();
const wss = new WebSocket.Server({ server });

const clients = new Map(); // userId -> WebSocket connection
const userPresence = new Map(); // userId -> last seen

wss.on('connection', ws => {
  console.log('New client connected');

  let userId = null;

  ws.on('message', message => {
    try {
      const signal = JSON.parse(message.toString());

      switch (signal.type) {
        case 'identify':
          userId = signal.data.userId;
          clients.set(userId, ws);
          userPresence.set(userId, Date.now());
          console.log(`User identified: ${userId}`);

          // Send confirmation
          ws.send(
            JSON.stringify({
              type: 'auth_response',
              data: { success: true, userId },
              timestamp: Date.now(),
            }),
          );
          break;

        case 'message':
          const targetWs = clients.get(signal.receiver);
          if (targetWs && targetWs.readyState === WebSocket.OPEN) {
            targetWs.send(JSON.stringify(signal));

            // Send acknowledgement to sender
            ws.send(
              JSON.stringify({
                type: 'message_ack',
                data: { messageId: signal.id },
                timestamp: Date.now(),
              }),
            );
          }
          break;

        case 'call_offer':
        case 'call_answer':
        case 'call_ice_candidate':
        case 'call_end':
        case 'call_reject':
        case 'typing':
          // Forward call signaling to target user
          const targetClient = clients.get(signal.receiver);
          if (targetClient && targetClient.readyState === WebSocket.OPEN) {
            targetClient.send(JSON.stringify(signal));
          }
          break;

        case 'heartbeat':
          if (userId) {
            userPresence.set(userId, Date.now());
          }
          break;
      }
    } catch (error) {
      console.error('Error processing message:', error);
    }
  });

  ws.on('close', () => {
    console.log(`Client disconnected: ${userId}`);
    if (userId) {
      clients.delete(userId);
      userPresence.delete(userId);

      // Notify other users about disconnection
      broadcastUserOffline(userId);
    }
  });

  ws.on('error', error => {
    console.error('WebSocket error:', error);
  });
});

function broadcastUserOffline(userId) {
  const offlineSignal = {
    type: 'user_offline',
    data: { userId },
    timestamp: Date.now(),
  };

  clients.forEach((client, id) => {
    if (id !== userId && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(offlineSignal));
    }
  });
}

// Clean up inactive users every 5 minutes
setInterval(() => {
  const now = Date.now();
  userPresence.forEach((lastSeen, userId) => {
    if (now - lastSeen > 300000) {
      // 5 minutes
      const client = clients.get(userId);
      if (client) {
        client.close();
      }
      clients.delete(userId);
      userPresence.delete(userId);
      console.log(`Removed inactive user: ${userId}`);
    }
  });
}, 300000);

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down signaling server...');
  wss.clients.forEach(client => {
    client.close();
  });
  server.close(() => {
    process.exit(0);
  });
});
