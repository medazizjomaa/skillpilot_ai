import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { setToken } from '../services/api'

export default function GoogleCallback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const token = searchParams.get('token')
    if (token) {
      setToken(token)
      // We'll fetch user info after redirect
      navigate('/chat')
    } else {
      navigate('/login')
    }
  }, [searchParams, navigate])

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      background: '#0f0c29',
      color: '#fff',
      fontSize: '18px'
    }}>
      Authenticating with Google...
    </div>
  )
}
