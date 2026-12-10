import { Card } from '../../components/Card';

interface PillsProps<T> {
  /** Unique within the screen. */
  name: string;
  options: Array<{ value: T; title: string }>;
  value: T;
  onChange: (value: T) => void;
  onFocus?: (node: HTMLElement) => void;
}

/** One of several, with short names. */
export function Pills<T extends string | number | null>(props: PillsProps<T>) {
  const { name, options, value: chosen, onChange, onFocus } = props;
  return (
    <div class="pills">
      {options.map(({ value, title }) => (
        <Card
          key={String(value)}
          id={`${name}:${value}`}
          className={`pill background-mode${value === chosen ? ' is-on' : ''}`}
          onFocus={onFocus}
          onPress={() => onChange(value)}
        >
          {title}
        </Card>
      ))}
    </div>
  );
}
