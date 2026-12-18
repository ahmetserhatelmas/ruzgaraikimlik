export type Shot = { no: number; label: string; group: string; ref?: string };

const pad = (no: number) => String(no).padStart(2, "0");

const photo = (group: string, labels: string[], from: number) =>
  labels.map((label, index) => ({ no: from + index, label, group, ref: `/reference/photo/${pad(from + index)}.jpg` }));

export const PHOTO_SHOTS: Shot[] = [
  ...photo("Tüm vücut", ["Ön", "Sağ ön 45°", "Sağ profil", "Sağ arka 45°", "Arka", "Sol arka 45°", "Sol profil", "Sol ön 45°"], 1),
  ...photo("Yüz ve baş", ["Yüz ön", "Yüz sağ 45°", "Yüz sol 45°", "Baş arka", "Sağ profil", "Sol profil", "Baş hafif yukarı", "Baş hafif aşağı"], 9),
  ...photo("Mimik", ["Hafif gülümseme", "Dişli gülümseme", "Şaşkınlık", "Kızgınlık", "Üzüntü", "Ağız hafif açık"], 17),
  ...photo("Eller", ["Avuç içleri", "El dışları"], 23),
];

const video = (group: string, labels: string[], from: number) =>
  labels.map((label, index) => ({ no: from + index, label, group }));

export const VIDEO_SHOTS: Shot[] = [
  ...video("Yüz ve mimik", ["Nötr → gülümseme → nötr", "Nötr → şaşkınlık → nötr", "Kahkaha", "Kızgınlık", "Üzüntü", "Kaş kaldırma", "Göz kapatma"], 1),
  ...video("Baş ve bakış", ["Sağa dön → öne dön → sola dön", "Yukarı–aşağı bakış", "Evet–hayır hareketi"], 8),
  ...video("Konuşma", ["Sakin", "Neşeli", "Kızgın / üzgün"], 11),
  ...video("Vücut ve hareket", ["Sabit duruş", "Yürü ve dur", "Dönüş", "Otur", "Kalk", "Tam tur dönüş", "İki yönde yürüyüş", "Nesne alıp bırakma"], 14),
  ...video("El ve jest", ["Rahat eller", "Avuçları göster", "Doğal konuşma jesti"], 22),
];

export function shotLabel(list: Shot[], no: number | null | undefined) {
  const shot = list.find((item) => item.no === no);
  return shot ? `${pad(shot.no)} ${shot.label}` : null;
}
