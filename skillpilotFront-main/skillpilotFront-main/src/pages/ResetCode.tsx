import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { resetPassword } from '../services/api'
import logo from '../assets/logo.png'
import './ResetCode.css'

export default function ResetCode() {
  const navigate = useNavigate()
  // The backend uses a token (hex string from email link), not a 6-digit code.
  // We accept the token directly, plus a new password.
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!token.trim()) {
      setError('Please enter the reset token from your email')
      return
    }
    if (!newPassword || newPassword.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword) || !/[@$!%*?&]/.test(newPassword)) {
      setError('Password must have uppercase, lowercase, digit and special character (@$!%*?&)')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setError('')
    setIsLoading(true)

    try {
      await resetPassword(token.trim(), newPassword)
      navigate('/reset-success')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Reset failed'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="reset-code-page">
      <div className="reset-code-container">
        <div className="reset-code-card">

          <div className="reset-code-logo-wrapper">
            <img src={logo} alt="SkillPilot" className="reset-code-logo" />
          </div>

          <h2 className="reset-code-title">Reset your password</h2>
          <p className="reset-code-subtitle">
            Enter the token from your email and choose a new password.
          </p>

          <form onSubmit={handleSubmit} style={{ width: '100%' }}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', display: 'block', marginBottom: '6px' }}>
                Reset Token (from email)
              </label>
              <input
                type="text"
                className="code-input"
                style={{ width: '100%', height: 'auto', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', letterSpacing: '0.5px' }}
                placeholder="Paste the token from your email"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', display: 'block', marginBottom: '6px' }}>
                New Password
              </label>
              <input
                type="password"
                className="code-input"
                style={{ width: '100%', height: 'auto', padding: '10px 14px', borderRadius: '10px', fontSize: '13px' }}
                placeholder="Min 8 chars, uppercase, digit, special"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', display: 'block', marginBottom: '6px' }}>
                Confirm New Password
              </label>
              <input
                type="password"
                className="code-input"
                style={{ width: '100%', height: 'auto', padding: '10px 14px', borderRadius: '10px', fontSize: '13px' }}
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            {error && <div className="error-message" style={{ marginBottom: '12px' }}>{error}</div>}

            <button type="submit" className="btn-verify-code" disabled={isLoading}>
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>

          <div className="reset-code-footer">
            <span className="back-link" onClick={() => navigate('/forgot-password')}>
              ← Back
            </span>
          </div>

        </div>
      </div>
    </div>
  )
}