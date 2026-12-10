import { Link, Route, Routes } from 'react-router-dom'

function Home() {
  return (
    <main>
      <h1>Насколько друзья тебя знают?</h1>
      <Link to="/create">Нарядить ёлку</Link>
    </main>
  )
}

const Stub = ({ name }: { name: string }) => <main>{name}</main>

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/create" element={<Stub name="create" />} />
      <Route path="/t/:slug" element={<Stub name="quiz" />} />
      <Route path="/me" element={<Stub name="me" />} />
    </Routes>
  )
}
