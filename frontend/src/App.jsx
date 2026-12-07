import { useCallback, useEffect, useState } from 'react'
import './App.css'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import About from './pages/About.jsx'
import Home from './pages/Home.jsx'
import Menu from './pages/Menu.jsx'
import { getCurrentCustomer, logoutCustomer } from './services/authApi.js'

// Use the URL hash (such as #/menu) to select a page without a routing library.
const PAGE_NAMES = ['home', 'menu', 'about']

function getPageFromHash() {
    const page = window.location.hash.replace(/^#\/?/, '').toLowerCase()
    return PAGE_NAMES.includes(page) ? page : 'home'
}

function App() {
    const [currentPage, setCurrentPage] = useState(getPageFromHash)
    const [isCartOpen, setIsCartOpen] = useState(false)

    // `customer` is null when logged out, or holds customer details verified by FastAPI.
    // React must not treat locally saved data as proof that someone is logged in.
    const [customer, setCustomer] = useState(null)
    const [isCheckingSession, setIsCheckingSession] = useState(true)

    // Check for an existing login when the site opens or refreshes.
    // getCurrentCustomer() asks FastAPI and returns null if nobody is logged in.
    useEffect(() => {
        let ignore = false
        getCurrentCustomer()
            .then((verifiedCustomer) => {
                if (!ignore) setCustomer(verifiedCustomer)
            })
            .catch(() => {
                // If the backend cannot confirm a login, stay logged out.
                if (!ignore) setCustomer(null)
            })
            .finally(() => {
                if (!ignore) setIsCheckingSession(false)
            })
        return () => {
            ignore = true
        }
    }, [])

    // AuthUser.jsx calls this only after the backend confirms a successful login.
    // Saving the verified customer here lets the header and menu react to login.
    const handleLoginSuccess = useCallback((verifiedCustomer) => setCustomer(verifiedCustomer), [])

    // Ask the backend to end the session before clearing the customer from React.
    // TODO (Harshini): If a future API request confirms that the login has expired
    // (such as a 401 response), help App.jsx clear `customer` to log the user out.
    const handleLogout = useCallback(async () => {
        try {
            await logoutCustomer()
            setCustomer(null)
            // send them back to Home (our hashchange listener swaps the page)
            window.location.hash = '#/home'
        } catch (error) {
            // If FastAPI cannot confirm logout, don't pretend it succeeded.
            console.error('Logout failed:', error.message)
        }
    }, [])

    useEffect(() => {
        function handleHashChange() {
            setCurrentPage(getPageFromHash())
            window.scrollTo(0, 0)
        }
        window.addEventListener('hashchange', handleHashChange)
        return () => window.removeEventListener('hashchange', handleHashChange)
    }, [])

    return (
        <div className="app">
            <Header
                currentPage={currentPage}
                isCartOpen={isCartOpen}
                onCartToggle={() => setIsCartOpen((open) => !open)}
                onCartClose={() => setIsCartOpen(false)}
                customer={isCheckingSession ? null : customer}
                onLogout={handleLogout}
            />
            <main className="page">
                {currentPage === 'home' && <Home />}
                {currentPage === 'menu' && <Menu customer={customer} onLoginSuccess={handleLoginSuccess} />}
                {currentPage === 'about' && <About />}
            </main>
            <Footer />
        </div>
    )
}

export default App
