import ProgramList from './ProgramList';
import YearLevelList from './YearLevelList';

export default function ProgramYearLevelManagement() {
  return (
    <div className="flex flex-1 min-w-0 flex-col gap-8">
      <ProgramList />
      <YearLevelList />
    </div>
  );
}
