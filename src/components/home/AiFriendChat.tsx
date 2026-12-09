import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Send, Sparkles, Trash2, MoreVertical } from "lucide-react";
import { TypingIndicator } from "@/components/ui/chat-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  AI_FRIEND_MAX_CHARS,
  AI_FRIEND_MAX_TOKENS,
  DAILY_AI_LIMIT,
  consumeAiQuota,
  getAiQuotaStatus,
} from "@/services/aiQuota";

type Msg = { role: "user" | "assistant"; content: string };

const STORAGE_KEY = "filos:ai-friend:history";
const AI_SUPABASE_URL = import.meta.env.VITE_LOVABLE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
const AI_SUPABASE_KEY = import.meta.env.VITE_LOVABLE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const CHAT_URL = `${AI_SUPABASE_URL}/functions/v1/ai-friend`;

const GREETING: Msg = {
  role: "assistant",
  content:
    "Hey! I'm Aria 💫 your AI bestie inside Filos. Tell me about your day, vent, brainstorm, or just vibe — I'm all ears.",
};

interface AiFriendChatProps {
  onBack: () => void;
}

const AiFriendChat = ({ onBack }: AiFriendChatProps) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    return [GREETING];
  });
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [remainingToday, setRemainingToday] = useState<number>(DAILY_AI_LIMIT);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    getAiQuotaStatus("ai_friend").then((q) => setRemainingToday(q.remaining));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const text = input.trim().slice(0, AI_FRIEND_MAX_CHARS);
    if (!text || isStreaming) return;

    const quota = await consumeAiQuota("ai_friend", DAILY_AI_LIMIT);
    setRemainingToday(quota.remaining);
    if (!quota.allowed) {
      toast({
        title: "Daily limit reached",
        description: `You can send up to ${DAILY_AI_LIMIT} AI Friend messages per day. Come back tomorrow!`,
        variant: "destructive",
      });
      return;
    }

    setInput("");

    const userMsg: Msg = { role: "user", content: text };
    const next = [...messages, userMsg];
    const contextWindow = next.slice(-6).map((m) => ({
      role: m.role,
      content: m.content.slice(0, AI_FRIEND_MAX_CHARS),
    }));
    setMessages(next);
    setIsStreaming(true);
    setIsTyping(true);

    let assistantSoFar = "";
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setIsTyping(false);
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last !== GREETING && prev.length > next.length) {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: assistantSoFar } : m,
          );
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${AI_SUPABASE_KEY}`,
        },
        body: JSON.stringify({ messages: contextWindow, max_tokens: AI_FRIEND_MAX_TOKENS }),
        signal: controller.signal,
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          toast({ title: "Aria is busy", description: "Too many messages — try again soon." });
        } else if (resp.status === 402) {
          toast({ title: "AI credits needed", description: "Top up to keep chatting with Aria." });
        } else {
          toast({ title: "Connection issue", description: "Couldn't reach Aria right now." });
        }
        setIsStreaming(false);
        setIsTyping(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;
      while (!done) {
        const { done: rDone, value } = await reader.read();
        if (rDone) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(json);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) upsert(delta);
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") {
        toast({ title: "Something went wrong", description: "Aria couldn't reply." });
      }
    } finally {
      setIsStreaming(false);
      setIsTyping(false);
      abortRef.current = null;
    }
  };

  const clearChat = () => {
    abortRef.current?.abort();
    setMessages([GREETING]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    toast({ title: "Chat cleared", description: "Fresh start with Aria." });
  };

  return (
    <div className="h-full w-full bg-gradient-to-b from-zinc-900 to-zinc-950 text-white flex flex-col animate-in slide-in-from-right-4 duration-300">
      <div className="px-4 py-3 border-b border-white/10 flex items-center gap-3 bg-zinc-900/90 backdrop-blur-md">
        <Button variant="ghost" size="icon" onClick={onBack} className="text-white/80 hover:text-white hover:bg-white/10">
          <ArrowLeft size={20} />
        </Button>
        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md">
            <Sparkles size={18} />
          </div>
          <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full border-2 border-zinc-900" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight text-white">Aria</p>
          <p className="text-xs text-white/50">
            Your AI Friend · {isTyping ? "typing…" : `${remainingToday}/${DAILY_AI_LIMIT} left today`}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10">
              <MoreVertical size={18} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={clearChat} className="text-destructive focus:text-destructive">
              <Trash2 size={16} className="mr-2" /> Clear chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, i) => {
          const isMe = m.role === "user";
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12, scale: 0.96, x: isMe ? 20 : -20 }}
              animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className={cn("flex w-full", isMe ? "justify-end" : "justify-start")}
            >
              <div className={cn("flex items-end gap-2 max-w-[85%]", isMe && "flex-row-reverse")}>
                {!isMe && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shrink-0">
                    <Sparkles size={14} />
                  </div>
                )}
                <motion.div
                  layout
                  whileHover={{ scale: 1.01, y: -1 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className={cn(
                    "rounded-2xl px-4 py-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed",
                    isMe
                      ? "rounded-tr-md bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_8px_24px_-4px_rgba(99,102,241,0.4)]"
                      : "rounded-tl-md border border-white/10 bg-zinc-800/90 text-zinc-100 backdrop-blur-sm shadow-[0_4px_12px_-2px_rgba(0,0,0,0.3)]",
                  )}
                >
                  {m.content}
                </motion.div>
              </div>
            </motion.div>
          );
        })}
        <AnimatePresence>
          {isTyping && (
            <div className="flex items-end gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shrink-0">
                <Sparkles size={14} />
              </div>
              <TypingIndicator />
            </div>
          )}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      <div className="px-4 py-3 border-t border-white/10 bg-zinc-950/90">
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-800/50 px-3 py-1.5 backdrop-blur-sm focus-within:border-white/20 focus-within:bg-zinc-800/70">
          <input
            type="text"
            value={input}
            maxLength={AI_FRIEND_MAX_CHARS}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={remainingToday > 0 ? "Message Aria…" : "Daily limit reached (5/5)"}
            disabled={isStreaming || remainingToday <= 0}
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35 disabled:cursor-not-allowed py-1.5"
          />
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={send}
            disabled={!input.trim() || isStreaming || remainingToday <= 0}
            aria-label="Send message"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0",
              input.trim() && !isStreaming && remainingToday > 0
                ? "bg-indigo-600 text-white hover:bg-indigo-500"
                : "bg-white/5 text-white/30",
            )}
          >
            <Send size={16} />
          </motion.button>
        </div>
        <p className="text-[10px] text-white/40 mt-2 text-center">
          Aria is an AI companion · {remainingToday}/{DAILY_AI_LIMIT} messages left today (max {AI_FRIEND_MAX_CHARS} chars).
        </p>
      </div>
    </div>
  );
};

export default AiFriendChat;