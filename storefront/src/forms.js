// Static forms: inline validation with messages tied to fields; nothing leaves the browser.
export function initForms() {
  document.querySelectorAll('[data-demo-form], [data-checkout], [data-newsletter]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      form.querySelectorAll('.err').forEach((x) => x.remove());
      let first = null;
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        el.removeAttribute('aria-invalid');
        if (!el.checkValidity()) {
          el.setAttribute('aria-invalid', 'true');
          const msg = el.validity.valueMissing ? 'Please fill this in.' : el.type === 'email' ? 'That email looks incomplete, e.g. name@studio.com.' : 'Please check this.';
          if (!form.matches('[data-newsletter]')) {
            const s = document.createElement('span'); s.className = 'err'; s.id = `${el.id}-err`; s.textContent = msg;
            el.after(s); el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), s.id].filter(Boolean).join(' '));
          }
          first ??= el;
        }
      });
      const out = form.querySelector('[data-form-result], [data-form-msg]');
      if (first) { first.focus(); if (form.matches('[data-newsletter]')) out.textContent = 'Please enter a full email address.'; return; }
      if (form.matches('[data-newsletter]')) { out.textContent = 'Thanks. The first letter goes out on the 1st.'; out.classList.add('form-msg'); form.reset(); return; }
      if (form.matches('[data-checkout]')) { out.innerHTML = ''; form.dispatchEvent(new CustomEvent('fg:valid')); return; }
      out.innerHTML = '<p class="notice notice--ok">Thanks. This form is not connected yet, so nothing was sent.</p>';
    });
  });
}
