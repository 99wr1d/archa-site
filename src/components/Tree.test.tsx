import { render, screen } from '@testing-library/react'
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
