"""Brevo email service for AIIC IVP Portal OTP and notifications."""
import logging
from typing import Optional
from app.config import settings

logger = logging.getLogger(__name__)

_brevo_client = None


def _get_brevo_client():
    global _brevo_client
    if _brevo_client is not None:
        return _brevo_client
    if not settings.BREVO_API_KEY:
        logger.warning("BREVO_API_KEY not set — email sending will be logged only.")
        return None
    try:
        import brevo
        client = brevo.Brevo(
            api_key=settings.BREVO_API_KEY,
        )
        _brevo_client = client.transactional_emails
        logger.info("Brevo client initialized")
    except Exception as e:
        logger.warning(f"Brevo init failed: {e}")
        return None
    return _brevo_client


def send_email(to_email: str, subject: str, body_html: str, to_name: str = "") -> bool:
    """
    Send an email via Brevo. Returns True if sent successfully.
    Returns False if Brevo is not configured or sending fails.
    """
    client = _get_brevo_client()
    if client is None:
        logger.warning(f"[EMAIL NOT SENT] Brevo not configured — To: {to_email} | Subject: {subject}")
        return False

    try:
        import brevo
        sender = brevo.transactional_emails.SendTransacEmailRequestSender(
            name=settings.BREVO_SENDER_NAME,
            email=settings.BREVO_SENDER_EMAIL,
        )
        to_item = brevo.transactional_emails.SendTransacEmailRequestToItem(
            email=to_email,
            name=to_name,
        )
        client.send_transac_email(
            sender=sender,
            to=[to_item],
            subject=subject,
            html_content=body_html,
        )
        logger.info(f"Email sent to {to_email}: {subject}")
        return True
    except Exception as e:
        logger.error(f"Brevo send failed: {e}")
        return False


def send_otp_email(to_email: str, code: str, to_name: str = "") -> bool:
    subject = "Your IVP Verification Code"
    body = f"""
    <h2>IVP Application Portal — Verification Code</h2>
    <p>Hello {to_name or 'Applicant'},</p>
    <p>Your 6-digit verification code is:</p>
    <div style="font-size:24px; font-weight:bold; letter-spacing:4px; background:#f2f2f2; padding:12px; display:inline-block; border-radius:6px;">
        {code}
    </div>
    <p>This code expires in 10 minutes. Do not share it with anyone.</p>
    <p>— Arifa Innovation & Incubation Council</p>
    """
    return send_email(to_email, subject, body, to_name)


def send_application_submitted(to_email: str, app_id: str, title: str, voucher: str, mentor: str, to_name: str = "") -> bool:
    subject = f"Application Submitted: {app_id}"
    body = f"""
    <h2>IVP Application Submitted</h2>
    <p>Hello {to_name or 'Applicant'},</p>
    <p>Your proposal <strong>"{title}"</strong> ({voucher}) has been submitted and queued for AI originality verification.</p>
    <p><strong>Assigned Mentor:</strong> {mentor}</p>
    <p>Application ID: <code>{app_id}</code></p>
    <p>— Arifa Innovation & Incubation Council</p>
    """
    return send_email(to_email, subject, body, to_name)


def send_application_returned(to_email: str, app_id: str, title: str, mentor_notes: str, to_name: str = "") -> bool:
    subject = f"Application Returned for Revision: {app_id}"
    body = f"""
    <h2>IVP Application Returned</h2>
    <p>Hello {to_name or 'Applicant'},</p>
    <p>Your proposal <strong>"{title}"</strong> has been returned for revision by your mentor.</p>
    <p><strong>Mentor feedback:</strong> {mentor_notes}</p>
    <p>Application ID: <code>{app_id}</code></p>
    <p>Please log in to the applicant portal to revise and resubmit.</p>
    <p>— Arifa Innovation & Incubation Council</p>
    """
    return send_email(to_email, subject, body, to_name)


def send_evaluation_complete(to_email: str, app_id: str, title: str, total: int, to_name: str = "") -> bool:
    subject = f"Application Evaluated: {app_id} — Score {total}/100"
    body = f"""
    <h2>IVP Application Evaluated</h2>
    <p>Hello {to_name or 'Applicant'},</p>
    <p>Your proposal <strong>"{title}"</strong> has been evaluated by the Admin team.</p>
    <p><strong>Total Score:</strong> {total} / 100</p>
    <p>Application ID: <code>{app_id}</code></p>
    <p>— Arifa Innovation & Incubation Council</p>
    """
    return send_email(to_email, subject, body, to_name)


def send_application_flagged(to_email: str, app_id: str, title: str, ai_pct: int, resubmit_link: str, to_name: str = "") -> bool:
    subject = f"Application Flagged — AI Content Detected: {app_id}"
    body = f"""
    <h2>IVP Application — AI Content Flagged</h2>
    <p>Hello {to_name or 'Applicant'},</p>
    <p>Your proposal <strong>"{title}"</strong> has been flagged by our AI originality check.</p>
    <p><strong>AI Content Percentage:</strong> {ai_pct}% (threshold: < 15%)</p>
    <p>Your application has been marked as <strong>"Flagged (High AI)"</strong> and cannot proceed for mentor review.</p>
    <p>You may <strong>revise and resubmit</strong> your proposal by visiting the link below:</p>
    <p><a href="{resubmit_link}" style="background:#0f766e;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">Resubmit Proposal</a></p>
    <p>Application ID: <code>{app_id}</code></p>
    <p>— Arifa Innovation & Incubation Council</p>
    """
    return send_email(to_email, subject, body, to_name)


def send_application_approved_admin(to_email: str, app_id: str, title: str, score: int, to_name: str = "") -> bool:
    subject = f"Application Approved by Admin: {app_id}"
    body = f"""
    <h2>IVP Application Approved</h2>
    <p>Hello {to_name or 'Applicant'},</p>
    <p>Congratulations! Your proposal <strong>"{title}"</strong> has been <strong>approved</strong> by the AIIC Admin team.</p>
    <p><strong>Final Score:</strong> {score} / 100</p>
    <p>Application ID: <code>{app_id}</code></p>
    <p>You will be contacted regarding next steps for your Innovation Voucher Programme funding.</p>
    <p>— Arifa Innovation & Incubation Council</p>
    """
    return send_email(to_email, subject, body, to_name)
