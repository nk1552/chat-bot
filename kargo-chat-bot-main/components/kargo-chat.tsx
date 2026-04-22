"use client"

import * as React from "react"
import { Send, User, Bot } from "lucide-react"

// Simple utility to replace the missing 'cn'
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp?: Date
}

interface KargoChatProps {
  messages: Message[]
  onSend: (message: string) => void
  isLoading?: boolean
  className?: string
}

function formatMarkdownLinks(text: string): React.ReactNode {
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
  const parts: React.ReactNode[] = []
  let lastIndex = 0
  let match

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    parts.push(
      <a
        key={match.index}
        href={match[2]}
        target="_blank"
        rel="noopener noreferrer"
        className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300 transition-colors"
      >
        {match[1]}
      </a>
    )
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? parts : text
}

export function KargoChat({ messages, onSend, isLoading = false, className }: KargoChatProps) {
  const [input, setInput] = React.useState("")
  const scrollRef = React.useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom whenever messages change
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !isLoading) {
      onSend(input.trim())
      setInput("")
    }
  }

  return (
    <div className={cn(
      "flex flex-col h-[600px] w-full max-w-lg rounded-2xl overflow-hidden bg-[#111111]/80 backdrop-blur-xl border border-zinc-800/50 shadow-2xl", 
      className
    )}>
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/50">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-xl bg-zinc-800 border border-zinc-700">
            <Bot className="size-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="font-semibold text-white tracking-tight">Kargo Support</h1>
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs text-zinc-400">Online</span>
            </div>
          </div>
        </div>
      </header>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4" ref={scrollRef}>
        {messages.map((m) => (
          <div key={m.id} className={cn("flex gap-3", m.role === "user" ? "flex-row-reverse" : "flex-row")}>
            {/* Avatar */}
            <div className={cn(
              "size-8 rounded-full flex items-center justify-center shrink-0 border", 
              m.role === "user" ? "bg-zinc-700 border-zinc-600" : "bg-zinc-800 border-zinc-700"
            )}>
              {m.role === "user" ? <User className="size-4 text-white" /> : <Bot className="size-4 text-emerald-400" />}
            </div>

            {/* Content Bubble */}
            <div className={cn(
              "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line", // Pre-line preserves AI's spacing
              m.role === "user" 
                ? "bg-zinc-700 text-white" 
                : "bg-transparent border-l-2 border-emerald-400 pl-4 text-zinc-200"
            )}>
              {formatMarkdownLinks(m.content)}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 px-10 text-emerald-400 text-xs animate-pulse font-medium">
            Assistant is thinking...
          </div>
        )}
      </div>

      {/* Input Field */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-zinc-800/50">
        <div className="relative flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) handleSubmit(e); }}
            placeholder="Type your message..."
            className="w-full h-12 pl-4 pr-12 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-emerald-500 transition-colors"
          />
          <button 
            type="submit" 
            disabled={!input.trim() || isLoading} 
            className="absolute right-2 size-8 flex items-center justify-center bg-emerald-500 rounded-lg text-black hover:bg-emerald-400 transition-all active:scale-95 disabled:opacity-50"
          >
            <Send className="size-4" />
          </button>
        </div>
      </form>
    </div>
  )
}
