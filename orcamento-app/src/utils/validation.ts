export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidPhone(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length === 10 || digits.length === 11;
}

export function isValidCpfOrCnpj(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length === 11 || digits.length === 14;
}

export function isValidState(value: string) {
  return /^[A-Za-z]{2}$/.test(value.trim());
}
