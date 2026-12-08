import asyncio
import os
import sys

try:
    import edge_tts
except ImportError:
    print("Library 'edge-tts' belum terpasang. Jalankan: pip install edge-tts")
    sys.exit(1)

VOICE = "id-ID-GadisNeural"
RATE = "-4%"

NARRATIONS = [
    (
        "vo_babak_1.mp3",
        "Selamat! Kamu telah menyelesaikan seluruh misi pelestarian budaya di Villa Yuliana. "
        "Berdiri megah di jantung Kota Watansoppeng, Kabupaten Soppeng, Sulawesi Selatan, "
        "bangunan bersejarah ini dibangun pada tahun 1905 hingga 1909."
    ),
    (
        "vo_babak_2.mp3",
        "Villa Yuliana memadukan keanggunan arsitektur Indis dengan kearifan lokal rumah panggung Bugis. "
        "Teras depan yang lapang, deretan arkade lengkung Romawi berhias bata merah, "
        "serta pembatas beranda hijau di lantai dua dirancang selaras dengan iklim tropis Soppeng."
    ),
    (
        "vo_babak_3.mp3",
        "Dengan atap pelana berbentuk huruf T berkemiringan 45 derajat serta menara simetris "
        "setinggi 16 meter, Villa Yuliana menjadi penanda ikonik langit Watansoppeng, "
        "ditemani kawanan kelelawar kalong yang menghiasi pepohonan di sekelilingnya."
    ),
    (
        "vo_babak_4.mp3",
        "Kini, Villa Yuliana difungsikan sebagai Museum Daerah Latemmamala. "
        "Di dalamnya tersimpan warisan peradaban Soppeng, mulai dari naskah klasik Lontara Bugis "
        "hingga temuan fosil purba Cabenge dari lembah Sungai Walennae."
    ),
    (
        "vo_babak_5.mp3",
        "Terima kasih telah menjelajahi dan menyelesaikan Educational Game Villa Yuliana Soppeng. "
        "Mari terus mengenal dan melestarikan warisan sejarah serta budaya Sulawesi Selatan untuk generasi masa depan."
    ),
]

async def main():
    out_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "audio")
    os.makedirs(out_dir, exist_ok=True)
    print(f"Membuat 5 file Voice Over Bahasa Indonesia ({VOICE})...")
    for filename, text in NARRATIONS:
        out_path = os.path.join(out_dir, filename)
        communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
        await communicate.save(out_path)
        print(f"  [OK] {out_path}")
    print("\nSelesai! Silakan muat ulang browser untuk mendengar Voice Over Bahasa Indonesia.")

if __name__ == "__main__":
    asyncio.run(main())
