import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AuthPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e, type) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = type === 'login' ? '/auth/login' : '/auth/register';
      const payload = type === 'login' 
        ? { email: formData.email, password: formData.password }
        : formData;

      const response = await axios.post(`${API}${endpoint}`, payload);
      const { access_token, user } = response.data;

      toast.success(type === 'login' ? 'Welcome back!' : 'Account created successfully!');
      onLogin(user, access_token);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-50">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-sky-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-72 h-72 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left side - Hero */}
        <div className="hidden md:block space-y-8 fade-in">
          <div>
            <h1 className="text-6xl font-bold gradient-text mb-4">Agentverse</h1>
            <p className="text-2xl text-sky-700 font-medium">The Era of Autonomous AI</p>
          </div>
          
          <div className="space-y-6">
            <p className="text-lg text-sky-600">Experience intelligent AI agents that:</p>
            <div className="space-y-4">
              {[
                { icon: '✈️', text: 'Plan your perfect journey' },
                { icon: '🎯', text: 'Guide your career path' },
                { icon: '📚', text: 'Enhance your learning' },
                { icon: '⚡', text: 'Automate your tasks' }
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4 p-4 glass-morphism rounded-xl fade-in" style={{animationDelay: `${i * 0.1}s`}}>
                  <span className="text-3xl">{item.icon}</span>
                  <span className="text-sky-700 font-medium">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-2xl">
            <img 
              src="https://images.unsplash.com/photo-1655393001768-d946c97d6fd1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxBSSUyMGFnZW50fGVufDB8fHxibHVlfDE3NjI2MTIxMjl8MA&ixlib=rb-4.1.0&q=85"
              alt="AI Agent Interface"
              className="w-full h-64 object-cover"
            />
          </div>
        </div>

        {/* Right side - Auth Form */}
        <div className="glass-morphism rounded-3xl p-8 shadow-2xl fade-in" style={{animationDelay: '0.2s'}}>
          <div className="md:hidden mb-6">
            <h1 className="text-4xl font-bold gradient-text mb-2">Agentverse</h1>
            <p className="text-sky-600">The Era of Autonomous AI</p>
          </div>

          <Tabs defaultValue="login" className="w-full" onValueChange={(v) => setIsLogin(v === 'login')}>
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login" data-testid="login-tab">Login</TabsTrigger>
              <TabsTrigger value="register" data-testid="register-tab">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={(e) => handleSubmit(e, 'login')} className="space-y-6" data-testid="login-form">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                    data-testid="login-email-input"
                    className="input-field"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required
                    data-testid="login-password-input"
                    className="input-field"
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full btn-primary h-12 text-lg"
                  disabled={loading}
                  data-testid="login-submit-btn"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={(e) => handleSubmit(e, 'register')} className="space-y-6" data-testid="register-form">
                <div className="space-y-2">
                  <Label htmlFor="register-name">Name</Label>
                  <Input
                    id="register-name"
                    type="text"
                    placeholder="Your name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                    data-testid="register-name-input"
                    className="input-field"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-email">Email</Label>
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                    data-testid="register-email-input"
                    className="input-field"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">Password</Label>
                  <Input
                    id="register-password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required
                    data-testid="register-password-input"
                    className="input-field"
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full btn-primary h-12 text-lg"
                  disabled={loading}
                  data-testid="register-submit-btn"
                >
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
