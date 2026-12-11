import { describe, expect, it } from 'vitest'
import {
  SYNTAX_DEV_URL,
  SYNTAX_STUDY_URL,
  readSurface,
  syntaxDoorUrl,
  syntaxStudyUrl,
  writeSurface,
} from '../src/lib/accountSurface'

function memory() {
  const bag = new Map<string, string>()
  return {
    getItem: (key: string) => bag.get(key) ?? null,
    setItem: (key: string, value: string) => {
      bag.set(key, value)
    },
  }
}

describe('account surface', () => {
  it('opens on this canvas until someone picks Syntax', () => {
    const storage = memory()
    expect(readSurface(storage)).toBe('canvas')
    writeSurface('syntax', storage)
    expect(readSurface(storage)).toBe('syntax')
    writeSurface('canvas', storage)
    expect(readSurface(storage)).toBe('canvas')
  })

  it('opens the public study app unless a build names another http(s) address', () => {
    expect(syntaxStudyUrl(undefined)).toBe(SYNTAX_STUDY_URL)
    expect(syntaxStudyUrl('  ')).toBe(SYNTAX_STUDY_URL)
    expect(syntaxStudyUrl('javascript:alert(1)')).toBe(SYNTAX_STUDY_URL)
    expect(syntaxStudyUrl('not a url')).toBe(SYNTAX_STUDY_URL)
    expect(syntaxStudyUrl('https://study.example/library')).toBe('https://study.example/library')
  })

  it('sends the dev site back to Syntax dev, and a named address wins', () => {
    expect(syntaxDoorUrl(undefined, true)).toBe(SYNTAX_DEV_URL)
    expect(syntaxDoorUrl('  ', true)).toBe(SYNTAX_DEV_URL)
    expect(syntaxDoorUrl(undefined, false)).toBe(SYNTAX_STUDY_URL)
    expect(syntaxDoorUrl('https://study.example/library', true)).toBe('https://study.example/library')
  })

  it('treats a broken store as this canvas', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => undefined,
    }
    expect(readSurface(storage)).toBe('canvas')
  })
})
