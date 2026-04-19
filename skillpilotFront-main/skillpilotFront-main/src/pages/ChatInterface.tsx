import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { askAI, rateProjectAI, generateLinkedIn, getProjects, logout, generateQuiz, getChats, saveChat, deleteChat as apiDeleteChat } from '../services/api'
import logo from '../assets/logo.png'
import './ChatInterface.css'

interface Message {
  id: number
  type: 'user' | 'ai'
  content: string
  isHtml?: boolean
}

interface Project {
  id: number
  project_title: string
  status: string
  score: number
  progress: number
}

interface ChatEntry {
  id: string
  title: string
  date: string
  messages: Message[]
  projectTitle?: string
  certData?: {
    name: string;
    project: string;
    score: number;
    date: string;
    skills: string;
  } | null
}

export default function ChatInterface() {
  const navigate = useNavigate()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [userName] = useState(localStorage.getItem('userName') || 'Guest')
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, type: 'ai', content: "Hello! I'm your AI coach. Tell me what you want to build and I'll create a complete learning path for you!" }
  ])
  const [isTyping, setIsTyping] = useState(false)

  const [chatHistory, setChatHistory] = useState<ChatEntry[]>([])
  const [currentChatId, setCurrentChatId] = useState<string | null>(null)

  const [dbProjects, setDbProjects] = useState<Project[]>([])
  const [currentProjectTitle, setCurrentProjectTitle] = useState<string>('')

  const [githubUrl, setGithubUrl] = useState('')
  const [rating, setRating] = useState(0)

  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [editingChatTitle, setEditingChatTitle] = useState('')

  // Gamification & Quiz state
  const [xpAnimations, setXpAnimations] = useState<{ id: number, x: number, y: number }[]>([])
  const [quizState, setQuizState] = useState<{
    isOpen: boolean;
    isLoading: boolean;
    questions: any[];
    currentQ: number;
    score: number;
    completed: boolean;
    tasksToQuiz: string[];
    userAnswers: string[];
  }>({
    isOpen: false,
    isLoading: false,
    questions: [],
    currentQ: 0,
    score: 0,
    completed: false,
    tasksToQuiz: [],
    userAnswers: []
  })

  const [certData, setCertData] = useState<{
    name: string;
    project: string;
    score: number;
    date: string;
    skills: string;
  } | null>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // Load user's real projects from backend
  useEffect(() => {
    getProjects().then(data => {
      setDbProjects(data.projects || [])
    }).catch(() => {
      // Not critical
    })

    // Load chats from backend
    getChats().then(data => {
      const transformed = data.map((c: any) => ({
        id: c.chat_id,
        title: c.title,
        date: c.date,
        messages: c.messages,
        projectTitle: c.project_title,
        certData: c.cert_data
      }))
      setChatHistory(transformed)
    }).catch(err => console.error('Error loading chats:', err))
  }, [])

  // Auto-save current chat state to backend
  useEffect(() => {
    if (currentChatId) {
      const currentChat = chatHistory.find(c => c.id === currentChatId);
      if (currentChat) {
        // Debounce or just save
        saveChat({
          chat_id: currentChat.id,
          title: currentChat.title,
          date: currentChat.date,
          messages: messages,
          project_title: currentProjectTitle,
          cert_data: certData
        }).catch(err => console.error('Auto-save error:', err));
      }
    }
  }, [messages, certData, currentProjectTitle, currentChatId]);

  const saveChatHistory = (chats: ChatEntry[]) => {
    setChatHistory(chats)
  }

  // Derive projects from chat history
  const chatProjects = chatHistory
    .filter(chat => chat.projectTitle && chat.projectTitle.trim() !== '')
    .map(chat => ({
      id: chat.id,
      project_title: chat.projectTitle!,
      score: chat.certData?.score || 0,
      hasCert: !!chat.certData
    }));

  const handleNewTraining = async () => {
    const newChat: ChatEntry = {
      id: Date.now().toString(),
      title: `Chat ${chatHistory.length + 1}`,
      date: new Date().toLocaleDateString('en-GB'),
      messages: [{ id: 1, type: 'ai', content: "Hello! I'm your AI coach. What would you like to build today?" }],
    }
    
    // Save to backend immediately
    await saveChat({
      chat_id: newChat.id,
      title: newChat.title,
      date: newChat.date,
      messages: newChat.messages
    })

    const updated = [newChat, ...chatHistory]
    saveChatHistory(updated)
    setCurrentChatId(newChat.id)
    setMessages(newChat.messages)
    setCurrentProjectTitle('')
    setMessage('')
  }

  const loadChat = (chat: ChatEntry) => {
    setCurrentChatId(chat.id)
    setMessages(chat.messages)
    setCurrentProjectTitle(chat.projectTitle || '')
    setCertData(chat.certData || null)
  }

  const deleteChat = async (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await apiDeleteChat(chatId)
      const updated = chatHistory.filter(c => c.id !== chatId)
      setChatHistory(updated)
      if (currentChatId === chatId) {
        setMessages([{ id: 1, type: 'ai', content: "Hello! I'm your AI coach. Tell me what you want to build and I'll create a complete learning path for you!" }])
        setCurrentChatId(null)
        setCurrentProjectTitle('')
        setCertData(null)
      }
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  const renameChat = async (chatId: string, newTitle: string) => {
    const chat = chatHistory.find(c => c.id === chatId)
    if (chat) {
      const updatedChat = { ...chat, title: newTitle || chat.title }
      await saveChat({
        chat_id: updatedChat.id,
        title: updatedChat.title,
        date: updatedChat.date,
        messages: updatedChat.messages,
        project_title: updatedChat.projectTitle,
        cert_data: updatedChat.certData
      })
      
      const updatedHistory = chatHistory.map(c =>
        c.id === chatId ? updatedChat : c
      )
      setChatHistory(updatedHistory)
    }
    setEditingChatId(null)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleRate = (value: number) => {
    setRating(value)
  }

  const formatAIResponse = (raw: string): string => {
    let formatted = raw;

    // Handle code blocks first to protect their newlines
    const codeBlocks: string[] = [];
    formatted = formatted.replace(/```(?:[a-zA-Z0-9+#-]*\n)?([\s\S]*?)```/g, (match, p1) => {
      codeBlocks.push(p1);
      return `__CODE_BLOCK_${codeBlocks.length - 1}__`;
    });

    formatted = formatted
      .replace(/^# (.*)/gm, '<h2 style="color:#FFD700;margin:20px 0 10px;font-family:\'Syne\', sans-serif">$1</h2>')
      .replace(/## (.*)/g, '<h3 style="color:#4ECDC4;margin:16px 0 8px">$1</h3>')
      .replace(/### (.*)/g, '<h4 style="color:#FF8E53;margin:12px 0 6px">$1</h4>')
      .replace(/#### 📝 (.*)/g, '<h4 style="color:#4ECDC4;margin-top:24px;margin-bottom:8px;font-size:18px">📝 $1</h4>')
      .replace(/#### 🔧 (.*)/g, '<h4 style="color:#FF8E53;margin-top:24px;margin-bottom:8px;font-size:18px">🔧 $1</h4>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/(?:- \[ \] |⬜ |⬜\s*)(.*)/g, '<div class="simple-step" style="margin:12px 0;padding:12px 16px;background:rgba(255,255,255,0.03);border-radius:8px;border-left:4px solid #FF8E53;font-size:15px;color:#eee">🔸 <strong>Step:</strong> $1</div>')
      .replace(/(?:- \[x\] |✅ |✅\s*)(.*)/g, '<div class="simple-step-completed" style="margin:12px 0;padding:12px 16px;background:rgba(78,205,196,0.05);border-radius:8px;border-left:4px solid #4ECDC4;font-size:15px;color:#eee;opacity:0.8">🔹 <strong>Completed:</strong> <span style="text-decoration:line-through">$1</span></div>')
      .replace(/(?:^|\n)\s*-(?!\s*\[)(.*)/g, '\n<div style="margin:4px 0 4px 12px;opacity:0.9">• $1</div>')
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" style="color:#4ECDC4;text-decoration:underline">$1</a>')
      .replace(/\n\n/g, '<br/><br/>')
      .replace(/\n/g, '<br/>')

    // Restore code blocks
    codeBlocks.forEach((code, index) => {
      const safeCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;').trim();
      const htmlBlock = `<pre style="background:#1E1E1E;padding:12px;border-radius:8px;overflow-x:auto;margin:10px 0;font-family:monospace;color:#D4D4D4;line-height:1.4"><code>${safeCode}</code></pre>`;
      formatted = formatted.replace(`__CODE_BLOCK_${index}__`, htmlBlock);
    });

    // Add Quiz button placeholder if tasks exist
    if (formatted.includes('simple-step')) {
      formatted += `
        <div class="quiz-container" style="margin-top:24px; text-align:center;">
          <button class="quiz-btn" style="width:100%; padding:14px; background:linear-gradient(135deg, #4ECDC4 0%, #2ab5ab 100%); color:#111; border:none; border-radius:12px; font-weight:bold; cursor:pointer; font-size:15px; box-shadow:0 8px 25px rgba(78,205,196,0.3); transition:all 0.3s">
            🎯 Take 10-Question Lesson Quiz
          </button>
        </div>
      `;
    }

    // Add Submission Card for Challenges
    formatted = formatted.replace(/### 📥 Submit for Tech Lead Review[\s\S]*?Click \*\*\"⭐ RATE MY CODE\"\*\*/g, `
      <div class="ai-submission-card" style="background: linear-gradient(135deg, rgba(78, 205, 196, 0.1) 0%, rgba(78, 205, 196, 0.05) 100%); border: 2px solid #4ECDC4; padding: 24px; border-radius: 18px; margin: 24px 0; box-shadow: 0 10px 30px rgba(0,0,0,0.2); animation: slideIn 0.5s ease-out;">
        <h3 style="color: #4ECDC4; margin: 0 0 12px 0; font-family: 'Syne', sans-serif; display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 24px;">🏆</span> Final Submission
        </h3>
        <p style="font-size: 14px; color: rgba(255, 255, 255, 0.8); margin-bottom: 20px; line-height: 1.5;">
          Ready to prove your Senior skills? Paste your GitHub Repository URL below and get your certificate!
        </p>
        <div style="display: flex; flex-direction: column; gap: 14px;">
          <input 
            type="text" 
            placeholder="https://github.com/your-username/your-repo" 
            oninput="window.skillpilot_github = this.value"
            style="width: 100%; padding: 14px 18px; background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(78, 205, 196, 0.3); border-radius: 12px; color: white; font-size: 14px; outline: none; transition: border-color 0.2s;"
          />
          <button 
            onclick="if(!window.skillpilot_github) { alert('Please enter your GitHub URL first!'); return; } window.dispatchEvent(new CustomEvent('skillpilot:rate', {detail: window.skillpilot_github}))"
            style="width: 100%; padding: 16px; background: #4ECDC4; color: #111; border: none; border-radius: 12px; font-weight: 800; cursor: pointer; font-size: 15px; box-shadow: 0 6px 20px rgba(78, 205, 196, 0.3); transition: all 0.2s;"
          >
            ⭐ RATE MY CODE & GET CERTIFICATE →
          </button>
        </div>
      </div>
    `);

    return formatted;
  }

  const handleChatClick = async (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;

    // Check for Quiz Button Click
    const quizBtn = target.closest('.quiz-btn') as HTMLButtonElement;
    if (quizBtn) {
      const messageBubble = quizBtn.closest('.message-bubble');
      if (messageBubble) {
        const taskElements = Array.from(messageBubble.querySelectorAll('.task-text'));
        const taskTitles = taskElements.map(t => t.textContent || '');
        startQuiz(taskTitles);
      }
      return; // Exit early
    }

    // Check for Task Click
    const taskDiv = target.closest('.ai-task.unchecked') as HTMLElement;
    if (taskDiv) {
      // 1. Trigger Visual Feedback
      taskDiv.classList.remove('unchecked');
      taskDiv.classList.add('checked');
      taskDiv.style.background = 'rgba(78,205,196,0.2)';
      taskDiv.style.opacity = '0';
      taskDiv.style.transform = 'scale(0.9) translateX(20px)';
      taskDiv.style.pointerEvents = 'none';

      const checkbox = taskDiv.querySelector('.checkbox');
      if (checkbox) checkbox.textContent = '✅';

      // 2. XP Animation
      const id = Date.now();
      setXpAnimations(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => setXpAnimations(prev => prev.filter(a => a.id !== id)), 1500);

      // 3. Remove from DOM after animation
      setTimeout(() => {
        taskDiv.style.display = 'none';
      }, 300);

      // 4. Visual feedback already handled, no need to manually set onclick here
      // as handleChatClick handles .quiz-btn globally at the top of this function.
    }
  }

  const startQuiz = async (taskTitles: string[]) => {
    setQuizState(prev => ({
      ...prev, isOpen: true, isLoading: true, questions: [],
      completed: false, currentQ: 0, score: 0, tasksToQuiz: taskTitles, userAnswers: []
    }));
    try {
      const data = await generateQuiz(currentProjectTitle || 'My Project', taskTitles);
      if (data && data.questions) {
        setQuizState(prev => ({ ...prev, isLoading: false, questions: data.questions }));
      } else {
        setQuizState(prev => ({ ...prev, isOpen: false }));
      }
    } catch {
      setQuizState(prev => ({ ...prev, isOpen: false }));
    }
  }

  const handleQuizAnswer = (selectedOpt: string) => {
    const q = quizState.questions[quizState.currentQ];
    const isCorrect = selectedOpt === q.correct;

    setQuizState(prev => ({
      ...prev,
      score: isCorrect ? prev.score + 1 : prev.score,
      userAnswers: [...prev.userAnswers, selectedOpt]
    }));

    setTimeout(() => {
      if (quizState.currentQ < quizState.questions.length - 1) {
        setQuizState(prev => ({ ...prev, currentQ: prev.currentQ + 1 }));
      } else {
        setQuizState(prev => ({ ...prev, completed: true }));
      }
    }, 600); // Faster transition between questions
  }

  const handleSendMessage = async (overrideMessage?: any) => {
    // If overrideMessage is a string, use it. If it's a React event (from onClick), ignore it and use state 'message'.
    const textToSend = (typeof overrideMessage === 'string') ? overrideMessage : message
    if (!textToSend || !textToSend.trim()) return

    const userMsg: Message = { id: messages.length + 1, type: 'user', content: textToSend }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    const sentMessage = textToSend
    if (!overrideMessage) setMessage('')
    setIsTyping(true)

    try {
      const data = await askAI(
        currentProjectTitle || 'New Project',
        'Learning',
        sentMessage
      )

      // Detect if user wants to build a project (set project title)
      const buildKeywords = ['build', 'create', 'make', 'develop', 'want to', 'i want']
      const wantsToBuild = buildKeywords.some(kw => sentMessage.toLowerCase().includes(kw))
      if (wantsToBuild && !currentProjectTitle) {
        const guessed = extractProjectName(sentMessage)
        setCurrentProjectTitle(guessed)
      }

      const formatted = formatAIResponse(data.reply)
      const aiMsg: Message = { id: updatedMessages.length + 1, type: 'ai', content: formatted, isHtml: true }
      const finalMessages = [...updatedMessages, aiMsg]
      setMessages(finalMessages)

      // Save to chat history
      const chatTitle = currentProjectTitle || extractProjectName(sentMessage) || `Chat ${chatHistory.length + 1}`
      if (currentChatId) {
        const updatedHistory = chatHistory.map(c =>
          c.id === currentChatId
            ? { ...c, messages: finalMessages, projectTitle: currentProjectTitle || chatTitle }
            : c
        )
        saveChatHistory(updatedHistory)
      } else {
        const newChat: ChatEntry = {
          id: Date.now().toString(),
          title: chatTitle,
          date: new Date().toLocaleDateString('en-GB'),
          messages: finalMessages,
          projectTitle: currentProjectTitle || chatTitle,
        }
        saveChatHistory([newChat, ...chatHistory])
        setCurrentChatId(newChat.id)
      }
    } catch {
      const errMsg: Message = {
        id: updatedMessages.length + 1,
        type: 'ai',
        content: '❌ Could not reach AI service. Make sure the Python Flask server is running on port 5000:\n\n<code>cd skillpilot && python run.py</code>'
      }
      setMessages([...updatedMessages, errMsg])
    } finally {
      setIsTyping(false)
    }
  }

  const handleRateProject = async (overrideUrl?: any) => {
    // If overrideUrl is a string, use it. If it's a React event, use state 'githubUrl'.
    const urlToUse = (typeof overrideUrl === 'string') ? overrideUrl : githubUrl
    if (!urlToUse || !urlToUse.trim()) {
      const msg: Message = { id: messages.length + 1, type: 'ai', content: '⚠️ Please enter your GitHub repository URL.' }
      setMessages(prev => [...prev, msg])
      return
    }

    // Basic GitHub URL validation
    if (!urlToUse.toLowerCase().includes('github.com')) {
      const msg: Message = { id: messages.length + 1, type: 'ai', content: '❌ Invalid GitHub URL. Please provide a link to a public repository (e.g., https://github.com/user/repo).' }
      setMessages(prev => [...prev, msg])
      return
    }
    setIsTyping(true)
    try {
      const data = await rateProjectAI(currentProjectTitle || 'My Project', urlToUse)
      const score = data.score
      const isPass = score >= 10

      if (isPass) {
        setCertData({
          name: userName,
          project: currentProjectTitle || 'Senior Level Project',
          score: score,
          date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
          skills: 'Full Stack Development, Senior Engineering Patterns, Clean Code'
        })
      }

      const html = `
        <div style="text-align:center;padding:24px;background:${isPass ? 'rgba(78,205,196,0.1)' : 'rgba(255,107,107,0.1)'};border-radius:20px;border:1px solid ${isPass ? '#4ECDC4' : '#FF6B6B'};box-shadow:0 10px 40px rgba(0,0,0,0.3)">
          ${isPass ? '<div style="background:#4ECDC4;color:#111;padding:4px 12px;border-radius:20px;display:inline-block;font-size:12px;font-weight:800;margin-bottom:16px;letter-spacing:1px">SENIOR LEVEL ACHIEVED</div>' : ''}
          <div style="font-size:54px;margin-bottom:12px">${score >= 15 ? '🏆' : score >= 10 ? '⭐' : '📈'}</div>
          <div style="font-size:32px;font-weight:900;margin-bottom:8px;color:${isPass ? '#4ECDC4' : '#FF6B6B'}">Score: ${score}/20</div>
          <p style="margin-bottom:20px;font-size:16px;line-height:1.5;color:#eee"><strong>${isPass ? '🔥 CONGRATULATIONS!' : 'Keep going!'}</strong><br/>${data.summary || ''}</p>
          
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;text-align:left;margin-bottom:20px">
            ${data.positives?.length ? `<div style="background:rgba(255,255,255,0.03);padding:12px;border-radius:12px"><strong style="color:#4ECDC4;font-size:12px">✅ STRENGTHS:</strong><div style="font-size:12px;margin-top:6px;opacity:0.8">${data.positives.map((p: string) => `• ${p}`).join('<br/>')}</div></div>` : ''}
            ${data.improvements?.length ? `<div style="background:rgba(255,255,255,0.03);padding:12px;border-radius:12px"><strong style="color:#FF8E53;font-size:12px">🔧 IMPROVEMENTS:</strong><div style="font-size:12px;margin-top:6px;opacity:0.8">${data.improvements.map((i: string) => `• ${i}`).join('<br/>')}</div></div>` : ''}
          </div>
          
          ${isPass ? `
            <div style="display:flex;flex-direction:column;gap:10px">
              <button 
                onclick="window.dispatchEvent(new CustomEvent('skillpilot:cert'))" 
                style="width:100%;background:linear-gradient(135deg, #FFD700 0%, #FFA500 100%);border:none;padding:14px;border-radius:12px;color:#111;cursor:pointer;font-weight:800;font-size:15px;box-shadow:0 4px 15px rgba(255,215,0,0.3)"
              >
                🎓 VIEW MY SENIOR CERTIFICATE
              </button>
              <button 
                onclick="window.dispatchEvent(new CustomEvent('skillpilot:linkedin', {detail:{title:'${(currentProjectTitle || 'My Project').replace(/'/g, "\\'")}',url:'${urlToUse.replace(/'/g, "\\'")}',score:${score}}}))" 
                style="width:100%;background:#0077b5;border:none;padding:14px;border-radius:12px;color:white;cursor:pointer;font-weight:700;font-size:15px"
              >
                📝 Share on LinkedIn & Get Hired →
              </button>
            </div>
          ` : `
            <p style="font-size:12px;color:rgba(255,255,255,0.5)">Work on the improvements and submit again to unlock your certificate!</p>
          `}
        </div>`
      setMessages(prev => [...prev, { id: prev.length + 1, type: 'ai', content: html, isHtml: true }])
    } catch {
      setMessages(prev => [...prev, { id: prev.length + 1, type: 'ai', content: '❌ Error rating project. Make sure Flask is running on port 5000.' }])
    } finally {
      setIsTyping(false)
    }
  }

  const handleLinkedIn = async (title: string, url: string, score: number) => {
    setIsTyping(true)
    try {
      const data = await generateLinkedIn(title, url, score, certData?.skills || 'Full Stack Development')
        // Store post globally for the copy event
        ; (window as any).skillpilot_current_post = data.post

      const html = `
        <div style="background:linear-gradient(135deg, rgba(0,119,181,0.1) 0%, rgba(0,119,181,0.05) 100%);padding:28px;border-radius:24px;border:1px solid rgba(0,119,181,0.3);box-shadow:0 15px 45px rgba(0,0,0,0.3);position:relative;overflow:hidden">
          <div style="position:absolute;top:-20px;right:-20px;font-size:100px;opacity:0.03;pointer-events:none">in</div>
          
          <div style="font-size:20px;font-weight:800;margin-bottom:16px;color:#0077b5;display:flex;align-items:center;gap:12px">
            <div style="background:#0077b5;color:white;width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:16px">in</div>
            Your Professional Branding
          </div>
          
          <div style="background:rgba(255,255,255,0.03);padding:20px;border-radius:16px;white-space:pre-wrap;font-size:14px;line-height:1.7;margin-bottom:20px;max-height:250px;overflow-y:auto;border:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.9)">${data.post}</div>
          
          <button 
            onclick="window.dispatchEvent(new CustomEvent('skillpilot:copy_linkedin'))"
            style="width:100%;background:#0077b5;color:white;padding:18px;border-radius:14px;border:none;cursor:pointer;font-weight:800;font-size:16px;box-shadow:0 8px 25px rgba(0,119,181,0.4);transition:all 0.2s;display:flex;align-items:center;justify-content:center;gap:10px"
            onmouseover="this.style.transform='translateY(-2px)';this.style.filter='brightness(1.1)'"
            onmouseout="this.style.transform='translateY(0)';this.style.filter='none'"
          >
            🚀 COPY & POST TO LINKEDIN →
          </button>
          
          <p style="font-size:12px;color:rgba(255,255,255,0.5);margin-top:16px;text-align:center;line-height:1.4">
            We've copied your custom description. <br/> <strong>Once LinkedIn opens, just Paste (Ctrl+V)</strong> to share your success!
          </p>
        </div>`
      setMessages(prev => [...prev, { id: prev.length + 1, type: 'ai', content: html, isHtml: true }])
    } catch {
      setMessages(prev => [...prev, { id: prev.length + 1, type: 'ai', content: '❌ Error generating LinkedIn post.' }])
    } finally {
      setIsTyping(false)
    }
  }

  // Listen for LinkedIn & Submission events
  useEffect(() => {
    const linkedinHandler = (e: Event) => {
      const { title, url, score } = (e as CustomEvent).detail
      handleLinkedIn(title, url, score)
    }
    const rateHandler = (e: Event) => {
      const url = (e as CustomEvent).detail
      setGithubUrl(url)
      handleRateProject(url)
    }

    const certHandler = () => {
      // Just toggle modal if data exists
      if (certData) {
        // We'll use a local state for the modal in the next chunk
      }
    }

    const copyHandler = () => {
      const post = (window as any).skillpilot_current_post
      if (post) {
        navigator.clipboard.writeText(post).then(() => {
          // Attempt to pre-fill the text in the URL (LinkedIn has limits, so clipboard is the fallback)
          const shareUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(post)}`
          alert('✅ Success! Your professional post is copied. \n\nLinkedIn will open now—if the text doesn\'t appear automatically, just Paste (Ctrl+V) it!')
          window.open(shareUrl, '_blank')
        })
      }
    }

    window.addEventListener('skillpilot:linkedin', linkedinHandler)
    window.addEventListener('skillpilot:rate', rateHandler)
    window.addEventListener('skillpilot:copy_linkedin', copyHandler)
    window.addEventListener('skillpilot:cert', () => {
      document.getElementById('cert-modal-overlay')?.setAttribute('style', 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.9);backdrop-filter:blur(10px);z-index:20000;display:flex;align-items:center;justify-content:center;')
    })
    return () => {
      window.removeEventListener('skillpilot:linkedin', linkedinHandler)
      window.removeEventListener('skillpilot:rate', rateHandler)
    }
  }, [currentProjectTitle, githubUrl, certData])

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const extractProjectName = (msg: string): string => {
    const lower = msg.toLowerCase()
    if (lower.includes('login') || lower.includes('signup') || lower.includes('auth')) return 'Login & Signup System'
    if (lower.includes('e-commerce') || lower.includes('store') || lower.includes('shop')) return 'E-commerce Website'
    if (lower.includes('portfolio') || lower.includes('resume')) return 'Portfolio Website'
    if (lower.includes('task') || lower.includes('todo') || lower.includes('manage')) return 'Task Manager App'
    if (lower.includes('blog') || lower.includes('news')) return 'Blog Platform'
    if (lower.includes('dashboard') || lower.includes('admin')) return 'Dashboard App'
    if (lower.includes('chat') || lower.includes('message') || lower.includes('socket')) return 'Real-time Chat App'
    if (lower.includes('api') || lower.includes('backend') || lower.includes('rest')) return 'REST API'
    return 'Custom Project'
  }

  return (
    <div className="chat-interface">
      {/* Sidebar */}
      <div className={`chat-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo-area">
            <img src={logo} alt="SkillPilot" className="sidebar-logo" />
            <h2>SkillPilot</h2>
          </div>
          <div className="tagline">learn by building • AI guided</div>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        <div className="new-training-container">
          <button className="new-training-btn" onClick={handleNewTraining}>
            + New Training
          </button>
        </div>

        <div className="sidebar-content">
          {/* Chat History */}
          <div className="section">
            <h3>CHAT HISTORY</h3>
            <ul className="chat-list">
              {chatHistory.length === 0 && (
                <li style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>No chats yet</li>
              )}
              {chatHistory.map(chat => (
                <li
                  key={chat.id}
                  className={`chat-item ${currentChatId === chat.id ? 'active' : ''}`}
                  onClick={() => loadChat(chat)}
                  style={{ display: 'flex', alignItems: 'center' }}
                >
                  {editingChatId === chat.id ? (
                    <input
                      autoFocus
                      type="text"
                      value={editingChatTitle}
                      onChange={(e) => setEditingChatTitle(e.target.value)}
                      onBlur={() => renameChat(chat.id, editingChatTitle)}
                      onKeyDown={(e) => e.key === 'Enter' && renameChat(chat.id, editingChatTitle)}
                      style={{ flex: 1, background: 'rgba(0,0,0,0.5)', color: 'white', border: '1px solid #4ECDC4', borderRadius: '4px', padding: '4px 8px', fontSize: '13px', outline: 'none' }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>
                      <span className="chat-title" style={{ flex: 1 }} onDoubleClick={(e) => { e.stopPropagation(); setEditingChatTitle(chat.title); setEditingChatId(chat.id); }}>{chat.title}</span>
                      <span className="chat-date" style={{ fontSize: '10px', opacity: 0.5, marginRight: '8px' }}>{chat.date}</span>
                      <span
                        className="edit-chat"
                        onClick={(e) => { e.stopPropagation(); setEditingChatTitle(chat.title); setEditingChatId(chat.id); }}
                        title="Rename chat"
                        style={{ cursor: 'pointer', fontSize: '12px', marginRight: '6px', opacity: 0.6 }}
                      >✏️</span>
                      <span
                        className="delete-chat"
                        onClick={(e) => deleteChat(chat.id, e)}
                        title="Delete chat"
                        style={{ cursor: 'pointer', fontSize: '12px', opacity: 0.6 }}
                      >🗑️</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* AI Projects (Derived from Chat) */}
          <div className="section">
            <h3>MY PROJECTS</h3>
            {chatProjects.length === 0 ? (
              <p className="no-projects">No projects yet</p>
            ) : (
              <ul className="project-list">
                {chatProjects.map(p => (
                  <li
                    key={p.id}
                    onClick={() => { const chat = chatHistory.find(c => c.id === p.id); if (chat) loadChat(chat); }}
                    style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <span>{p.project_title}</span>
                    <span style={{ fontSize: '10px', color: p.hasCert ? '#FFD700' : '#4ECDC4', fontWeight: 'bold' }}>
                      {p.hasCert ? `⭐ ${p.score}/20` : 'In Progress'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Experience Rating */}
          <div className="section" style={{ margin: 0 }}>
            <h3>RATE THIS EXPERIENCE</h3>
            <div className="sidebar-rating-stars">
              {[1, 2, 3, 4, 5].map(star => (
                <span
                  key={star}
                  className={`sidebar-star ${star <= rating ? 'filled' : ''}`}
                  onClick={() => handleRate(star)}
                >★</span>
              ))}
            </div>
            <p className="sidebar-rating-text">
              {rating > 0 ? `You rated ${rating} star${rating > 1 ? 's' : ''}` : 'Tap a star to rate'}
            </p>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="main-content">
        <div className="main-header">
          <div className="project-indicator">
            {currentProjectTitle ? `🎯 ${currentProjectTitle}` : '✨ Start a new chat'}
          </div>
          <div className="user-info">
            <span className="user-name">{userName}</span>
            <div className="user-avatar">{userName.charAt(0).toUpperCase()}</div>
          </div>
        </div>

        <div className="chat-container">
          <div className="chat-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-message ${msg.type}`}>
                <div className="message-avatar">
                  {msg.type === 'ai' ? '🤖' : '👤'}
                </div>
                <div className="message-bubble" onClick={handleChatClick}>
                  {msg.isHtml
                    ? <div dangerouslySetInnerHTML={{ __html: msg.content }} />
                    : <p style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</p>
                  }
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="chat-message ai">
                <div className="message-avatar">🤖</div>
                <div className="message-bubble typing">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {currentProjectTitle && (
            <div className="chat-rate-section" style={{
              width: '100%',
              background: 'rgba(255,255,255,0.05)',
              padding: '20px',
              borderRadius: '16px 16px 0 0',
              display: 'flex',
              gap: '12px',
              alignItems: 'center',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(10px)'
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '11px', color: '#4ECDC4', fontWeight: 'bold', marginBottom: '6px', letterSpacing: '1px' }}>READY FOR THE TECH LEAD REVIEW?</div>
                <input
                  type="text"
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    color: 'white',
                    fontSize: '14px'
                  }}
                  placeholder="https://github.com/your-username/your-repo"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                />
              </div>
              <button
                onClick={() => handleRateProject()}
                style={{
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#111',
                  border: 'none',
                  padding: '14px 28px',
                  borderRadius: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  marginTop: '18px',
                  boxShadow: '0 4px 20px rgba(255,215,0,0.3)',
                  transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                ⭐ RATE MY CODE
              </button>
            </div>
          )}

          <div className="chat-input-area">
            {/* Quick suggestions when no project */}
            {!currentProjectTitle && messages.length <= 1 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {['🔐 Login System', '🛍️ E-commerce', '🎨 Portfolio', '✅ Task Manager'].map(s => (
                  <button
                    key={s}
                    onClick={() => { setMessage(`I want to build a ${s.replace(/^[^\s]+\s/, '')}`); }}
                    style={{
                      background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '20px', padding: '6px 14px', color: 'white',
                      cursor: 'pointer', fontSize: '12px'
                    }}
                  >{s}</button>
                ))}
              </div>
            )}
            <div className="input-wrapper">
              <textarea
                className="chat-textarea"
                placeholder="Ask me anything... 'How do I build a login system?' or 'Explain task 3'"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                rows={1}
                disabled={isTyping}
              />
              <button
                className="chat-send-btn"
                onClick={() => handleSendMessage()}
                disabled={isTyping || !message.trim()}
              >
                Send ➤
              </button>
            </div>
            <p className="input-hint">Press Enter to send, Shift+Enter for new line</p>
          </div>
        </div>
      </div>
      {/* Floating XP Animations */}
      {xpAnimations.map(anim => (
        <div
          key={anim.id}
          style={{
            position: 'fixed', left: anim.x, top: anim.y, color: '#FFD700',
            fontWeight: 'bold', fontSize: '24px', textShadow: '0 2px 4px rgba(0,0,0,0.5)',
            pointerEvents: 'none', animation: 'floatUp 1.5s ease-out forwards', zIndex: 9999
          }}
        >
          +50 XP
        </div>
      ))}

      {/* Quiz Modal */}
      {quizState.isOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(5px)', zIndex: 10000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            background: '#1E1E2E', padding: '30px', borderRadius: '16px',
            width: '90%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#4ECDC4' }}>🧠 Lesson Quiz</h2>
              {!quizState.isLoading && !quizState.completed && (
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>
                  Question {quizState.currentQ + 1} of {quizState.questions.length}
                </span>
              )}
            </div>

            {quizState.isLoading ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: '40px', animation: 'spin 2s linear infinite', marginBottom: '16px' }}>⚙️</div>
                <p>Analyzing your tasks and generating quiz...</p>
              </div>
            ) : quizState.completed ? (
              <div style={{ padding: '10px 0' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <div style={{ fontSize: '64px', marginBottom: '16px' }}>
                    {quizState.score >= 7 ? '🏆' : '❌'}
                  </div>
                  <h3 style={{ fontSize: '24px', color: quizState.score >= 7 ? '#4ECDC4' : '#FF6B6B' }}>
                    {quizState.score >= 7 ? 'Congratulations!' : 'Keep Practicing!'}
                  </h3>
                  <p style={{ fontSize: '18px', margin: '10px 0', opacity: 0.8 }}>
                    {quizState.score >= 7
                      ? `You learned what I told you! Score: ${quizState.score} / 10`
                      : `Score: ${quizState.score} / 10. Next time try again!`}
                  </p>
                </div>

                <div style={{ maxHeight: '250px', overflowY: 'auto', marginBottom: '24px', padding: '10px', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
                  {quizState.questions.map((q, idx) => (
                    <div key={idx} style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ fontSize: '14px', marginBottom: '4px' }}>
                        {quizState.userAnswers[idx] === q.correct ? '✅' : '❌'} Q{idx + 1}: {q.question}
                      </div>
                      <div style={{ fontSize: '12px', opacity: 0.6 }}>
                        Correct Answer: {q.correct} - {q.options[q.correct]}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                  {quizState.score >= 7 ? (
                    <button
                      onClick={() => {
                        setQuizState(prev => ({ ...prev, isOpen: false }));
                        const challengeMsg = `READY_FOR_CHALLENGE: Give me a simple, focused project challenge related to ${currentProjectTitle || 'what I just learned'}! Keep it on the same topic and make it simple for me to build right now.`;
                        handleSendMessage(challengeMsg);
                      }}
                      style={{ padding: '12px 32px', background: '#4ECDC4', color: '#111', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', width: '100%' }}
                    >
                      Awesome, let's continue!
                    </button>
                  ) : (
                    <button
                      onClick={() => startQuiz(quizState.tasksToQuiz)}
                      style={{ padding: '12px 32px', background: '#FF8E53', color: '#111', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', width: '100%' }}
                    >
                      Retake Quiz
                    </button>
                  )}
                </div>
              </div>
            ) : quizState.questions.length > 0 ? (
              <div>
                <p style={{ fontSize: '17px', marginBottom: '25px', lineHeight: '1.6', color: '#EEE' }}>
                  {quizState.questions[quizState.currentQ].question}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {Object.entries(quizState.questions[quizState.currentQ].options).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => handleQuizAnswer(key)}
                      style={{
                        padding: '14px 18px', textAlign: 'left', background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px',
                        color: 'white', cursor: 'pointer', fontSize: '14px', transition: 'all 0.2s'
                      }}
                    >
                      <strong style={{ color: '#FF8E53', marginRight: '10px' }}>{key}</strong> {String(value)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Certificate Modal Overlay */}
      <div id="cert-modal-overlay" style={{ display: 'none' }} onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.style.display = 'none';
      }}>
        <div className="certificate-inner" style={{
          background: 'linear-gradient(135deg, #1A1A2E 0%, #16213E 100%)',
          padding: '60px',
          borderRadius: '30px',
          border: '10px solid transparent',
          borderImage: 'linear-gradient(135deg, #FFD700, #B8860B) 1',
          width: '90%',
          maxWidth: '800px',
          textAlign: 'center',
          position: 'relative',
          boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
          color: 'white',
          fontFamily: "'Syne', sans-serif"
        }}>
          <img src={logo} style={{ width: '80px', marginBottom: '20px' }} />
          <h1 style={{ fontSize: '42px', margin: '0 0 10px 0', letterSpacing: '4px', color: '#FFD700' }}>CERTIFICATE</h1>
          <h2 style={{ fontSize: '18px', margin: '0 0 40px 0', opacity: 0.6, letterSpacing: '2px' }}>OF EXCELLENCE & MASTERY</h2>

          <p style={{ fontSize: '18px', margin: '0 0 10px 0', fontStyle: 'italic' }}>This is to certify that</p>
          <h3 style={{ fontSize: '48px', margin: '0 0 30px 0', color: 'white', borderBottom: '2px solid rgba(255,215,0,0.3)', display: 'inline-block', padding: '0 40px' }}>
            {certData?.name}
          </h3>

          <p style={{ fontSize: '18px', margin: '0 0 20px 0', lineHeight: '1.6' }}>
            has successfully completed the Senior Tech Lead challenge for:<br />
            <strong style={{ fontSize: '24px', color: '#4ECDC4' }}>{certData?.project}</strong>
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', margin: '40px 0' }}>
            <div>
              <div style={{ fontSize: '12px', opacity: 0.5 }}>SCORE</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#FFD700' }}>{certData?.score}/20</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', opacity: 0.5 }}>DATE</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{certData?.date}</div>
            </div>
          </div>

          <div style={{ marginTop: '40px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', opacity: 0.5 }}>SKILLS MASTERED</div>
              <div style={{ fontSize: '13px', color: '#4ECDC4' }}>{certData?.skills}</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', color: '#FFD700', fontWeight: 'bold' }}>SkillPilot AI</div>
              <div style={{ fontSize: '10px', opacity: 0.5 }}>SENIOR TECH LEAD SIGNATURE</div>
            </div>
          </div>

          <button
            onClick={() => {
              const overlay = document.getElementById('cert-modal-overlay');
              if (overlay) overlay.style.display = 'none';
            }}
            style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: 'white', fontSize: '24px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Dancing+Script:wght@700&display=swap');
        
        @keyframes floatUp {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-60px) scale(1.6); opacity: 0; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        
        .certificate-inner {
          animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        
        .ai-task:hover { background: rgba(255,255,255,0.08) !important; transform: translateX(5px); border-color: rgba(78,205,196,0.3) !important; }
        .ai-task:hover .checkbox { transform: scale(1.2); }
        .quiz-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
      `}</style>
    </div>
  )
}