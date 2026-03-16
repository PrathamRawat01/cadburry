"use client";

import { useState } from "react";
import { MessageSquare, X, Send, Bot, Sparkles } from "lucide-react";

export default function ChatBox() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: "agent", content: "Hi there! I am your Studio Admin Agent. I can help you record new bookings, update client statuses, or remove old records from your Google Sheet. What do you need?" }
    ]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg = input.trim();
        setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
        setInput("");
        setIsLoading(true);

        try {
            const res = await fetch("/api/agent", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: userMsg }),
            });
            const data = await res.json();

            setMessages((prev) => [
                ...prev,
                { role: "agent", content: data.reply || "Done!" }
            ]);
        } catch (error) {
            setMessages((prev) => [
                ...prev,
                { role: "agent", content: "Oops, an error occurred while connecting to my brain." }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {/* Floating Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 p-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-full shadow-[0_8px_30px_rgb(99,102,241,0.4)] transition-all transform hover:scale-105 hover:-translate-y-1 z-50 flex items-center justify-center group"
                >
                    <MessageSquare size={24} className="group-hover:animate-pulse" />
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-6 right-6 w-96 h-[550px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
                    {/* Header */}
                    <div className="p-4 bg-gradient-to-r from-violet-600 to-indigo-600 flex justify-between items-center text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
                        <div className="flex items-center gap-3 relative z-10">
                            <div className="p-1.5 bg-white/20 rounded-xl backdrop-blur-sm shadow-sm border border-white/20">
                                <Sparkles size={18} className="text-white" />
                            </div>
                            <div>
                                <span className="font-bold text-md block leading-none">Studio Assistant</span>
                                <span className="text-xs text-indigo-200 mt-1 block">AI Powered Sheet Manager</span>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1.5 rounded-full transition-colors relative z-10">
                            <X size={18} />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-5 bg-zinc-50/50 dark:bg-zinc-900/50 scroll-smooth">
                        {messages.map((msg, i) => (
                            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} items-end gap-2 group`}>
                                {msg.role === "agent" && (
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-900/50 dark:to-indigo-900/50 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm shrink-0">
                                        <Sparkles size={14} />
                                    </div>
                                )}
                                <div
                                    className={`max-w-[85%] p-3.5 rounded-2xl text-[14px] leading-relaxed relative ${msg.role === "user"
                                        ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-br-sm shadow-md"
                                        : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200/60 dark:border-zinc-700/60 rounded-bl-sm shadow-sm"
                                        }`}
                                >
                                    {msg.content}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start items-end gap-2 animate-in fade-in zoom-in duration-300">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-900/50 dark:to-indigo-900/50 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm shrink-0">
                                    <Sparkles size={14} />
                                </div>
                                <div className="bg-white dark:bg-zinc-800 p-4 rounded-2xl rounded-bl-sm shadow-sm border border-zinc-200/60 dark:border-zinc-700/60 flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.15s]"></span>
                                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.3s]"></span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 absolute bottom-0 w-full">
                        <div className="flex items-center gap-2 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 p-1 pl-4 rounded-full focus-within:ring-2 focus-within:ring-violet-500/30 focus-within:border-violet-500 transition-all shadow-inner">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                                placeholder="E.g. Add Pratham for 6 shots..."
                                className="flex-1 bg-transparent border-none outline-none text-[14px] text-zinc-800 dark:text-zinc-200 placeholder-zinc-400/80"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isLoading}
                                className="p-2.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors shadow-sm"
                            >
                                <Send size={16} className={isLoading ? "animate-pulse" : ""} />
                            </button>
                        </div>
                        <div className="text-center mt-3 mb-1">
                            <span className="text-[10px] text-zinc-400 flex items-center justify-center gap-1 font-medium tracking-wide">
                                <Bot size={10} className="text-indigo-400" /> POWERED BY GEMINI AI
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
