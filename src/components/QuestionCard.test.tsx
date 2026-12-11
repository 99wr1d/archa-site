import { render, screen } from '@testing-library/react'
import QuestionCard from './QuestionCard'

test('renders an emoji picture next to each option text', () => {
  render(
    <QuestionCard
      text="Чай или кофе?"
      options={['Чай', 'Кофе', 'Какао', 'Воду']}
      icons={['🍵', '☕', '🍫', '💧']}
      selected={null}
      onSelect={() => {}}
    />,
  )
  const options = screen.getAllByTestId('option')
  expect(options).toHaveLength(4)
  expect(options[0]).toHaveTextContent('🍵')
  expect(options[0]).toHaveTextContent('Чай')
  expect(options[3]).toHaveTextContent('💧')
})

test('emoji is decorative: the button is still named by its text', () => {
  render(
    <QuestionCard text="?" options={['Чай', 'Кофе', 'Какао', 'Воду']} icons={['🍵', '☕', '🍫', '💧']} selected={null} onSelect={() => {}} />,
  )
  expect(screen.getByRole('button', { name: 'Чай' })).toBeInTheDocument()
})
