import { CalendarIcon, MessageSquareIcon, UsersIcon } from 'lucide-react'
import React from 'react'
import { formatDateTime } from '../../utils/formatDateTime.js'

const SessionCard = ({ session, onOpenDetails, onRejoin }) => {
  const isEnded = session.status === 'ended'
  const createdAt = formatDateTime(session.createdAt)

  return (
    <article className='animate-fade-up flex min-h-72 flex-col justify-between gap-5 rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-950/[0.06]'>
      <div className='flex items-center justify-between gap-3'>
        <span className='text-xs font-mono text-slate-500 font-medium bg-slate-500/5 px-2.5 py-1 rounded-md'>
          ID: {session.meetingId}
        </span>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${isEnded ? 'bg-slate-500/5 text-slate-500' : 'bg-emerald-500/10 text-emerald-600'}`}>
          <span className={`size-1.5 rounded-full ${isEnded ? 'bg-slate-400' : 'bg-emerald-500'}`} />
          {isEnded ? 'Ended' : 'Active'}
        </span>
      </div>
      <h2 className='text-xl font-semibold tracking-tight text-slate-900'>{session.title}</h2>
      <p className='-mt-4 flex items-center gap-2 text-sm text-slate-500'>
        <CalendarIcon className='size-4' />
        {createdAt}
      </p>
      <div className='mt-auto flex items-center justify-between gap-3'>
        <div className='flex items-center gap-3 text-sm text-slate-700'>
          <span className='flex items-center gap-2'>
            <UsersIcon className='size-5 text-primary' />
            {session.participantCount ?? session.participants?.length ?? 0} Participants
          </span>
          <span className='w-px h-8 bg-slate-100' />
          <span className='flex items-center gap-2'>
            <MessageSquareIcon className='size-5 text-primary' />
            {session.messageCount ?? session.messages?.length ?? 0} Messages
          </span>
        </div>
      </div>
      <div className='flex items-center gap-3'>
        <button
          type='button'
          onClick={() => onOpenDetails(session.meetingId)}
          className={`rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 ${isEnded ? 'w-full' : 'flex-1'}`}
        >
          View details
        </button>
        {!isEnded && (
          <button
            type='button'
            onClick={() => onRejoin(session.meetingId)}
            className='flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-md shadow-primary/15 transition-all hover:-translate-y-0.5 hover:bg-primary-hover'
          >
            Re-join
          </button>
        )}
      </div>
    </article>
  )
}

export default SessionCard
