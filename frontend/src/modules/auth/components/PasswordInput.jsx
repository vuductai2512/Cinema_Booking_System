import { useState } from 'react';

export function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: '#cbd5e6' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score: 1, label: 'Yếu (cần tối thiểu 8 ký tự)', color: '#ef4444' };
  if (score === 2) return { score: 2, label: 'Trung bình', color: '#f59e0b' };
  if (score === 3) return { score: 3, label: 'Khá mạnh', color: '#2550ae' };
  return { score: 4, label: 'Rất mạnh', color: '#10b981' };
}

export default function PasswordInput({
  id,
  value,
  onChange,
  placeholder = 'Nhập mật khẩu',
  autoComplete = 'current-password',
  required = true,
  minLength,
  maxLength = 128,
  showStrength = false,
}) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? getPasswordStrength(value) : null;

  return (
    <div>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          style={{ width: '100%', paddingRight: '42px' }}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          style={{
            position: 'absolute',
            right: '10px',
            border: 0,
            background: 'transparent',
            color: '#64748b',
            display: 'grid',
            placeItems: 'center',
            padding: '4px',
            cursor: 'pointer',
          }}
        >
          {visible ? (
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      {showStrength && value && (
        <div style={{ marginTop: '6px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                style={{
                  height: '4px',
                  borderRadius: '999px',
                  background: step <= strength.score ? strength.color : '#e2e8f0',
                  transition: 'background 0.15s ease',
                }}
              />
            ))}
          </div>
          <small style={{ display: 'block', marginTop: '4px', fontSize: '0.78rem', color: strength.color, fontWeight: 600 }}>
            Độ mạnh mật khẩu: {strength.label}
          </small>
        </div>
      )}
    </div>
  );
}
