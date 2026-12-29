type Props<T extends string> = {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
};

/** One choice out of a few. The marker slides to the chosen one. */
export function Segments<T extends string>({ label, options, value, onChange, disabled, className = "" }: Props<T>) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div role="group" aria-label={label} className={`rounded-[0.625rem] bg-mist p-1 ${className}`}>
      <div className="relative grid auto-cols-fr grid-flow-col">
        <span aria-hidden="true" className="segment-marker" style={{ width: `${100 / options.length}%`, transform: `translateX(${index * 100}%)` }} />
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className="relative flex h-9 items-center justify-center gap-1.5 rounded-md px-1 text-[0.8125rem] font-medium whitespace-nowrap text-slate transition-colors duration-200 hover:text-ink disabled:cursor-default disabled:opacity-60 aria-pressed:text-ink sm:px-3.5 sm:text-sm"
          >
            {option.label}
            {option.count !== undefined && <span className={`font-normal text-slate ${options.length > 3 ? "max-sm:hidden" : ""}`}>{option.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
