// Érintő 2.0 – jelszavas fájlmentés. A jelszót nem tároljuk.
window.Mentes = (() => {
  const enc = new TextEncoder();
  function base64(bytes) {
    let binary = '';
    for (let i=0; i<bytes.length; i+=8192)
      binary += String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(binary);
  }
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function key(password, salt) {
    const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', iterations:600000, salt},
      material, {name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
  }
  async function zar(data, password) {
    if (password.length < 12) throw Error('Rövid jelszó');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const result = await crypto.subtle.encrypt({name:'AES-GCM',iv}, await key(password,salt),
      enc.encode(JSON.stringify(data)));
    return {erinto:2, salt:base64(salt), iv:base64(iv), adat:base64(new Uint8Array(result))};
  }
  async function nyit(file, password) {
    const iv = bytes(file.iv), salt = bytes(file.salt);
    if (file.erinto !== 2 || salt.length !== 16 || iv.length !== 12) throw Error('Hibás fájl');
    const data = await crypto.subtle.decrypt({name:'AES-GCM',iv}, await key(password,salt), bytes(file.adat));
    return JSON.parse(new TextDecoder().decode(data));
  }
  return {zar,nyit};
})();
