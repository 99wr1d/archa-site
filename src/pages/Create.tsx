import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, createQuiz, ensureSession, getMyTree } from '../api'
import { siteUrl } from '../url'
import QuestionCard from '../components/QuestionCard'
import { QUESTIONS, pickQuestionIds, questionById, replaceQuestionId } from '../questions'

type Step = 'name' | 'length' | 'questions' | 'saving' | 'done' | 'error'

const LENGTHS = [
  { count: 10, title: 'Знакомые', hint: 'быстрый тест' },
  { count: 15, title: 'Друзья', hint: 'в самый раз' },
  { count: 20, title: 'Лучшие друзья', hint: 'для самых близких' },
] as const

export default function Create() {
  const [step, setStep] = useState<Step>('name')
  const [name, setName] = useState('')
  const [ids, setIds] = useState<number[]>([])
  const [answers, setAnswers] = useState<number[]>([])
  const [slug, setSlug] = useState('')
  const [ownerKey, setOwnerKey] = useState('')
  const [error, setError] = useState('')

  const trimmed = name.trim()
  const nameOk = trimmed.length >= 1 && trimmed.length <= 30

  async function submit(finalAnswers: number[]) {
    setStep('saving')
    try {
      await ensureSession()
      setSlug(await createQuiz(trimmed, ids, finalAnswers))
      // Личная ссылка — приятное дополнение: если не загрузилась, ёлка всё равно создана.
      setOwnerKey((await getMyTree().catch(() => null))?.owner_key ?? '')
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
    if (next.length === ids.length) {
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
        <button type="button" className="cta" disabled={!nameOk} onClick={() => setStep('length')}>
          Дальше
        </button>
      </main>
    )
  }

  if (step === 'length') {
    return (
      <main className="page">
        <h1>Для кого тест?</h1>
        <div className="lengths">
          {LENGTHS.map((l) => (
            <button
              key={l.count}
              type="button"
              className="length"
              onClick={() => {
                setIds(pickQuestionIds(QUESTIONS, l.count))
                setStep('questions')
              }}
            >
              <strong>{l.title}</strong>
              <span>
                {l.count} вопросов · {l.hint}
              </span>
            </button>
          ))}
        </div>
      </main>
    )
  }

  if (step === 'questions') {
    const idx = answers.length
    const q = questionById(ids[idx])
    return (
      <main className="page">
        <p className="progress">{idx + 1} из {ids.length}</p>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${((idx + 1) / ids.length) * 100}%` }} />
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

  const url = siteUrl(`/t/${slug}`)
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
      {ownerKey && (
        <>
          <h2>Твоя личная ссылка на результаты</h2>
          <p>Сохрани её: по ней ты увидишь, кто как ответил, с любого устройства. Никому её не отправляй.</p>
          <p className="share-url">{siteUrl(`/r/${ownerKey}`)}</p>
          <button type="button" className="cta" onClick={() => void navigator.clipboard?.writeText(siteUrl(`/r/${ownerKey}`))}>
            Скопировать личную ссылку
          </button>
        </>
      )}
      <Link to="/me">Моя ёлка</Link>
    </main>
  )
}
