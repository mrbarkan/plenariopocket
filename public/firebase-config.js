// A configuração do app web vem sozinha do Firebase Hosting (/__/firebase/init.json),
// então não há nada para colar aqui além da chave do reCAPTCHA.
// Essas chaves são públicas por design; quem protege os dados são as regras e o App Check.
export const appCheckSiteKey = null; // cole aqui o ID da chave do reCAPTCHA, entre aspas
export const useEmulators = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
export async function loadFirebaseConfig() {
  if (useEmulators) return { apiKey: 'demo', projectId: 'demo-plenario', appId: 'demo' };
  const r = await fetch('/__/firebase/init.json');
  if (!r.ok) throw new Error('sem-config');
  return r.json();
}
