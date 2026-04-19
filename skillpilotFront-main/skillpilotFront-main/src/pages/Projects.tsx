import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getProjects, logout } from '../services/api'
import logo from '../assets/logo.png'
import './Projects.css'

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
  project_description: string
  career_goal: string
  progress: number
  status: string
  score: number
  total_steps: number
  current_step: number
  steps?: Step[]
}

export default function Projects() {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [userName] = useState(localStorage.getItem('userName') || 'Guest')
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchProjects = async () => {
    setIsLoading(true)
    setError('')
    try {
      const data = await getProjects()
      setProjects(data.projects || [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load projects')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProjects()
  }, [])


  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const activeProjects = projects.filter(p => p.status !== 'completed')
  const completedProjects = projects.filter(p => p.status === 'completed')
  const userInitial = userName.charAt(0).toUpperCase()

  return (
    <div className="projects-page">
      <div className={`projects-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <img src={logo} alt="SkillPilot" className="sidebar-logo-img" />
            <span className="sidebar-logo-text">SkillPilot</span>
          </div>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        <div className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/chat')}>
            <span className="nav-icon">💬</span>
            {sidebarOpen && <span className="nav-text">AI Chat</span>}
          </button>
          <button className="nav-item active" onClick={() => navigate('/projects')}>
            <span className="nav-icon">📁</span>
            {sidebarOpen && <span className="nav-text">My Projects</span>}
          </button>
          <button className="nav-item" onClick={() => navigate('/profile')}>
            <span className="nav-icon">👤</span>
            {sidebarOpen && <span className="nav-text">Profile</span>}
          </button>
          <button className="nav-item logout" onClick={handleLogout}>
            <span className="nav-icon">🚪</span>
            {sidebarOpen && <span className="nav-text">Logout</span>}
          </button>
        </div>
      </div>

      <div className="projects-main">
        <div className="projects-header">
          <div className="header-title">
            <span className="header-icon">📁</span>
            <h2>My Projects</h2>
          </div>
          <div className="header-user">
            <span>{userName}</span>
            <div className="user-avatar">{userInitial}</div>
          </div>
        </div>

        <div className="projects-content">
          {isLoading && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.5)' }}>
              Loading projects...
            </div>
          )}

          {error && (
            <div style={{
              background: 'rgba(255,107,107,0.1)', border: '1px solid #FF6B6B',
              borderRadius: '12px', padding: '16px', color: '#FF6B6B', marginBottom: '20px'
            }}>
              ⚠️ {error} — Make sure the Node.js backend is running on port 3000.
            </div>
          )}

          {!isLoading && !error && (
            <>
              {/* Active Projects */}
              {activeProjects.length > 0 && (
                <div className="projects-section">
                  <h3 className="section-title">
                    <span className="section-icon">🚀</span>
                    Projects in Progress
                  </h3>
                  <div className="projects-grid">
                    {activeProjects.map((project) => (
                      <div key={project.id} className="project-card">
                        <div className="project-icon">📁</div>
                        <h4 className="project-title">{project.project_title}</h4>
                        {project.career_goal && (
                          <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>
                            Goal: {project.career_goal}
                          </p>
                        )}
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${project.progress}%` }} />
                        </div>
                        <div className="progress-stats">
                          <span>{project.progress}% complete</span>
                          <span>Step {project.current_step}/{project.total_steps}</span>
                        </div>
                        <button
                          className="btn-continue"
                          onClick={() => navigate('/chat')}
                        >
                          Continue in AI Chat ➤
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Completed Projects */}
              {completedProjects.length > 0 && (
                <div className="projects-section">
                  <h3 className="section-title">
                    <span className="section-icon">✅</span>
                    Completed Projects
                  </h3>
                  <div className="projects-grid">
                    {completedProjects.map((project) => (
                      <div key={project.id} className="project-card completed">
                        <div className="project-icon">🏆</div>
                        <h4 className="project-title">{project.project_title}</h4>
                        {project.score > 0 && (
                          <div style={{
                            fontSize: '20px', fontWeight: '700', color: '#4ECDC4', margin: '8px 0'
                          }}>
                            Score: {project.score}/100
                          </div>
                        )}
                        <div className="progress-bar">
                          <div className="progress-fill completed" style={{ width: '100%' }} />
                        </div>
                        <div className="progress-stats">
                          <span>100% complete</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No projects */}
              {projects.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚀</div>
                  <h3 style={{ marginBottom: '12px', color: 'rgba(255,255,255,0.8)' }}>No projects yet!</h3>
                  <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '24px' }}>
                    Go to AI Chat and tell the AI what you want to build.
                  </p>
                  <button className="btn-new-project" onClick={() => navigate('/chat')}>
                    <span className="new-project-icon">+</span>
                    Start with AI Chat
                  </button>
                </div>
              )}

              {/* Start new project */}
              {projects.length > 0 && (
                <div className="new-project-section">
                  <button className="btn-new-project" onClick={() => navigate('/chat')}>
                    <span className="new-project-icon">+</span>
                    Start a New Project
                  </button>
                  <p className="new-project-hint">
                    Chat with AI to build something new!
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}