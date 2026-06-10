import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Upload, FileText, Home, LogOut, Send, Trash2, BookOpen, Award, Clock, TrendingUp } from 'lucide-react';
import './App.css';
import { authAPI, chatAPI, documentAPI, quizAPI } from './services/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [userId, setUserId] = useState(null); // ✅ Moved here at the top
  
  // Chat state
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  
  // Documents state
  const [documents, setDocuments] = useState([
    { id: 1, name: 'Database Normalization.pdf', size: '2.3 MB', uploadDate: '2024-12-15' },
    { id: 2, name: 'Networking Basics.pdf', size: '1.8 MB', uploadDate: '2024-12-14' },
  ]);
  
  // Quiz state
  const [quizzes, setQuizzes] = useState([]);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  
  // Dashboard stats
  const [stats, setStats] = useState({
    documentsUploaded: 2,
    questionsAsked: 45,
    quizzesCompleted: 8,
    averageScore: 85,
    studyStreak: 5,
    hoursStudied: 12
  });

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ✅ FIXED: Handle login with API
  const handleLogin = async (e) => {
    e.preventDefault();
    
    const usernameInput = e.target.username.value;
    const password = e.target.password.value;
    
    try {
      const response = await authAPI.login({ username: usernameInput, password });
      
      // Success!
      setIsLoggedIn(true);
      setUsername(response.data.username);
      setUserId(response.data.userId);
      
      // Load user stats
      loadUserStats(response.data.userId);
      
      alert('Login successful!');
    } catch (error) {
      alert('Login failed: ' + (error.response?.data?.message || 'Invalid credentials'));
    }
  };

  // Register Function
  const handleRegister = async (username, email, password) => {
    try {
      const response = await authAPI.register({ username, email, password });
      alert('Registration successful! Please login.');
    } catch (error) {
      alert('Registration failed: ' + (error.response?.data?.message || 'Username or email already exists'));
    }
  };

  // Handle logout
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setUserId(null);
    setActiveTab('dashboard');
  };

  // ✅ FIXED: Send message to chatbot
  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: messages.length + 1,
      role: 'user',
      content: inputMessage,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages([...messages, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      // Call backend API
      const response = await chatAPI.sendMessage({
        question: inputMessage,
        userId: userId
      });
      
      const aiMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: response.data.answer,
        timestamp: new Date(response.data.timestamp).toLocaleTimeString()
      };
      
      setMessages(prev => [...prev, aiMessage]);
      setStats(prev => ({ ...prev, questionsAsked: prev.questionsAsked + 1 }));
    } catch (error) {
      console.error('Error:', error);
      
      // Fallback to mock response if backend is not running
      const aiMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: getMockResponse(inputMessage),
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages(prev => [...prev, aiMessage]);
      setStats(prev => ({ ...prev, questionsAsked: prev.questionsAsked + 1 }));
    } finally {
      setIsTyping(false);
    }
  };

  // Mock AI responses (fallback)
  const getMockResponse = (question) => {
    const responses = {
      'database': 'Database normalization is the process of organizing data to reduce redundancy. The main normal forms are 1NF, 2NF, 3NF, and BCNF. Would you like me to explain each one?',
      'networking': 'Networking involves connecting computers to share resources. Key concepts include IP addresses, TCP/IP protocol, routers, and switches. What specific aspect would you like to learn about?',
      'default': 'That\'s a great question! Based on your uploaded documents, here\'s what I can explain: This concept involves understanding the fundamental principles. Would you like more detailed information or some practice questions?'
    };

    for (let key in responses) {
      if (question.toLowerCase().includes(key)) {
        return responses[key];
      }
    }
    return responses.default;
  };

  // ✅ FIXED: Handle document upload
  const handleDocumentUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);
    formData.append('topic', 'General');

    try {
      const response = await documentAPI.upload(formData);
      alert('Document uploaded successfully!');
      loadDocuments();
    } catch (error) {
      console.error('Error:', error);
      alert('Upload failed: ' + (error.response?.data?.message || 'Please try again'));
    }
  };

  // Load documents
  const loadDocuments = async () => {
    try {
      const response = await documentAPI.getAll(userId);
      setDocuments(response.data);
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  // Delete document
  const deleteDocument = (id) => {
    setDocuments(documents.filter(doc => doc.id !== id));
    setStats(prev => ({ ...prev, documentsUploaded: prev.documentsUploaded - 1 }));
  };

  // ✅ FIXED: Generate quiz
  const generateQuiz = async () => {
    if (documents.length === 0) {
      alert('Please upload a document first!');
      return;
    }

    try {
      const response = await quizAPI.generate({
        userId: userId,
        documentId: documents[0].id,
        numberOfQuestions: 5,
        topic: 'IT Concepts'
      });
      
      setCurrentQuiz(response.data);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to generate quiz. Make sure backend is running!');
    }
  };

  // ✅ FIXED: Submit quiz
  const submitQuiz = async () => {
    try {
      const response = await quizAPI.submit({
        quizId: currentQuiz.id,
        userId: userId,
        answers: quizAnswers
      });
      
      const result = response.data;
      
      alert(`Quiz completed!\nScore: ${result.score}%\nCorrect: ${result.correctAnswers}/${result.totalQuestions}\n${result.message}`);
      
      setCurrentQuiz(null);
      setQuizAnswers({});
      
      loadUserStats(userId);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to submit quiz');
    }
  };

  // Load user stats
  const loadUserStats = async (userId) => {
    try {
      const response = await authAPI.getStats(userId);
      setStats({
        documentsUploaded: response.data.documentsUploaded,
        questionsAsked: response.data.questionsAsked,
        quizzesCompleted: response.data.quizzesCompleted,
        averageScore: response.data.averageScore,
        studyStreak: 5,
        hoursStudied: response.data.totalStudyHours || 0
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  // Login Screen
  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h1>IT Study Companion</h1>
          <p>Your AI-Powered Learning Assistant</p>
          <form onSubmit={handleLogin}>
            <input type="text" name="username" placeholder="Username" required />
            <input type="password" name="password" placeholder="Password" required />
            <button type="submit">Login</button>
          </form>
          <p className="signup-link">Don't have an account? <a href="#signup">Sign up</a></p>
        </div>
      </div>
    );
  }

  // Main App
  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>IT Study Companion</h2>
          <p className="user-info">Welcome, {username}!</p>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={activeTab === 'dashboard' ? 'active' : ''} 
            onClick={() => setActiveTab('dashboard')}
          >
            <Home size={20} /> Dashboard
          </button>
          <button 
            className={activeTab === 'chat' ? 'active' : ''} 
            onClick={() => setActiveTab('chat')}
          >
            <MessageCircle size={20} /> Chat Assistant
          </button>
          <button 
            className={activeTab === 'documents' ? 'active' : ''} 
            onClick={() => setActiveTab('documents')}
          >
            <FileText size={20} /> My Documents
          </button>
          <button 
            className={activeTab === 'quiz' ? 'active' : ''} 
            onClick={() => setActiveTab('quiz')}
          >
            <BookOpen size={20} /> Generate Quiz
          </button>
        </nav>
        
        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={20} /> Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Dashboard */}
        {activeTab === 'dashboard' && (
          <div className="dashboard">
            <h1>Dashboard</h1>
            <p className="subtitle">Track your learning progress</p>
            
            <div className="stats-grid">
              <div className="stat-card">
                <FileText className="stat-icon" />
                <div>
                  <h3>{stats.documentsUploaded}</h3>
                  <p>Documents Uploaded</p>
                </div>
              </div>
              <div className="stat-card">
                <MessageCircle className="stat-icon" />
                <div>
                  <h3>{stats.questionsAsked}</h3>
                  <p>Questions Asked</p>
                </div>
              </div>
              <div className="stat-card">
                <BookOpen className="stat-icon" />
                <div>
                  <h3>{stats.quizzesCompleted}</h3>
                  <p>Quizzes Completed</p>
                </div>
              </div>
              <div className="stat-card">
                <Award className="stat-icon" />
                <div>
                  <h3>{stats.averageScore}%</h3>
                  <p>Average Score</p>
                </div>
              </div>
              <div className="stat-card">
                <TrendingUp className="stat-icon" />
                <div>
                  <h3>{stats.studyStreak} days</h3>
                  <p>Study Streak</p>
                </div>
              </div>
              <div className="stat-card">
                <Clock className="stat-icon" />
                <div>
                  <h3>{stats.hoursStudied}h</h3>
                  <p>Hours Studied</p>
                </div>
              </div>
            </div>

            <div className="recent-activity">
              <h2>Recent Activity</h2>
              <div className="activity-list">
                <div className="activity-item">
                  <MessageCircle size={16} />
                  <span>Asked about database normalization</span>
                  <span className="time">2 hours ago</span>
                </div>
                <div className="activity-item">
                  <BookOpen size={16} />
                  <span>Completed Networking Quiz - Score: 90%</span>
                  <span className="time">Yesterday</span>
                </div>
                <div className="activity-item">
                  <FileText size={16} />
                  <span>Uploaded Software Engineering notes</span>
                  <span className="time">2 days ago</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chat Interface */}
        {activeTab === 'chat' && (
          <div className="chat-container">
            <div className="chat-header">
              <h1>AI Chat Assistant</h1>
              <p>Ask me anything about your IT studies!</p>
            </div>
            
            <div className="messages-container">
              {messages.length === 0 && (
                <div className="empty-state">
                  <MessageCircle size={48} />
                  <h3>Start a conversation</h3>
                  <p>Ask questions about databases, networking, programming, or any IT topic!</p>
                </div>
              )}
              
              {messages.map((msg) => (
                <div key={msg.id} className={`message ${msg.role}`}>
                  <div className="message-content">
                    <p>{msg.content}</p>
                    <span className="message-time">{msg.timestamp}</span>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="message assistant">
                  <div className="message-content">
                    <div className="typing-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            
            <div className="chat-input-container">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Type your question here..."
              />
              <button onClick={sendMessage} disabled={!inputMessage.trim()}>
                <Send size={20} />
              </button>
            </div>
          </div>
        )}

        {/* Documents */}
        {activeTab === 'documents' && (
          <div className="documents-container">
            <div className="documents-header">
              <h1>My Study Documents</h1>
              <label className="upload-btn">
                <Upload size={20} /> Upload Document
                <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleDocumentUpload} hidden />
              </label>
            </div>
            
            <div className="documents-list">
              {documents.map((doc) => (
                <div key={doc.id} className="document-card">
                  <FileText size={40} className="doc-icon" />
                  <div className="doc-info">
                    <h3>{doc.name}</h3>
                    <p>{doc.size} • Uploaded {doc.uploadDate}</p>
                  </div>
                  <button className="delete-btn" onClick={() => deleteDocument(doc.id)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quiz */}
        {activeTab === 'quiz' && (
          <div className="quiz-container">
            {!currentQuiz ? (
              <>
                <div className="quiz-header">
                  <h1>Quiz Generator</h1>
                  <p>Test your knowledge with AI-generated quizzes</p>
                </div>
                
                <div className="quiz-options">
                  <button className="generate-quiz-btn" onClick={generateQuiz}>
                    <BookOpen size={24} /> Generate New Quiz
                  </button>
                </div>

                {quizzes.length > 0 && (
                  <div className="quiz-history">
                    <h2>Quiz History</h2>
                    {quizzes.map((quiz, idx) => (
                      <div key={idx} className="quiz-history-item">
                        <span>{quiz.title}</span>
                        <span>Score: {quiz.score}%</span>
                        <span>{quiz.date}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="active-quiz">
                <h1>{currentQuiz.title}</h1>
                <div className="questions">
                  {currentQuiz.questions.map((q, idx) => (
                    <div key={q.id} className="question-card">
                      <h3>Question {idx + 1}: {q.questionText}</h3>
                      <div className="options">
                        <label className="option">
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            checked={quizAnswers[q.id] === 'A'}
                            onChange={() => setQuizAnswers({...quizAnswers, [q.id]: 'A'})}
                          />
                          <span>{q.optionA}</span>
                        </label>
                        <label className="option">
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            checked={quizAnswers[q.id] === 'B'}
                            onChange={() => setQuizAnswers({...quizAnswers, [q.id]: 'B'})}
                          />
                          <span>{q.optionB}</span>
                        </label>
                        <label className="option">
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            checked={quizAnswers[q.id] === 'C'}
                            onChange={() => setQuizAnswers({...quizAnswers, [q.id]: 'C'})}
                          />
                          <span>{q.optionC}</span>
                        </label>
                        <label className="option">
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            checked={quizAnswers[q.id] === 'D'}
                            onChange={() => setQuizAnswers({...quizAnswers, [q.id]: 'D'})}
                          />
                          <span>{q.optionD}</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="submit-quiz-btn" onClick={submitQuiz}>
                  Submit Quiz
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;