import React, { useMemo, useRef, useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

const SUGGESTED_PROMPTS = [
  'Which subjects need attention?',
  "Plan today's study session",
  'How can I fix my attendance?',
];

export function AIAssistantView() {
  const {
    role,
    activeStudent,
    attendanceTarget,
    chatMessages,
    setChatMessages,
    globalSearch,
  } = useGlademic();

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const lowAttendanceSubjects = useMemo(
    () =>
      (activeStudent?.subjects ?? []).filter(
        (s) => s.total > 0 && Math.round((s.present / s.total) * 100) < attendanceTarget
      ),
    [activeStudent?.subjects, attendanceTarget]
  );

  const suggestedPlan = useMemo(() => {
    const assignments = activeStudent?.assignments ?? [];
    const subs = activeStudent?.subjects ?? [];
    const overdue = assignments.filter((a) => a.status === 'Overdue');
    const pending = assignments.filter((a) => a.status === 'Pending');
    const items = [...overdue, ...pending].slice(0, 3);
    if (items.length > 0) {
      return items.map((item, idx) => ({
        id: item.id,
        title: `${idx + 1}. ${item.subject}`,
        detail: `${
          item.status === 'Overdue' ? 'Complete overdue ' : 'Prepare '
        }${item.title} (${idx === 1 ? '60 min' : idx === 0 ? '45 min' : '30 min'})`,
      }));
    }
    return subs.slice(0, 2).map((s, idx) => ({
      id: `plan-${idx + 1}`,
      title: `${idx + 1}. ${s.name}`,
      detail: `Review core concepts and practice problems (${idx === 0 ? '45 min' : '30 min'})`,
    }));
  }, [activeStudent?.assignments, activeStudent?.subjects]);

  const filteredMessages = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return chatMessages;
    return chatMessages.filter((m) => m.text.toLowerCase().includes(q));
  }, [chatMessages, globalSearch]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;

    const userMsgId = `u-${Date.now()}`;
    const nextHistory = chatMessages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        text: m.text,
      }));

    setChatMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', label: 'You', text: trimmed },
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          role: role || 'student',
          studentName: activeStudent.name,
          subjects: activeStudent.subjects,
          assignments: activeStudent.assignments,
          weeklyHours: activeStudent.weeklyHours,
          history: nextHistory,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        const errMessage =
          data.error || 'Unable to reach the AI Study Assistant right now.';
        setChatMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'assistant',
            label: 'Assistant Error',
            text: errMessage,
            isError: true,
          },
        ]);
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            label: 'GLADEMIC Study Assistant',
            text: data.reply!,
          },
        ]);
      }
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          label: 'Connection Error',
          text: 'Network error while contacting the study assistant. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
      window.setTimeout(() => {
        threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#153B35] dark:text-[#F1F5F2]">
            AI Study Assistant
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Your Academics. Your Growth. Your GLA Journey.
          </p>
        </div>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm shrink-0 self-start sm:self-auto whitespace-nowrap">
          Live Academic Context · {activeStudent.name}
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Conversational Study Assistant (7 cols) */}
        <section className="glademic-card lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={4} />
          <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded bg-[#153B35] dark:bg-[#55B89A] text-white dark:text-[#0C1714] flex items-center justify-center shrink-0">
                <MaterialIcon name="auto_awesome" className="text-title-lg" />
              </div>
              <div>
                <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
                  GLADEMIC Study Planner
                </h2>
                <p className="font-label text-label-sm text-on-surface-variant">
                  Personalized recommendations grounded in your 8 official subjects
                </p>
              </div>
            </div>
          </header>

          {/* Chat Thread */}
          <div className="flex flex-col gap-gutter-sm max-h-[420px] overflow-y-auto pr-1">
            {filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-gutter-md rounded-md border ${
                  msg.isError
                    ? 'bg-error-container/40 border-error text-on-error-container'
                    : msg.sender === 'user'
                    ? 'bg-secondary-container/50 border-secondary/30 ml-8'
                    : 'bg-surface-container-low border-outline-variant'
                }`}
              >
                <p
                  className={`font-label text-label-sm mb-gutter-xs ${
                    msg.isError ? 'text-on-error-container' : 'text-[#247A64] dark:text-[#55B89A]'
                  }`}
                >
                  {msg.label}
                </p>
                <p className="font-body text-body-md text-on-surface whitespace-pre-line">
                  {msg.text}
                </p>
              </div>
            ))}

            {isLoading && (
              <div className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant">
                <p className="font-label text-label-sm text-[#247A64] dark:text-[#55B89A] mb-gutter-xs">
                  GLADEMIC Study Assistant
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Analyzing attendance, marks, and pending deadlines...
                </p>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Suggested Prompts */}
          <div className="flex flex-wrap gap-gutter-xs">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isLoading}
                onClick={() => sendQuestion(prompt)}
                className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm hover:bg-[#153B35] hover:text-white dark:hover:bg-[#55B89A] dark:hover:text-[#0C1714] transition-colors duration-150 disabled:opacity-50 whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder="Ask about your 8 GLA subjects or deadlines..."
              className="flex-1 rounded border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm text-on-surface font-body text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="px-gutter-md py-gutter-sm rounded bg-[#247A64] hover:bg-[#153B35] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-md transition-colors duration-150 shrink-0 disabled:opacity-50"
            >
              {isLoading ? 'Sending...' : 'Send'}
            </button>
          </form>
        </section>

        {/* Priority Insights (5 cols) */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={1} />
            <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Low Attendance Alerts
            </h2>
            {lowAttendanceSubjects.length === 0 ? (
              <div className="p-gutter-sm rounded bg-success-container/40 border border-accent text-on-success-container font-body text-body-sm">
                All 8 official subjects are at or above the {attendanceTarget}% target.
              </div>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {lowAttendanceSubjects.map((sub) => {
                  const pct =
                    sub.total > 0 ? Math.round((sub.present / sub.total) * 100) : 0;
                  return (
                    <li
                      key={sub.id}
                      className="p-gutter-sm rounded bg-error-container/25 border border-error flex items-center justify-between gap-gutter-sm"
                    >
                      <span className="font-title text-title-md text-on-surface">
                        {sub.name}
                      </span>
                      <span className="font-label text-label-sm text-on-error-container tabular-nums shrink-0">
                        {pct}% / {attendanceTarget}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} />
            <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Suggested Study Plan
            </h2>
            <ul className="flex flex-col gap-gutter-sm">
              {suggestedPlan.map((step) => (
                <li
                  key={step.id}
                  className="p-gutter-sm rounded bg-surface-container-low border border-outline-variant"
                >
                  <p className="font-title text-title-md text-on-surface">
                    {step.title}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {step.detail}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
