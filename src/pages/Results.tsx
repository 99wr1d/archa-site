import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getResults, type MyTree } from '../api'
import TreeResults from '../components/TreeResults'

/** Результаты ёлки по личной ссылке автора: сессия не нужна, подходит любое устройство. */
export default function Results() {
  const { key = '' } = useParams()
  const [state, setState] = useState<'loading' | 'error' | { tree: MyTree }>('loading')

  useEffect(() => {
    let alive = true
    getResults(key)
      .then((tree) => alive && setState({ tree }))
      .catch(() => alive && setState('error'))
    return () => {
      alive = false
    }
  }, [key])

  if (state === 'loading') return <main className="page">Загрузка…</main>
  if (state === 'error') return <main className="page">Не получилось загрузить результаты. Обнови страницу.</main>
  if (!state.tree) {
    return (
      <main className="page">
        <h1>Такой ёлки нет</h1>
        <Link className="cta" to="/create">
          Нарядить свою ёлку
        </Link>
      </main>
    )
  }
  return <TreeResults tree={state.tree} />
}
