const LETTERS: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

function asciiName(value: string) {
  return [...value]
    .map((char) => LETTERS[char] ?? char)
    .join("")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z]/g, "");
}

// Boş şifre: adın ilk harfi + soyad (İngilizce karakter) + telefonun son 2 hanesi.
export function openingPassword(fullName: string, phone: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const digits = phone.replace(/\D/g, "").slice(-2);
  if (!parts.length || digits.length < 2) return "";

  if (parts.length === 1) {
    const word = asciiName(parts[0]);
    if (word.length < 2) return "";
    return `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}${digits}`;
  }

  const letter = asciiName(parts[0]).charAt(0).toUpperCase();
  const surname = asciiName(parts[parts.length - 1]);
  if (!letter || !surname) return "";
  return `${letter}${surname.charAt(0).toUpperCase()}${surname.slice(1).toLowerCase()}${digits}`;
}
