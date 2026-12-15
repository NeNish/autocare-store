'use client';

// Delivery address inputs shared by checkout and the address book
export const ADDRESS_FIELDS = [
  ['fullName', 'Full name', 'name'],
  ['phone', 'Phone', 'tel'],
  ['line1', 'House / flat, street', 'address-line1'],
  ['line2', 'Area, landmark (optional)', 'address-line2'],
  ['city', 'City', 'address-level2'],
  ['state', 'State', 'address-level1'],
  ['postalCode', 'PIN code', 'postal-code'],
];

export const emptyAddress = (name = '') => ({ label: 'Home', fullName: name, phone: '', line1: '', line2: '', city: '', state: '', postalCode: '' });

export function validateAddress(a) {
  const errors = {};
  for (const [key, label] of ADDRESS_FIELDS) {
    if (key !== 'line2' && !String(a[key] || '').trim()) errors[key] = `${label.replace(' (optional)', '')} is required`;
  }
  if (a.phone && !/^[+\d][\d\s-]{7,15}$/.test(a.phone.trim())) errors.phone = 'Enter a valid phone number';
  if (a.postalCode && !/^\d{6}$/.test(a.postalCode.trim())) errors.postalCode = 'PIN code must be 6 digits';
  return errors;
}

export const trimAddress = (a) => {
  const out = {};
  for (const [key] of ADDRESS_FIELDS) if (String(a[key] || '').trim()) out[key] = a[key].trim();
  return out;
};

export function formatAddress(a) {
  return [a.line1, a.line2, `${a.city}, ${a.state} ${a.postalCode}`].filter(Boolean).join(', ');
}

export default function AddressFields({ value, onChange, errors = {}, idPrefix = '', withLabel = false }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  return (
    <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
      {withLabel && (
        <div className="sm:col-span-2">
          <span className="label">Save as</span>
          <div className="flex flex-wrap gap-2">
            {['Home', 'Work', 'Other'].map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={value.label === l}
                onClick={() => onChange({ ...value, label: l })}
                className={`chip ${value.label === l ? 'border-accent text-accent-light' : ''}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
      {ADDRESS_FIELDS.map(([key, label, autoComplete]) => (
        <div key={key} className={key === 'line1' || key === 'line2' ? 'sm:col-span-2' : ''}>
          <label htmlFor={`${idPrefix}${key}`} className="label">{label}</label>
          <input
            id={`${idPrefix}${key}`}
            className={`input ${errors[key] ? 'border-rose-300/70' : ''}`}
            autoComplete={autoComplete}
            inputMode={key === 'postalCode' || key === 'phone' ? 'numeric' : undefined}
            value={value[key] || ''}
            onChange={set(key)}
            aria-invalid={Boolean(errors[key])}
            aria-describedby={errors[key] ? `${idPrefix}${key}-error` : undefined}
          />
          {errors[key] && <p id={`${idPrefix}${key}-error`} className="mt-2 text-xs text-rose-200">{errors[key]}</p>}
        </div>
      ))}
    </div>
  );
}
