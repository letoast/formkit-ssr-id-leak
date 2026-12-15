/**
 * Isolates the FormKit core race: module-level `idCount` is shared across
 * concurrent async work (same shape as overlapping Nuxt SSR requests).
 */
import { createNode, resetCount } from '@formkit/core'
import { beforeEach, describe, expect, it } from 'vitest'

async function fakeSsrRequest(nodeCount: number): Promise<string[]> {
  const ids: string[] = []
  for (let i = 0; i < nodeCount; i++) {
    const node = createNode({ props: { type: 'text' } })
    ids.push(String(node.props.id))
    await new Promise<void>(resolve => setImmediate(resolve))
  }
  return ids
}

function sequentialIds(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `input_${i}`)
}

describe('FormKit createNode idCount under concurrency', () => {
  beforeEach(() => {
    resetCount()
  })

  it('is deterministic when requests run sequentially with resetCount between them', async () => {
    const first = await fakeSsrRequest(5)
    resetCount()
    const second = await fakeSsrRequest(5)
    expect(first).toEqual(sequentialIds(5))
    expect(second).toEqual(sequentialIds(5))
  })

  it('leaks idCount across concurrent requests when resetCount only runs after both finish', async () => {
    const [a, b] = await Promise.all([fakeSsrRequest(5), fakeSsrRequest(5)])
    const aOk = JSON.stringify(a) === JSON.stringify(sequentialIds(5))
    const bOk = JSON.stringify(b) === JSON.stringify(sequentialIds(5))

    expect(
      aOk && bOk,
      `expected shared-counter leak; got a=${JSON.stringify(a)} b=${JSON.stringify(b)}`,
    ).toBe(false)

    const mins = [a, b].map(ids =>
      Math.min(...ids.map(id => Number(id.replace(/^input_/, '')))),
    )
    expect(Math.max(...mins)).toBeGreaterThan(0)
  })
})
