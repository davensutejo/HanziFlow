/* HanziFlow 1000 — Dedicated Password Reset & Firebase Auth Action Handler */
(function (HF) {
  'use strict';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function safeContinueUrl(raw) {
    if (!raw) return './?auth=signin';
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.origin === window.location.origin) {
        return parsed.pathname + parsed.search + parsed.hash;
      }
    } catch (e) { /* fall back to local sign-in */ }
    return './?auth=signin';
  }

  function boot() {
    const badgeEl = document.getElementById('page-badge');
    const titleEl = document.getElementById('page-title');
    const subEl = document.getElementById('page-sub');
    const errBox = document.getElementById('reset-error');
    const loadingBox = document.getElementById('reset-loading');
    const expiredActions = document.getElementById('reset-expired-actions');
    const showReqBtn = document.getElementById('btn-show-request');
    const googleNote = document.getElementById('google-note');

    const reqForm = document.getElementById('reset-form');
    const emailInput = document.getElementById('reset-email');
    const reqSubmit = document.getElementById('reset-submit');
    const reqSuccess = document.getElementById('reset-success');
    const sentEmailEl = document.getElementById('reset-sent-email');
    const againBtn = document.getElementById('btn-reset-again');

    const confirmForm = document.getElementById('confirm-form');
    const newPassInput = document.getElementById('new-pass');
    const confirmPassInput = document.getElementById('confirm-pass');
    const togglePassBtn = document.getElementById('btn-toggle-pass');
    const confirmSubmit = document.getElementById('confirm-submit');
    const confirmSuccess = document.getElementById('confirm-success');
    const confirmSuccessTitle = document.getElementById('confirm-success-title');
    const confirmSuccessBody = document.getElementById('confirm-success-body');
    const confirmSigninLink = document.getElementById('confirm-signin-link');

    if (!reqForm || !emailInput || !reqSubmit) return;

    function showError(msg) {
      if (!errBox) return;
      errBox.textContent = msg || '';
      errBox.classList.toggle('is-hidden', !msg);
    }

    function setHeader(badge, title, sub) {
      if (badgeEl) badgeEl.textContent = badge;
      if (titleEl) titleEl.textContent = title;
      if (subEl) subEl.textContent = sub;
    }

    function showRequestMode() {
      showError('');
      setHeader(
        'Account recovery',
        'Reset your password',
        'Enter the email address for your HanziFlow account and we will send you a password reset link.'
      );
      if (loadingBox) loadingBox.classList.add('is-hidden');
      if (expiredActions) expiredActions.classList.add('is-hidden');
      if (confirmForm) confirmForm.classList.add('is-hidden');
      if (confirmSuccess) confirmSuccess.classList.add('is-hidden');
      if (reqSuccess) reqSuccess.classList.add('is-hidden');
      reqForm.classList.remove('is-hidden');
      if (googleNote) googleNote.classList.remove('is-hidden');
      reqSubmit.classList.add('stock-btn--primary');
      if (confirmSubmit) confirmSubmit.classList.remove('stock-btn--primary');
      emailInput.focus();
    }

    function setSending(sending) {
      reqSubmit.disabled = sending;
      emailInput.disabled = sending;
      reqSubmit.textContent = sending ? 'Sending reset link…' : 'Send reset link';
    }

    function setSaving(saving) {
      if (confirmSubmit) {
        confirmSubmit.disabled = saving;
        confirmSubmit.textContent = saving ? 'Saving new password…' : 'Save new password';
      }
      if (newPassInput) newPassInput.disabled = saving;
      if (confirmPassInput) confirmPassInput.disabled = saving;
    }

    if (showReqBtn) {
      showReqBtn.addEventListener('click', () => {
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, '', window.location.pathname);
        }
        showRequestMode();
      });
    }

    if (againBtn) {
      againBtn.addEventListener('click', () => {
        showError('');
        if (reqSuccess) reqSuccess.classList.add('is-hidden');
        reqForm.classList.remove('is-hidden');
        emailInput.focus();
        emailInput.select();
      });
    }

    if (togglePassBtn && newPassInput && confirmPassInput) {
      togglePassBtn.addEventListener('click', () => {
        const show = newPassInput.type === 'password';
        newPassInput.type = show ? 'text' : 'password';
        confirmPassInput.type = show ? 'text' : 'password';
        togglePassBtn.textContent = show ? 'Hide passwords' : 'Show passwords';
        togglePassBtn.setAttribute('aria-pressed', show ? 'true' : 'false');
      });
    }

    reqForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = (emailInput.value || '').trim();
      showError('');

      if (!EMAIL_RE.test(email)) {
        showError('Please enter a valid email address.');
        emailInput.focus();
        return;
      }

      if (!HF.cloud || typeof HF.cloud.resetPassword !== 'function') {
        showError('Authentication service is unavailable. Please refresh and try again.');
        return;
      }

      setSending(true);
      const res = await HF.cloud.resetPassword(email);
      setSending(false);

      if (res && res.ok) {
        if (sentEmailEl) sentEmailEl.textContent = email;
        reqForm.classList.add('is-hidden');
        if (reqSuccess) {
          reqSuccess.classList.remove('is-hidden');
          reqSuccess.focus();
        }
      } else {
        showError((res && res.error) || 'Could not send password reset email. Please try again.');
        emailInput.focus();
      }
    });

    const params = new URLSearchParams(window.location.search);
    const oobCode = (params.get('oobCode') || '').trim();
    const mode = (params.get('mode') || '').trim();
    const continueHref = safeContinueUrl(params.get('continueUrl'));
    if (confirmSigninLink) confirmSigninLink.href = continueHref;

    if (!oobCode) {
      const prefill = params.get('email');
      if (prefill) emailInput.value = prefill.trim();
      return;
    }

    // Handle Firebase Auth email action links (?mode=resetPassword&oobCode=...)
    reqForm.classList.add('is-hidden');
    if (googleNote) googleNote.classList.add('is-hidden');
    reqSubmit.classList.remove('stock-btn--primary');
    if (confirmSubmit) confirmSubmit.classList.add('stock-btn--primary');

    if (mode === 'verifyEmail') {
      setHeader('Email verification', 'Verifying your email', 'Please wait while we confirm your email address.');
      if (loadingBox) {
        loadingBox.textContent = 'Checking your verification link…';
        loadingBox.classList.remove('is-hidden');
      }
      if (!HF.cloud || typeof HF.cloud.applyEmailActionCode !== 'function') {
        if (loadingBox) loadingBox.classList.add('is-hidden');
        showError('Authentication service is unavailable. Please refresh and try again.');
        return;
      }
      HF.cloud.applyEmailActionCode(oobCode).then((res) => {
        if (loadingBox) loadingBox.classList.add('is-hidden');
        if (res && res.ok) {
          if (window.history && window.history.replaceState) {
            window.history.replaceState({}, '', window.location.pathname);
          }
          setHeader('Email verification', 'Email verified', 'Your account email is confirmed.');
          if (confirmSuccessTitle) confirmSuccessTitle.textContent = 'Email verified';
          if (confirmSuccessBody) confirmSuccessBody.textContent = 'Your email address is verified. Return to HanziFlow to keep studying.';
          if (confirmSuccess) {
            confirmSuccess.classList.remove('is-hidden');
            confirmSuccess.focus();
          }
        } else {
          showError((res && res.error) || 'This verification link is invalid or has expired.');
          if (expiredActions) expiredActions.classList.remove('is-hidden');
        }
      });
      return;
    }

    if (mode && mode !== 'resetPassword') {
      setHeader('Account action', 'Unsupported link', 'This page handles HanziFlow password reset links.');
      showError('This link action is not supported here. Return to sign in or request a password reset link.');
      if (expiredActions) expiredActions.classList.remove('is-hidden');
      return;
    }

    setHeader('Password reset', 'Choose a new password', 'Checking your password reset link…');
    if (loadingBox) {
      loadingBox.textContent = 'Checking your reset link…';
      loadingBox.classList.remove('is-hidden');
    }

    if (!HF.cloud || typeof HF.cloud.verifyResetCode !== 'function') {
      if (loadingBox) loadingBox.classList.add('is-hidden');
      showError('Authentication service is unavailable. Please refresh and try again.');
      if (expiredActions) expiredActions.classList.remove('is-hidden');
      return;
    }

    HF.cloud.verifyResetCode(oobCode).then((verifyRes) => {
      if (loadingBox) loadingBox.classList.add('is-hidden');
      if (!verifyRes || !verifyRes.ok) {
        setHeader('Password reset', 'Reset link expired', 'Password reset links expire quickly and can only be used once.');
        showError((verifyRes && verifyRes.error) || 'This reset link is invalid or has expired.');
        if (expiredActions) expiredActions.classList.remove('is-hidden');
        return;
      }

      const acctSub = verifyRes.email
        ? `Set a new password for ${verifyRes.email}.`
        : 'Set a new password for your HanziFlow account.';
      setHeader('Password reset', 'Choose a new password', acctSub);
      if (confirmForm) {
        confirmForm.classList.remove('is-hidden');
        if (newPassInput) newPassInput.focus();
      }
    });

    if (confirmForm) {
      confirmForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        showError('');
        const newPass = newPassInput ? newPassInput.value : '';
        const confirmPass = confirmPassInput ? confirmPassInput.value : '';

        if (newPass.length < 6) {
          showError('Password must be at least 6 characters long.');
          if (newPassInput) newPassInput.focus();
          return;
        }
        if (newPass !== confirmPass) {
          showError('Passwords do not match.');
          if (confirmPassInput) confirmPassInput.focus();
          return;
        }

        setSaving(true);
        const res = await HF.cloud.confirmResetCode(oobCode, newPass);
        setSaving(false);

        if (res && res.ok) {
          if (window.history && window.history.replaceState) {
            window.history.replaceState({}, '', window.location.pathname);
          }
          setHeader('Password reset', 'All set', 'Your HanziFlow password has been updated.');
          confirmForm.classList.add('is-hidden');
          if (confirmSuccess) {
            confirmSuccess.classList.remove('is-hidden');
            confirmSuccess.focus();
          }
        } else {
          showError((res && res.error) || 'Could not update your password. Request a fresh link and try again.');
          if (expiredActions) expiredActions.classList.remove('is-hidden');
        }
      });
    }
  }

  window.addEventListener('DOMContentLoaded', boot);
})(window.HF = window.HF || {});
