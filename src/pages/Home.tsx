import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStats } from '../api'
import Tree from '../components/Tree'
import { peopleDone } from '../plural'

const DEMO = [10, 9, 8, 8, 7, 6, 5, 4, 3, 10].map((score, i) => ({ id: String(i), friend_name: 'Друг', score }))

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
    <main className="page home">
      <section className="hero-text">
        <p className="eyebrow">Новогодний тест</p>
        <h1>Насколько друзья тебя знают?</h1>
        <p className="lead">
          Ответь на 10 вопросов о себе, нарядь ёлку и отправь ссылку друзьям. За каждого друга на ёлке повиснет
          игрушка с его баллом. Кто знает тебя лучше всех?
        </p>
        <Link className="cta" to="/create">
          Нарядить ёлку
        </Link>
        {count !== null && <p className="counter">{new Intl.NumberFormat('ru-RU').format(count)} {peopleDone(count)}</p>}
      </section>
      <section className="hero-tree" aria-hidden="true">
        <Tree attempts={DEMO} total={10} zoomable={false} />
      </section>
    </main>
  )
}
