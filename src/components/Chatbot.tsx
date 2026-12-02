import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, X, Bot, RefreshCw, Trash2 } from "lucide-react";
import { parseJsonResponse } from "../utils/safety";

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: "user" | "bot"; text: string }>>([
    {
      sender: "bot",
      text: "سلام! من دستیار آموزشی دنتالفای هستم. چطور می‌توانم در مرور مباحث دندانپزشکی یا پیدا کردن مقالات مرتبط به شما کمک کنم؟"
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleClearChat = () => {
    setMessages([
      {
        sender: "bot",
        text: "سلام! من دستیار آموزشی دنتالفای هستم. چطور می‌توانم در مرور مباحث دندانپزشکی یا پیدا کردن مقالات مرتبط به شما کمک کنم؟"
      }
    ]);
    setShowClearConfirm(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg })
      });
      const data = await parseJsonResponse<{ reply?: string; error?: string }>(response);
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: data?.reply || data?.error || "پاسخی از سرور دریافت نشد." }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "متأسفانه خطایی در برقراری ارتباط با دستیار آموزشی رخ داد." }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-50 font-sans" dir="rtl">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="باز کردن دستیار آموزشی دنتالفای"
        className="w-12 h-12 bg-teal-600 hover:bg-teal-700 text-white rounded-full flex items-center justify-center border border-teal-500 shadow-lg transition-colors cursor-pointer"
        id="chatbot-trigger"
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>

      {isOpen && (
        <div className="absolute bottom-14 left-0 w-80 sm:w-96 h-[460px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col overflow-hidden">
          <div className="bg-teal-700 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-black text-xs sm:text-sm">دستیار آموزشی دنتالفای</h4>
                <p className="text-[11px] text-teal-100">پشتیبانی مباحث و راهنمای علمی</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {showClearConfirm ? (
                <div className="flex items-center gap-1 bg-teal-800 rounded-lg p-1 text-[10px] font-bold">
                  <span className="px-1 text-teal-100">حذف؟</span>
                  <button
                    type="button"
                    onClick={handleClearChat}
                    className="px-1.5 py-0.5 bg-rose-600 text-white rounded hover:bg-rose-700 transition-colors cursor-pointer"
                  >
                    بله
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(false)}
                    className="px-1.5 py-0.5 bg-teal-900 text-white rounded hover:bg-slate-900 transition-colors cursor-pointer"
                  >
                    خیر
                  </button>
                </div>
              ) : (
                messages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    className="p-1.5 hover:bg-teal-600 rounded-lg transition-colors cursor-pointer text-teal-100 hover:text-white"
                    title="پاک کردن گفتگو"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-teal-600 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50 dark:bg-slate-950/60">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                    msg.sender === "user"
                      ? "bg-teal-600 text-white rounded-br-none"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-bl-none border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl rounded-bl-none p-3 flex items-center gap-2 text-slate-500 text-xs">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" />
                  در حال آماده‌سازی پاسخ...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="سوال علمی یا بالینی خود را بنویسید..."
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-teal-500 text-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
