/* feedback.js — site-wide "improvements / include or exclude functions" widget.
   Included on index.html, verify.html and portal.html. Works signed-in or as a visitor. */
(function () {
  const API = 'https://api01.gogie.com/api.php';

  function apiCall(action, body) {
    const headers = { 'Content-Type': 'application/json' };
    const m = document.cookie.match(/(?:^|;\s*)jd_session=([a-f0-9]{64})/i);
    if (m) headers['X-Jodidaar-Session'] = m[1];
    return fetch(API + '?action=' + action, {
      method: 'POST', credentials: 'include', headers, body: JSON.stringify(body)
    }).then(r => r.json());
  }

  function pageContext() {
    const p = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (p.startsWith('portal')) {
      const h = (location.hash || '#home').replace('#', '');
      return 'Member Portal — ' + h;
    }
    if (p.startsWith('verify')) return 'Email & Phone Verification page';
    return 'Public landing page';
  }

  function build() {
    const host = document.getElementById('suggestion-widget');
    if (!host) return;

    host.innerHTML = `
      <div class="suggest-card">
        <h2>Help shape Jodidaar</h2>
        <p class="suggest-intro">Suggest an improvement, or tell us which function we should include or exclude. Every idea is read by the Jodidaar team.</p>
        <button type="button" class="suggest-toggle-btn" id="suggest-toggle" aria-expanded="false" aria-controls="suggest-form-body">
          Give a suggestion or feedback →
        </button>
        <form id="suggest-form-body" hidden>
          <div class="field-group">
            <label for="sg-type">What kind of feedback is this?</label>
            <select id="sg-type" name="suggestion_type">
              <option value="improve_website">Improve the website</option>
              <option value="include_function">Please include a function</option>
              <option value="exclude_function">Please exclude a function</option>
              <option value="other">Something else</option>
            </select>
          </div>
          <div class="field-group">
            <label for="sg-text">Your suggestion <span aria-hidden="true">*</span></label>
            <textarea id="sg-text" name="suggestion_text" required maxlength="4000"
              placeholder="Describe what you would like changed, added or removed, and why…"></textarea>
          </div>
          <div class="form-row-2">
            <div class="field-group">
              <label for="sg-name">Your name <span style="color:var(--muted);font-weight:500">(optional)</span></label>
              <input id="sg-name" name="submitter_name" autocomplete="name" placeholder="Your name">
            </div>
            <div class="field-group">
              <label for="sg-email">Your email <span style="color:var(--muted);font-weight:500">(optional)</span></label>
              <input id="sg-email" name="submitter_email" type="email" autocomplete="email" placeholder="you@example.com">
            </div>
          </div>
          <div class="field-hint">Sending from: <strong id="sg-context"></strong></div>
          <div id="sg-msg" class="suggest-msg" hidden></div>
          <div><button type="submit" class="button button-gold" id="sg-send">Send suggestion to Jodidaar →</button></div>
        </form>
      </div>`;

    const toggle = document.getElementById('suggest-toggle');
    const body = document.getElementById('suggest-form-body');
    document.getElementById('sg-context').textContent = pageContext();

    toggle.addEventListener('click', function () {
      const open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Hide feedback form' : 'Give a suggestion or feedback →';
    });

    document.getElementById('suggest-form-body').addEventListener('submit', function (ev) {
      ev.preventDefault();
      const btn = document.getElementById('sg-send');
      const msg = document.getElementById('sg-msg');
      const payload = {
        page_context: pageContext(),
        suggestion_type: document.getElementById('sg-type').value,
        suggestion_text: document.getElementById('sg-text').value.trim(),
        submitter_name: document.getElementById('sg-name').value.trim(),
        submitter_email: document.getElementById('sg-email').value.trim()
      };
      if (payload.suggestion_text.length < 5) {
        msg.hidden = false; msg.className = 'suggest-msg err';
        msg.textContent = 'Please describe your suggestion in a little more detail.';
        return;
      }
      btn.disabled = true; btn.textContent = 'Sending…';
      apiCall('submit_suggestion', payload)
        .then(res => {
          msg.hidden = false;
          if (res.ok) {
            msg.className = 'suggest-msg ok';
            msg.textContent = res.message || 'Thank you! Your suggestion has been received.';
            document.getElementById('suggest-form-body').reset();
            document.getElementById('sg-context').textContent = pageContext();
          } else {
            msg.className = 'suggest-msg err';
            msg.textContent = res.message || 'Sorry, that could not be sent. Please try again.';
          }
          btn.disabled = false; btn.textContent = 'Send suggestion to Jodidaar →';
        })
        .catch(() => {
          msg.hidden = false; msg.className = 'suggest-msg err';
          msg.textContent = 'Connection problem — please try again.';
          btn.disabled = false; btn.textContent = 'Send suggestion to Jodidaar →';
        });
    });
  }

  document.addEventListener('DOMContentLoaded', build);
})();
