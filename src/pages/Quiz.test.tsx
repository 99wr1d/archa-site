import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { questionById } from '../questions'

const { getQuiz, submitAttempt, getLeaderboard } = vi.hoisted(() => ({
  getQuiz: vi.fn(),
  submitAttempt: vi.fn(),
  getLeaderboard: vi.fn(),
}))
vi.mock('../api', async (orig) => ({ ...(await orig<typeof import('../api')>()), getQuiz, submitAttempt, getLeaderboard }))

import { ApiError } from '../api'
import Quiz from './Quiz'

const IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

const renderQuiz = () =>
  render(
    <MemoryRouter initialEntries={['/t/abc']}>
      <Routes>
        <Route path="/t/:slug" element={<Quiz />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  getQuiz.mockReset().mockResolvedValue({ author_name: 'Аня', question_ids: IDS })
  submitAttempt.mockReset().mockResolvedValue({ score: 7, leaderboard: [{ friend_name: 'Боря', score: 7 }] })
  getLeaderboard.mockReset().mockResolvedValue([{ friend_name: 'Вика', score: 9 }])
})

async function play(name = 'Боря', count = 10) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Твоё имя'), name)
  await user.click(screen.getByRole('button', { name: 'Начать' }))
  for (let i = 0; i < count; i++) await user.click(screen.getAllByTestId('option')[i % 4])
}

test('shows not found for unknown slug', async () => {
  getQuiz.mockResolvedValue(null)
  renderQuiz()
  expect(await screen.findByText(/Такой ёлки нет/)).toBeInTheDocument()
})

test('uses the author name in questions', async () => {
  renderQuiz()
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Твоё имя'), 'Боря')
  await user.click(screen.getByRole('button', { name: 'Начать' }))
  expect(screen.getByText(questionById(1).friend.replace('{name}', 'Аня'))).toBeInTheDocument()
})

test('submits 10 guesses in question order', async () => {
  renderQuiz()
  await play()
  await waitFor(() => expect(submitAttempt).toHaveBeenCalledTimes(1))
  expect(submitAttempt).toHaveBeenCalledWith('abc', 'Боря', [0, 1, 2, 3, 0, 1, 2, 3, 0, 1])
})

test('shows score and leaderboard after submit', async () => {
  renderQuiz()
  await play()
  expect(await screen.findByText('7/10')).toBeInTheDocument()
  expect(screen.getByText(/Боря/)).toBeInTheDocument()
})

test('result screen has create-your-own link', async () => {
  renderQuiz()
  await play()
  expect(await screen.findByRole('link', { name: 'Сделай свою ёлку' })).toHaveAttribute('href', '/create')
})

test('name <script> is rendered as text', async () => {
  submitAttempt.mockResolvedValue({ score: 7, leaderboard: [{ friend_name: '<script>x</script>', score: 7 }] })
  const { container } = renderQuiz()
  await play('<script>x</script>')
  expect(await screen.findByText(/<script>x<\/script>/)).toBeInTheDocument()
  expect(container.querySelector('script')).toBeNull()
})

test('already_attempted shows leaderboard and notice', async () => {
  submitAttempt.mockRejectedValue(new ApiError('already_attempted'))
  renderQuiz()
  await play()
  expect(await screen.findByText(/Ты уже проходил/)).toBeInTheDocument()
  expect(screen.getByText(/Вика/)).toBeInTheDocument()
})

test('own_quiz shows link to /me', async () => {
  submitAttempt.mockRejectedValue(new ApiError('own_quiz'))
  renderQuiz()
  await play()
  expect(await screen.findByRole('link', { name: 'Открыть мою ёлку' })).toHaveAttribute('href', '/me')
})

test('rate limit shows a retry-later message', async () => {
  submitAttempt.mockRejectedValue(new ApiError('rate_limited'))
  renderQuiz()
  await play()
  expect(await screen.findByText(/чуть позже/)).toBeInTheDocument()
})

test('a 15-question quiz shows progress and score out of 15 and sends 15 guesses', async () => {
  const ids15 = Array.from({ length: 15 }, (_, i) => i + 1)
  getQuiz.mockResolvedValue({ author_name: 'Аня', question_ids: ids15 })
  submitAttempt.mockResolvedValue({ score: 12, leaderboard: [{ friend_name: 'Боря', score: 12 }] })
  renderQuiz()
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Твоё имя'), 'Боря')
  await user.click(screen.getByRole('button', { name: 'Начать' }))
  expect(screen.getByText('1 из 15')).toBeInTheDocument()
  for (let i = 0; i < 15; i++) await user.click(screen.getAllByTestId('option')[i % 4])
  await waitFor(() => expect(submitAttempt).toHaveBeenCalledTimes(1))
  expect(submitAttempt.mock.calls[0][2]).toHaveLength(15)
  expect(await screen.findAllByText(/12\/15/)).not.toHaveLength(0)
})
