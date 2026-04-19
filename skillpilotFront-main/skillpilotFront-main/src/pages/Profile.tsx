import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMe, logout } from '../services/api'
import './Profile.css'

interface UserData {
  id: number
  full_name: string
  email: string
  created_at: string
}

export default function Profile() {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [user, setUser] = useState<UserData | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getMe()
      .then(data => {
        setUser(data)
        setName(data.full_name)
        setEmail(data.email)
      })
      .catch(() => {
        // Fall back to localStorage if /me fails
        setName(localStorage.getItem('userName') || 'User')
        setEmail(localStorage.getItem('userEmail') || '')
      })
      .finally(() => setIsLoading(false))
  }, [])

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => setPhoto(reader.result as string)
      reader.readAsDataURL(file)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : ''

  return (
    <div className="profile-page">
      <div className="profile-card">

        {/* Back navigation */}
        <button className="btn-back" onClick={() => navigate('/chat')}>
          ← Back to Chat
        </button>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.5)' }}>
            Loading profile...
          </div>
        ) : (
          <>
            {/* Photo */}
            <div className="avatar-wrapper">
              {photo ? (
                <img src={photo} alt="avatar" className="avatar-img" />
              ) : (
                <div className="avatar-placeholder">
                  {name.charAt(0).toUpperCase()}
                </div>
              )}
              {editing && (
                <label className="avatar-edit">
                  📷
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhoto}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>

            {/* Info */}
            {editing ? (
              <div className="edit-fields">
                <div className="field-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="edit-input"
                  />
                </div>
                <div className="field-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="edit-input"
                    disabled
                    title="Email cannot be changed"
                  />
                </div>
              </div>
            ) : (
              <div className="profile-info">
                <h2 className="profile-name">{name}</h2>
                <p className="profile-email">{email}</p>
                {memberSince && (
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '6px' }}>
                    Member since {memberSince}
                  </p>
                )}
              </div>
            )}

            {/* Buttons */}
            <div className="profile-actions">
              {editing ? (
                <>
                  <button className="btn-save" onClick={() => {
                    // Update localStorage name for header display
                    localStorage.setItem('userName', name)
                    setEditing(false)
                  }}>
                    Save changes
                  </button>
                  <button className="btn-cancel" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button className="btn-edit" onClick={() => setEditing(true)}>
                  ✏️ Edit Profile
                </button>
              )}
              <button
                className="btn-cancel"
                onClick={handleLogout}
                style={{ background: 'rgba(255,107,107,0.15)', borderColor: '#FF6B6B', color: '#FF6B6B', marginTop: '8px' }}
              >
                🚪 Logout
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}