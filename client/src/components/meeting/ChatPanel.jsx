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
    <aside className='absolute inset-y-0 right-0 z-30 flex h-full w-full flex-col border border-slate-200 bg-white/95 shadow-2xl backdrop-blur sm:relative sm:inset-auto sm:w-80 animate-in slide-in-from-right duration-200'>
        <div className='flex items-center justify-between border-b border-slate-200 p-4'>
            <h3 className='flex items-center gap-2 text-base font-semibold text-slate-900'>In-Meeting Chat</h3>
            <button onClick={onClose}
                aria-label="Close chat"
                className = 'cursor-pointer rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900'>
                    <XIcon className="w-5 h-5"/>
            </button>
        </div>

        <div className='flex-1 space-y-4 overflow-y-auto p-4'>
            {messages.length === 0 ? (
                <div className='h-full flex flex-col items-center justify-center text-center text-slate-400 text-sm'>
                    <p>No messages yet.</p>
                    <p className='mt-1 text-xs text-slate-400'>Send a message to start chatting with participants.</p>
                </div>
            ):(
                messages.map((msg, index) =>{
                    const isMe = msg.senderId === currentUser?.id;
                    return (
                        <div key={msg.id || index} className={`flex flex-col ${isMe ? " items-end" : "items-start"}`}>
                            <div className='flex items-center gap-2 mb-1'>
                                <span className='text-xs font-semibold text-slate-500'>{isMe ? "You" : msg.senderName}</span>

                                <span className='text-[10px] text-slate-400'>{msg.time}</span>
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
        <form onSubmit={handleSubmit} className='flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-3'>
            <input type="text" 
            placeholder='Type a message...'
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Type a chat message"
            className='flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none transition-all placeholder:text-slate-400 focus:border-primary'/>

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