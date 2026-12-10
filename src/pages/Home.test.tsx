import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'

const { getStats } = vi.hoisted(() => ({ getStats: vi.fn() }))
vi.mock('../api', () => ({ getStats }))

import Home from './Home'

const renderHome = () =>
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  )

test('shows counter with formatted number', async () => {
  getStats.mockResolvedValue(5569781)
  renderHome()
  expect(await screen.findByText(/5\s569\s781/)).toBeInTheDocument()
})

test('hides counter when stats fails and keeps cta', async () => {
  getStats.mockRejectedValue(new Error('boom'))
  renderHome()
  expect(screen.getByRole('link', { name: 'Нарядить ёлку' })).toHaveAttribute('href', '/create')
  await new Promise((r) => setTimeout(r, 20))
  expect(screen.queryByText(/человек уже прошли/)).not.toBeInTheDocument()
})
