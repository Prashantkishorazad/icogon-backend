// Real-time Chat System with WebSocket
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

// In-memory chat storage (in production, use MongoDB)
const chatRooms = new Map();
const userConnections = new Map();

const ChatMessage = {
  messages: [],
  
  create: function(data) {
    const message = {
      id: Date.now().toString(),
      ...data,
      timestamp: new Date(),
      read: false
    };
    this.messages.push(message);
    return message;
  },
  
  getByRoom: function(roomId, limit = 50) {
    return this.messages
      .filter(m => m.roomId === roomId)
      .slice(-limit);
  },
  
  markAsRead: function(messageIds) {
    messageIds.forEach(id => {
      const msg = this.messages.find(m => m.id === id);
      if (msg) msg.read = true;
    });
  }
};

// CREATE chat room between client and support
router.post('/rooms',
  body('userId').notEmpty(),
  body('type').isIn(['support', 'project', 'direct']),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const room = {
        id: roomId,
        userId: req.body.userId,
        type: req.body.type,
        participants: [req.body.userId, 'admin'],
        createdAt: new Date(),
        lastMessage: null,
        unreadCount: 0
      };
      
      chatRooms.set(roomId, room);
      
      res.json({
        success: true,
        data: room
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// GET chat history
router.get('/rooms/:roomId/messages', async (req, res) => {
  try {
    const room = chatRooms.get(req.params.roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }
    
    const messages = ChatMessage.getByRoom(req.params.roomId);
    
    // Mark as read
    const unreadIds = messages.filter(m => !m.read).map(m => m.id);
    if (unreadIds.length > 0) {
      ChatMessage.markAsRead(unreadIds);
    }
    
    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SEND chat message (REST fallback for WebSocket)
router.post('/rooms/:roomId/messages',
  body('userId').notEmpty(),
  body('message').trim().notEmpty(),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      
      const room = chatRooms.get(req.params.roomId);
      if (!room) {
        return res.status(404).json({ success: false, message: 'Room not found' });
      }
      
      const message = ChatMessage.create({
        roomId: req.params.roomId,
        userId: req.body.userId,
        message: req.body.message,
        type: req.body.type || 'text' // text, file, image, etc.
      });
      
      // Update room's last message
      room.lastMessage = message.message;
      room.updatedAt = new Date();
      
      res.json({
        success: true,
        data: message
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// GET user's chat rooms
router.get('/users/:userId/rooms', async (req, res) => {
  try {
    const userRooms = Array.from(chatRooms.values())
      .filter(room => room.participants.includes(req.params.userId))
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
    
    res.json({
      success: true,
      count: userRooms.length,
      data: userRooms
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET unread messages count
router.get('/users/:userId/unread', async (req, res) => {
  try {
    const userRooms = Array.from(chatRooms.values())
      .filter(room => room.participants.includes(req.params.userId));
    
    let unreadCount = 0;
    userRooms.forEach(room => {
      const roomMessages = ChatMessage.getByRoom(room.id);
      unreadCount += roomMessages.filter(m => !m.read && m.userId !== req.params.userId).length;
    });
    
    res.json({
      success: true,
      unreadCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// CLOSE chat room
router.patch('/rooms/:roomId/close', async (req, res) => {
  try {
    const room = chatRooms.get(req.params.roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }
    
    room.status = 'closed';
    room.closedAt = new Date();
    
    res.json({
      success: true,
      message: 'Room closed',
      data: room
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET chat analytics
router.get('/analytics', async (req, res) => {
  try {
    const totalRooms = chatRooms.size;
    const activeRooms = Array.from(chatRooms.values()).filter(r => r.status !== 'closed').length;
    const totalMessages = ChatMessage.messages.length;
    
    const byType = {};
    chatRooms.forEach(room => {
      byType[room.type] = (byType[room.type] || 0) + 1;
    });
    
    const avgResponseTime = ChatMessage.messages.length > 0
      ? Math.round(ChatMessage.messages.reduce((sum, msg, idx, arr) => {
          if (idx > 0 && arr[idx-1].roomId === msg.roomId) {
            return sum + (msg.timestamp - arr[idx-1].timestamp);
          }
          return sum;
        }, 0) / ChatMessage.messages.length)
      : 0;
    
    res.json({
      success: true,
      data: {
        totalRooms,
        activeRooms,
        closedRooms: totalRooms - activeRooms,
        totalMessages,
        byType,
        avgResponseTimeMs: avgResponseTime
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = { router, chatRooms, userConnections, ChatMessage };
