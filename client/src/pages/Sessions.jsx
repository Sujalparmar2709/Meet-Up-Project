import { ArrowLeftIcon, SearchIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import EmptySession from '../components/sessions/EmptySession'
import SessionCard from '../components/sessions/SessionCard'
import SessionDetailModal from '../components/sessions/SessionDetailModal'
import { useAuth } from '@clerk/react'
import toast from 'react-hot-toast'
import api from '../config/api.js'
import Loader from '../components/Loader'

const Sessions = () => {

  const [sessions, setSessions] = useState([])
  const [selectedSession, setSelectedSession] = useState(null)
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const closeSessionDetails = useCallback(() => setSelectedSession(null), [])


  useEffect(() => {
    let active = true;
    const fetchSessions = async (showError = false) => {
      if (!isLoaded || !isSignedIn) {
        if (isLoaded && active) setLoading(false);
        return;
      }

      try {
        const token = await getToken();
        if (!token) return;

        const res = await api.post("/api/meetings/sessions", {}, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (active) { setSessions(res.data.meetings || []); setLoadError(false); }
      } catch (error) {
        console.error("Failed to load meeting sessions:", error);
        if (active) setLoadError(true);
        if (showError) toast.error("Failed to load meeting sessions");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchSessions(true);
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, getToken]);

  const openSessionDetails = async (sessionId) =>{
    try {
      const token = await getToken();

      const res = await api.post(
        `/api/meetings/sessions/${sessionId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setSelectedSession(res.data.meeting);
    } catch (error) {
      console.error("Could not fetch session details:", error);
      toast.error("Could not fetch session details");
    }
  }

  const filteredSessions = sessions.filter((session) => {
    const matchesQuery = `${session.title || ''} ${session.meetingId || ''}`.toLowerCase().includes(query.toLowerCase());
    const isLive = session.status === 'active';
    return matchesQuery && (statusFilter === 'all' || (statusFilter === 'live' ? isLive : !isLive));
  });

  if(loading){
    return <Loader text='Loading meeting history...'/>
  }


  return (
    <main className='mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-10'>
      <Link to="/dashboard" className="flex items-center text-sm gap-1 mb-4 text-slate-500 
      hover:text-slate-900 transition-colors">
        <ArrowLeftIcon size={14}/> Go to Dashboard
      </Link>
      <div className='mb-8 animate-fade-up'>
        <span className='mb-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[.14em] text-primary'>Your activity</span>
        <h1 className='text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl'>Meeting history
        </h1>
        <p className='mt-2 max-w-2xl text-sm leading-6 text-slate-500'>Revisit active rooms, meeting details, participant activity, and chat transcripts.</p>
      </div>
    {loadError && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><span>Meeting history could not be loaded. Check your connection and retry.</span><button onClick={() => { setLoading(true); setLoadError(false); window.location.reload(); }} className="font-semibold underline">Retry</button></div>}
    {sessions.length > 0 && <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3"><SearchIcon className="size-4 text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search meetings" className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none" aria-label="Search meetings"/></label>
      <div className="flex gap-2" aria-label="Filter meetings">{[['all','All'],['live','Live'],['ended','Ended']].map(([value,label]) => <button key={value} onClick={() => setStatusFilter(value)} aria-pressed={statusFilter === value} className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${statusFilter === value ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}>{label}</button>)}</div>
    </div>}
    {
      loadError ? null : sessions.length === 0 ?(
        <EmptySession/>
      ) : filteredSessions.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No meetings match this search or filter.</div> : (
        <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'>
          {filteredSessions.map((session) => (
            <SessionCard
            key={session.id}
            session={session}
            onOpenDetails={openSessionDetails}
            onRejoin={(meetingId) => navigate(`/meeting/${meetingId}`)}/>
          ))}
        </div>
      )
    }
      <SessionDetailModal
        key={selectedSession?.meetingId || 'closed'}
        session={selectedSession}
        onClose={closeSessionDetails}
      />
    </main>
  )
}

export default Sessions
