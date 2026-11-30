const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  if (!email) return false;
  return emailPattern.test(String(email).trim());
}

export function isValidPhone(phone) {
  if (!phone) return true;
  const digits = String(phone).replace(/[^0-9+]/g, '');
  return digits.length >= 7 && digits.length <= 16;
}

export function validateForm(form, rules = {}) {
  const errors = {};
  const formData = new FormData(form);

  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  form.querySelectorAll('.form-error').forEach((el) => {
    el.textContent = '';
  });

  for (const field of Object.keys(rules)) {
    const rule = rules[field];
    const raw = formData.get(field);
    const val = raw === null ? '' : String(raw).trim();

    if (rule.required && !val) {
      errors[field] = rule.requiredMessage || `${rule.label || field} is required.`;
    } else if (val && rule.email && !isValidEmail(val)) {
      errors[field] = 'Enter a valid email address.';
    } else if (val && rule.phone && !isValidPhone(val)) {
      errors[field] = 'Enter a valid phone number (7–16 digits).';
    } else if (val && (rule.min !== undefined || rule.max !== undefined) && !Number.isFinite(Number(val))) {
      errors[field] = 'Enter a valid number.';
    } else if (val && rule.min !== undefined && Number(val) < rule.min) {
      errors[field] = `Value must be at least ${rule.min}.`;
    } else if (val && rule.max !== undefined && Number(val) > rule.max) {
      errors[field] = `Value must be at most ${rule.max}.`;
    } else if (rule.custom) {
      const msg = rule.custom(val, formData);
      if (msg) errors[field] = msg;
    }
  }

  for (const field of Object.keys(errors)) {
    const input = form.elements[field];
    if (input && input.classList) input.classList.add('is-invalid');
    const errEl = form.querySelector(`[data-error-for="${field}"]`);
    if (errEl) errEl.textContent = errors[field];
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: Object.fromEntries(formData.entries())
  };
}
