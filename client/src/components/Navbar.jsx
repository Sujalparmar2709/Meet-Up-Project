import React, { useState } from 'react'
import { HistoryIcon, LayoutDashboardIcon, MenuIcon, SparklesIcon, XIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { UserButton, useUser } from '@clerk/react'

const Navbar = () => {
  const { isSignedIn, user } = useUser()
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const isActive = (path) => location.pathname === path
  const userName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split('@')[0] ||
    'User'

  return (
    <header className='sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-xl'>
      <div className='mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10'>
      <div className='flex items-center gap-8'>
        <Link to='/dashboard' className='group flex items-center gap-2'>
          <img src='/logo.svg' alt='MeetUp Logo' className='size-7 transition-transform group-hover:rotate-[-8deg]' />
          <span className='flex items-center text-[22px] font-bold tracking-tight text-slate-950'>
            MeetUp<span className='text-primary'>.</span>
          </span>
        </Link>

        {isSignedIn && (
          <nav className='ml-2 hidden items-center gap-1 md:flex'>
            <Link
              to='/dashboard'
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                  isActive('/dashboard')
                    ? 'bg-primary/10 text-primary'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              aria-current={isActive('/dashboard') ? 'page' : undefined}
            >
              <LayoutDashboardIcon className='size-4' />
              Dashboard
            </Link>

            <Link
              to='/sessions'
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                  isActive('/sessions')
                    ? 'bg-primary/10 text-primary'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              aria-current={isActive('/sessions') ? 'page' : undefined}
            >
              <HistoryIcon className='size-4' />
              Sessions
            </Link>

            <Link
              to='/pricing'
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                  isActive('/pricing')
                    ? 'bg-primary/10 text-primary'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              aria-current={isActive('/pricing') ? 'page' : undefined}
            >
              <SparklesIcon className='size-4' />
              Pricing
            </Link>
          </nav>
        )}
      </div>
      {isSignedIn && (
        <div className='flex items-center gap-2 sm:gap-5'>
          <span className='hidden text-sm font-medium text-slate-600 sm:inline'>Hey, <span className='text-slate-900'>{userName.split(' ')[0]}</span></span>
          <UserButton afterSignOutUrl='/login'/>
          <button type='button' onClick={() => setMobileNavOpen((open) => !open)} className='grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden' aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileNavOpen}>
            {mobileNavOpen ? <XIcon className='size-5'/> : <MenuIcon className='size-5'/>}
          </button>
        </div>
      )
      }
      </div>
      {isSignedIn && mobileNavOpen && <nav aria-label='Mobile navigation' className='absolute inset-x-0 top-full border-b border-slate-200 bg-white p-3 shadow-lg md:hidden'>
        {[
          { path: '/dashboard', label: 'Dashboard', Icon: LayoutDashboardIcon },
          { path: '/sessions', label: 'Sessions', Icon: HistoryIcon },
          { path: '/pricing', label: 'Pricing', Icon: SparklesIcon },
        ].map(({ path, label, Icon }) => <Link key={path} to={path} onClick={() => setMobileNavOpen(false)} aria-current={isActive(path) ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${isActive(path) ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
          <Icon className='size-4' />{label}
        </Link>)}
      </nav>}
    </header>
  )
}

export default Navbar
