import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '@/components/ui/combobox';
import type { PickerOption } from '@/features/super-admin/programs-year-levels';

export const fallbackLabel = (id: number): string => `#${id}`;

/** Display label for an option; deactivated values stay selectable but flagged. */
export const optionLabel = (option: PickerOption): string =>
  option.isDeactivated ? `${option.name} (deactivated)` : option.name;

export interface TargetMultiSelectProps {
  id: string;
  label: string;
  placeholder: string;
  /** All options listed in the popup, including saved deactivated ones. */
  options: PickerOption[];
  /** Active options that select-all snapshots. */
  activeOptions: PickerOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
  disabled?: boolean;
}

export function TargetMultiSelect({
  id,
  label,
  placeholder,
  options,
  activeOptions,
  selected,
  onChange,
  disabled = false,
}: TargetMultiSelectProps) {
  const anchorRef = useComboboxAnchor();

  // Keep saved selections (and their order) even if an id has no listed option.
  const selectedOptions: PickerOption[] = selected.map(
    (selectedId) =>
      options.find((option) => option.id === selectedId) ?? {
        id: selectedId,
        name: fallbackLabel(selectedId),
      },
  );

  const handleValueChange = (value: PickerOption[] | null) => {
    onChange((value ?? []).map((option) => option.id));
  };

  const handleSelectAll = () => {
    const activeIds = activeOptions.map((option) => option.id);
    // Union semantics: keep any already-selected deactivated saved targets.
    onChange([
      ...selected,
      ...activeIds.filter((activeId) => !selected.includes(activeId)),
    ]);
  };

  return (
    <div
      className={`flex flex-col gap-1.5${disabled ? ' opacity-50' : ''}`}
    >
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="link"
            size="xs"
            className="h-auto px-1 text-xs"
            onClick={handleSelectAll}
            disabled={disabled || activeOptions.length === 0}
          >
            Select all
          </Button>
          <Button
            type="button"
            variant="link"
            size="xs"
            className="h-auto px-1 text-xs"
            onClick={() => onChange([])}
            disabled={disabled || selected.length === 0}
          >
            Clear all
          </Button>
        </div>
      </div>
      <Combobox
        multiple
        disabled={disabled}
        items={options}
        value={selectedOptions}
        onValueChange={handleValueChange}
        itemToStringLabel={optionLabel}
        isItemEqualToValue={(item: PickerOption, value: PickerOption) =>
          item.id === value.id
        }
      >
        <ComboboxChips ref={anchorRef}>
          <ComboboxValue>
            {(value: PickerOption[]) =>
              (value ?? []).map((option) => (
                <ComboboxChip key={option.id}>{optionLabel(option)}</ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput
            id={id}
            disabled={disabled}
            placeholder={selected.length === 0 ? placeholder : undefined}
          />
        </ComboboxChips>
        <ComboboxContent anchor={anchorRef.current}>
          <ComboboxEmpty>No matches found.</ComboboxEmpty>
          <ComboboxList>
            {(option: PickerOption) => (
              <ComboboxItem key={option.id} value={option}>
                {optionLabel(option)}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
