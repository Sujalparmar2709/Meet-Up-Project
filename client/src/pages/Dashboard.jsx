import React, { useEffect, useState } from "react";
import {
  ArrowRightIcon,
  AudioLinesIcon,
  CalendarDaysIcon,
  KeyboardIcon,
  LockKeyholeIcon,
  MessageCircleIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
  Clock3Icon,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth, useUser } from "@clerk/react";
import api from "../config/api.js";
import { formatDateTime } from "../utils/formatDateTime.js";

const Dashboard = () => {
  const { user } = useUser();
  const userName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "User";
  const userEmail = user?.primaryEmailAddress?.emailAddress || "";
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [stats, setStats] = useState(null);
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState(false);
  const [joinId, setJoinId] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      if (!isLoaded || !isSignedIn) return;
      try {
        const token = await getToken();
        const [{ data }, sessionsResponse] = await Promise.all([api.post(
          "/api/meetings/stats",
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        ), api.post("/api/meetings/sessions", {}, { headers: { Authorization: `Bearer ${token}` } })]);
        setStats(data);
        setRecentMeetings((sessionsResponse.data.meetings || []).slice(0, 3));
        setSessionsError(false);
      } catch (error) {
        setSessionsError(true);
        toast.error(error.response?.data?.error || error.message);
      } finally {
        setSessionsLoading(false);
      }
    };
    fetchStats();
  }, [isLoaded, isSignedIn, getToken]);

  const handleCreatingMeeting = async () => {
    if (!isLoaded || !isSignedIn) return;
    setIsCreating(true);

    try {
      const token = await getToken();

      const res = await api.post(
        "/api/meetings",
        {
          title: `${userName}'s Meeting`,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const meetingId = res.data.meeting.meetingId;
      toast.success("Meeting created!");
      navigate(`/meeting/${meetingId}`);
    } catch (error) {
      toast.error(error.response?.data?.error || error.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinMeeting = async (e) => {
    e.preventDefault();
    const cleanId = joinId.trim();
    if (!cleanId) {
      toast.error("Please enter a valid Meeting ID");
      return;
    }
    if (!/^[a-z]{3}(?:-[a-z]{3}){2}$/.test(cleanId)) {
      toast.error("Please enter a valid Meeting ID");
      return;
    }
    try {
      const token = await getToken();

      await api.post(`/api/meetings/${cleanId}`, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      navigate(`/meeting/${cleanId}`);
    } catch (error) {
      if (error.response?.status === 404) {
        toast.error("Please enter a valid Meeting ID");
      } else {
        toast.error(error.response?.data?.error || error.message);
      }
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
      <section className="animate-fade-up relative isolate overflow-hidden rounded-[32px] bg-[#10172c] px-6 py-10 text-white shadow-2xl shadow-slate-900/10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        <div className="pointer-events-none absolute -right-24 -top-36 -z-10 size-[440px] rounded-full bg-primary/30 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-44 left-[34%] -z-10 size-[360px] rounded-full bg-cyan-400/15 blur-[90px]" />
        <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_.8fr]">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold tracking-wide text-slate-200">
              <span className="size-2 rounded-full bg-emerald-400 animate-soft-pulse" />
              YOUR SPACE TO MEET
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[58px]">
              Good conversations <span className="bg-gradient-to-r from-indigo-300 to-cyan-200 bg-clip-text text-transparent">start here.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Hi {userName.split(" ")[0]}, bring your people together with clear video, easy screen sharing, and chat that keeps everyone in sync.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button onClick={handleCreatingMeeting} disabled={isCreating} className="group inline-flex min-h-13 items-center justify-center gap-2.5 rounded-2xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60">
                <PlusIcon className="size-5 transition-transform group-hover:rotate-90" />
                {isCreating ? "Creating your room…" : "Start an instant meeting"}
              </button>
              <form onSubmit={handleJoinMeeting} className="meeting-code-form flex min-w-0 flex-1 gap-2 rounded-2xl border border-white/15 bg-white/[0.07] p-1.5 transition focus-within:border-white/35 focus-within:bg-white/[0.09] sm:max-w-md">
                <div className="relative min-w-0 flex-1">
                  <KeyboardIcon className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input type="text" placeholder="Enter a meeting code" value={joinId} onChange={(e) => setJoinId(e.target.value.toLowerCase())} className="h-full w-full min-w-0 bg-transparent pl-10 pr-2 text-sm text-white outline-none placeholder:text-slate-400" aria-label="Meeting code" />
                </div>
                <button type="submit" disabled={!joinId.trim()} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40">
                  Join <ArrowRightIcon className="size-4" />
                </button>
              </form>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-300">
              <span className="inline-flex items-center gap-2"><LockKeyholeIcon className="size-4 text-emerald-300" /> Private rooms</span>
              <span className="inline-flex items-center gap-2"><AudioLinesIcon className="size-4 text-indigo-300" /> Live audio & video</span>
              <span className="inline-flex items-center gap-2"><MessageCircleIcon className="size-4 text-cyan-300" /> Built-in chat</span>
            </div>
          </div>

          <aside className="relative mx-auto w-full max-w-md rounded-[28px] border border-white/10 bg-white/[0.07] p-6 shadow-xl backdrop-blur-xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-300">Your workspace</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">Ready when you are</p>
              </div>
              <span className="rounded-xl bg-white/10 p-3 text-indigo-200"><CalendarDaysIcon className="size-5" /></span>
            </div>
            <div className="my-7 rounded-2xl border border-white/10 bg-[#0b1020]/50 p-5">
              <p className="text-xs font-medium uppercase tracking-[.16em] text-slate-400">Today</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}</p>
              <p className="mt-1 text-sm text-slate-400">{currentTime.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
            </div>
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-400/15 text-indigo-200"><UsersIcon className="size-5" /></span>
                <div className="min-w-0"><p className="text-sm font-semibold">Meeting plan</p><p className="truncate text-xs text-slate-400">{userEmail}</p></div>
              </div>
              <span className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-200"><SparklesIcon className="mr-1 inline size-3" />{stats?.plan || "Free"}</span>
            </div>
            {stats && <div className="pt-5">
              <div className="mb-2 flex items-center justify-between text-xs"><span className="text-slate-300">Monthly meetings</span><span className="font-semibold text-white">{stats.monthlyLimit != null ? `${stats.monthlyCount ?? 0} / ${stats.monthlyLimit}` : `${stats.monthlyCount ?? 0} · Unlimited`}</span></div>
              {stats.monthlyLimit != null && <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-300 transition-all" style={{ width: `${Math.min(100, ((stats.monthlyCount ?? 0) / stats.monthlyLimit) * 100)}%` }} /></div>}
            </div>}
            <div className="pointer-events-none absolute -right-3 -top-3 rounded-2xl border border-white/15 bg-[#202a45] p-3 text-indigo-200 shadow-xl"><ShieldCheckIcon className="size-5" /></div>
          </aside>
        </div>
      </section>
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: AudioLinesIcon, title: "Clear conversations", text: "Mic and camera controls stay one tap away." },
          { icon: UsersIcon, title: "Everyone in sync", text: "See who's here, raise a hand, and react." },
          { icon: MessageCircleIcon, title: "Keep context close", text: "Share links and notes in meeting chat." },
        ].map(({ icon: Icon, title, text }, index) => <article key={title} className="animate-fade-up flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/75 p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md" style={{ animationDelay: `${index * 80}ms` }}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
          <div><h2 className="text-sm font-semibold text-slate-900">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{text}</p></div>
        </article>)}
      </section>
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-slate-950">Recent meetings</h2><p className="mt-1 text-sm text-slate-500">Pick up where you left off.</p></div><Link to="/sessions" className="text-sm font-semibold text-primary hover:underline">View all</Link></div>
        {sessionsLoading ? <p className="py-5 text-center text-sm text-slate-500">Loading your meetings…</p> : sessionsError ? <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">Meeting history could not be loaded. Visit Sessions to retry.</p> : recentMeetings.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">No meetings yet. Start one above and it will appear here.</p> : <div className="divide-y divide-slate-100">{recentMeetings.map((meeting) => <div key={meeting.meetingId} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{meeting.title || 'MeetUp room'}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Clock3Icon className="size-3.5"/>{formatDateTime(meeting.createdAt)}</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${meeting.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{meeting.status === 'active' ? 'Live' : 'Ended'}</span>{meeting.status === 'active' && <button onClick={() => navigate(`/meeting/${meeting.meetingId}`)} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-hover">Join</button>}</div></div>)}</div>}
      </section>
    </main>
  );
};

export default Dashboard;
