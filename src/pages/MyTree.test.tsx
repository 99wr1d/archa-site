import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'

const { ensureSession, getMyTree } = vi.hoisted(() => ({ ensureSession: vi.fn(), getMyTree: vi.fn() }))
vi.mock('../api', () => ({ ensureSession, getMyTree }))

import MyTree from './MyTree'

const renderPage = () =>
  render(
    <MemoryRouter>
      <MyTree />
    </MemoryRouter>,
  )

const tree = (names: [string, number][]) => ({
  slug: 'abcd1234',
  author_name: 'Аня',
  owner_key: '22222222-2222-2222-2222-222222222222',
  question_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  attempts: names.map(([friend_name, score], i) => ({ id: String(i), friend_name, score, created_at: '2026-12-10' })),
})

beforeEach(() => {
  ensureSession.mockReset().mockResolvedValue(undefined)
  getMyTree.mockReset()
})

test('shows empty-state cta when user has no tree', async () => {
  getMyTree.mockResolvedValue(null)
  renderPage()
  expect(await screen.findByRole('link', { name: 'Нарядить ёлку' })).toHaveAttribute('href', '/create')
})

test('renders one ornament per attempt', async () => {
  getMyTree.mockResolvedValue(tree([['Боря', 9], ['Вика', 6], ['Гена', 3]]))
  renderPage()
  expect(await screen.findAllByTestId('ornament')).toHaveLength(3)
})

test('lists friends by score descending', async () => {
  getMyTree.mockResolvedValue(tree([['Гена', 3], ['Боря', 9], ['Вика', 6]]))
  renderPage()
  const items = await screen.findAllByRole('listitem')
  expect(items.map((li) => li.textContent)).toEqual([
    expect.stringContaining('Боря'),
    expect.stringContaining('Вика'),
    expect.stringContaining('Гена'),
  ])
})

test('friend name with html is rendered as text', async () => {
  getMyTree.mockResolvedValue(tree([['<b>жирный</b>', 5]]))
  const { container } = renderPage()
  expect((await screen.findAllByText(/<b>жирный<\/b>/)).length).toBeGreaterThan(0)
  expect(container.querySelector('b')).toBeNull()
})

test('shows the public share link', async () => {
  getMyTree.mockResolvedValue(tree([]))
  renderPage()
  expect(await screen.findByText(/\/t\/abcd1234/)).toBeInTheDocument()
})

test('leaderboard shows scores out of the quiz length', async () => {
  getMyTree.mockResolvedValue({ ...tree([['Боря', 12]]), question_ids: Array.from({ length: 15 }, (_, i) => i + 1) })
  renderPage()
  expect((await screen.findByRole('listitem')).textContent).toBe('Боря — 12/15')
})

test('shows the private results link that works on any device', async () => {
  getMyTree.mockResolvedValue(tree([['Боря', 9]]))
  renderPage()
  expect(await screen.findByText(/\/r\/22222222-2222-2222-2222-222222222222/)).toBeInTheDocument()
})
