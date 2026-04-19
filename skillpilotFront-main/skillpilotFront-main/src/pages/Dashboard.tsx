import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { askAI, getProjects, toggleStep, logout, generateQuiz } from '../services/api'
import logo from '../assets/logo.png'
import './Dashboard.css'

interface Step {
  id: number
  step_number: number
  step_title: string
  step_description: string
  is_done: boolean
}

interface Project {
  id: number
  project_title: string
  progress: number
  status: string
  steps?: Step[]
}

interface Message {
  role: 'user' | 'ai'
  content: string
  isHtml?: boolean
  tasks?: Step[]
}

export default function Dashboard() {
  const navigate = useNavigate()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [input, setInput] = useState('')
  const [activeTab, setActiveTab] = useState<'history' | 'projects'>('projects')
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'ai',
      content: "👋 Welcome to your Dashboard! Here you can see your projects and chat with the AI. What would you like to work on today?"
    }
  ])
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [isTyping, setIsTyping] = useState(false)
  const [userName] = useState(localStorage.getItem('userName') || 'User')

  // Gamification & Quiz state
  const [xpAnimations, setXpAnimations] = useState<{ id: number, x: number, y: number }[]>([])
  const [quizState, setQuizState] = useState<{
    isOpen: boolean;
    isLoading: boolean;
    questions: any[];
    currentQ: number;
    score: number;
    completed: boolean;
  }>({
    isOpen: false,
    isLoading: false,
    questions: [],
    currentQ: 0,
    score: 0,
    completed: false
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    getProjects().then(data => {
      setProjects(data.projects || [])
      if (data.projects?.length > 0) setActiveProject(data.projects[0])
    }).catch(() => {})
  }, [])

  const handleSend = async () => {
    if (!input.trim() || isTyping) return
    const userMsg: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    const sent = input
    setInput('')
    setIsTyping(true)

    try {
      const data = await askAI(
        activeProject?.project_title || 'My Project',
        'Dashboard',
        sent
      )
      const formatted = data.reply
        .replace(/## (.*)/g, '<h3 style="color:#4ECDC4;margin:12px 0 6px">$1</h3>')
        .replace(/### (.*)/g, '<h4 style="color:#FF8E53;margin:10px 0 4px">$1</h4>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/- (.*)/g, '<div style="margin:3px 0 3px 10px">• $1</div>')
        .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" style="color:#4ECDC4">$1</a>')
        .replace(/\n/g, '<br/>')

      setMessages(prev => [...prev, { role: 'ai', content: formatted, isHtml: true }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: '❌ AI service not reachable. Make sure Flask is running on port 5000.' }])
    } finally {
      setIsTyping(false)
    }
  }

  const handleToggleStep = async (stepId: number, e?: React.MouseEvent) => {
    try {
      // Find current step to check if we are checking or unchecking it
      const currentStep = activeProject?.steps?.find(s => s.id === stepId)
      const isChecking = currentStep && !currentStep.is_done

      if (isChecking && e) {
        // Spawn XP animation at mouse click
        const id = Date.now()
        setXpAnimations(prev => [...prev, { id, x: e.clientX, y: e.clientY }])
        setTimeout(() => {
          setXpAnimations(prev => prev.filter(anim => anim.id !== id))
        }, 1500)
      }

      await toggleStep(stepId)
      const data = await getProjects()
      setProjects(data.projects || [])
      
      let updatedProject = null
      if (activeProject) {
        updatedProject = data.projects.find((p: Project) => p.id === activeProject.id)
        if (updatedProject) setActiveProject(updatedProject)
      }

      // Check if ALL steps are now completed for this project
      if (isChecking && updatedProject?.steps && updatedProject.steps.length > 0) {
        const allDone = updatedProject.steps.every((s: Step) => s.is_done)
        if (allDone) {
          triggerQuiz(updatedProject)
        }
      }

    } catch {}
  }

  const triggerQuiz = async (proj: Project) => {
    setQuizState(prev => ({ ...prev, isOpen: true, isLoading: true, questions: [], completed: false, currentQ: 0, score: 0 }))
    try {
      const taskTitles = proj.steps?.map(s => s.step_title) || []
      const quizData = await generateQuiz(proj.project_title, taskTitles)
      if (quizData && quizData.questions) {
        setQuizState(prev => ({ ...prev, isLoading: false, questions: quizData.questions }))
      } else {
        setQuizState(prev => ({ ...prev, isOpen: false })) // fail silently if bad data
      }
    } catch {
      setQuizState(prev => ({ ...prev, isOpen: false })) // fail silently
    }
  }

  const handleQuizAnswer = (selectedOpt: string) => {
    const q = quizState.questions[quizState.currentQ]
    const isCorrect = selectedOpt === q.correct
    
    if (isCorrect) {
      setQuizState(prev => ({ ...prev, score: prev.score + 1 }))
    }

    // Move to next question or complete
    setTimeout(() => {
      if (quizState.currentQ < quizState.questions.length - 1) {
        setQuizState(prev => ({ ...prev, currentQ: prev.currentQ + 1 }))
      } else {
        setQuizState(prev => ({ ...prev, completed: true }))
      }
    }, 1500)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="dash-root">
      {/* LEFT SIDEBAR */}
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="dash-sidebar-top">
          <div className="dash-brand">
            <img src={logo} alt="SkillPilot" className="dash-brand-logo" />
            {sidebarOpen && <span className="dash-brand-name">SkillPilot</span>}
          </div>
          <button className="dash-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {sidebarOpen && (
          <>
            <button className="dash-new-chat" onClick={() => navigate('/chat')}>
              💬 Open AI Chat
            </button>

            <div className="dash-tabs">
              <button
                className={`dash-tab ${activeTab === 'projects' ? 'active' : ''}`}
                onClick={() => setActiveTab('projects')}
              >
                📁 PROJECTS
              </button>
            </div>

            <div className="dash-list">
              {projects.length === 0 ? (
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', padding: '8px' }}>
                  No projects yet. Start chatting!
                </div>
              ) : (
                projects.map(p => (
                  <button
                    key={p.id}
                    className={`dash-list-item ${activeProject?.id === p.id ? 'active' : ''}`}
                    onClick={() => setActiveProject(p)}
                  >
                    <span className="dash-list-title">{p.project_title}</span>
                    {p.status === 'completed' && <span className="dash-badge">✅</span>}
                    {p.status !== 'completed' && (
                      <span style={{ fontSize: '10px', color: '#4ECDC4' }}>{p.progress}%</span>
                    )}
                  </button>
                ))
              )}
            </div>
          </>
        )}

        {sidebarOpen && (
          <div className="dash-sidebar-bottom">
            <button className="dash-nav-item" onClick={() => navigate('/chat')}>💬 AI Chat</button>
            <button className="dash-nav-item" onClick={() => navigate('/projects')}>📁 Projects</button>
            <button className="dash-nav-item" onClick={() => navigate('/profile')}>👤 Profile</button>
            <button className="dash-nav-item logout" onClick={handleLogout}>🚪 Logout</button>
          </div>
        )}
      </aside>

      {/* MAIN AREA */}
      <main className="dash-main">
        {/* Header */}
        <div className="dash-header">
          <div className="dash-header-left">
            <span className="dash-header-dot" />
            <span className="dash-header-title">
              {activeProject ? activeProject.project_title : 'Dashboard'}
            </span>
            {activeProject && (
              <span style={{ fontSize: '12px', color: '#4ECDC4', marginLeft: '12px' }}>
                {activeProject.progress}% complete
              </span>
            )}
          </div>
          <div className="dash-header-right">
            <div className="dash-user-avatar">{userName.charAt(0).toUpperCase()}</div>
          </div>
        </div>

        {/* Messages */}
        <div className="dash-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`dash-msg ${msg.role}`}>
              <div className="dash-msg-content">
                {msg.isHtml
                  ? <div className="dash-msg-text" dangerouslySetInnerHTML={{ __html: msg.content }} />
                  : <p className="dash-msg-text">{msg.content}</p>
                }
                {msg.tasks && (
                  <div className="dash-tasks">
                    {msg.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`dash-task ${task.is_done ? 'done' : ''}`}
                        onClick={() => handleToggleStep(task.id)}
                        style={{ cursor: 'pointer' }}
                        title="Click to toggle"
                      >
                        <span className="dash-task-check">{task.is_done ? '✅' : '⬜'}</span>
                        <span className="dash-task-text">{task.step_title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="dash-msg ai">
              <div className="dash-msg-content">
                <p className="dash-msg-text" style={{ color: 'rgba(255,255,255,0.4)' }}>AI is thinking...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Active project steps */}
        {activeProject?.steps && activeProject.steps.length > 0 && (
          <div className="dash-tasks" style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginBottom: '8px' }}>PROJECT STEPS (click to toggle):</p>
            {activeProject.steps.map(step => (
              <div
                key={step.id}
                className={`dash-task ${step.is_done ? 'done' : ''}`}
                onClick={(e) => handleToggleStep(step.id, e)}
                style={{ cursor: 'pointer' }}
              >
                <span className="dash-task-check">{step.is_done ? '✅' : '⬜'}</span>
                <span className="dash-task-text">{step.step_number}. {step.step_title}</span>
              </div>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="dash-input-row">
          <input
            className="dash-input"
            placeholder="Ask the AI about your project..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSend() }}
            disabled={isTyping}
          />
          <button className="dash-send" onClick={handleSend} disabled={isTyping || !input.trim()}>
            Send
          </button>
        </div>
      </main>
      {/* Floating XP Animations */}
      {xpAnimations.map(anim => (
        <div
          key={anim.id}
          style={{
            position: 'fixed',
            left: anim.x,
            top: anim.y,
            color: '#FFD700',
            fontWeight: 'bold',
            fontSize: '24px',
            textShadow: '0 2px 4px rgba(0,0,0,0.5)',
            pointerEvents: 'none',
            animation: 'floatUp 1.5s ease-out forwards',
            zIndex: 9999
          }}
        >
          +50 XP
        </div>
      ))}

      {/* Quiz Modal */}
      {quizState.isOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 10000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            background: '#1E1E2E', padding: '30px', borderRadius: '16px',
            width: '90%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#4ECDC4' }}>🧠 Knowledge Check</h2>
              {!quizState.isLoading && !quizState.completed && (
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>
                  Question {quizState.currentQ + 1} of {quizState.questions.length}
                </span>
              )}
            </div>

            {quizState.isLoading ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: '40px', animation: 'spin 2s linear infinite', marginBottom: '16px' }}>⚙️</div>
                <p>Generating your personalized quiz...</p>
              </div>
            ) : quizState.completed ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: '64px', marginBottom: '16px' }}>
                  {quizState.score >= 4 ? '🏆' : quizState.score >= 3 ? '⭐' : '📚'}
                </div>
                <h3>Quiz Completed!</h3>
                <p style={{ fontSize: '18px', margin: '10px 0' }}>You scored {quizState.score} out of {quizState.questions.length}</p>
                <button 
                  onClick={() => setQuizState(prev => ({ ...prev, isOpen: false }))}
                  style={{ marginTop: '20px', padding: '10px 24px', background: '#4ECDC4', color: '#111', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Return to Dashboard
                </button>
              </div>
            ) : quizState.questions.length > 0 ? (
              <div>
                <p style={{ fontSize: '16px', marginBottom: '20px', lineHeight: '1.5' }}>
                  {quizState.questions[quizState.currentQ].question}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {Object.entries(quizState.questions[quizState.currentQ].options).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => handleQuizAnswer(key)}
                      style={{
                        padding: '12px 16px', textAlign: 'left', background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                        color: 'white', cursor: 'pointer', fontSize: '14px', transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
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
      
      {/* Required CSS for floating animation */}
      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-50px) scale(1.5); opacity: 0; }
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
