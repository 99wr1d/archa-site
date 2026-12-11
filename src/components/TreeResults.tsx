import type { MyTree } from '../api'
import { siteUrl } from '../url'
import Leaderboard from './Leaderboard'
import Tree from './Tree'

type Data = NonNullable<MyTree>

function CopyLink({ url }: { url: string }) {
  return (
    <>
      <p className="share-url">{url}</p>
      <button type="button" className="cta" onClick={() => void navigator.clipboard?.writeText(url)}>
        Скопировать
      </button>
    </>
  )
}

/** Ёлка автора: игрушки, обе ссылки и таблица лидеров. Общая для «Моей ёлки» и личной ссылки. */
export default function TreeResults({ tree }: { tree: Data }) {
  const total = tree.question_ids.length
  const rows = [...tree.attempts].sort((a, b) => b.score - a.score)
  return (
    <main className="page">
      <h1>Ёлка {tree.author_name} 🎄</h1>
      <Tree attempts={tree.attempts} total={total} />
      <p className="hint">Чем выше игрушка, тем лучше результат.</p>
      <p>Ссылка для друзей:</p>
      <CopyLink url={siteUrl(`/t/${tree.slug}`)} />
      <h2>Кто знает тебя лучше всех</h2>
      <Leaderboard rows={rows} total={total} />
      <h2>Твоя личная ссылка на результаты</h2>
      <p>Сохрани её: по ней результаты открываются с любого устройства. Никому её не отправляй.</p>
      <CopyLink url={siteUrl(`/r/${tree.owner_key}`)} />
    </main>
  )
}
