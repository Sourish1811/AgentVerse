import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Send, Loader2, MessageSquare, History, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const agentInfo = {
  travel: { title: 'Travel Planner', icon: '✈️', color: 'sky' },
  career: { title: 'Career Coach', icon: '🎯', color: 'blue' },
  study: { title: 'Study Buddy', icon: '📚', color: 'cyan' },
  task: { title: 'Task Automation Bot', icon: '⚡', color: 'sky' }
};

const AgentChat = ({ user, onLogout }) => {
  const { agentType } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const messagesEndRef = useRef(null);

  const agent = agentInfo[agentType] || agentInfo.task;
  const token = localStorage.getItem('token');

  useEffect(() => {
    loadConversations();
  }, [agentType]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = async () => {
    try {
      const response = await axios.get(`${API}/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const filtered = response.data.filter(c => c.agent_type === agentType);
      setConversations(filtered);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const loadConversation = async (convId) => {
    try {
      const response = await axios.get(`${API}/conversations/${convId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data.messages || []);
      setConversationId(convId);
    } catch (error) {
      toast.error('Failed to load conversation');
    }
  };

  const deleteConversation = async (convId, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/conversations/${convId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Conversation deleted');
      loadConversations();
      if (conversationId === convId) {
        setMessages([]);
        setConversationId(null);
      }
    } catch (error) {
      toast.error('Failed to delete conversation');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input, timestamp: new Date().toISOString() };
    setMessages([...messages, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post(
        `${API}/chat`,
        {
          agent_type: agentType,
          message: input,
          conversation_id: conversationId
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const assistantMessage = {
        role: 'assistant',
        content: response.data.response,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMessage]);
      setConversationId(response.data.conversation_id);
      loadConversations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send message');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const startNewConversation = () => {
    setMessages([]);
    setConversationId(null);
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-50">
      {/* Header */}
      <header className="glass-morphism border-b border-sky-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            onClick={() => navigate('/dashboard')}
            variant="ghost"
            size="icon"
            data-testid="back-to-dashboard-btn"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="text-4xl">{agent.icon}</span>
          <div>
            <h1 className="text-2xl font-bold gradient-text">{agent.title}</h1>
            <p className="text-sm text-sky-600">AI-powered assistance</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="conversation-history-btn">
                <History className="w-4 h-4 mr-2" />
                History ({conversations.length})
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-80 max-h-96 overflow-y-auto">
              {conversations.length === 0 ? (
                <div className="p-4 text-center text-sky-600">No conversations yet</div>
              ) : (
                conversations.map(conv => (
                  <DropdownMenuItem
                    key={conv.id}
                    className="flex items-center justify-between cursor-pointer p-3"
                    onClick={() => loadConversation(conv.id)}
                  >
                    <div className="flex-1 truncate">
                      <p className="font-medium truncate">{conv.title}</p>
                      <p className="text-xs text-sky-600">
                        {new Date(conv.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => deleteConversation(conv.id, e)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={startNewConversation} data-testid="new-conversation-btn">
            <MessageSquare className="w-4 h-4 mr-2" />
            New Chat
          </Button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 container mx-auto px-6 py-8 flex flex-col">
        <ScrollArea className="flex-1 pr-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center fade-in">
              <span className="text-8xl mb-6">{agent.icon}</span>
              <h2 className="text-3xl font-bold gradient-text mb-4">Start a conversation</h2>
              <p className="text-sky-600 text-lg max-w-md">
                Ask me anything! I'm here to help you with intelligent, personalized assistance.
              </p>
            </div>
          ) : (
            <div className="space-y-4 pb-4" data-testid="messages-container">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} fade-in`}
                >
                  <div
                    className={`message-bubble ${
                      msg.role === 'user' ? 'message-user' : 'message-assistant'
                    }`}
                    data-testid={`message-${msg.role}-${index}`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start fade-in">
                  <div className="message-bubble message-assistant flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <form onSubmit={sendMessage} className="mt-6">
          <div className="glass-morphism rounded-2xl p-4 flex gap-3">
            <Input
              type="text"
              placeholder={`Ask ${agent.title}...`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className="flex-1 input-field"
              data-testid="message-input"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary px-6"
              data-testid="send-message-btn"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AgentChat;
