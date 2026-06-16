import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { aiAPI, taskAPI } from '../services/api';
import { Sparkles, Send, Trash2, Plus, Lightbulb, Bot, User, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const QUICK_PROMPTS = [
  'What should I focus on today?',
  'Summarize my overdue tasks',
  'Suggest 3 tasks to help my goals',
  'How are my habit streaks?',
  'Give me a productivity tip',
  'What goals need attention?',
];

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} animate-fade-in`}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{ background: isUser ? 'var(--aura)' : 'var(--bg-hover)', border: '1px solid var(--border)' }}>
        {isUser ? <User size={14} className="text-white" /> : <Bot size={14} style={{ color: 'var(--aura)' }} />}
      </div>
      <div className={isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}>
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
        {msg.timestamp && (
          <p className="text-xs mt-1.5 opacity-50">
            {format(new Date(msg.timestamp), 'HH:mm')}
          </p>
        )}
      </div>
    </div>
  );
}

export default function AIChatPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm Aura AI, your personal productivity co-pilot 🚀\n\nI have full context of your tasks, habits, and goals. Ask me anything — what to prioritize, how your streaks are going, or what you should work on next.",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const qc = useQueryClient();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const chatMutation = useMutation({
    mutationFn: (message) => aiAPI.chat(message),
    onMutate: (message) => {
      setMessages(prev => [...prev, { role: 'user', content: message, timestamp: new Date() }]);
      setIsTyping(true);
    },
    onSuccess: ({ data }) => {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date(data.timestamp),
      }]);
    },
    onError: (err) => {
      setIsTyping(false);
      const errMsg = err.response?.data?.error || 'AI is unavailable right now';
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Sorry, I ran into an issue: ${errMsg}. Please try again.`,
        timestamp: new Date(),
      }]);
    },
  });

  const { data: suggestionsData, isLoading: suggestLoading, refetch: refetchSuggestions } = useQuery({
    queryKey: ['ai-suggestions'],
    queryFn: () => aiAPI.suggestTasks().then(r => r.data),
    enabled: false,
  });

  const addSuggestedTask = useMutation({
    mutationFn: (task) => taskAPI.create({ title: task.title, priority: task.priority, aiSuggested: true, aiReason: task.reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task added!'); },
  });

  const clearMemory = useMutation({
    mutationFn: aiAPI.clearMemory,
    onSuccess: () => {
      setMessages([{
        role: 'assistant',
        content: "Memory cleared! Starting fresh. How can I help you?",
        timestamp: new Date(),
      }]);
      toast.success('AI memory cleared');
    },
  });

  const sendMessage = () => {
    const msg = input.trim();
    if (!msg || chatMutation.isPending) return;
    setInput('');
    chatMutation.mutate(msg);
    inputRef.current?.focus();
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(127,119,221,0.2)' }}>
            <Sparkles size={16} style={{ color: 'var(--aura)' }} />
          </div>
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Aura AI</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Context-aware co-pilot</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-ghost flex items-center gap-1.5 text-xs"
            onClick={() => { refetchSuggestions(); }}
            disabled={suggestLoading}
          >
            <Lightbulb size={14} />
            {suggestLoading ? 'Thinking...' : 'Suggest tasks'}
          </button>
          <button
            className="btn-ghost flex items-center gap-1.5 text-xs"
            onClick={() => { if (confirm('Clear AI memory?')) clearMemory.mutate(); }}
          >
            <Trash2 size={14} />
            Clear memory
          </button>
        </div>
      </div>

      {/* AI Task Suggestions */}
      {suggestionsData?.suggestions?.length > 0 && (
        <div className="card p-4 mb-4" style={{ borderColor: 'rgba(127,119,221,0.3)' }}>
          <p className="text-xs font-medium mb-3" style={{ color: 'var(--aura)' }}>
            ✨ AI-suggested tasks based on your goals
          </p>
          <div className="space-y-2">
            {suggestionsData.suggestions.map((s, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                <div className="flex-1">
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{s.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.reason}</p>
                </div>
                <button
                  className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg flex-shrink-0"
                  style={{ background: 'rgba(127,119,221,0.15)', color: 'var(--aura)' }}
                  onClick={() => addSuggestedTask.mutate(s)}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4 pr-1">
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex gap-3 animate-fade-in">
            <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)' }}>
              <Bot size={14} style={{ color: 'var(--aura)' }} />
            </div>
            <div className="chat-bubble-ai flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" style={{ color: 'var(--aura)' }} />
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {QUICK_PROMPTS.map(p => (
            <button
              key={p}
              className="text-xs px-3 py-1.5 rounded-lg transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              onClick={() => { setInput(p); inputRef.current?.focus(); }}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-3 items-end">
        <div className="flex-1 relative">
          <textarea
            ref={inputRef}
            className="input-base resize-none pr-12"
            placeholder="Ask Aura anything about your tasks, habits, or goals..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            style={{ minHeight: '46px', maxHeight: '120px' }}
          />
        </div>
        <button
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
          style={{
            background: input.trim() && !chatMutation.isPending ? 'var(--aura)' : 'var(--bg-card)',
            border: '1px solid var(--border)',
          }}
          onClick={sendMessage}
          disabled={!input.trim() || chatMutation.isPending}
        >
          <Send size={16} style={{ color: input.trim() ? '#fff' : 'var(--text-muted)' }} />
        </button>
      </div>
    </div>
  );
}
