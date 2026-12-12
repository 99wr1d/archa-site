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
  expect(text.length).toBeLessThanOrEqual(10)
  expect(text.endsWith('…')).toBe(true)
})

test('on a crowded tree names appear only for the tapped ornament', async () => {
  const attempts = Array.from({ length: 30 }, (_, i) => ({
    id: `f${i}`,
    friend_name: `Друг${i}`,
    score: i % 11,
  }))
  render(<Tree total={10} attempts={attempts} />)
  expect(screen.queryByTestId('label-f3')).toBeNull()
  await userEvent.click(screen.getAllByTestId('ornament')[3])
  expect(screen.getByTestId('label-f3')).toHaveTextContent('Друг3')
})

test('the name sits inside its ornament', () => {
  render(<Tree total={10} attempts={[{ id: 'a', friend_name: 'Маша', score: 4 }]} />)
  const g = screen.getByTestId('ornament')
  const cx = g.querySelector('circle')!.getAttribute('cx')
  expect(screen.getByTestId('label-a').getAttribute('x')).toBe(cx)
  const cy = Number(g.querySelector('circle')!.getAttribute('cy'))
  const baseline = Number(screen.getByTestId('label-a').getAttribute('y'))
  expect(Math.abs(baseline - cy)).toBeLessThan(6)
})

test('zoom buttons make the tree bigger and smaller', async () => {
  render(<Tree total={10} attempts={[{ id: 'a', friend_name: 'Маша', score: 4 }]} />)
  const svg = screen.getByRole('img', { name: 'Новогодняя ёлка' })
  const before = parseFloat(svg.style.width)
  await userEvent.click(screen.getByRole('button', { name: 'Приблизить' }))
  expect(parseFloat(svg.style.width)).toBeGreaterThan(before)
  await userEvent.click(screen.getByRole('button', { name: 'Отдалить' }))
  await userEvent.click(screen.getByRole('button', { name: 'Отдалить' }))
  expect(parseFloat(svg.style.width)).toBeLessThanOrEqual(before)
})

test('zoom buttons can be hidden for the small demo tree', () => {
  render(<Tree total={10} zoomable={false} attempts={[{ id: 'a', friend_name: 'Маша', score: 4 }]} />)
  expect(screen.queryByRole('button', { name: 'Приблизить' })).toBeNull()
})
