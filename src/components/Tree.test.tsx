import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Tree from './Tree'

const cy = (el: HTMLElement) => Number(el.querySelector('circle')!.getAttribute('cy'))

test('an ornament with a better score hangs higher than one with a worse score', () => {
  render(
    <Tree
      total={10}
      attempts={[
        { id: 'a', friend_name: 'Низ', score: 2 },
        { id: 'b', friend_name: 'Верх', score: 9 },
      ]}
    />,
  )
  const [low, high] = screen.getAllByTestId('ornament')
  expect(cy(high)).toBeLessThan(cy(low))
})

test('the tooltip shows the score out of the quiz length', () => {
  render(<Tree total={15} attempts={[{ id: 'a', friend_name: 'Боря', score: 12 }]} />)
  expect(screen.getByText('Боря — 12/15')).toBeInTheDocument()
})

test('with a few friends every name is written on the tree', () => {
  render(
    <Tree
      total={10}
      attempts={[
        { id: 'a', friend_name: 'Маша', score: 4 },
        { id: 'b', friend_name: 'Петя', score: 8 },
      ]}
    />,
  )
  expect(screen.getByTestId('label-a')).toHaveTextContent('Маша')
  expect(screen.getByTestId('label-b')).toHaveTextContent('Петя')
})

test('a long name is shortened on the tree', () => {
  render(<Tree total={10} attempts={[{ id: 'a', friend_name: 'Александрина-Виктория', score: 4 }]} />)
  const text = screen.getByTestId('label-a').textContent!
  expect(text.length).toBeLessThanOrEqual(9)
  expect(text.endsWith('…')).toBe(true)
})

test('on a crowded tree names appear only for the tapped ornament', async () => {
  const attempts = Array.from({ length: 30 }, (_, i) => ({ id: `f${i}`, friend_name: `Друг${i}`, score: i % 11 }))
  render(<Tree total={10} attempts={attempts} />)
  expect(screen.queryByTestId('label-f3')).toBeNull()
  await userEvent.click(screen.getAllByTestId('ornament')[3])
  expect(screen.getByTestId('label-f3')).toHaveTextContent('Друг3')
})
