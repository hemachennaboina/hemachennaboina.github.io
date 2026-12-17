const encode = (s) => new TextEncoder().encode(s);
const pack = (bytes) =>
  Array.from(new Uint8Array(bytes))
    .reduce((out, b, i) => {
      if (i % 24000 === 0) out.push("");
      out[out.length - 1] += String.fromCharCode(b);
      return out;
    }, [])
    .map((x) => btoa(x))
    .join("");
const unpack = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
export async function openVault(name, pass, empty, restore) {
  let version = localStorage.getItem(name);
  if (restore && version) throw Error("A vault already exists");
  const saved = JSON.parse(restore ? await restore.text() : version || "null");
  if (restore && (!saved || saved.name !== name))
    throw Error("Wrong backup type");
  const salt = saved
    ? unpack(saved.salt)
    : crypto.getRandomValues(new Uint8Array(16));
  const raw = await crypto.subtle.importKey(
    "raw",
    encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  const data = saved
    ? JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: unpack(saved.iv) },
            key,
            unpack(saved.body)
          )
        )
      )
    : empty;
  async function save(next) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encode(JSON.stringify(next))
    );
    const value = JSON.stringify({
      name,
      salt: pack(salt),
      iv: pack(iv),
      body: pack(body),
    });
    if (localStorage.getItem(name) !== version)
      throw Error("Workspace changed in another tab. Reload before saving.");
    localStorage.setItem(name, value);
    version = value;
  }
  if (!saved || restore) await save(data);
  return { data, save };
}
export const usd = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100
  );
export function backup(name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([localStorage.getItem(name)]));
  a.download = name + ".vault";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
