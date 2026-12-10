type Props = {
  text: string
  options: string[]
  selected: number | null
  onSelect: (i: number) => void
  onReplace?: () => void
}

export default function QuestionCard({ text, options, selected, onSelect, onReplace }: Props) {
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
            {o}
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
