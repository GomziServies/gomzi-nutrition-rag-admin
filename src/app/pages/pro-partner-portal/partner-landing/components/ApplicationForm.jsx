import React, { useEffect, useMemo, useState } from "react";
import {
  fetchReferrer,
  normalizePhoneInput,
  sendInquiryOtp,
  submitApplication,
  verifyInquiryOtp,
} from "../services/api";
import { CONTACT } from "../constants/content";
import { ArrowIcon, CheckIcon } from "./common/Icons";
import CustomSelect from "./common/CustomSelect";

const CLIENT_RANGE_OPTIONS = [
  { value: "1-10", label: "1–10 clients" },
  { value: "11-25", label: "11–25 clients" },
  { value: "26-50", label: "26–50 clients" },
  { value: "50+", label: "50+ clients" },
];

const CERTIFIED_OPTIONS = [
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

/**
 * Reusable Form Field Wrapper with Clean Elevated Label
 */
export function Field({ label, htmlFor, required, children, helper, className = "" }) {
  return (
    <div className={`gz-field-group ${className}`}>
      <label className="gz-field-label" htmlFor={htmlFor}>
        <span>{label}</span>
        {required && (
          <span className="gz-required" title="Required field">
            {" "}
            *
          </span>
        )}
      </label>
      <div className="gz-field-control">{children}</div>
      {helper && <span className="gz-field-helper">{helper}</span>}
    </div>
  );
}

export default function ApplicationForm({ refCode: refCodeProp, sourceParam: sourceParamProp, initialReferrer = null } = {}) {
  const { refCode, sourceParam } = useMemo(() => {
    const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const urlRef = searchParams ? (searchParams.get("ref") || searchParams.get("ref_code") || "").trim() : "";
    const urlSource = searchParams ? (searchParams.get("source") || "").trim() : "";
    return {
      refCode: String(refCodeProp || urlRef || "").trim(),
      sourceParam: String(sourceParamProp || urlSource || "").trim(),
    };
  }, [refCodeProp, sourceParamProp]);

  const [currentStep, setCurrentStep] = useState(1);
  const [referrer, setReferrer] = useState(initialReferrer);

  // Step 1 fields: Full name, Email, WhatsApp number, City
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");

  // Step 2 fields: Instagram handle, Certified (Yes/No), Institute (if Yes), Clients count, Agree
  const [instagram, setInstagram] = useState("");
  const [certified, setCertified] = useState("");
  const [institute, setInstitute] = useState("");
  const [clientsRange, setClientsRange] = useState("");
  const [agree, setAgree] = useState(false);

  // Submission & Email OTP modal state
  const [status, setStatus] = useState("idle"); // 'idle' | 'sending_otp' | 'sending' | 'done' | 'error'
  const [errorMessage, setErrorMessage] = useState("");
  const [submittedInfo, setSubmittedInfo] = useState(null);

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [verificationId, setVerificationId] = useState("");
  const [otpValue, setOtpValue] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpInfo, setOtpInfo] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (initialReferrer) setReferrer(initialReferrer);
  }, [initialReferrer]);

  useEffect(() => {
    let cancelled = false;
    if (!refCode || initialReferrer) return undefined;
    fetchReferrer(refCode).then((found) => {
      if (!cancelled && found) setReferrer(found);
    });
    return () => {
      cancelled = true;
    };
  }, [refCode, initialReferrer]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const validateStep1 = () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhoneInput(phone);
    const cleanCity = city.trim();

    if (!cleanName) {
      setStatus("error");
      setErrorMessage("Please enter your full name.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setStatus("error");
      setErrorMessage("Please enter a valid email address.");
      return false;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setStatus("error");
      setErrorMessage("Please enter a valid 10-digit WhatsApp / mobile number.");
      return false;
    }
    if (!cleanCity) {
      setStatus("error");
      setErrorMessage("Please enter your city.");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!certified) {
      setStatus("error");
      setErrorMessage("Please select whether you are a certified trainer (Yes or No).");
      return false;
    }
    if (certified === "Yes" && !institute.trim()) {
      setStatus("error");
      setErrorMessage("Please enter your certifying institute.");
      return false;
    }
    if (!clientsRange) {
      setStatus("error");
      setErrorMessage("Please select how many clients you train now.");
      return false;
    }
    if (!agree) {
      setStatus("error");
      setErrorMessage("Please agree to the declaration before submitting.");
      return false;
    }
    return true;
  };

  const handleContinue = (e) => {
    e.preventDefault();
    if (!validateStep1()) return;
    setStatus("idle");
    setErrorMessage("");
    setCurrentStep(2);
    const section = document.getElementById("apply");
    section?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  const handleBack = (e) => {
    e.preventDefault();
    setStatus("idle");
    setErrorMessage("");
    setCurrentStep(1);
  };

  const resetForm = () => {
    setCurrentStep(1);
    setName("");
    setEmail("");
    setPhone("");
    setCity("");
    setInstagram("");
    setCertified("");
    setInstitute("");
    setClientsRange("");
    setAgree(false);
    setVerificationId("");
    setOtpValue("");
    setOtpError("");
    setOtpInfo("");
    setIsOtpVerified(false);
    setShowOtpModal(false);
    setResendCooldown(0);
    setErrorMessage("");
    setSubmittedInfo(null);
    setStatus("idle");
  };

  const executeSubmit = async (verifiedId) => {
    setStatus("sending");
    setErrorMessage("");

    try {
      const cleanName = name.trim();
      const res = await submitApplication({
        name: cleanName,
        email: email.trim().toLowerCase(),
        phone: normalizePhoneInput(phone),
        city: city.trim(),
        instagram: instagram.trim(),
        certified,
        institute: certified === "Yes" ? institute.trim() : "",
        clients_range: clientsRange,
        ref: refCode || undefined,
        source: sourceParam || undefined,
        verification_id: verifiedId || verificationId || undefined,
        email_verified: true,
      });

      setSubmittedInfo({
        id: res?.lead?.id,
        name: cleanName,
        referrerName: res?.referrer?.name || referrer?.name || "",
      });
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err?.message ||
          `We couldn’t send your application. Check your internet connection and try again, or call us on ${CONTACT.phone}.`
      );
    }
  };

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim() || "Applicant";

    setSendingOtp(true);
    setStatus("sending_otp");
    setOtpError("");
    setOtpInfo("");

    try {
      const res = await sendInquiryOtp({ email: cleanEmail, name: cleanName });
      if (!res?.verification_id) {
        throw new Error("Did not receive verification ID from server.");
      }
      setVerificationId(res.verification_id);
      setOtpValue(res.dev_otp || "");
      setResendCooldown(60);
      setShowOtpModal(true);
      setStatus("idle");
      setOtpInfo(
        res.dev_otp
          ? `Dev mode OTP pre-filled: ${res.dev_otp}`
          : `6-digit OTP sent to ${cleanEmail}`
      );
      return true;
    } catch (err) {
      const msg =
        err?.message ||
        "Failed to send OTP to your email. Please check your email address and try again.";
      setStatus("error");
      setErrorMessage(msg);
      setOtpError(msg);
      return false;
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (verifyingOtp) return;

    const trimmedOtp = otpValue.trim();
    if (!trimmedOtp || trimmedOtp.length < 4) {
      setOtpError("Please enter the complete 6-digit OTP code.");
      return;
    }
    if (!verificationId) {
      setOtpError("Session expired. Please request a new OTP.");
      return;
    }

    setVerifyingOtp(true);
    setOtpError("");

    try {
      await verifyInquiryOtp({ verification_id: verificationId, otp: trimmedOtp });
      setIsOtpVerified(true);
      setShowOtpModal(false);
      await executeSubmit(verificationId);
    } catch (err) {
      setOtpError(err?.message || "Invalid or expired OTP. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === "sending" || sendingOtp) return;
    if (!validateStep1() || !validateStep2()) return;

    if (isOtpVerified && verificationId) {
      await executeSubmit(verificationId);
      return;
    }

    await handleSendOtp();
  };

  return (
    <section id="apply" className="gz-bg-cream gz-form-section">
      <div className="gz-form-wrap gz-section">
        <div className="gz-center">
          <div className="gz-eyebrow">Direct Manufacturing Access</div>
          <h2 className="gz-h2">Become a RAG Pro Partner</h2>
          <p className="gz-lead">
            Takes 1 minute. Profiles are verified within 24 hours. Unlock direct manufacturer pricing, custom client tracking coupons, and 40–55% margins.
          </p>

          <div className="gz-form-trust-strip">
            <div className="gz-trust-pill">
              <span className="gz-trust-icon">⚡</span>
              <span>
                <strong>24-Hour</strong> Fast Track Review
              </span>
            </div>
            <div className="gz-trust-pill">
              <span className="gz-trust-icon">🔒</span>
              <span>
                <strong>Zero Stock</strong> Investment
              </span>
            </div>
            <div className="gz-trust-pill">
              <span className="gz-trust-icon">🏷️</span>
              <span>
                <strong>Manufacturing Rates</strong> Direct
              </span>
            </div>
            <div className="gz-trust-pill">
              <span className="gz-trust-icon">🛡️</span>
              <span>
                <strong>Email OTP</strong> Verified
              </span>
            </div>
          </div>
        </div>

        {status === "done" ? (
          <div className="gz-card gz-success-card" role="status">
            <div className="gz-success-icon-wrap">
              <CheckIcon size={40} stroke="#fff" />
            </div>
            <h3>
              Application Submitted!
              {submittedInfo?.id ? ` (Ref #${submittedInfo.id})` : ""}
            </h3>
            <p>
              Thank you, <strong>{submittedInfo?.name}</strong>! Your email is verified and your RAG Pro Partner application has been received.
              {submittedInfo?.referrerName
                ? ` Referred through ${submittedInfo.referrerName}.`
                : ""}
            </p>
            <div className="gz-success-callout">
              <strong>What happens next?</strong>
              <span>
                1. Our partner team calls you to verify your coaching profile.
                <br />
                2. We collect your KYC and bank/UPI payout details.
                <br />
                3. You receive an OTP agreement link by email to activate your coupon code and Partner Panel.
              </span>
            </div>
            <button
              type="button"
              className="gz-btn gz-btn-outline"
              onClick={resetForm}
            >
              Submit another application
            </button>
          </div>
        ) : (
          <div className="gz-form-portal-card">
            {/* 2-Step Wizard Header */}
            <div className="gz-portal-stepper">
              <div
                className="gz-stepper-progress-line"
                style={{
                  width: currentStep === 1 ? "50%" : "100%",
                }}
              />

              <button
                type="button"
                className={`gz-stepper-tab${currentStep >= 1 ? " is-active" : ""}${currentStep > 1 ? " is-done" : ""}`}
                onClick={() => {
                  if (currentStep > 1) setCurrentStep(1);
                }}
              >
                <div className="gz-stepper-num">
                  {currentStep > 1 ? "✓" : "1"}
                </div>
                <div className="gz-stepper-meta">
                  <span className="gz-stepper-label">Step 01</span>
                  <span className="gz-stepper-title">Basic Details</span>
                </div>
              </button>

              <button
                type="button"
                className={`gz-stepper-tab${currentStep === 2 ? " is-active" : ""}`}
                disabled={currentStep < 2}
              >
                <div className="gz-stepper-num">2</div>
                <div className="gz-stepper-meta">
                  <span className="gz-stepper-label">Step 02</span>
                  <span className="gz-stepper-title">Coaching &amp; Verify</span>
                </div>
              </button>
            </div>

            <form
              className="gz-portal-form"
              onSubmit={handleSubmit}
              noValidate
            >
              {referrer && (
                <div className="gz-ref-banner">
                  Invited by <strong>{referrer.name}</strong> · RAG Pro Partner Team
                </div>
              )}

              {/* STEP 1: Full Name, Email, WhatsApp Number, City */}
              {currentStep === 1 && (
                <div id="gz-step-1" className="gz-portal-pane">
                  <div className="gz-step-headline">
                    <div className="gz-step-badge">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="gz-step-h3">1. Your Contact Details</h3>
                      <p className="gz-step-desc">
                        Enter your basic contact details to continue to your trainer profile.
                      </p>
                    </div>
                  </div>

                  <div className="gz-form-fields-wrap">
                    <div className="gz-grid-2">
                      <Field label="Full Name" htmlFor="gz-apply-name" required>
                        <input
                          id="gz-apply-name"
                          name="name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Your full name"
                          className="gz-input"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </Field>
                      <Field label="Email Address" htmlFor="gz-apply-email" required>
                        <input
                          id="gz-apply-email"
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="you@example.com"
                          className="gz-input"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (isOtpVerified) {
                              setIsOtpVerified(false);
                              setVerificationId("");
                            }
                          }}
                        />
                      </Field>
                    </div>

                    <div className="gz-grid-2">
                      <Field
                        label="WhatsApp Number"
                        htmlFor="gz-apply-phone"
                        required
                        helper="10-digit WhatsApp / mobile number for partner updates"
                      >
                        <input
                          id="gz-apply-phone"
                          name="phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          placeholder="10-digit WhatsApp number"
                          className="gz-input"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </Field>
                      <Field label="City" htmlFor="gz-apply-city" required>
                        <input
                          id="gz-apply-city"
                          name="city"
                          type="text"
                          required
                          autoComplete="address-level2"
                          placeholder="e.g. Surat, Mumbai, Delhi"
                          className="gz-input"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </Field>
                    </div>
                  </div>

                  {status === "error" && (
                    <div className="gz-error" role="alert">
                      {errorMessage}
                    </div>
                  )}

                  <div className="gz-wizard-footer">
                    <div className="gz-step-indicator-text">
                      Step 1 of 2 · Basic Details
                    </div>
                    <button
                      type="button"
                      className="gz-btn gz-btn-primary gz-step-btn"
                      onClick={handleContinue}
                    >
                      <span>Continue</span>
                      <ArrowIcon />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Instagram Handle, Certified Yes/No -> Institute, Clients Count, Agree, Submit */}
              {currentStep === 2 && (
                <div id="gz-step-2" className="gz-portal-pane">
                  <div className="gz-step-headline">
                    <div className="gz-step-badge">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="8" r="7" />
                        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="gz-step-h3">2. Coaching &amp; Certification</h3>
                      <p className="gz-step-desc">
                        Share your Instagram, certification, and active client count. Email OTP is verified on submit.
                      </p>
                    </div>
                  </div>

                  <div className="gz-form-fields-wrap">
                    <div className="gz-grid-2">
                      <Field label="Instagram Handle (Optional)" htmlFor="gz-apply-instagram">
                        <input
                          id="gz-apply-instagram"
                          name="instagram"
                          type="text"
                          placeholder="@yourhandle"
                          className="gz-input"
                          value={instagram}
                          onChange={(e) => setInstagram(e.target.value)}
                        />
                      </Field>
                      <Field label="How many clients do you train now?" required>
                        <CustomSelect
                          name="clients_range"
                          required
                          placeholder="Select active client count"
                          value={clientsRange}
                          onChange={setClientsRange}
                          options={CLIENT_RANGE_OPTIONS}
                        />
                      </Field>
                    </div>

                    <div className="gz-grid-2">
                      <Field label="Are you certified?" required>
                        <CustomSelect
                          name="certified"
                          required
                          placeholder="Yes or No"
                          value={certified}
                          onChange={(val) => {
                            setCertified(val);
                            if (val !== "Yes") setInstitute("");
                          }}
                          options={CERTIFIED_OPTIONS}
                        />
                      </Field>
                      {certified === "Yes" && (
                        <Field label="Certifying Institute" htmlFor="gz-apply-institute" required>
                          <input
                            id="gz-apply-institute"
                            name="institute"
                            type="text"
                            required
                            placeholder="e.g. FGIIT, K11, ACE, ISSA"
                            className="gz-input"
                            value={institute}
                            onChange={(e) => setInstitute(e.target.value)}
                          />
                        </Field>
                      )}
                    </div>
                  </div>

                  <div className="gz-consent-box">
                    <label className="gz-consent-label">
                      <input
                        name="consent"
                        type="checkbox"
                        checked={agree}
                        onChange={(e) => setAgree(e.target.checked)}
                        className="gz-checkbox"
                      />
                      <span>
                        <strong>Agree &amp; Declaration:</strong> I confirm these details are accurate and allow RAG Strength &amp; Nutrition to contact me regarding the Pro Partner Program.
                      </span>
                    </label>
                  </div>

                  {status === "error" && (
                    <div className="gz-error" role="alert">
                      {errorMessage ||
                        `We couldn’t send your application. Check your connection or call us at ${CONTACT.phone}.`}
                    </div>
                  )}

                  <div className="gz-wizard-footer">
                    <button
                      type="button"
                      className="gz-btn gz-btn-outline gz-step-back-btn"
                      onClick={handleBack}
                      disabled={status === "sending" || sendingOtp}
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      className="gz-btn gz-btn-primary gz-step-submit-btn"
                      disabled={status === "sending" || sendingOtp}
                    >
                      {status === "sending" ? (
                        <span className="gz-submitting-spin">
                          Submitting Application…
                        </span>
                      ) : sendingOtp ? (
                        <span className="gz-submitting-spin">
                          Sending Verification OTP…
                        </span>
                      ) : (
                        <>
                          <span>Submit Application</span>
                          <ArrowIcon />
                        </>
                      )}
                    </button>
                  </div>

                  <div className="gz-security-note">
                    <span>
                      🔒 Email OTP Verified • Your details are reviewed by RAG Partner managers.
                    </span>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </div>

      {/* Email OTP Verification Modal */}
      {showOtpModal && (
        <div
          className="gz-otp-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gz-otp-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !verifyingOtp) {
              setShowOtpModal(false);
            }
          }}
        >
          <div className="gz-otp-modal">
            <button
              type="button"
              className="gz-otp-close"
              aria-label="Close OTP dialog"
              disabled={verifyingOtp}
              onClick={() => setShowOtpModal(false)}
            >
              ×
            </button>

            <div className="gz-otp-badge" aria-hidden="true">
              ✉
            </div>
            <h3 id="gz-otp-title" className="gz-otp-title">
              Verify Your Email Address
            </h3>
            <p className="gz-otp-sub">
              We&apos;ve sent a 6-digit OTP code to:
            </p>
            <div className="gz-otp-email-pill">{email.trim().toLowerCase()}</div>
            <p className="gz-otp-change">
              Wrong email?{" "}
              <button
                type="button"
                className="gz-otp-link"
                onClick={() => {
                  setShowOtpModal(false);
                  setCurrentStep(1);
                }}
              >
                Change in Step 1
              </button>
            </p>

            {otpInfo && <div className="gz-otp-info">{otpInfo}</div>}

            <form onSubmit={handleVerifyOtp}>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                placeholder="Enter 6-digit OTP"
                className="gz-otp-input"
                value={otpValue}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setOtpValue(val);
                  if (otpError) setOtpError("");
                }}
              />

              {otpError && (
                <div className="gz-otp-error" role="alert">
                  {otpError}
                </div>
              )}

              <button
                type="submit"
                className="gz-btn gz-btn-primary gz-otp-submit"
                disabled={verifyingOtp || otpValue.length < 4}
              >
                {verifyingOtp ? "Verifying OTP…" : "Verify & Submit Application →"}
              </button>
            </form>

            <div className="gz-otp-resend">
              <span>Didn&apos;t receive code?</span>{" "}
              {resendCooldown > 0 ? (
                <strong>Resend in {resendCooldown}s</strong>
              ) : (
                <button
                  type="button"
                  className="gz-otp-link"
                  disabled={sendingOtp}
                  onClick={handleSendOtp}
                >
                  {sendingOtp ? "Sending..." : "Resend OTP"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
