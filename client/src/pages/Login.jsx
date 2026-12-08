import { SignIn, SignUp, useAuth } from '@clerk/react'
import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'

const getSafeReturnPath = (location) => {
    const queryReturnPath = new URLSearchParams(location.search).get('redirect_url')
    const requestedPath = location.state?.from || queryReturnPath
    if (typeof requestedPath !== 'string' || !requestedPath) return '/dashboard'

    try {
        const target = new URL(requestedPath, window.location.origin)
        if (target.origin !== window.location.origin) return '/dashboard'
        if (target.pathname === '/login' || target.pathname === '/register') return '/dashboard'
        return `${target.pathname}${target.search}${target.hash}`
    } catch {
        return '/dashboard'
    }
}

const Login = ({ mode = 'login' }) => {
    const { isLoaded, isSignedIn } = useAuth()
    const location = useLocation()
    const showSignUp = mode === 'register'
    const returnPath = getSafeReturnPath(location)
    const redirectQuery = `?redirect_url=${encodeURIComponent(returnPath)}`

    if (isLoaded && isSignedIn) {
        return <Navigate to={returnPath} replace />
    }

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[url('/login_bg.webp')] bg-cover bg-center bg-no-repeat p-4 font-sans text-slate-800 md:p-6 lg:p-8">
            <div className="flex w-full justify-center py-2">
                {showSignUp ? (
                    <SignUp
                        routing="path"
                        path="/register"
                        signInUrl={`/login${redirectQuery}`}
                        fallbackRedirectUrl={returnPath}
                        signInFallbackRedirectUrl={returnPath}
                    />
                ) : (
                    <SignIn
                        routing="path"
                        path="/login"
                        signUpUrl={`/register${redirectQuery}`}
                        fallbackRedirectUrl={returnPath}
                        signUpFallbackRedirectUrl={returnPath}
                    />
                )}
            </div>
        </div>
    )
}

export default Login
