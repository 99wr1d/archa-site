type Props = {
  text: string
  options: string[]
  icons?: string[]
  selected: number | null
  onSelect: (i: number) => void
  onReplace?: () => void
}

export default function QuestionCard({ text, options, icons, selected, onSelect, onReplace }: Props) {
  return (
    <section className="card">
      <h2>{text}</h2>
      <div className="options">
        {options.map((o, i) => (
          <button
            key={i}
            type="button"
            data-testid="option"
            className={selected === i ? 'option selected' : 'option'}
            onClick={() => onSelect(i)}
          >
            {icons && (
              <span className="pic" aria-hidden="true">
                {icons[i]}
              </span>
            )}
            <span className="label">{o}</span>
          </button>
        ))}
      </div>
      {onReplace && (
        <button type="button" className="link" onClick={onReplace}>
          Заменить вопрос
        </button>
      )}
    </section>
  )
}
