import { useState } from 'react'
import logo from '../assets/logo.png'
import { loginCustomer, registerCustomer } from '../services/authApi.js'
import Modal from './Modal.jsx'

const AuthUser = ({ onClose, onLoginSuccess }) => {
    const [mode, setMode] = useState('login')
    const [notice, setNotice] = useState('')

    function switchMode(newMode) {
        setMode(newMode)
        setNotice('')
    }

    async function handleSignUp(form) {
        const formData = new FormData(form)
        const customer_name = formData.get('customer_name').trim()
        const email = formData.get('email').trim()
        const password = formData.get('password')
        const confirmPassword = formData.get('confirmPassword')

        if (!customer_name || !email || !password || !confirmPassword) {
            setNotice('Please fill in all fields.')
            return
        }
        if (password !== confirmPassword) {
            setNotice('Passwords do not match.')
            return
        }

        // confirmPassword is frontend-only and is never sent to the backend
        try {
            await registerCustomer({ customer_name, email, password })
        } catch (error) {
            // inputs are kept so the customer can fix and resubmit
            setNotice(error.message)
            return
        }

        // only reached once the real backend confirms registration.
        // switching tabs resets the form (key={mode}), so the password isn't kept.
        // the customer is NOT logged in automatically.
        setMode('login')
        setNotice('Account created successfully! Please log in.')
    }

    async function handleLogin(form) {
        const formData = new FormData(form)
        const email = formData.get('email').trim()
        const password = formData.get('password')

        if (!email || !password) {
            setNotice('Please enter your email and password.')
            return
        }

        let customer
        try {
            customer = await loginCustomer({ email, password })
        } catch (error) {
            // inputs are kept so the customer can retry
            setNotice(error.message)
            return
        }

        // only reached once the backend has verified the login and created a session
        onLoginSuccess(customer)
        onClose()
    }

    function handleSubmit(event) {
        event.preventDefault()
        if (isLogin) {
            handleLogin(event.currentTarget)
        } else {
            handleSignUp(event.currentTarget)
        }
    }

    const isLogin = mode === 'login'

    return (
        <Modal onClose={onClose} labelledBy="auth-title" className="auth-modal">
            <img src={logo} alt="" className="auth-logo" />
            <h2 id="auth-title" className="auth-title">{isLogin ? 'Welcome Back!' : 'Join the Herd!'}</h2>
            <p className="auth-subtitle">Please log in or create an account to add items to your cart.</p>

            <div className="auth-tabs" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={isLogin}
                    className={`auth-tab ${isLogin ? 'active' : ''}`}
                    onClick={() => switchMode('login')}
                >
                    Log In
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={!isLogin}
                    className={`auth-tab ${!isLogin ? 'active' : ''}`}
                    onClick={() => switchMode('signup')}
                >
                    Sign Up
                </button>
            </div>

            {/* key={mode} resets the form fields when switching tabs */}
            <form key={mode} className="auth-form" onSubmit={handleSubmit}>
                {!isLogin && (
                    <label>
                        Name
                        <input type="text" name="customer_name" placeholder="Your name" autoComplete="name" maxLength={50} />
                    </label>
                )}
                <label>
                    Email
                    <input type="email" name="email" placeholder="you@example.com" autoComplete="email" maxLength={150} />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        name="password"
                        placeholder="••••••••"
                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                    />
                </label>
                {!isLogin && (
                    <label>
                        Confirm Password
                        <input type="password" name="confirmPassword" placeholder="••••••••" autoComplete="new-password" />
                    </label>
                )}

                <button type="submit" className="primary-btn auth-submit">
                    {isLogin ? 'Log In' : 'Create Account'}
                </button>

                {notice && <p className="auth-notice" role="status">{notice}</p>}
            </form>
        </Modal>
    )
}

export default AuthUser
