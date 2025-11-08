import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LogOut, Sparkles } from 'lucide-react';

const agents = [
  {
    type: 'travel',
    title: 'Travel Planner',
    icon: '✈️',
    description: 'Plan your perfect journey with AI-powered itineraries, budget optimization, and local insights.',
    gradient: 'from-sky-400 to-cyan-400',
    image: 'https://images.unsplash.com/photo-1655393001768-d946c97d6fd1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxBSSUyMGFnZW50fGVufDB8fHxibHVlfDE3NjI2MTIxMjl8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    type: 'career',
    title: 'Career Coach',
    icon: '🎯',
    description: 'Get personalized career guidance, skill assessments, and job market insights from your AI mentor.',
    gradient: 'from-blue-400 to-indigo-400',
    image: 'https://images.pexels.com/photos/16053029/pexels-photo-16053029.jpeg'
  },
  {
    type: 'study',
    title: 'Study Buddy',
    icon: '📚',
    description: 'Learn smarter with explanations, quizzes, and personalized study schedules powered by AI.',
    gradient: 'from-cyan-400 to-teal-400',
    image: 'https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwzfHxhcnRpZmljaWFsJTIwaW50ZWxsaWdlbmNlfGVufDB8fHxibHVlfDE3NjI2MTIxMzN8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    type: 'task',
    title: 'Task Automation Bot',
    icon: '⚡',
    description: 'Organize, automate, and optimize your tasks with intelligent scheduling and productivity insights.',
    gradient: 'from-sky-500 to-blue-500',
    image: 'https://images.unsplash.com/photo-1617791160536-598cf32026fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHw0fHxhcnRpZmljaWFsJTIwaW50ZWxsaWdlbmNlfGVufDB8fHxibHVlfDE3NjI2MTIxMzN8MA&ixlib=rb-4.1.0&q=85'
  }
];

const Dashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const handleAgentClick = (agentType) => {
    navigate(`/agent/${agentType}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-50">
      {/* Header */}
      <header className="glass-morphism border-b border-sky-100">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-sky-500" />
            <h1 className="text-3xl font-bold gradient-text">Agentverse</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sky-700 font-medium" data-testid="user-name">Welcome, {user.name}</span>
            <Button 
              onClick={onLogout} 
              variant="outline" 
              className="flex items-center gap-2"
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-16">
        <div className="text-center max-w-4xl mx-auto mb-16 fade-in">
          <h2 className="text-5xl md:text-6xl font-bold text-sky-900 mb-6">
            Choose Your AI Agent
          </h2>
          <p className="text-xl text-sky-600">
            Autonomous AI agents that think, plan, and execute tasks with intelligence and creativity
          </p>
        </div>

        {/* Agent Cards Grid */}
        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {agents.map((agent, index) => (
            <Card
              key={agent.type}
              className="agent-card overflow-hidden fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
              onClick={() => handleAgentClick(agent.type)}
              data-testid={`agent-card-${agent.type}`}
            >
              {/* Agent Image */}
              <div className="relative h-48 mb-6 -mx-8 -mt-8 overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${agent.gradient} opacity-60`}></div>
                <img 
                  src={agent.image} 
                  alt={agent.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-7xl drop-shadow-lg">{agent.icon}</span>
                </div>
              </div>

              {/* Agent Info */}
              <div>
                <h3 className="text-2xl font-bold text-sky-900 mb-3">{agent.title}</h3>
                <p className="text-sky-600 mb-6 leading-relaxed">{agent.description}</p>
                <Button 
                  className="w-full btn-primary"
                  data-testid={`start-${agent.type}-btn`}
                >
                  Start Conversation
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-8 mt-16 text-center text-sky-600">
        <p>Powered by OpenAI GPT-5 • Built with Agentverse</p>
      </footer>
    </div>
  );
};

export default Dashboard;
