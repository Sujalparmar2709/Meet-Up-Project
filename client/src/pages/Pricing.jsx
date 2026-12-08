import React from 'react'
import { CheckIcon, HelpCircleIcon } from 'lucide-react'

const plans = [
  { name: 'Free', price: '$0', description: 'For everyday catch-ups and small teams.', features: ['Up to 30 meetings each month', 'Up to 6 people in a room', 'Video, audio, screen sharing and chat'], action: 'Current plan', featured: false },
  { name: 'Premium', price: 'Coming soon', description: 'For teams that meet often and need fewer limits.', features: ['Unlimited meetings each month', 'Up to 6 people in a room', 'Video, audio, screen sharing and chat'], action: 'Coming soon', featured: true },
]

const Pricing = () => (
  <main className='mx-auto w-full max-w-[1100px] flex-1 px-4 py-12 sm:px-6 lg:px-10'>
    <header className='mb-10 animate-fade-up text-center'>
      <span className='mb-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[.14em] text-primary'>MeetUp plans</span>
      <h1 className='text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl'>Simple plans for better meetings.</h1>
      <p className='mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500'>Compare what is available today. Premium billing is not enabled yet, and every peer-to-peer room supports up to six participants.</p>
    </header>
    <section className='grid gap-5 md:grid-cols-2' aria-label='Available plans'>
      {plans.map((plan) => <article key={plan.name} className={`animate-fade-up rounded-2xl border bg-white p-6 shadow-sm sm:p-8 ${plan.featured ? 'border-primary/40 ring-1 ring-primary/10' : 'border-slate-200'}`}>
        <div className='flex items-start justify-between gap-4'><div><h2 className='text-lg font-semibold text-slate-950'>{plan.name}</h2><p className='mt-1 text-sm text-slate-500'>{plan.description}</p></div>{plan.featured && <span className='rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary'>Planned</span>}</div>
        <p className='mt-7 text-3xl font-bold tracking-tight text-slate-950'>{plan.price}</p>
        <ul className='mt-6 space-y-3'>{plan.features.map((feature) => <li key={feature} className='flex items-start gap-2.5 text-sm text-slate-600'><CheckIcon className='mt-0.5 size-4 shrink-0 text-primary'/>{feature}</li>)}</ul>
        <button type='button' disabled className={`mt-8 min-h-11 w-full cursor-default rounded-xl px-4 py-2.5 text-sm font-semibold ${plan.featured ? 'bg-primary text-white' : 'border border-slate-200 bg-slate-50 text-slate-700'}`}>{plan.action}</button>
      </article>)}
    </section>
    <section className='mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8'>
      <h2 className='flex items-center gap-2 text-lg font-semibold text-slate-950'><HelpCircleIcon className='size-5 text-primary'/>Frequently asked questions</h2>
      <div className='mt-5 divide-y divide-slate-100'>{[
        ['Can I pay for Premium now?', 'Not yet. Premium is shown as a planned option; checkout and billing are not enabled.'],
        ['How many people can join a meeting?', 'Rooms currently support up to six participants total on every plan.'],
        ['What happens when I reach the Free meeting limit?', 'You will need to wait until your monthly usage resets or use Premium once it becomes available.'],
      ].map(([question, answer]) => <details key={question} className='group py-4 first:pt-0 last:pb-0'><summary className='cursor-pointer list-none font-semibold text-slate-800 marker:hidden'>{question}<span className='float-right text-primary transition group-open:rotate-45'>+</span></summary><p className='mt-2 max-w-3xl text-sm leading-6 text-slate-500'>{answer}</p></details>)}</div>
    </section>
  </main>
)

export default Pricing
