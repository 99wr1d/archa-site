import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ensureSession, getMyTree, type MyTree as MyTreeData } from '../api'
import Leaderboard from '../components/Leaderboard'
import Tree from '../components/Tree'

export default function MyTree() {
  const [state, setState] = useState<'loading' | 'error' | { tree: MyTreeData }>('loading')

  useEffect(() => {
    let alive = true
    ensureSession()
      .then(getMyTree)
      .then((tree) => alive && setState({ tree }))
      .catch(() => alive && setState('error'))
    return () => {
      alive = false
    }
  }, [])

  if (state === 'loading') return <main className="page">Загрузка…</main>
  if (state === 'error') return <main className="page">Не получилось загрузить ёлку. Обнови страницу.</main>

  const tree = state.tree
  if (!tree) {
    return (
      <main className="page">
        <h1>У тебя пока нет ёлки</h1>
        <Link className="cta" to="/create">
          Нарядить ёлку
        </Link>
      </main>
    )
  }

  const url = `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}/t/${tree.slug}`
  const rows = [...tree.attempts].sort((a, b) => b.score - a.score)
  return (
    <main className="page">
      <h1>Ёлка {tree.author_name} 🎄</h1>
      <Tree attempts={tree.attempts} total={tree.question_ids.length} />
      <p>Ссылка для друзей:</p>
      <p className="share-url">{url}</p>
      <button type="button" className="cta" onClick={() => void navigator.clipboard?.writeText(url)}>
        Скопировать
      </button>
      <h2>Кто знает тебя лучше всех</h2>
      <Leaderboard rows={rows} total={tree.question_ids.length} />
    </main>
  )
}
