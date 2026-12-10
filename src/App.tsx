import { Route, Routes } from 'react-router-dom'
import Create from './pages/Create'
import Home from './pages/Home'

const Stub = ({ name }: { name: string }) => <main>{name}</main>

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/create" element={<Create />} />
      <Route path="/t/:slug" element={<Stub name="quiz" />} />
      <Route path="/me" element={<Stub name="me" />} />
    </Routes>
  )
}
