import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import ApplyPage from './ApplyPage'
import { ppRequest } from './api'
import { isProPartnerApplyLocation, isProPartnerPortalLocation } from './portalRouting'
import { AppRoutes } from '../../routing/AppRoutes'

jest.mock('../../constants/base_URL', () => ({
  FG_GROUP_BASE_URL: 'http://localhost:3005',
  FWG_BASE_URL: 'http://localhost:3005',
  GCS_BASE_URL: 'http://localhost:3005',
  FG_GROUP_FILE_BASE_URL: 'https://files.fggroup.in',
  PRO_PARTNER_PORTAL_URL: 'http://localhost:3000',
}))

jest.mock('../../App', () => {
  const { Outlet } = require('react-router-dom')
  return { App: () => <Outlet /> }
})

jest.mock('../../modules/auth', () => ({
  AuthPage: () => <div>Old Auth</div>,
  Logout: () => <div>Logout</div>,
  isProPartnerOnlyUser: () => false,
  syncAndRouteProPartnerUser: jest.fn(async () => false),
}))

jest.mock('../../modules/oAuthCallbacks', () => ({
  FacebookOAuthCallback: () => <div>OAuth</div>,
}))

jest.mock('../../pages/employee/components/AuthPage', () => ({ EmployeeAuthPage: () => <div>EmployeeAuth</div> }))
jest.mock('../../pages/fwg/auth/AuthPage', () => ({ PortalAuthPage: () => <div>PortalAuth</div> }))
jest.mock('../../pages/fwg/vesu-auth/AuthPage', () => ({ VesuMasterAuthPage: () => <div>VesuAuth</div> }))
jest.mock('../../pages/gomzi-medical/doctor/auth/AuthPage', () => ({ GomziMedicalDoctorAuthPage: () => <div>DocAuth</div> }))
jest.mock('../../pages/gomzi-medical/pharmacy/auth/AuthPage', () => ({ GomziMedicalPharmacyAuthPage: () => <div>PharmAuth</div> }))
jest.mock('../../pages/gomzi-nutrition-trainer/auth/AuthPage', () => ({ TrainerAuthPage: () => <div>TrainerAuth</div> }))
jest.mock('../../pages/gomzi-nutrition/auth/AuthPage', () => ({ NutritionAuthPage: () => <div>NutritionAuth</div> }))
jest.mock('../../pages/gomzi-nutrition/nutrition-login/AuthPage', () => ({ GomziNutritionLoginAuthPage: () => <div>GNAuth</div> }))
jest.mock('../../pages/master/auth/AuthPage', () => ({ MasterAuthPage: () => <div>MasterAuth</div> }))

jest.mock('../../routing/AccountPrivateRoutes', () => ({ AccountPrivateRoutes: () => null }))
jest.mock('../../routing/AdajanBranchPrivateRoutes', () => ({ __esModule: true, default: () => null }))
jest.mock('../../routing/AutomationPrivateRoutes', () => ({ AutomationPrivateRoutes: () => null }))
jest.mock('../../routing/EmployeePrivateRoutes', () => ({ EmployeePrivateRoutes: () => null }))
jest.mock('../../routing/FWGPrivateRoutes', () => ({ FWGPrivateRoutes: () => null }))
jest.mock('../../routing/FgiitPrivateRoutes', () => ({ FgiitPrivateRoutes: () => null }))
jest.mock('../../routing/FgiitTeleSalesPrivateRoutes', () => ({ FgiitTeleSalesPrivateRoutes: () => null }))
jest.mock('../../routing/FwgTeleSalesPrivateRoutes', () => ({ FwgTeleSalesPrivateRoutes: () => null }))
jest.mock('../../routing/GCSPrivateRoutes', () => ({ GCSPrivateRoutes: () => null }))
jest.mock('../../routing/GlsInvestorPrivateRoutes', () => ({ __esModule: true, default: () => null }))
jest.mock('../../routing/GomziMedicalDoctorPrivateRoutes', () => ({ GomziMedicalDoctorPrivateRoutes: () => null }))
jest.mock('../../routing/GomziMedicalPharmacyPrivateRoutes', () => ({ GomziMedicalPharmacyPrivateRoutes: () => null }))
jest.mock('../../routing/GomziMedicalPrivateRoutes', () => ({ GomziMedicalPrivateRoutes: () => null }))
jest.mock('../../routing/GomziNutritionPrivateRoutes', () => ({ GomziNutritionPrivateRoutes: () => <div>RAG Dashboard</div> }))
jest.mock('../../routing/GomziNutritionTeleSalesPrivateRoutes', () => ({ GomziNutritionTeleSalesPrivateRoutes: () => null }))
jest.mock('../../routing/HelixPrivateRoutes', () => ({ HelixPrivateRoutes: () => null }))
jest.mock('../../routing/HRPrivateRoutes', () => ({ HRPrivateRoutes: () => null }))
jest.mock('../../routing/InvestorPrivateRoutes', () => ({ __esModule: true, default: () => null }))
jest.mock('../../routing/MasterPrivateRoutes', () => ({ MasterPrivateRoutes: () => null }))
jest.mock('../../routing/MatricesPrivateRoute', () => ({ MatricesPrivateRoute: () => null }))
jest.mock('../../routing/TrainerPrivateRoutes', () => ({ TrainerPrivateRoutes: () => null }))

jest.mock('./api', () => {
  const actual = jest.requireActual('./api')
  return {
    ...actual,
    ppRequest: jest.fn(),
  }
})

let submittedPayloads: any[] = []

beforeAll(() => {
  Object.defineProperty(HTMLMediaElement.prototype, 'play', {
    configurable: true,
    value: jest.fn(() => Promise.resolve()),
  })
})

beforeEach(() => {
  jest.clearAllMocks()
  submittedPayloads = []
  localStorage.clear()
  ;(global as any).fetch = jest.fn(async (url: string, init?: any) => {
    const target = String(url)
    if (target.includes('/public/v1/product')) {
      return { ok: true, status: 200, json: async () => ({ status: 200, data: [] }) }
    }
    if (target.includes('/pro-partner/v1/apply') && (!init?.method || init.method === 'GET')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          referrer: { name: 'Yash Sales', role: 'sales', ref_code: 'RAG-YASH41' },
        }),
      }
    }
    if (target.includes('/public/v1/inquiry-otp/send')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 200, data: { verification_id: 'ver-123', dev_otp: '123456' } }),
      }
    }
    if (target.includes('/public/v1/inquiry-otp/verify')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 200, data: { verified: true } }),
      }
    }
    if (target.includes('/pro-partner/v1/apply') && init?.method === 'POST') {
      const parsed = JSON.parse(String(init.body || '{}'))
      submittedPayloads.push(parsed)
      return {
        ok: true,
        status: 201,
        json: async () => ({
          ok: true,
          lead: { id: 42, name: parsed.name, stage: 'new' },
          referrer: { name: 'Yash Sales', ref_code: parsed.ref || 'RAG-YASH41' },
        }),
      }
    }
    return { ok: false, status: 404, json: async () => ({}) }
  })
  ;(ppRequest as jest.Mock).mockImplementation(async (path: string) => {
    if (path.startsWith('apply')) {
      return {
        ok: true,
        status: 200,
        data: { ok: true, referrer: { name: 'Yash Sales', role: 'sales', ref_code: 'RAG-YASH41' } },
      }
    }
    return { ok: false, status: 404, data: {} }
  })
})

test('recognizes sales referral root links and apply routes as Pro Partner apply pages', () => {
  expect(isProPartnerApplyLocation('/', '?ref=yash')).toBe(true)
  expect(isProPartnerApplyLocation('/', '?ref=')).toBe(true)
  expect(isProPartnerApplyLocation('/apply', '?ref=yash')).toBe(true)
  expect(isProPartnerApplyLocation('/apply', '')).toBe(true)
  expect(isProPartnerApplyLocation('/pro-partner', '?ref=yash')).toBe(true)
  expect(isProPartnerApplyLocation('/pro-partner/apply', '')).toBe(true)
  expect(isProPartnerApplyLocation('/rag/pro-partner/apply', '')).toBe(true)
  expect(isProPartnerApplyLocation('/', '')).toBe(false)
  expect(isProPartnerPortalLocation('/', '?ref=yash')).toBe(true)
  expect(isProPartnerPortalLocation('/apply', '?ref=yash')).toBe(true)
})

test('AppRoutes opens new Partner Landing Apply page (not Login) when visiting /?ref=RAG-YASH41 or /apply?ref=RAG-YASH41', async () => {
  window.history.pushState({}, '', '/?ref=RAG-YASH41')
  const firstRender = render(<AppRoutes />)
  expect(
    await screen.findByRole('heading', { name: /Become a RAG Pro Partner/i }, { timeout: 5000 })
  ).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: /Sign in/i })).not.toBeInTheDocument()
  firstRender.unmount()

  window.history.pushState({}, '', '/apply?ref=RAG-YASH41')
  const secondRender = render(<AppRoutes />)
  expect(
    await screen.findByRole('heading', { name: /Become a RAG Pro Partner/i }, { timeout: 5000 })
  ).toBeInTheDocument()
  secondRender.unmount()

  // Also works when an admin/partner token is present in the browser
  localStorage.setItem('auth_fg_group', 'fake-token')
  window.history.pushState({}, '', '/?ref=RAG-YASH41')
  const authedRender = render(<AppRoutes />)
  expect(
    await screen.findByRole('heading', { name: /Become a RAG Pro Partner/i }, { timeout: 5000 })
  ).toBeInTheDocument()
  authedRender.unmount()

  // Plain root without ?ref= still redirects unauthenticated visitors to Login
  localStorage.clear()
  window.history.pushState({}, '', '/')
  render(<AppRoutes />)
  expect(await screen.findByRole('heading', { name: /Sign in/i })).toBeInTheDocument()
})

test('opens new 2-step + Email OTP Partner Landing Apply page for ?ref=RAG-YASH41 and attributes submission', async () => {
  render(
    <MemoryRouter initialEntries={['/apply?ref=RAG-YASH41']}>
      <Routes>
        <Route path='/apply/*' element={<ApplyPage />} />
      </Routes>
    </MemoryRouter>
  )

  expect(
    await screen.findByRole('heading', { name: /Become a RAG Pro Partner/i }, { timeout: 5000 })
  ).toBeInTheDocument()
  await waitFor(() => expect(screen.getAllByText(/Yash Sales/i).length).toBeGreaterThan(0))

  // Step 1: Full Name, Email, WhatsApp Number, City -> Continue
  fireEvent.change(screen.getByPlaceholderText(/Your full name/i), { target: { value: 'Coach Rohan' } })
  fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'rohan@example.com' } })
  fireEvent.change(screen.getByPlaceholderText(/10-digit WhatsApp number/i), { target: { value: '9876543210' } })
  fireEvent.change(screen.getByPlaceholderText(/e\.g\. Surat, Mumbai, Delhi/i), { target: { value: 'Surat' } })
  fireEvent.click(screen.getByRole('button', { name: /^Continue$/i }))

  // Step 2: Instagram, Certified Yes -> Institute, Clients Range, Agree -> Submit Application (triggers OTP)
  fireEvent.change(await screen.findByPlaceholderText(/@yourhandle/i), { target: { value: '@rohanfit' } })
  fireEvent.click(screen.getByRole('button', { name: /Yes or No/i }))
  fireEvent.click(screen.getByRole('option', { name: 'Yes' }))
  fireEvent.change(await screen.findByPlaceholderText(/e\.g\. FGIIT, K11, ACE, ISSA/i), {
    target: { value: 'FGIIT' },
  })
  fireEvent.click(screen.getByRole('button', { name: /Select active client count/i }))
  fireEvent.click(screen.getByRole('option', { name: '11–25 clients' }))
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: /Submit Application/i }))

  // OTP Modal opens with dev_otp prefilled -> Verify & Submit Application
  expect(await screen.findByRole('dialog')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /Verify & Submit Application/i }))

  await waitFor(() => expect(submittedPayloads.length).toBe(1))
  expect(submittedPayloads[0]).toEqual(
    expect.objectContaining({
      name: 'Coach Rohan',
      phone: '9876543210',
      email: 'rohan@example.com',
      city: 'Surat',
      instagram: '@rohanfit',
      clients_range: '11-25',
      certified: 'Yes',
      institute: 'FGIIT',
      ref: 'RAG-YASH41',
      verification_id: 'ver-123',
      email_verified: true,
      applied_from: 'gomzi-partner-landing',
    })
  )

  expect(await screen.findByText(/Application Submitted!/i)).toBeInTheDocument()
  expect(screen.getByText(/Referred through Yash Sales/i)).toBeInTheDocument()
})
