import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import './ResetSuccess.css'

export default function ResetSuccess() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/login')
    }, 3000)
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="success-page">
      <div className="success-container">
        <div className="success-card">
          <div className="success-logo-wrapper">
            <img src={logo} alt="SkillPilot" className="success-logo" />
          </div>
          <div className="success-icon-circle">
            <span className="success-icon">✓</span>
          </div>
          <h2 className="success-title">Password reset successfully!</h2>
          <p className="success-message-text">
            Your password has been reset. You can now log in with your new password.
          </p>
          <button className="btn-go-login" onClick={() => navigate('/login')}>
            Go to login
          </button>
          <p className="success-redirect">Redirecting in 3 seconds...</p>
        </div>
      </div>
    </div>
  )
}