import React, { useState } from 'react';

const FAQ_ITEMS = [
  {
    question: 'How do I switch between Water and Ice mode?',
    answer:
      'Use the global keyboard shortcut (configurable in the Shortcuts tab). Water mode is click-through so you can work normally, while Ice mode makes the HUD interactive.',
  },
  {
    question: 'How does the XP system work?',
    answer:
      'You earn XP by completing tasks and logging hours. Each task has an XP value based on its priority. As you accumulate XP, you level up with celebratory animations.',
  },
  {
    question: 'How do I set up email notifications?',
    answer:
      'Go to the Notifications tab in Settings. Enable email notifications and enter your SMTP host, port, email credentials, and the recipient address. For Gmail, use an App Password.',
  },
  {
    question: 'How do I use the Pomodoro timer?',
    answer:
      'Start a Pomodoro session from the timer panel or via a keyboard shortcut. Work sessions are followed by short breaks, and after several cycles you get a long break. Durations are configurable in the Notifications tab.',
  },
  {
    question: 'How do I customize keyboard shortcuts?',
    answer:
      'Navigate to the Shortcuts tab in Settings. You can set custom accelerators for toggling modes, starting Pomodoro, push-to-talk, meditation, and more.',
  },
  {
    question: 'How do I use the AI assistant?',
    answer:
      'Open the chat panel to interact with Atlas AI. You can type messages or use push-to-talk for voice input. The AI can answer questions, run commands, and open apps. There is a daily request limit shown in the chat panel.',
  },
];

export default function SupportSettings() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) return;
    setStatus('sending');
    try {
      const ok = await window.atlas.support.send({
        subject: subject.trim(),
        message: message.trim(),
        userEmail: email.trim(),
      });
      if (ok) {
        setStatus('success');
        setSubject('');
        setMessage('');
        setEmail('');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="settings-section">
      <h2>Frequently Asked Questions</h2>
      <div className="faq-list">
        {FAQ_ITEMS.map((item, i) => (
          <div key={i} className={`faq-item ${openFaq === i ? 'open' : ''}`}>
            <div className="faq-question" onClick={() => toggleFaq(i)}>
              <span>{item.question}</span>
              <span className="faq-toggle">{openFaq === i ? '\u2212' : '+'}</span>
            </div>
            {openFaq === i && <div className="faq-answer">{item.answer}</div>}
          </div>
        ))}
      </div>

      <h2 style={{ marginTop: 32 }}>Contact Us</h2>
      <p className="support-hint">
        Send a message directly from the app. Requires email to be configured in the Notifications tab.
      </p>

      <div className="form-group">
        <label className="form-label">Your Email (optional)</label>
        <input
          className="form-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <div className="form-group">
        <label className="form-label">Subject</label>
        <input
          className="form-input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Bug report, feature request, question..."
        />
      </div>
      <div className="form-group">
        <label className="form-label">Message</label>
        <textarea
          className="form-input form-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your issue or feedback..."
          rows={5}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={status === 'sending' || !subject.trim() || !message.trim()}
        >
          {status === 'sending' ? 'Sending...' : 'Send Message'}
        </button>
        {status === 'success' && <span className="support-status success">Message sent!</span>}
        {status === 'error' && (
          <span className="support-status error">
            Failed to send. Check your email settings in the Notifications tab.
          </span>
        )}
      </div>
    </div>
  );
}
