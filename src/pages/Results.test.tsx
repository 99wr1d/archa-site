import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'

const { getResults, ensureSession } = vi.hoisted(() => ({ getResults: vi.fn(), ensureSession: vi.fn() }))
vi.mock('../api', () => ({ getResults, ensureSession }))

import Results from './Results'

const KEY = '11111111-1111-1111-1111-111111111111'
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={[`/r/${KEY}`]}>
      <Routes>
        <Route path="/r/:key" element={<Results />} />
      </Routes>
    </MemoryRouter>,
  )

const tree = {
  slug: 'abcd1234',
  author_name: 'Аня',
  owner_key: KEY,
  question_ids: Array.from({ length: 15 }, (_, i) => i + 1),
  attempts: [
    { id: '1', friend_name: 'Боря', score: 12, created_at: '2026-12-10' },
    { id: '2', friend_name: 'Вика', score: 5, created_at: '2026-12-10' },
  ],
}

beforeEach(() => {
  getResults.mockReset().mockResolvedValue(tree)
  ensureSession.mockReset()
})

test('opens results by the key from the url, without needing a session', async () => {
  renderPage()
  expect(await screen.findByText(/Ёлка Аня/)).toBeInTheDocument()
  expect(getResults).toHaveBeenCalledWith(KEY)
  expect(ensureSession).not.toHaveBeenCalled()
})

test('shows an ornament per friend and the leaderboard out of the quiz length', async () => {
  renderPage()
  expect(await screen.findAllByTestId('ornament')).toHaveLength(2)
  const items = await screen.findAllByRole('listitem')
  expect(items.map((li) => li.textContent)).toEqual(['Боря — 12/15', 'Вика — 5/15'])
})

test('shows the friends link and the private results link', async () => {
  renderPage()
  expect(await screen.findByText(/\/t\/abcd1234/)).toBeInTheDocument()
  expect(screen.getByText(new RegExp(`/r/${KEY}`))).toBeInTheDocument()
})

test('says the tree was not found for an unknown key', async () => {
  getResults.mockResolvedValue(null)
  renderPage()
  expect(await screen.findByText(/Такой ёлки нет/)).toBeInTheDocument()
})

test('shows an error message when loading fails', async () => {
  getResults.mockRejectedValue(new Error('boom'))
  renderPage()
  expect(await screen.findByText(/Не получилось загрузить/)).toBeInTheDocument()
})

test('explains that higher ornaments mean better results', async () => {
  renderPage()
  expect(await screen.findByText('Чем выше игрушка, тем лучше результат.')).toBeInTheDocument()
})
