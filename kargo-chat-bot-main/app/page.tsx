"use client"

import * as React from "react"
import { KargoChat, type Message } from "@/components/kargo-chat"

const initialMessages: Message[] = [
  {
    id: "1",
    role: "assistant",
    content: "Hi there! 👋 Welcome to Kargo Support. How can I assist you today?",
  },
]

export default function KargoSupportDemo() {
  const [messages, setMessages] = React.useState<Message[]>(initialMessages)
  const [isLoading, setIsLoading] = React.useState(false)

  const handleSend = async (content: string) => {
    // 1. Create the user message object
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
    }
    
    // 2. Update local state with the new message
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages)
    setIsLoading(true)

    try {
      // 3. Send to your working API
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // This ensures the Zendesk Log is full
          messages: updatedMessages.map(m => ({ 
            role: m.role, 
            content: m.content 
          })),
          // This handles the immediate processing
          message: { 
            role: "user", 
            parts: [{ type: "text", text: content }] 
          },
        }),
      });

      const data = await res.json();
      
      // Extract the text from the response parts
      const replyText = data?.messages?.[0]?.parts?.[0]?.text ?? "I'm sorry, I couldn't process that.";

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: replyText,
      }
      
      setMessages((prev) => [...prev, assistantMessage])
    } catch (e: any) {
      // Handle connection errors gracefully in the UI
      setMessages((prev) => [...prev, {
        id: Date.now().toString(),
        role: "assistant",
        content: "Sorry, I'm having trouble connecting right now. Please try again later."
      }]);
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="relative">
        {/* Background glow effects */}
        <div className="absolute -top-32 -left-32 size-64 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 size-64 rounded-full bg-emerald-500/5 blur-3xl" />
        
        <KargoChat
          messages={messages}
          onSend={handleSend}
          isLoading={isLoading}
        />
      </div>
    </main>
  )
}
