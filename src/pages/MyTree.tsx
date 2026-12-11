import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ensureSession, getMyTree, type MyTree as MyTreeData } from '../api'
import TreeResults from '../components/TreeResults'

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

  return <TreeResults tree={tree} />
}
