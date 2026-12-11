import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { QUESTIONS, pickQuestionIds, questionById } from '../questions'

const { ensureSession, createQuiz, getMyTree } = vi.hoisted(() => ({
  ensureSession: vi.fn(),
  createQuiz: vi.fn(),
  getMyTree: vi.fn(),
}))
vi.mock('../api', async (orig) => ({ ...(await orig<typeof import('../api')>()), ensureSession, createQuiz, getMyTree }))

import { ApiError } from '../api'
import Create from './Create'

const ids = pickQuestionIds(QUESTIONS, 10, () => 0)

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0)
  ensureSession.mockReset().mockResolvedValue(undefined)
  createQuiz.mockReset().mockResolvedValue('abcd1234')
  getMyTree.mockReset().mockResolvedValue({ slug: 'abcd1234', owner_key: '33333333-3333-3333-3333-333333333333' })
})
afterEach(() => vi.restoreAllMocks())

const renderCreate = () =>
  render(
    <MemoryRouter>
      <Create />
    </MemoryRouter>,
  )

async function enterName(name: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Твоё имя'), name)
  return user
}

async function start(user: ReturnType<typeof userEvent.setup>, length: RegExp = /^Знакомые/) {
  await user.click(screen.getByRole('button', { name: 'Дальше' }))
  await user.click(screen.getByRole('button', { name: length }))
}

async function answerAll(user: ReturnType<typeof userEvent.setup>, count = 10) {
  for (let i = 0; i < count; i++) {
    await user.click(screen.getAllByTestId('option')[0])
  }
}

test('blocks next step until name is 1..30 chars after trim', async () => {
  renderCreate()
  const next = screen.getByRole('button', { name: 'Дальше' })
  expect(next).toBeDisabled()
  const user = await enterName('   ')
  expect(next).toBeDisabled()
  await user.clear(screen.getByLabelText('Твоё имя'))
  await user.type(screen.getByLabelText('Твоё имя'), 'я'.repeat(31))
  expect(next).toBeDisabled()
  await user.clear(screen.getByLabelText('Твоё имя'))
  await user.type(screen.getByLabelText('Твоё имя'), 'Аня')
  expect(next).toBeEnabled()
})

test('shows 10 questions in the chosen order', async () => {
  renderCreate()
  const user = await enterName('Аня')
  await start(user)
  for (let i = 0; i < 10; i++) {
    expect(screen.getByText(`${i + 1} из 10`)).toBeInTheDocument()
    expect(screen.getByText(questionById(ids[i]).self)).toBeInTheDocument()
    await user.click(screen.getAllByTestId('option')[0])
  }
})

test('replace question swaps one question for an unused one', async () => {
  renderCreate()
  const user = await enterName('Аня')
  await start(user)
  const before = questionById(ids[0]).self
  expect(screen.getByText(before)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Заменить вопрос' }))
  expect(screen.queryByText(before)).not.toBeInTheDocument()
  const unused = QUESTIONS.find((q) => !ids.includes(q.id))!
  expect(screen.getByText(unused.self)).toBeInTheDocument()
})

test('submits question ids and answers to createQuiz after the last answer', async () => {
  renderCreate()
  const user = await enterName(' Аня ')
  await start(user)
  await answerAll(user)
  await waitFor(() => expect(createQuiz).toHaveBeenCalledTimes(1))
  expect(createQuiz).toHaveBeenCalledWith('Аня', ids, new Array(10).fill(0))
})

test('shows share link and telegram url on success', async () => {
  renderCreate()
  const user = await enterName('Аня')
  await start(user)
  await answerAll(user)
  expect(await screen.findByText(/\/t\/abcd1234/)).toBeInTheDocument()
  const tg = screen.getByRole('link', { name: 'Отправить в Telegram' })
  expect(tg.getAttribute('href')).toMatch(/^https:\/\/t\.me\/share\/url\?url=/)
  expect(screen.getByRole('link', { name: 'Моя ёлка' })).toHaveAttribute('href', '/me')
})

test('shows readable message when createQuiz rejects with invalid_name', async () => {
  createQuiz.mockRejectedValue(new ApiError('invalid_name'))
  renderCreate()
  const user = await enterName('Аня')
  await start(user)
  await answerAll(user)
  expect(await screen.findByText(/Имя не подходит/)).toBeInTheDocument()
})

test('after the name, offers three quiz lengths: 10, 15 and 20', async () => {
  renderCreate()
  const user = await enterName('Аня')
  await user.click(screen.getByRole('button', { name: 'Дальше' }))
  expect(screen.getByRole('button', { name: /^Знакомые.*10/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Друзья.*15/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Лучшие друзья.*20/ })).toBeInTheDocument()
})

test.each([
  [15, /^Друзья/],
  [20, /^Лучшие друзья/],
])('a %i-question quiz asks that many questions and sends them all', async (count, label) => {
  renderCreate()
  const user = await enterName('Аня')
  await start(user, label)
  expect(screen.getByText(`1 из ${count}`)).toBeInTheDocument()
  await answerAll(user, count)
  await waitFor(() => expect(createQuiz).toHaveBeenCalledTimes(1))
  expect(createQuiz).toHaveBeenCalledWith('Аня', pickQuestionIds(QUESTIONS, count, () => 0), new Array(count).fill(0))
})

test('after creating, shows the private results link', async () => {
  renderCreate()
  const user = await enterName('Аня')
  await start(user)
  await answerAll(user)
  expect(await screen.findByText(/\/r\/33333333-3333-3333-3333-333333333333/)).toBeInTheDocument()
})

test('still shows the friends link when the private key cannot be loaded', async () => {
  getMyTree.mockRejectedValue(new Error('offline'))
  renderCreate()
  const user = await enterName('Аня')
  await start(user)
  await answerAll(user)
  expect(await screen.findByText(/\/t\/abcd1234/)).toBeInTheDocument()
  expect(screen.queryByText(/\/r\//)).not.toBeInTheDocument()
})
