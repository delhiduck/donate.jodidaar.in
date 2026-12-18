// donate.js — Jodidaar donation flow (intent → payment instructions → bank report)
(function () {
  const API = 'https://api01.gogie.com/api.php';
  let CONFIG = null;
  let CURRENT_TOKEN = sessionStorage.getItem('jd_donation_token') || '';

  function api(action, method, body) {
    const opts = { method: method || 'GET', headers: {} };
    if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    return fetch(API + '?action=' + action, opts).then(r => r.json());
  }
  function el(id) { return document.getElementById(id); }
  function show(id, text, kind) {
    const n = el(id); if (!n) return;
    n.hidden = false; n.className = 'notice' + (kind ? ' notice-' + kind : ''); n.textContent = text;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function today() { return new Date().toISOString().slice(0, 10); }

  function renderConfig(cfg) {
    if (cfg.urn_80g && cfg.display_urn) {
      el('urn-value').textContent = cfg.urn_80g;
      el('urn-block').hidden = false;
    }
    if (cfg.purposes && cfg.purposes.length) {
      el('purpose').innerHTML = cfg.purposes
        .map(p => '<option value="' + esc(p.value) + '">' + esc(p.label) + '</option>').join('');
    }
    if (cfg.min_amount) el('amount_inr').min = cfg.min_amount;
    if (cfg.max_amount) el('amount_inr').max = cfg.max_amount;
    if (cfg.allow_foreign === false) {
      show('site-notice', 'Donations from outside India are not accepted yet — prior Government permission is required. Donors in India are welcome.', 'ok');
    }
    el('bank_transfer_date').value = today();
  }

  function bankHtml(cfg) {
    const b = cfg.bank || {};
    return '<div><strong>Bank transfer</strong></div>' +
      '<div>Account name: <strong>' + esc(b.account_name || 'Jodidaar Youth Foundation') + '</strong></div>' +
      '<div>Account number: <strong>' + esc(b.account_number || '—') + '</strong></div>' +
      '<div>IFSC: <strong>' + esc(b.ifsc || '—') + '</strong></div>' +
      '<div>Bank: ' + esc(b.bank || '—') + (b.branch ? ' · ' + esc(b.branch) : '') + '</div>' +
      (b.upi_id ? '<div style="margin-top:8px">UPI ID: <strong>' + esc(b.upi_id) + '</strong></div>' : '') +
      '<div class="field-hint">Always quote your donation reference <strong id="ref-inline"></strong> in the transfer narration.</div>';
  }

  function showPayment(intent) {
    el('payment-summary').innerHTML =
      '<div><strong>Donation reference:</strong> <span id="intent-ref">' + esc(intent.reference || intent.intent_id) + '</span></div>' +
      '<div><strong>Amount:</strong> ₹' + esc(intent.amount_inr) + '</div>' +
      '<div><strong>Donor:</strong> ' + esc(intent.donor_name || '') + '</div>' +
      '<div><strong>Status:</strong> <span class="status-pill status-warn">' + esc(intent.status || 'awaiting_payment') + '</span></div>';
    el('payment-instructions').innerHTML = bankHtml(CONFIG || {});
    show('payment-status', 'Please transfer the amount, then enter the UTR / reference below so our accounts team can verify and reconcile your donation.', 'ok');
    el('payment-step').hidden = false;
    el('payment-step').scrollIntoView({ behavior: 'smooth', block: 'start' });
    const refInline = document.getElementById('ref-inline');
    if (refInline) refInline.textContent = intent.reference || intent.intent_id;
    if (intent.token) {
      CURRENT_TOKEN = intent.token;
      sessionStorage.setItem('jd_donation_token', intent.token);
    }
    el('status-link').href = 'status.html?token=' + encodeURIComponent(CURRENT_TOKEN);
  }

  function validate() {
    const pan = el('pan').value.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) return 'Please enter a valid PAN, for example ABCDE1234F.';
    const amt = Number(el('amount_inr').value);
    const min = CONFIG && CONFIG.min_amount ? Number(CONFIG.min_amount) : 100;
    if (!amt || amt < min) return 'Please donate at least ₹' + min + '.';
    if (el('country').value !== 'India') return 'Donations from outside India are not accepted yet. Please write to chief@jodidaar.in first.';
    if (!el('consent_data').checked || !el('consent_accuracy').checked || !el('consent_resident').checked) {
      return 'Please tick the three consent statements so we can issue your 80G receipt.';
    }
    return '';
  }
  function submitDonation(ev) {
    ev.preventDefault();
    const problem = validate();
    if (problem) { show('form-msg', problem, 'err'); return; }

    const btn = el('donate-submit');
    btn.disabled = true; btn.textContent = 'Creating your donation reference…';

    api('donation_create_intent', 'POST', {
      donor_type: el('donor_type').value,
      donor_name: el('donor_name').value.trim(),
      pan: el('pan').value.trim().toUpperCase(),
      address_line1: el('address_line1').value.trim(),
      address_line2: el('address_line2').value.trim(),
      city: el('city').value.trim(),
      state_region: el('state_region').value.trim(),
      pincode: el('pincode').value.trim(),
      country: el('country').value,
      email: el('email').value.trim(),
      phone: el('phone').value.trim(),
      amount_inr: Number(el('amount_inr').value),
      purpose: el('purpose').value,
      message: el('message').value.trim(),
      consent_data_processing: true,
      consent_accuracy: true,
      consent_indian_resident: true
    }).then(res => {
      btn.disabled = false; btn.textContent = 'Continue to payment →';
      if (!res.ok) {
        show('form-msg', res.message || 'Sorry, that could not be saved. Please check the details.', 'err');
        return;
      }
      show('form-msg', 'Your donation reference has been created. Follow the payment details below.', 'ok');
      showPayment(res.intent || res);
      document.querySelectorAll('#donate-form input, #donate-form select, #donate-form textarea, #donate-form button')
        .forEach(n => { n.disabled = true; });
    }).catch(() => {
      btn.disabled = false; btn.textContent = 'Continue to payment →';
      show('form-msg', 'Connection problem — please try again.', 'err');
    });
  }

  function submitBankReport(ev) {
    ev.preventDefault();
    if (!CURRENT_TOKEN) { show('bank-msg', 'Please create your donation reference first.', 'err'); return; }
    const btn = el('bank-submit');
    btn.disabled = true; btn.textContent = 'Sending…';
    api('donation_report_bank_transfer', 'POST', {
      token: CURRENT_TOKEN,
      bank_utr: el('bank_utr').value.trim(),
      bank_transfer_date: el('bank_transfer_date').value,
      note: el('bank_note').value.trim()
    }).then(res => {
      btn.disabled = false; btn.textContent = 'Submit transfer details →';
      show('bank-msg', res.message || (res.ok ? 'Thank you — our accounts team will verify your transfer.' : 'Could not submit.'),
        res.ok ? 'ok' : 'err');
      if (res.ok) {
        el('payment-status').className = 'notice notice-ok';
        el('payment-status').textContent = 'Transfer reported. We will verify and issue your 80G receipt by email.';
      }
    }).catch(() => {
      btn.disabled = false; btn.textContent = 'Submit transfer details →';
      show('bank-msg', 'Connection problem — please try again.', 'err');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    el('donate-form').addEventListener('submit', submitDonation);
    el('bank-report-form').addEventListener('submit', submitBankReport);
    el('pan').addEventListener('input', function () { this.value = this.value.toUpperCase(); });

    api('donation_public_config').then(cfg => {
      CONFIG = cfg || {};
      renderConfig(CONFIG);
    }).catch(() => {
      show('site-notice', 'Could not load donation settings just now. Please refresh the page.', 'err');
    });
  });
})();

