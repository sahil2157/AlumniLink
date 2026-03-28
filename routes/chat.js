const express = require('express');
const {
  getOrCreateChat,
  getUserChats,
  sendMessage,
  getChatMessages
} = require('../controllers/chatController');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/chat
// @desc    Get or create chat
// @access  Private
router.post('/', auth, getOrCreateChat);

// @route   GET /api/chat
// @desc    Get user chats
// @access  Private
router.get('/', auth, getUserChats);

// @route   POST /api/chat/message
// @desc    Send message
// @access  Private
router.post('/message', auth, sendMessage);

// @route   GET /api/chat/:chatId
// @desc    Get chat messages
// @access  Private
router.get('/:chatId', auth, getChatMessages);

module.exports = router;