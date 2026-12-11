import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, createQuiz, ensureSession } from '../api'
import QuestionCard from '../components/QuestionCard'
import { QUESTIONS, pickQuestionIds, questionById, replaceQuestionId } from '../questions'

type Step = 'name' | 'questions' | 'saving' | 'done' | 'error'

export default function Create() {
  const [step, setStep] = useState<Step>('name')
  const [name, setName] = useState('')
  const [ids, setIds] = useState<number[]>(() => pickQuestionIds(QUESTIONS, 10))
  const [answers, setAnswers] = useState<number[]>([])
  const [slug, setSlug] = useState('')
  const [error, setError] = useState('')

  const trimmed = name.trim()
  const nameOk = trimmed.length >= 1 && trimmed.length <= 30

  async function submit(finalAnswers: number[]) {
    setStep('saving')
    try {
      await ensureSession()
      setSlug(await createQuiz(trimmed, ids, finalAnswers))
      setStep('done')
    } catch (e) {
      setError(
        e instanceof ApiError && e.code === 'invalid_name'
          ? 'Имя не подходит: нужно от 1 до 30 символов.'
          : 'Не получилось создать ёлку. Попробуй ещё раз.',
      )
      setAnswers(finalAnswers)
      setStep('error')
    }
  }

  function onSelect(i: number) {
    const next = [...answers, i]
    if (next.length === 10) {
      setAnswers(next)
      void submit(next)
    } else {
      setAnswers(next)
    }
  }

  if (step === 'name') {
    return (
      <main className="page">
        <h1>Как тебя зовут?</h1>
        <label>
          Твоё имя
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="button" className="cta" disabled={!nameOk} onClick={() => setStep('questions')}>
          Дальше
        </button>
      </main>
    )
  }

  if (step === 'questions') {
    const idx = answers.length
    const q = questionById(ids[idx])
    return (
      <main className="page">
        <p className="progress">{idx + 1} из 10</p>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${(idx + 1) * 10}%` }} />
        </div>
        <QuestionCard
          key={q.id}
          text={q.self}
          options={q.options}
          icons={q.icons}
          selected={null}
          onSelect={onSelect}
          onReplace={() => setIds(replaceQuestionId(QUESTIONS, ids, idx))}
        />
      </main>
    )
  }

  if (step === 'saving') return <main className="page">Наряжаем ёлку…</main>

  if (step === 'error') {
    return (
      <main className="page">
        <p role="alert">{error}</p>
        <button type="button" className="cta" onClick={() => void submit(answers)}>
          Попробовать ещё раз
        </button>
      </main>
    )
  }

  const url = `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}/t/${slug}`
  const tg = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent('Насколько ты меня знаешь? Пройди мой новогодний тест 🎄')}`
  return (
    <main className="page">
      <h1>Ёлка готова! 🎄</h1>
      <p>Отправь эту ссылку друзьям:</p>
      <p className="share-url">{url}</p>
      <button type="button" className="cta" onClick={() => void navigator.clipboard?.writeText(url)}>
        Скопировать
      </button>
      <a className="cta" href={tg} target="_blank" rel="noreferrer">
        Отправить в Telegram
      </a>
      <Link to="/me">Моя ёлка</Link>
    </main>
  )
}
