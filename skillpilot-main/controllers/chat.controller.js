const Chat = require('../models/chat.model');

exports.getChats = async (req, res) => {
  try {
    const userId = req.user.id;
    const chats = await Chat.findAllByUserId(userId);
    res.json(chats);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching chats', error: err.message });
  }
};

exports.saveChat = async (req, res) => {
  try {
    const userId = req.user.id;
    const chatData = { ...req.body, user_id: userId };
    await Chat.upsert(chatData);
    res.json({ message: 'Chat saved successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error saving chat', error: err.message });
  }
};

exports.deleteChat = async (req, res) => {
  try {
    const userId = req.user.id;
    const { chatId } = req.params;
    await Chat.delete(chatId, userId);
    res.json({ message: 'Chat deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting chat', error: err.message });
  }
};
