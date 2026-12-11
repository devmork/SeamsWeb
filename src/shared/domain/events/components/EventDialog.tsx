import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Event, EventFormData } from '@/shared/domain/events/event.type';
import { TargetMultiSelect } from '@/shared/components/TargetMultiSelect';
import {
  activeProgramsQuery,
  activeYearLevelsQuery,
  toProgramOption,
  toYearLevelOption,
  withSavedOptions,
} from '@/features/super-admin/programs-year-levels';

interface EventDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  event?: Event | null;
  onClose: () => void;
  onSubmit: (data: EventFormData) => Promise<void>;
}

const EMPTY_FORM: EventFormData = {
  title: '',
  targetPrograms: [],
  targetYearLevels: [],
};

const fallbackLabel = (id: number): string => `#${id}`;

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
  const { data: programs = [] } = useQuery(activeProgramsQuery);
  const { data: yearLevels = [] } = useQuery(activeYearLevelsQuery);

  // Populate form when editing
  useEffect(() => {
    if (mode === 'edit' && event) {
      setForm({
        title: event.title ?? '',
        targetPrograms: event.targetPrograms ?? [],
        targetYearLevels: event.targetYearLevels ?? [],
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, mode, event]);

  if (!open) return null;

  const activeProgramPickerOptions = programs.map(toProgramOption);
  const activeYearLevelPickerOptions = yearLevels.map(toYearLevelOption);

  // Saved targets that were deactivated stay listed and labelled on edit.
  // Programs carry ids only, so a deactivated saved program falls back to `#<id>`.
  const savedPrograms =
    mode === 'edit' && event
      ? (event.targetPrograms ?? []).map((id) => ({ id, name: fallbackLabel(id) }))
      : [];
  const savedYearLevels =
    mode === 'edit' && event
      ? (event.targetYearLevels ?? []).map((id, index) => ({
          id,
          name: (event.targetYearLevelNames ?? [])[index] ?? String(id),
        }))
      : [];

  const programChoices = withSavedOptions(
    activeProgramPickerOptions,
    savedPrograms,
  );
  const yearLevelChoices = withSavedOptions(
    activeYearLevelPickerOptions,
    savedYearLevels,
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

  const isFormFilled = form.title.trim();

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Dialog */}
      <div className="bg-popover rounded-xl shadow-xl w-full max-w-md mx-4 p-6 max-h-[90vh] overflow-y-auto">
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

          {/* Event targeting */}
          <div className="flex flex-col gap-3">
            <Label>Who is this event for?</Label>
            <TargetMultiSelect
              id="event-target-programs"
              label="Programs"
              placeholder="All programs"
              options={programChoices}
              activeOptions={activeProgramPickerOptions}
              selected={form.targetPrograms}
              onChange={(targetPrograms) =>
                setForm((prev) => ({ ...prev, targetPrograms }))
              }
            />
            <TargetMultiSelect
              id="event-target-year-levels"
              label="Year Levels"
              placeholder="All year levels"
              options={yearLevelChoices}
              activeOptions={activeYearLevelPickerOptions}
              selected={form.targetYearLevels}
              onChange={(targetYearLevels) =>
                setForm((prev) => ({ ...prev, targetYearLevels }))
              }
            />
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
