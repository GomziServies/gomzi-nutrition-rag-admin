import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AgreementPage from './AgreementPage'
import { ppRequest } from './api'

jest.mock('../../constants/base_URL', () => ({
  FG_GROUP_BASE_URL: 'http://localhost:3005',
  FWG_BASE_URL: 'http://localhost:3005',
  GCS_BASE_URL: 'http://localhost:3005',
  FG_GROUP_FILE_BASE_URL: 'https://files.fggroup.in',
  PRO_PARTNER_PORTAL_URL: 'http://localhost:3000',
}))

jest.mock('./api', () => {
  const actual = jest.requireActual('./api')
  return {
    ...actual,
    ppRequest: jest.fn(),
  }
})

const FULL_POLICY = `Pro Partner Program Agreement

1. Onboarding and Activation
1. The Partner fills the Pro Partner application form with accurate details.

2. Electronic Acceptance
By clicking "I Accept" and entering the OTP, the Partner confirms they have read these terms under the Information Technology Act, 2000.`

describe('AgreementPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders policy text, validates & sends OTP, opens OTP modal, and signs agreement', async () => {
    let signed = false
    ;(ppRequest as jest.Mock).mockImplementation(async (path: string, opts?: any) => {
      if (path === 'agreement/tok123' && !opts?.method) {
        return {
          ok: true,
          status: 200,
          data: {
            ok: true,
            state: signed ? 'signed' : 'open',
            otpPending: false,
            agr: {
              title: 'Pro Partner Program Agreement',
              version: 'rag-pro-partner-agreement-v1',
              body: FULL_POLICY,
              signed_at: signed ? '2026-12-01T05:00:00.000Z' : undefined,
              signed_name: signed ? 'Aarav Patel' : undefined,
              signed_email: signed ? 'aarav@example.com' : undefined,
            },
            lead: {
              name: 'Aarav Patel',
              email: 'aarav@example.com',
              masked_email: 'aa***l@example.com',
            },
          },
        }
      }
      if (path === 'agreement/tok123/send-otp' && opts?.method === 'POST') {
        return {
          ok: true,
          status: 200,
          data: {
            ok: true,
            dev_otp: '654321',
            masked_email: 'aa***l@example.com',
            message: '[DEV MODE] Verification code generated: 654321',
          },
        }
      }
      if (path === 'agreement/tok123/verify' && opts?.method === 'POST') {
        signed = true
        return {
          ok: true,
          status: 200,
          data: {
            ok: true,
            message: 'Agreement accepted! Your signed agreement PDF, login details, and coupon code have been emailed to you.',
          },
        }
      }
      return { ok: false, status: 404, data: {} }
    })

    render(
      <MemoryRouter initialEntries={['/agreement/tok123']}>
        <Routes>
          <Route path='/agreement/:token' element={<AgreementPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText(/Official Program Terms:/i)).toBeInTheDocument()
    expect(screen.getByText(/1. Onboarding and Activation/i)).toBeInTheDocument()
    expect(screen.getByText(/2. Electronic Acceptance/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /I Accept & Send 6-Digit OTP/i })).toBeInTheDocument()

    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)
    fireEvent.click(screen.getByRole('button', { name: /I Accept & Send 6-Digit OTP/i }))

    await waitFor(() =>
      expect(ppRequest).toHaveBeenCalledWith('agreement/tok123/send-otp', {
        method: 'POST',
        body: { agree: true, accepted_name: 'Aarav Patel' },
      })
    )

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText(/6-digit verification code/i)).toHaveValue('654321')

    fireEvent.click(screen.getByRole('button', { name: /Verify & Approve Agreement/i }))

    await waitFor(() =>
      expect(ppRequest).toHaveBeenCalledWith('agreement/tok123/verify', {
        method: 'POST',
        body: { otp: '654321', agree: true, accepted_name: 'Aarav Patel' },
      })
    )

    expect(await screen.findByText(/Download Signed Agreement \(PDF\)/i)).toBeInTheDocument()
  })

  test('renders clear message when agreement link is expired or replaced', async () => {
    ;(ppRequest as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      data: {
        ok: true,
        state: 'expired',
        agr: null,
        lead: null,
      },
    })

    render(
      <MemoryRouter initialEntries={['/agreement/expired-tok']}>
        <Routes>
          <Route path='/agreement/:token' element={<AgreementPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText(/Agreement Link Unavailable/i)).toBeInTheDocument()
    expect(screen.getByText(/This agreement link has expired/i)).toBeInTheDocument()
  })
})
