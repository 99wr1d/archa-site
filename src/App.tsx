import { Route, Routes } from 'react-router-dom'
import Create from './pages/Create'
import Home from './pages/Home'
import MyTree from './pages/MyTree'
import Quiz from './pages/Quiz'
import Results from './pages/Results'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/create" element={<Create />} />
      <Route path="/t/:slug" element={<Quiz />} />
      <Route path="/me" element={<MyTree />} />
      <Route path="/r/:key" element={<Results />} />
    </Routes>
  )
}
