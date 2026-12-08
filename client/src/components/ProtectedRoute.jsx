import React, { useEffect, useState } from 'react'
import { useAuth } from '@clerk/react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import Loader from './Loader'

const ProtectedRoute = () => {
  const { isLoaded, isSignedIn } = useAuth()
  const location = useLocation()
  const isMeetingRoute = location.pathname.startsWith('/meeting/')
  const [authTimedOut, setAuthTimedOut] = useState(false)

  useEffect(() => {
    if (isLoaded) {
      setAuthTimedOut(false)
      return undefined
    }

    const timeout = window.setTimeout(() => setAuthTimedOut(true), 15000)
    return () => window.clearTimeout(timeout)
  }, [isLoaded])

  return (
    <>
      {!isLoaded && !authTimedOut && <Loader text="Authenticating..." />}
      {!isLoaded && authTimedOut && (
        <main className="fixed inset-0 z-50 grid place-items-center bg-slate-50 p-5 text-slate-900">
          <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-2xl" aria-hidden="true">⚠</div>
            <h1 className="mt-5 text-xl font-semibold tracking-tight">Sign-in is taking longer than expected</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">MeetUp couldn’t finish loading your Clerk session. Check your internet connection, then retry. If this keeps happening, check that the Clerk development instance is available.</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover">Retry</button>
              <button type="button" onClick={() => window.location.assign('/login')} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Back to sign in</button>
            </div>
          </section>
        </main>
      )}
      {isLoaded && isSignedIn && (
        <div
          className={`h-screen text-slate-900 flex flex-col font-sans ${
            isMeetingRoute
              ? 'overflow-hidden bg-white'
            : "overflow-y-scroll bg-[radial-gradient(ellipse_at_top,_rgba(88,101,242,.07),_transparent_42%),linear-gradient(180deg,#f8f9fc_0%,#f3f5fa_100%)]"
          }`}
        >
            {!isMeetingRoute && <Navbar/>}
            <Outlet />
            {!isMeetingRoute && <Footer/>}
        </div>
      )}
      {isLoaded && !isSignedIn && (
        <Navigate
          to="/login"
          replace
          state={{ from: `${location.pathname}${location.search}${location.hash}` }}
        />
      )}
    </>
  )
}

export default ProtectedRoute
