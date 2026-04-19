import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { getGoogleAuthUrl } from '../services/api'
import logo from '../assets/logo.png'
import './Home.css'

export default function Home() {
  const navigate = useNavigate()
  const [displayedText1, setDisplayedText1] = useState('')
  const [displayedText2, setDisplayedText2] = useState('')
  const [showSecondLine, setShowSecondLine] = useState(false)
  
  const firstLine = 'Stop watching.'
  const secondLine = 'Start building projects.'

  useEffect(() => {
    let i = 0
    const timer = setInterval(() => {
      if (i < firstLine.length) {
        setDisplayedText1(firstLine.slice(0, i + 1))
        i++
      } else {
        clearInterval(timer)
        setShowSecondLine(true)
      }
    }, 100)
    return () => clearInterval(timer)
  }, [firstLine])

  useEffect(() => {
    if (showSecondLine) {
      let i = 0
      const timer = setInterval(() => {
        if (i < secondLine.length) {
          setDisplayedText2(secondLine.slice(0, i + 1))
          i++
        } else {
          clearInterval(timer)
        }
      }, 100)
      return () => clearInterval(timer)
    }
  }, [showSecondLine, secondLine])

  const handleGoogleLogin = () => {
    window.location.href = getGoogleAuthUrl()
  }

  return (
    <div className="home">
      <div className="container">

        <div className="logo-wrapper">
          <img src={logo} alt="SkillPilot" className="logo" />
        </div>

        <h1 className="animate-title">
          {displayedText1}
          {!showSecondLine && <span className="cursor blinking">|</span>}
          {showSecondLine && (
            <>
              <br />
              <span className="gold">{displayedText2}</span>
              {displayedText2.length < secondLine.length && (
                <span className="cursor blinking">|</span>
              )}
              {displayedText2.length === secondLine.length && (
                <span className="cursor blinking">|</span>
              )}
            </>
          )}
        </h1>

        <p className="subtitle animate-subtitle">
          Learn any tech skill by building a real project — no boring courses,
          no random tutorials. Your AI coach teaches you exactly what you need,
          exactly when you need it.
        </p>

        <div className="btn-group animate-buttons">

          <button className="btn-google" onClick={handleGoogleLogin}>
            <svg viewBox="0 0 48 48" width="20" height="20">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            Continue with Google
          </button>

          <div className="divider">
            <span className="divider-line" />
            <span className="divider-text">or</span>
            <span className="divider-line" />
          </div>

          <button className="btn-login-signup" onClick={() => navigate('/login')}>
            Log in or sign up
          </button>

        </div>

      </div>
    </div>
  )
}