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
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
            Assignments &amp; Quizzes
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            Track submissions and quizzes across all 8 official GLA University subjects
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddButtonClick}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#24466F] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] text-white dark:text-[#0B1426] font-label text-label-lg font-semibold transition-colors duration-150 shrink-0 self-start sm:self-auto whitespace-nowrap"
        >
          <MaterialIcon name="add" className="text-title-lg" />
          <span>Add Coursework</span>
        </button>
      </section>

      {/* Create New Assignment / Quiz Form Card */}
      {showForm && (
        <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Create Assignment or Quiz
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="font-label text-label-sm text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF]"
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
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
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
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="a-subject"
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
              >
                Official Subject
              </label>
              <select
                id="a-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              >
                {activeSubjectViews.map((v) => (
                  <option key={v.subject.id} value={v.subject.id} className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">
                    {v.subject.course_code} · {v.subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="a-kind"
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
              >
                Type
              </label>
              <select
                id="a-kind"
                value={kind}
                onChange={(e) =>
                  setKind(e.target.value === 'quiz' ? 'quiz' : 'assignment')
                }
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              >
                <option value="assignment" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">Assignment</option>
                <option value="quiz" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">Quiz</option>
              </select>
            </div>

            <div className="md:col-span-3 flex items-end gap-gutter-sm">
              <div className="flex-1">
                <label
                  htmlFor="a-due"
                  className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
                >
                  Due Date
                </label>
                <input
                  id="a-due"
                  type="date"
                  required
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors duration-150 shrink-0 whitespace-nowrap disabled:opacity-60"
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
                    ? 'bg-[#172D50] dark:bg-[#76A9E0] text-white dark:text-[#0B1426] font-semibold'
                    : 'bg-[#24466F] border border-[#A9C6E5]/30 text-[#DCE5F2] hover:bg-[#365F8B] hover:text-white dark:bg-[#1A3152] dark:border-[#304563] dark:text-[#BAC8D9] dark:hover:bg-[#25466D]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Assignments List */}
      <section className="glademic-card glademic-card-secondary border rounded-md shadow-sm divide-y divide-[#A9C6E5]/20 dark:divide-[#304563]">
        <CardAmbientBackdrop variant={4} />
        {filteredAssignments.length === 0 ? (
          <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              No assignments in this view
            </p>
            <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Add a new assignment or quiz above, or switch status filters to view other coursework.
            </p>
          </div>
        ) : (
          filteredAssignments.map((item) => {
            const isCompleted = item.status === 'Completed';
            const badgeCls = isCompleted
              ? 'bg-[#7CA9DB]/25 text-[#DCE5F2] border border-[#A9C6E5]/35 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
              : item.status === 'Overdue'
              ? 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
              : 'bg-[#D69A38]/25 text-[#F7D794] border border-[#F2C97D]/40 dark:bg-[#FEF3C7] dark:text-[#92400E] dark:border-[#F59E0B]/40';

            return (
              <div
                key={item.id}
                className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC] transition-colors duration-150"
              >
                <div className="flex items-start gap-gutter-sm min-w-0">
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    onChange={() => void toggleAssignmentStatus(item.id)}
                    aria-label={`Mark ${item.title} completed`}
                    className="mt-1 rounded border-[#A9C6E5]/50 accent-[#7CA9DB] dark:accent-[#172D50] shrink-0"
                  />
                  <div className="min-w-0">
                    <p
                      className={`font-title text-title-md ${
                        isCompleted
                          ? 'line-through text-[#A9C6E5]/75 dark:text-[#8E9FB8]'
                          : 'text-white dark:text-[#F2F5FA]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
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
                    className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#A9C6E5]/30 dark:border-[#CBD8E8] text-[#DCE5F2] dark:text-[#475569] hover:bg-[#C65353]/85 hover:text-white dark:hover:bg-[#C65353] dark:hover:text-white hover:border-[#FFB4B4]/40 transition-colors duration-150"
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
