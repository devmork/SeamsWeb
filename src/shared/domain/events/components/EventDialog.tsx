import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Event, EventFormData } from '@/shared/domain/events/event.type';
import {
  activeYearLevelsQuery,
  toYearLevelOption,
  withSavedOptions,
} from '@/features/super-admin/programs-year-levels';
import { Checkbox } from '@/components/ui/checkbox';

interface EventDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  event?: Event | null;
  onClose: () => void;
  onSubmit: (data: EventFormData) => Promise<void>;
}

const EMPTY_FORM: EventFormData = {
  title: '',
  startDate: '',
  endDate: '',
  targetYearLevels: [],
};

function toInputDate(iso: string): string {
  if (!iso) return '';
  return iso.split('T')[0]; // "2026-06-20T00:00:00" → "2026-06-20"
}

export default function EventDialog({
  open,
  mode,
  event,
  onClose,
  onSubmit,
}: EventDialogProps) {
  const [form, setForm] = useState<EventFormData>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<EventFormData>>({});
  const { data: yearLevels = [] } = useQuery(activeYearLevelsQuery);

  // Populate form when editing
  useEffect(() => {
    if (mode === 'edit' && event) {
      setForm({
        title: event.title ?? '',
        startDate: toInputDate(event.startDate),
        endDate: toInputDate(event.endDate),
        targetYearLevels: event.targetYearLevels ?? [],
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, mode, event]);

  if (!open) return null;

  // Saved targets that were deactivated stay checked and labelled on edit.
  const savedTargets =
    mode === 'edit' && event
      ? event.targetYearLevels.map((id, index) => ({
          id,
          name: event.targetYearLevelNames[index] ?? String(id),
        }))
      : [];
  const yearLevelChoices = withSavedOptions(
    yearLevels.map(toYearLevelOption),
    savedTargets,
  );

  const set =
    (field: keyof EventFormData) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  const validate = (): boolean => {
    const newErrors: Partial<EventFormData> = {};
    if (!form.title.trim()) newErrors.title = 'Event name is required.';
    if (!form.startDate) newErrors.startDate = 'Start date is required.';
    if (!form.endDate) newErrors.endDate = 'End date is required.';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      newErrors.endDate = 'End date must be after start date.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      await onSubmit(form);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormFilled = form.title.trim() && form.startDate && form.endDate;

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Dialog */}
      <div className="bg-popover rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-1">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {mode === 'create' ? 'Create New Event' : 'Edit Event'}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {mode === 'create'
                ? 'Add attendance sessions to the event after creating it.'
                : 'Update the event details below.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground/60 hover:text-foreground/70 transition-colors ml-4 mt-0.5"
          >
            ✕
          </button>
        </div>

        {/* Fields */}
        <div className="flex flex-col gap-4 mt-5">
          {/* Event Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="event-title">
              Event Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="event-title"
              placeholder="e.g., DMC Founders Day 2026"
              value={form.title}
              onChange={set('title')}
              className={
                errors.title ? 'border-destructive focus-visible:ring-destructive/30' : ''
              }
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          {/* Date row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="event-start">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="event-start"
                type="date"
                value={form.startDate}
                onChange={set('startDate')}
                className={
                  errors.startDate
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }
              />
              {errors.startDate && (
                <p className="text-xs text-destructive">{errors.startDate}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="event-end">
                End Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="event-end"
                type="date"
                value={form.endDate}
                onChange={set('endDate')}
                min={form.startDate}
                className={
                  errors.endDate
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }
              />
              {errors.endDate && (
                <p className="text-xs text-destructive">{errors.endDate}</p>
              )}
            </div>
          </div>
          {/* Event Scope */}
          <div className="flex flex-col gap-1.5">
            <Label>Who is this event for?</Label>
            <div className="grid grid-cols-2 gap-2 rounded-md border border-input p-3">
              {yearLevelChoices.map(({ id, name }) => (
                <label
                  key={id}
                  className="flex items-center gap-2 text-sm cursor-pointer select-none"
                >
                  <Checkbox
                    checked={form.targetYearLevels.includes(id)}
                    onCheckedChange={(checked) =>
                      setForm((prev) => ({
                        ...prev,
                        targetYearLevels: checked
                          ? [...prev.targetYearLevels, id]
                          : prev.targetYearLevels.filter((v) => v !== id),
                      }))
                    }
                  />
                  <span>{name}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {form.targetYearLevels.length === 0
                ? 'No year level selected — visible to all students.'
                : `Restricted to ${form.targetYearLevels
                    .map(
                      (v) =>
                        yearLevelChoices.find((o) => o.id === v)?.name ??
                        String(v),
                    )
                    .join(', ')}.`}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!isFormFilled || isSubmitting}
            className="bg-primary hover:bg-primary/90 text-white min-w-28"
          >
            {isSubmitting ? (
              <Loader2 size={15} className="animate-spin" />
            ) : mode === 'create' ? (
              'Create Event'
            ) : (
              'Save Changes'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
