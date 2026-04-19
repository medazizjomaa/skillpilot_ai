import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { forgotPassword } from '../services/api'
import logo from '../assets/logo.png'
import './ForgotPassword.css'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      setError('Please enter your email')
      return
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError('Please enter a valid email')
      return
    }
    setError('')
    setIsLoading(true)

    try {
      await forgotPassword(email)
      // Store email for reset page (user will use token from email)
      localStorage.setItem('resetEmail', email)
      setSuccess(true)
    } catch (err: unknown) {
      // The backend returns a generic message even for unknown emails (security)
      // so success is shown regardless
      localStorage.setItem('resetEmail', email)
      setSuccess(true)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="forgot-page">
      <div className="forgot-container">
        <div className="forgot-card">

          <div className="forgot-logo-wrapper">
            <img src={logo} alt="SkillPilot" className="forgot-logo" />
          </div>

          <h2 className="forgot-title">Forgot password?</h2>

          {!success ? (
            <>
              <p className="forgot-subtitle">
                Enter your email address to receive a password reset link.
              </p>

              <form onSubmit={handleSubmit} className="forgot-form">
                <div className="input-group">
                  <label className="input-label">Email address</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                {error && <div className="error-message">{error}</div>}

                <button type="submit" className="btn-send-code" disabled={isLoading}>
                  {isLoading ? 'Sending...' : 'Send reset link'}
                </button>
              </form>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📧</div>
              <p style={{ marginBottom: '8px', fontWeight: '600' }}>Check your email!</p>
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '20px' }}>
                If <strong>{email}</strong> is registered, you'll receive a reset link shortly.
              </p>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)' }}>
                Copy the token from the email and use the reset link it provides.
              </p>
            </div>
          )}

          <div className="forgot-footer">
            <span className="back-link" onClick={() => navigate('/login')}>
              ← Back to login
            </span>
          </div>

        </div>
      </div>
    </div>
  )
}