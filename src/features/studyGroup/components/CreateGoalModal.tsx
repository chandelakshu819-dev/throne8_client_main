//src/features/studyGroup/components/CreateGoalModal.tsx

'use client';

import React, { useState } from 'react';

interface CreateGoalModalProps {
  onClose: () => void;
  onSave: (data: any) => void;
}

type FieldName = 'title' | 'targetHours' | 'startDate' | 'endDate';
type FieldErrors = Partial<Record<FieldName, string>>;

// Local-date "YYYY-MM-DD" (toISOString() is UTC and gives yesterday in IST after midnight)
const toLocalISO = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const baseInput =
  'w-full px-3 py-2.5 bg-white border-2 rounded-lg text-sm text-[#4a3728] focus:outline-none';
const okInput = 'border-[#d4c4b0] focus:border-[#4a3728]';
const badInput = 'border-red-500 focus:border-red-500 bg-red-50/40';

export default function CreateGoalModal({ onClose, onSave }: CreateGoalModalProps) {
  const today = toLocalISO(new Date());
  const defaultEnd = toLocalISO(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

  const [form, setForm] = useState({
    title: '',
    description: '',
    targetHours: '',
    startDate: today,
    endDate: defaultEnd,
    category: '',
    tags: '',
    color: '#3b82f6',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#f97316', '#ef4444', '#14b8a6'];

  const set = (key: string, val: string) => setForm(p => ({ ...p, [key]: val }));

  // Clear the error of the field being edited (and any others passed in)
  const clearErrors = (...fields: FieldName[]) =>
    setErrors(prev => {
      const next = { ...prev };
      fields.forEach(f => delete next[f]);
      return next;
    });

  const validate = (): FieldErrors => {
    const e: FieldErrors = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.targetHours || Number(form.targetHours) < 1) e.targetHours = 'Target hours must be at least 1';
    if (!form.startDate) e.startDate = 'Start date is required';
    else if (form.startDate < today) e.startDate = 'Start date cannot be in the past';
    if (!form.endDate) e.endDate = 'End date is required';
    // YYYY-MM-DD strings compare correctly as plain strings
    else if (form.startDate && form.endDate <= form.startDate) e.endDate = 'End date must be after start date';
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    setErrors(e);

    // Focus the first invalid field
    const order: FieldName[] = ['title', 'targetHours', 'startDate', 'endDate'];
    const firstBad = order.find(f => e[f]);
    if (firstBad) {
      document.getElementById(`goal-${firstBad}`)?.focus();
      return;
    }

    setLoading(true);
    const tagsArray = form.tags.trim()
      ? form.tags.split(',').map(t => t.trim()).filter(Boolean)
      : [];

    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        targetHours: Number(form.targetHours),
        startDate: form.startDate,
        endDate: form.endDate,
        category: form.category.trim() || undefined,
        tags: tagsArray,
        _color: form.color,
      });
    } finally {
      setLoading(false);
    }
  };

  const FieldError = ({ id, msg }: { id: string; msg?: string }) =>
    msg ? (
      <p id={id} role="alert" className="mt-1 text-xs font-medium text-red-600">
        {msg}
      </p>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-[#f6ede8] rounded-2xl shadow-2xl w-full max-w-md p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#6b5847] hover:text-[#4a3728] text-2xl font-bold"
        >×</button>

        <h2 className="text-xl font-black text-[#4a3728] mb-5">Create new goal</h2>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label htmlFor="goal-title" className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
              Title *
            </label>
            <input
              id="goal-title"
              type="text"
              value={form.title}
              onChange={e => { set('title', e.target.value); clearErrors('title'); }}
              placeholder="e.g. Complete DSA Course"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? 'err-title' : undefined}
              className={`${baseInput} ${errors.title ? badInput : okInput}`}
            />
            <FieldError id="err-title" msg={errors.title} />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="e.g. Finish all DSA topics before placement"
              rows={2}
              className={`${baseInput} ${okInput} resize-none`}
            />
          </div>

          {/* Target hours */}
          <div>
            <label htmlFor="goal-targetHours" className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
              Target hours *
            </label>
            <input
              id="goal-targetHours"
              type="number"
              value={form.targetHours}
              onChange={e => { set('targetHours', e.target.value); clearErrors('targetHours'); }}
              placeholder="e.g. 100"
              min={1}
              max={10000}
              aria-invalid={!!errors.targetHours}
              aria-describedby={errors.targetHours ? 'err-targetHours' : undefined}
              className={`${baseInput} ${errors.targetHours ? badInput : okInput}`}
            />
            <FieldError id="err-targetHours" msg={errors.targetHours} />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-startDate" className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
                Start date *
              </label>
              <input
                id="goal-startDate"
                type="date"
                value={form.startDate}
                min={today}
                onChange={e => { set('startDate', e.target.value); clearErrors('startDate', 'endDate'); }}
                aria-invalid={!!errors.startDate}
                aria-describedby={errors.startDate ? 'err-startDate' : undefined}
                className={`${baseInput} ${errors.startDate ? badInput : okInput}`}
              />
              <FieldError id="err-startDate" msg={errors.startDate} />
            </div>
            <div>
              <label htmlFor="goal-endDate" className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
                End date *
              </label>
              <input
                id="goal-endDate"
                type="date"
                value={form.endDate}
                min={form.startDate || today}
                onChange={e => { set('endDate', e.target.value); clearErrors('endDate'); }}
                aria-invalid={!!errors.endDate}
                aria-describedby={errors.endDate ? 'err-endDate' : undefined}
                className={`${baseInput} ${errors.endDate ? badInput : okInput}`}
              />
              <FieldError id="err-endDate" msg={errors.endDate} />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
              Category
            </label>
            <input
              type="text"
              value={form.category}
              onChange={e => set('category', e.target.value)}
              placeholder="e.g. Programming"
              className={`${baseInput} ${okInput}`}
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-bold text-[#4a3728] mb-1.5 uppercase tracking-wide">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={form.tags}
              onChange={e => set('tags', e.target.value)}
              placeholder="dsa, placement, coding"
              className={`${baseInput} ${okInput}`}
            />
          </div>

          {/* Color */}
          <div>
            <label className="block text-xs font-bold text-[#4a3728] mb-2 uppercase tracking-wide">
              Color
            </label>
            <div className="flex gap-2">
              {colors.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set('color', c)}
                  className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-[#4a3728] scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border-2 border-[#d4c4b0] text-[#4a3728] rounded-lg text-sm font-semibold hover:bg-[#e0d8cf] transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 py-2.5 bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] text-[#f6ede8] rounded-lg text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create goal'}
          </button>
        </div>
      </div>
    </div>
  );
}