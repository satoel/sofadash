import { transform } from 'esbuild';

// Built-ins that came after Node 4.4: esbuild translates syntax, but does not add these.
const TOO_NEW =
  /\bnew URL\b|\bURLSearchParams\b|\bfetch\(|\basync\b|\bawait\b|Buffer\.(from|alloc)|Object\.(entries|values)|\.(includes|padStart|padEnd|flat|flatMap|finally)\(/;

/** The TV's service in ES5, which any Node understands. Throws if that is not possible. */
export async function buildService(source) {
  const { code } = await transform(source, { target: 'es5', charset: 'utf8' });
  const found = TOO_NEW.exec(code);
  if (found) throw new Error(`Node 4.4 does not have ${found[0]}`);
  return code;
}
