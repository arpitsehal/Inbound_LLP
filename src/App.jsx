import { useState, useEffect } from 'react';
import './App.css';
import { createSession, saveAnswer, submitSurvey } from './api';

const questions = [
  { id: 'q1', type: 'rating', max: 5, text: 'How satisfied are you with our products?' },
  { id: 'q2', type: 'rating', max: 5, text: 'How fair are the prices compared to similar retailers?' },
  { id: 'q3', type: 'rating', max: 5, text: 'How satisfied are you with the value for money of your purchase?' },
  { id: 'q4', type: 'rating', max: 10, text: 'On a scale of 1-10 how would you recommend us to your friends and family?' },
  { id: 'q5', type: 'text', text: 'What could we do to improve our service?' }
];

function App() {
  const [currentScreen, setCurrentScreen] = useState('WELCOME'); // WELCOME, SURVEY, CONFIRMATION, THANK_YOU
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    if (currentScreen === 'THANK_YOU') {
      const timer = setTimeout(() => {
        resetSurvey();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [currentScreen]);

  const generateUUID = () => {
    return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
      (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
  };

  const startSurvey = async () => {
    const newSessionId = `sess_${new Date().getTime()}_${generateUUID()}`;
    setSessionId(newSessionId);
    setAnswers({});
    setCurrentQuestionIndex(0);
    try {
      await createSession(newSessionId);
      setCurrentScreen('SURVEY');
    } catch (e) {
      console.error("Failed to create session", e);
      setCurrentScreen('SURVEY'); // Proceed anyway for resilience
    }
  };

  const handleAnswerChange = (questionId, value) => {
    setAnswers({
      ...answers,
      [questionId]: value
    });
  };

  const saveCurrentAnswer = async () => {
    const question = questions[currentQuestionIndex];
    if (answers[question.id] !== undefined) {
      const answerPayload = {
        answerId: `${sessionId}_${question.id}`,
        sessionId,
        questionId: question.id,
        value: answers[question.id]
      };
      // Fire and forget so UI doesn't block
      saveAnswer(answerPayload).catch(e => console.error("Could not save answer", e));
    }
  };

  const nextQuestion = () => {
    saveCurrentAnswer();
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setCurrentScreen('CONFIRMATION');
    }
  };

  const skipQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setCurrentScreen('CONFIRMATION');
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const confirmSubmit = async () => {
    try {
      await submitSurvey(sessionId);
    } catch(e) {
      console.error("Submit failed", e);
    }
    setCurrentScreen('THANK_YOU');
  };

  const resetSurvey = () => {
    setCurrentScreen('WELCOME');
    setSessionId(null);
    setCurrentQuestionIndex(0);
    setAnswers({});
  };

  const renderWelcomeScreen = () => (
    <div className="screen welcome-screen animated-mesh">
      <div className="glass-card text-center">
        <h1>Welcome!</h1>
        <p>We value your feedback. Please take a moment to answer five quick questions about your experience.</p>
        <button className="primary-btn pulse-anim" onClick={startSurvey}>Start Survey</button>
      </div>
    </div>
  );

  const renderSurveyScreen = () => {
    const question = questions[currentQuestionIndex];
    const isFirst = currentQuestionIndex === 0;
    const currentVal = answers[question.id] || '';

    return (
      <div className="screen survey-screen">
        <div className="glass-card">
          <div className="survey-header">
            <span className="question-counter">Question {currentQuestionIndex + 1} / {questions.length}</span>
          </div>
          
          <div className="question-container slide-in">
            <h2>{question.text}</h2>
            
            {question.type === 'rating' ? (
              <div className="rating-options">
                {Array.from({ length: question.max }, (_, i) => i + 1).map(num => (
                  <button 
                    key={num}
                    className={`rating-btn ${currentVal === num ? 'selected' : ''}`}
                    onClick={() => handleAnswerChange(question.id, num)}
                  >
                    {num}
                  </button>
                ))}
              </div>
            ) : (
              <textarea 
                className="text-input" 
                rows="4"
                placeholder="Type your feedback here..."
                value={currentVal}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              />
            )}
          </div>

          <div className="nav-controls">
            <button className="nav-btn prev-btn" onClick={previousQuestion} disabled={isFirst}>← Previous</button>
            <div className="right-controls">
               <button className="skip-btn" onClick={skipQuestion}>Skip</button>
               <button className="primary-btn next-btn" onClick={nextQuestion}>Next →</button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderConfirmationScreen = () => (
    <div className="screen confirmation-screen">
      <div className="glass-card text-center">
        <h2>Submit Survey?</h2>
        <p>You have reached the end of the survey. Would you like to submit your answers?</p>
        <div className="confirm-controls">
           <button className="secondary-btn" onClick={() => setCurrentScreen('SURVEY')}>Review Answers</button>
           <button className="primary-btn" onClick={confirmSubmit}>Submit</button>
        </div>
      </div>
    </div>
  );

  const renderThankYouScreen = () => (
    <div className="screen thankyou-screen">
      <div className="glass-card text-center slide-up">
        <h1>Thank You!</h1>
        <p>Your feedback is invaluable to us.</p>
        <div className="redirect-text">Returning to welcome screen in 5 seconds...</div>
        <button className="secondary-btn" onClick={resetSurvey}>Return Now</button>
      </div>
    </div>
  );

  return (
    <div className="app-container">
       {currentScreen === 'WELCOME' && renderWelcomeScreen()}
       {currentScreen === 'SURVEY' && renderSurveyScreen()}
       {currentScreen === 'CONFIRMATION' && renderConfirmationScreen()}
       {currentScreen === 'THANK_YOU' && renderThankYouScreen()}
    </div>
  );
}

export default App;
