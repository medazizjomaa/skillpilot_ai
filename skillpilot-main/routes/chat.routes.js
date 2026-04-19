const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller');
const protect = require('../middleware/authMiddleware');

router.use(protect); // All chat routes are protected

router.get('/', chatController.getChats);
router.post('/', chatController.saveChat);
router.delete('/:chatId', chatController.deleteChat);

module.exports = router;
