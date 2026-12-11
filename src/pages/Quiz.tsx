import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, getLeaderboard, getQuiz, submitAttempt, type LeaderRow } from '../api'
import Leaderboard from '../components/Leaderboard'
import QuestionCard from '../components/QuestionCard'
import { questionById } from '../questions'

type Quiz = { author_name: string; question_ids: number[] }
type View =
  | { kind: 'loading' }
  | { kind: 'notfound' }
  | { kind: 'name' }
  | { kind: 'questions' }
  | { kind: 'sending' }
  | { kind: 'result'; score: number; rows: LeaderRow[] }
  | { kind: 'already'; rows: LeaderRow[] }
  | { kind: 'own' }
  | { kind: 'error' }

export default function QuizPage() {
  const { slug = '' } = useParams()
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [view, setView] = useState<View>({ kind: 'loading' })
  const [name, setName] = useState('')
  const [guesses, setGuesses] = useState<number[]>([])

  useEffect(() => {
    let alive = true
    getQuiz(slug)
      .then((q) => {
        if (!alive) return
        setQuiz(q)
        setView(q ? { kind: 'name' } : { kind: 'notfound' })
      })
      .catch(() => alive && setView({ kind: 'error' }))
    return () => {
      alive = false
    }
  }, [slug])

  const trimmed = name.trim()
  const nameOk = trimmed.length >= 1 && trimmed.length <= 30

  async function send(all: number[]) {
    setView({ kind: 'sending' })
    try {
      const res = await submitAttempt(slug, trimmed, all)
      setView({ kind: 'result', score: res.score, rows: res.leaderboard })
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'unknown'
      if (code === 'already_attempted') {
        const rows = await getLeaderboard(slug).catch(() => [])
        setView({ kind: 'already', rows })
      } else if (code === 'own_quiz') setView({ kind: 'own' })
      else setView({ kind: 'error' })
    }
  }

  function onSelect(i: number) {
    const next = [...guesses, i]
    setGuesses(next)
    if (next.length === quiz!.question_ids.length) void send(next)
  }

  const makeOwn = (
    <Link className="cta" to="/create">
      Сделай свою ёлку
    </Link>
  )

  switch (view.kind) {
    case 'loading':
    case 'sending':
      return <main className="page">Загрузка…</main>
    case 'notfound':
      return (
        <main className="page">
          <h1>Такой ёлки нет</h1>
          {makeOwn}
        </main>
      )
    case 'error':
      return <main className="page">Не получилось. Попробуй ещё раз чуть позже.</main>
    case 'own':
      return (
        <main className="page">
          <p>Это твоя ёлка — свой тест проходить не нужно.</p>
          <Link className="cta" to="/me">
            Открыть мою ёлку
          </Link>
        </main>
      )
    case 'already':
      return (
        <main className="page">
          <p>Ты уже проходил этот тест.</p>
          <Leaderboard rows={view.rows} total={quiz!.question_ids.length} />
          {makeOwn}
        </main>
      )
    case 'result':
      return (
        <main className="page">
          <p className="eyebrow">Твой результат</p>
          <h1 className="score">{view.score}/{quiz!.question_ids.length}</h1>
          <Leaderboard rows={view.rows} highlight={trimmed} total={quiz!.question_ids.length} />
          {makeOwn}
        </main>
      )
    case 'name':
      return (
        <main className="page">
          <h1>Насколько ты знаешь {quiz!.author_name}?</h1>
          <label>
            Твоё имя
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button type="button" className="cta" disabled={!nameOk} onClick={() => setView({ kind: 'questions' })}>
            Начать
          </button>
        </main>
      )
    case 'questions': {
      const idx = guesses.length
      const q = questionById(quiz!.question_ids[idx])
      return (
        <main className="page">
          <p className="progress">
            {idx + 1} из {quiz!.question_ids.length}
          </p>
          <div className="bar" aria-hidden="true">
            <span style={{ width: `${((idx + 1) / quiz!.question_ids.length) * 100}%` }} />
          </div>
          <QuestionCard
            key={q.id}
            text={q.friend.replace('{name}', quiz!.author_name)}
            options={q.options}
            icons={q.icons}
            selected={null}
            onSelect={onSelect}
          />
        </main>
      )
    }
  }
}
