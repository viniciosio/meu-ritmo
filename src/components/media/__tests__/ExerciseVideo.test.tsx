import { beforeAll, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ExerciseVideo } from '../ExerciseVideo'
import { mediaFor } from '@/catalog/exerciseMedia'

beforeAll(() => {
  window.matchMedia ||= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
})

describe('ExerciseVideo', () => {
  it('sem mídia: avisa e manda seguir o texto', () => {
    render(<ExerciseVideo exerciseName="Teste" primary={[]} secondary={[]} />)
    expect(screen.getByText('Vídeo de execução indisponível')).toBeTruthy()
  })

  it('animação própria: crédito e aviso de rascunho até a revisão profissional', () => {
    const media = mediaFor('leg_curl')
    expect(media?.kind).toBe('video')
    render(<ExerciseVideo media={media} exerciseName="Mesa flexora" primary={['hamstrings']} secondary={[]} />)
    expect(screen.getByText(/Vídeo: Meu Ritmo \(animação própria\) · Própria — gerada por código · execução ainda não revisada por profissional/)).toBeTruthy()
  })
})
