/** For tests that need a sealed backup but do not judge its strength; passphraseSeal.test.ts pays for that one. */
import { Encrypter } from 'age-encryption';

/** Milliseconds to seal or open. Production takes 2^17 scrypt rounds, which is about half a second on a laptop. */
const CHEAP_WORK_FACTOR = 10;

/** A real age file, sealed with few scrypt rounds. */
export async function cheaplySealed(bytes: Uint8Array, passphrase: string): Promise<Uint8Array> {
  const encrypter = new Encrypter();
  encrypter.setScryptWorkFactor(CHEAP_WORK_FACTOR);
  encrypter.setPassphrase(passphrase);
  return encrypter.encrypt(bytes);
}
