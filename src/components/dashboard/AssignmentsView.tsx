import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import type { AssignmentStatus } from '../../types/academic';
import { MaterialIcon } from '../common/MaterialIcon';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

type FilterTab = 'all' | AssignmentStatus;

export function AssignmentsView() {
  const {
    activeStudent,
    activeSubjectViews,
    globalSearch,
    addAssignment,
    toggleAssignmentStatus,
    deleteAssignment,
  } = useGlademic();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [showForm, setShowForm] = useState(true);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string>(
    activeSubjectViews[0]?.subject.id || ''
  );
  const [kind, setKind] = useState<'assignment' | 'quiz'>('assignment');
  const [due, setDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!subjectId && activeSubjectViews[0]?.subject.id) {
      setSubjectId(activeSubjectViews[0].subject.id);
    }
  }, [subjectId, activeSubjectViews]);

  const counts = useMemo(() => {
    const list = activeStudent?.assignments ?? [];
    const all = list.length;
    const pending = list.filter((a) => a.status === 'Pending').length;
    const overdue = list.filter((a) => a.status === 'Overdue').length;
    const completed = list.filter((a) => a.status === 'Completed').length;
    return { all, pending, overdue, completed };
  }, [activeStudent?.assignments]);

  const filteredAssignments = useMemo(() => {
    const list = activeStudent?.assignments ?? [];
    const q = globalSearch.trim().toLowerCase();
    return list.filter((item) => {
      if (activeFilter !== 'all' && item.status !== activeFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeStudent?.assignments, activeFilter, globalSearch]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId) return;
    setSaving(true);
    try {
      await addAssignment(title, subjectId, due, kind);
      setTitle('');
    } finally {
      setSaving(false);
    }
  };

  const handleAddButtonClick = () => {
    setShowForm(true);
    window.setTimeout(() => titleInputRef.current?.focus(), 50);
  };

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'all', label: `All (${counts.all})` },
    { key: 'Pending', label: `Pending (${counts.pending})` },
    { key: 'Overdue', label: `Overdue (${counts.overdue})` },
    { key: 'Completed', label: `Completed (${counts.completed})` },
  ];

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#153B35] dark:text-[#F1F5F2]">
            Assignments &amp; Quizzes
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Track submissions and quizzes across all 8 official GLA University subjects
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddButtonClick}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#247A64] hover:bg-[#153B35] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-lg transition-colors duration-150 shrink-0 self-start sm:self-auto whitespace-nowrap"
        >
          <MaterialIcon name="add" className="text-title-lg" />
          <span>Add Coursework</span>
        </button>
      </section>

      {/* Create New Assignment / Quiz Form Card */}
      {showForm && (
        <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              Create Assignment or Quiz
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="font-label text-label-sm text-on-surface-variant hover:text-on-surface"
            >
              Hide
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end"
          >
            <div className="md:col-span-4">
              <label
                htmlFor="a-title"
                className="block font-label text-label-md text-on-surface-variant mb-gutter-xs"
              >
                Title
              </label>
              <input
                ref={titleInputRef}
                id="a-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Karnaugh Map Simplification Sheet"
                className="w-full rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-sm text-on-surface font-body text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="a-subject"
                className="block font-label text-label-md text-on-surface-variant mb-gutter-xs"
              >
                Official Subject
              </label>
              <select
                id="a-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-sm text-on-surface font-body text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              >
                {activeSubjectViews.map((v) => (
                  <option key={v.subject.id} value={v.subject.id}>
                    {v.subject.course_code} · {v.subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="a-kind"
                className="block font-label text-label-md text-on-surface-variant mb-gutter-xs"
              >
                Type
              </label>
              <select
                id="a-kind"
                value={kind}
                onChange={(e) =>
                  setKind(e.target.value === 'quiz' ? 'quiz' : 'assignment')
                }
                className="w-full rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-sm text-on-surface font-body text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              >
                <option value="assignment">Assignment</option>
                <option value="quiz">Quiz</option>
              </select>
            </div>

            <div className="md:col-span-3 flex items-end gap-gutter-sm">
              <div className="flex-1">
                <label
                  htmlFor="a-due"
                  className="block font-label text-label-md text-on-surface-variant mb-gutter-xs"
                >
                  Due Date
                </label>
                <input
                  id="a-due"
                  type="date"
                  required
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-sm text-on-surface font-body text-body-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-gutter-md py-gutter-sm rounded bg-[#247A64] hover:bg-[#153B35] dark:bg-[#55B89A] dark:hover:bg-[#86CDB2] text-white dark:text-[#0C1714] font-label text-label-md transition-colors duration-150 shrink-0 whitespace-nowrap disabled:opacity-60"
              >
                {saving ? 'Saving' : 'Save'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter Tabs */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {tabs.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-150 tabular-nums whitespace-nowrap ${
                  active
                    ? 'bg-[#153B35] dark:bg-[#55B89A] text-white dark:text-[#0C1714]'
                    : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Assignments List */}
      <section className="glademic-card bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm divide-y divide-outline-variant">
        <CardAmbientBackdrop variant={4} />
        {filteredAssignments.length === 0 ? (
          <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-headline text-headline-sm text-[#153B35] dark:text-[#F1F5F2]">
              No assignments in this view
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              Add a new assignment or quiz above, or switch status filters to view other coursework.
            </p>
          </div>
        ) : (
          filteredAssignments.map((item) => {
            const isCompleted = item.status === 'Completed';
            const badgeCls = isCompleted
              ? 'bg-success-container text-on-success-container'
              : item.status === 'Overdue'
              ? 'bg-error-container text-on-error-container'
              : 'bg-warning-container text-on-warning-container';

            return (
              <div
                key={item.id}
                className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-surface-container-low/50 transition-colors duration-150"
              >
                <div className="flex items-start gap-gutter-sm min-w-0">
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    onChange={() => void toggleAssignmentStatus(item.id)}
                    aria-label={`Mark ${item.title} completed`}
                    className="mt-1 rounded border-outline text-secondary focus:ring-secondary shrink-0"
                  />
                  <div className="min-w-0">
                    <p
                      className={`font-title text-title-md ${
                        isCompleted
                          ? 'line-through text-on-surface-variant'
                          : 'text-on-surface'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {item.kind === 'quiz' ? 'Quiz' : 'Assignment'} · {item.subject} · Due {item.due}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <span
                    className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${badgeCls}`}
                  >
                    {item.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void deleteAssignment(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded border border-outline-variant text-on-surface-variant hover:bg-error-container hover:text-on-error-container transition-colors duration-150"
                  >
                    <MaterialIcon name="delete" className="text-title-md" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
    </>
  );
}
