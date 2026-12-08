import React from 'react'

const currentYear = new Date().getFullYear()

const Footer = () => (
  <footer className='mx-auto mt-auto w-full max-w-[1440px] border-t border-slate-200/70 px-6 py-5 text-center'>
    <p className='text-xs font-medium text-slate-400'>© {currentYear} MeetUp. Made for better conversations.</p>
  </footer>
)

export default Footer
