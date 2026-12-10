import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStats } from '../api'

export default function Home() {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    getStats()
      .then((n) => alive && setCount(n))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  return (
    <main className="page">
      <h1>Насколько друзья тебя знают?</h1>
      <p>Ответь на 10 вопросов о себе, нарядь ёлку и отправь ссылку друзьям. Чем лучше друг тебя знает, тем выше его игрушка.</p>
      <Link className="cta" to="/create">
        Нарядить ёлку
      </Link>
      {count !== null && <p className="counter">{new Intl.NumberFormat('ru-RU').format(count)} человек уже прошли</p>}
    </main>
  )
}
