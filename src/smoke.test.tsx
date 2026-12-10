import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'

vi.mock('./api', () => ({ getStats: () => Promise.reject(new Error('offline')) }))

import App from './App'

test('renders home route', () => {
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
  expect(screen.getByText('Нарядить ёлку')).toBeInTheDocument()
})
