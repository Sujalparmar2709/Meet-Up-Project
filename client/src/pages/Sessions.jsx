import { ArrowLeftIcon } from 'lucide-react'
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
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const closeSessionDetails = useCallback(() => setSelectedSession(null), [])


  useEffect(() => {
    let active = true;
    let fetching = false;

    const fetchSessions = async (showError = false) => {
      if (fetching || document.visibilityState === 'hidden') return;
      if (!isLoaded || !isSignedIn) {
        if (isLoaded && active) setLoading(false);
        return;
      }

      fetching = true;
      try {
        const token = await getToken();
        if (!token) return;

        const res = await api.post("/api/meetings/sessions", {}, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (active) setSessions(res.data.meetings || []);
      } catch (error) {
        console.error("Failed to load meeting sessions:", error);
        if (showError) toast.error("Failed to load meeting sessions");
      } finally {
        if (active) setLoading(false);
        fetching = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') fetchSessions();
    };

    fetchSessions(true);
    const refreshInterval = window.setInterval(() => fetchSessions(), 2000);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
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

  if(loading){
    return <Loader text='Loading meeting history...'/>
  }


  return (
    <main className='flex-1 max-w-7xl w-full mx-auto p-6 md:p-12'>
      <Link to="/dashboard" className="flex items-center text-sm gap-1 mb-4 text-slate-500 
      hover:text-slate-900 transition-colors">
        <ArrowLeftIcon size={14}/> Go to Dashboard
      </Link>
      <div className='mb-8'>
        <h1 className='text-3xl font-medium tracking-tight text-slate-900'>Meeting Sessions.
        </h1>
        <p className='text-sm text-slate-500 mt-1'>Review your past and active meeting history, participant logs, and chat
          transcripts.</p>
      </div>
    {
      sessions.length === 0 ?(
        <EmptySession/>
      ) : (
        <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'>
          {sessions.map((session) => (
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