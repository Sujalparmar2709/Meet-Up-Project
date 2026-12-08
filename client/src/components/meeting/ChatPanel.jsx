import { SendIcon, XIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react'

const ChatPanel = ({isOpen, onClose, messages, onSendMessage, currentUser }) => {
    const [text, setText] = useState("");
    const messageEndRef = useRef(null);

    useEffect(()=>{
        if(isOpen){
            messageEndRef.current?.scrollIntoView({behavior: "smooth"})
        }
    },[messages, isOpen])

    const handleSubmit = (e) =>{
        e.preventDefault();
        if(text.trim()){
            onSendMessage(text);
            setText("")
        }
    }

    if(!isOpen) return null;
  return (
    <aside className='animate-panel-in absolute inset-x-0 bottom-0 top-auto z-30 flex h-[min(72vh,560px)] w-full flex-col rounded-t-3xl border-t border-white/10 bg-[#111a2d]/[.98] text-white shadow-2xl backdrop-blur-xl sm:relative sm:inset-auto sm:h-full sm:w-80 sm:rounded-none sm:border-l sm:border-t-0'>
        <div className='flex items-center justify-between border-b border-white/10 p-4'>
            <div><h3 className='flex items-center gap-2 text-sm font-semibold text-white'>In-meeting chat</h3><p className='mt-1 text-[11px] text-slate-400'>Messages are visible to everyone</p></div>
            <button onClick={onClose}
                aria-label="Close chat"
                className = 'cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white'>
                    <XIcon className="w-5 h-5"/>
            </button>
        </div>

        <div className='flex-1 space-y-4 overflow-y-auto p-4'>
            {messages.length === 0 ? (
                <div className='flex h-full flex-col items-center justify-center text-center text-sm text-slate-400'>
                    <p>No messages yet.</p>
                    <p className='mt-1 text-xs text-slate-400'>Send a message to start chatting with participants.</p>
                </div>
            ):(
                messages.map((msg, index) =>{
                    const isMe = msg.senderId === currentUser?.id;
                    return (
                        <div key={msg.id || index} className={`flex flex-col ${isMe ? " items-end" : "items-start"}`}>
                            <div className='flex items-center gap-2 mb-1'>
                                <span className='text-xs font-semibold text-slate-400'>{isMe ? "You" : msg.senderName}</span>

                                <span className='text-[10px] text-slate-500'>{msg.time}</span>
                            </div>
                            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${isMe ? "rounded-tr-sm bg-primary font-medium text-white" : "rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                            }`}>
                                {msg.text}
                            </div>
                        </div>
                    )
                })
            )}
            <div ref={messageEndRef}/>
        </div>
        <form onSubmit={handleSubmit} className='flex items-center gap-2 border-t border-white/10 bg-[#0c1425] p-3'>
            <input type="text" 
            placeholder='Type a message...'
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Type a chat message"
            className='flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white shadow-xs outline-none transition-all placeholder:text-slate-500 focus:border-primary'/>

            <button
            type='submit'
            disabled={!text.trim()}
            aria-label="Send message"
            className='rounded-xl bg-primary p-2.5 text-white shadow-xs transition-all
            hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40'>
                <SendIcon className='w-4 h-4'/>
            </button>
        </form>
    </aside>
  )
}

export default ChatPanel
