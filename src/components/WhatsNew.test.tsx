import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { labels } from '../labels'
import { clearDb, renderApp } from '../test/renderApp'
import { WHATS_NEW_ID, WHATS_NEW_STORAGE_KEY } from '../whatsNew'
import { ToastProvider } from './Toast'
import { WhatsNewPrompt } from './WhatsNew'

const prompt = () =>
  render(
    <ToastProvider>
      <WhatsNewPrompt />
    </ToastProvider>,
  )

describe('Vidéo des nouveautés (lot 19)', () => {
  beforeEach(async () => {
    localStorage.clear()
    await clearDb()
  })

  it('première ouverture : proposition ; « Plus tard » → message, et plus rien ensuite', async () => {
    const { unmount } = prompt()
    expect(screen.getByRole('dialog', { name: labels.whatsNew.title })).toHaveTextContent(
      labels.whatsNew.text,
    )
    await userEvent.click(screen.getByRole('button', { name: labels.whatsNew.later }))
    expect(await screen.findByRole('status')).toHaveTextContent(labels.whatsNew.laterToast)
    expect(screen.queryByRole('dialog', { name: labels.whatsNew.title })).toBeNull()
    expect(localStorage.getItem(WHATS_NEW_STORAGE_KEY)).toBe(WHATS_NEW_ID)
    unmount()
    prompt()
    expect(screen.queryByRole('dialog', { name: labels.whatsNew.title })).toBeNull()
  })

  it('« Voir la vidéo » : lecteur plein écran, fermable', async () => {
    prompt()
    await userEvent.click(screen.getByRole('button', { name: labels.whatsNew.watch }))
    const player = screen.getByRole('dialog', { name: labels.whatsNew.video })
    expect(player.querySelector('video')?.getAttribute('src')).toMatch(/nouveautes\.mp4$/)
    await userEvent.click(screen.getByRole('button', { name: labels.whatsNew.close }))
    expect(screen.queryByRole('dialog', { name: labels.whatsNew.video })).toBeNull()
  })

  it('Plus › Nouveautés ouvre la vidéo', async () => {
    renderApp('/plus')
    await userEvent.click(await screen.findByRole('button', { name: /Nouveautés/ }))
    expect(screen.getByRole('dialog', { name: labels.whatsNew.video })).toBeInTheDocument()
  })
})
