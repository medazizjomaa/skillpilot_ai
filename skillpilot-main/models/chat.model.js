const db = require('../config/db');

class Chat {
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS user_chats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        chat_id VARCHAR(100) NOT NULL,
        title VARCHAR(255),
        date VARCHAR(50),
        messages LONGTEXT,
        project_title VARCHAR(255),
        cert_data LONGTEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await db.query(query);
  }

  static async findAllByUserId(userId) {
    const [rows] = await db.query('SELECT * FROM user_chats WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    return rows.map(row => ({
      ...row,
      messages: JSON.parse(row.messages || '[]'),
      cert_data: JSON.parse(row.cert_data || 'null')
    }));
  }

  static async findByChatId(chatId, userId) {
    const [rows] = await db.query('SELECT * FROM user_chats WHERE chat_id = ? AND user_id = ?', [chatId, userId]);
    if (rows.length === 0) return null;
    return {
      ...rows[0],
      messages: JSON.parse(rows[0].messages || '[]'),
      cert_data: JSON.parse(rows[0].cert_data || 'null')
    };
  }

  static async upsert(chatData) {
    const { user_id, chat_id, title, date, messages, project_title, cert_data } = chatData;
    const existing = await this.findByChatId(chat_id, user_id);
    
    const messagesStr = JSON.stringify(messages);
    const certDataStr = JSON.stringify(cert_data);

    if (existing) {
      await db.query(
        'UPDATE user_chats SET title = ?, messages = ?, project_title = ?, cert_data = ? WHERE chat_id = ? AND user_id = ?',
        [title, messagesStr, project_title, certDataStr, chat_id, user_id]
      );
    } else {
      await db.query(
        'INSERT INTO user_chats (user_id, chat_id, title, date, messages, project_title, cert_data) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [user_id, chat_id, title, date, messagesStr, project_title, certDataStr]
      );
    }
  }

  static async delete(chatId, userId) {
    await db.query('DELETE FROM user_chats WHERE chat_id = ? AND user_id = ?', [chatId, userId]);
  }
}

// Auto-create table on import
Chat.createTable().catch(err => console.error('Error creating user_chats table:', err));

module.exports = Chat;
