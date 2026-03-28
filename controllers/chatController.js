const Chat = require('../models/Chat');

// Get or create chat
const getOrCreateChat = async (req, res) => {
  try {
    const { participantId, jobId } = req.body;
    const currentUserId = req.user._id;

    // Check if chat already exists
    let chat = await Chat.findOne({
      participants: { $all: [currentUserId, participantId] },
      relatedJob: jobId
    }).populate('participants', 'name profilePicture role')
      .populate('relatedJob', 'title');

    if (!chat) {
      // Create new chat
      chat = new Chat({
        participants: [currentUserId, participantId],
        relatedJob: jobId,
        messages: []
      });
      await chat.save();
      await chat.populate('participants', 'name profilePicture role');
      await chat.populate('relatedJob', 'title');
    }

    res.json(chat);
  } catch (error) {
    console.error('Get or create chat error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get user chats
const getUserChats = async (req, res) => {
  try {
    const userId = req.user._id;

    const chats = await Chat.find({
      participants: userId
    })
    .populate('participants', 'name profilePicture role')
    .populate('relatedJob', 'title')
    .sort({ lastMessageTime: -1 });

    res.json(chats);
  } catch (error) {
    console.error('Get user chats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Send message
const sendMessage = async (req, res) => {
  try {
    const { chatId, content } = req.body;
    const senderId = req.user._id;

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Verify user is participant
    if (!chat.participants.includes(senderId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const newMessage = {
      sender: senderId,
      content,
      timestamp: new Date()
    };

    chat.messages.push(newMessage);
    chat.lastMessage = content;
    chat.lastMessageTime = new Date();

    await chat.save();

    await chat.populate('messages.sender', 'name profilePicture');

    res.json({
      message: 'Message sent successfully',
      chat
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get chat messages
const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId = req.user._id;

    const chat = await Chat.findById(chatId)
      .populate('messages.sender', 'name profilePicture')
      .populate('participants', 'name profilePicture role');

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Verify user is participant
    if (!chat.participants.some(p => p._id.toString() === userId.toString())) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Mark messages as read
    chat.messages.forEach(message => {
      if (message.sender.toString() !== userId.toString()) {
        message.isRead = true;
      }
    });

    await chat.save();

    res.json(chat);
  } catch (error) {
    console.error('Get chat messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getOrCreateChat,
  getUserChats,
  sendMessage,
  getChatMessages
};