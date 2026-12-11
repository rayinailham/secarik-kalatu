begin;

insert into public.products (slug, name, type, desc_id, bullets, sizes, sort, published, highlight)
values
  ('porta', 'Porta', 'Book Pouch', 'Kantung buku bermodel amplop pos lawas dengan tali dan kancing (string & washer) sebagai pengencang. Dapat diisi beberapa buku sekaligus (sesuai ukuran yang dipilih). Berfungsi untuk melindungi buku dari goresan dan tekukan, membawa perlengkapan membaca dan menulis sekaligus dalam satu wadah; serta sebagai tambahan kompartemen di dalam tas.', array['adjustable, available in 3 sizes (S, M, L)', 'keeps your book safe from bends and creases while in your bag', 'keep your notes, stationary, stickers, bookmarks, and other reading & writing essentials neatly in one place'], array['S', 'M', 'L'], 0, true, true),
  ('pusta', 'Pusta', 'Book Sleeves', 'Kantung buku adjustable dengan tambahan slot di sekelilingnya. Berfungsi untuk melindungi sampul dan buku dari debu, goresan, atau tekukan selama membaca; menutupi judul buku ketika dibaca di tempat umum; sekaligus menaruh alat tulis, pembatas buku, stiker, atau perlengkapan lainnya untuk keperluanmu membaca dan menulis.', array['adjustable, available in 4 sizes (1, 2, 3, 4)', 'keeps your book title covered while reading in public', 'keep your notes, stationary, stickers, bookmarks, and other reading & writing essentials in one place'], array['1', '2', '3', '4'], 1, true, true),
  ('pikat', 'Pikat', 'Book Band', 'Karet pengencang buku dengan slot dan varian motif yang berwarna-warni. Berfungsi sebagai pengikat lembaran buku, pembatas buku, serta slotnya dapat digunakan untuk menyelipkan alat tulis, pembatas buku, stiker, atau perlengkapan lainnya untuk keperluanmu membaca dan menulis tanpa repot membawa tempat pensil terpisah.', array[]::text[], array[]::text[], 2, true, true),
  ('tulo', 'Tulo', 'Groceries Bag', 'Tas lipat yang cocok digunakan untuk berbelanja. Disertai dengan kait, mudah dibawa dan dapat digantung di tas untuk menjadi bag charm saat tidak digunakan.', array[]::text[], array[]::text[], 3, true, true),
  ('olala', 'Olala', 'Crochet Bag', 'Tas dengan lapisan luar berupa crochet motif jala disertai lapisan dalam dari kain bertekstur sisa konveksi.', array['hand-crocheted exterior', 'lining made of leftover fabric', 'one piece available per color', 'adjustable & detachable strap'], array[]::text[], 4, true, true),
  ('alita', 'Alita', 'Hand Bag', 'Tas tangan dengan serutan sebagai pengencang. Terdiri atas dua motif kain yang sama-sama merupakan kain sisa konveksi.', array[]::text[], array[]::text[], 5, true, true),
  ('emmy', 'Emmy', 'Embroidered Mirror Charm', 'Aksesoris tambahan berupa gantungan tas berbentuk lingkaran dengan satu sisi bercermin, dan satu sisi aplikasi sulaman tangan berbentuk bunga yang cantik.', array[]::text[], array[]::text[], 6, true, true)
on conflict (slug) do update set
  name = excluded.name,
  type = excluded.type,
  desc_id = excluded.desc_id,
  bullets = excluded.bullets,
  sizes = excluded.sizes,
  sort = excluded.sort,
  published = excluded.published,
  highlight = excluded.highlight;

delete from public.product_photos where product_id in (select id from public.products where slug in ('porta', 'pusta', 'pikat', 'tulo', 'olala', 'alita', 'emmy'));
delete from public.variants where product_id in (select id from public.products where slug in ('porta', 'pusta', 'pikat', 'tulo', 'olala', 'alita', 'emmy'));
delete from public.size_chart_rows where product_id in (select id from public.products where slug in ('porta', 'pusta', 'pikat', 'tulo', 'olala', 'alita', 'emmy'));

insert into public.product_photos (product_id, path, thumb_path, width, height, sort)
select p.id, d.path, null, null, null, d.sort
from (values ('porta', '/porta-book-pouch.webp', 0), ('pusta', '/pusta-book-sleeve.webp', 0)) as d(slug, path, sort)
join public.products p on p.slug = d.slug;

insert into public.variants (product_id, name, sizes, photo_path, thumb_path, status, sort)
select p.id, d.name, d.sizes, null, null, 'available', d.sort
from (values
  ('porta', 'Mata', array['S']::text[], 0),
  ('porta', 'Rama', array['S', 'M']::text[], 1),
  ('pusta', 'Mata', array['1', '4']::text[], 0),
  ('pusta', 'Rama', array['2', '3']::text[], 1),
  ('olala', 'Sea Salt', array[]::text[], 0),
  ('olala', 'Peas', array[]::text[], 1),
  ('olala', 'Mustard', array[]::text[], 2),
  ('olala', 'Coffee', array[]::text[], 3)
) as d(slug, name, sizes, sort)
join public.products p on p.slug = d.slug;

insert into public.size_chart_rows (product_id, size, product_size, book_fit, sort)
select p.id, d.size, null, null, d.sort
from (values
  ('porta', 'S', 0), ('porta', 'M', 1), ('porta', 'L', 2),
  ('pusta', '1', 0), ('pusta', '2', 1), ('pusta', '3', 2), ('pusta', '4', 3)
) as d(slug, size, sort)
join public.products p on p.slug = d.slug;

delete from public.faq;
insert into public.faq (title, body, sort)
values
  ('How To Order', E'1. Telusuri produk kami melalui [katalog](#catalog) yang tersedia di website ini.\n2. Klik atau ketuk pada varian yang KalaPeeps minati hingga muncul ikon WhatsApp. Klik ikon tersebut dan KalaPeeps akan langsung diarahkan ke WhatsApp Business Kalatu ([+62 81223520579](https://wa.me/6281223520579)).\n3. Setelah pesan diterima, MinKala akan bantu cek ketersediaan produk tersebut.\n4. Jika produk tersedia, KalaPeeps akan diminta mengirimkan alamat lengkap untuk pengecekan ongkos kirim.\n5. MinKala akan mengirimkan total pembayaran beserta jadwal pengiriman. Mohon lakukan pembayaran dalam waktu **4 jam** dan kirimkan bukti pembayaran kepada MinKala.\n6. Setelah pembayaran terkonfirmasi, produk akan disiapkan dan dikirim sesuai jadwal yang telah disepakati.\n7. Setelah paket diserahkan kepada ekspedisi, MinKala akan mengirimkan nomor resi agar KalaPeeps dapat memantau perjalanan paket.\n8. Mohon rekam video unboxing saat paket diterima sebagai dokumentasi kondisi produk.\n\n### Shipping Note\n- Produk dikirim dari Kabupaten Jombang, Jawa Timur, Indonesia\n- Pengiriman dilakukan setiap hari Selasa dan Jumat. Jadwal pengiriman ditentukan berdasarkan urutan pemesanan.\n- Reservasi produk berlaku selama 4 jam. Jika dalam rentang waktu tersebut KalaPeeps belum mengirimkan pembayaran, maka produk akan kembali kami munculkan pada katalog.', 0),
  ('Stock Availability', E'Setiap produk dibuat dari kain sisa produksi yang jumlahnya terbatas dan tidak dapat diperoleh kembali. Oleh karena itu, setiap varian hanya tersedia dalam jumlah yang tertera di katalog dan tidak dapat kami restock.\n\nSaat ini, Kalatu juga sedang berada dalam masa peralihan. Belum ada produksi baru yang direncanakan dalam waktu dekat.', 1),
  ('Packaging', E'Kami berupaya menggunakan kemasan yang dapat didaur ulang atau digunakan kembali untuk meminimalisasi sampah yang berakhir sebagai limbah pencemar lingkungan.\n\nSetiap produk akan dikemas menggunakan hang tag dari kertas daur ulang (*handmade recycled paper*), lalu honeycomb paper sebagai pengganti bubble wrap, tali katun, kardus sebagai pengganti kantong plastik, dan selotip kertas (*gummed tape*).\n\nMeskipun begitu, beberapa hal belum bisa kami hindari, contohnya penggunaan selotip transparan untuk menempelkan label alamat. Terima kasih atas pengertian KalaPeeps dalam upaya kecil kami menuju pengemasan yang lebih minim sampah.', 2),
  ('Contact Us', E'WhatsApp Business: [+62 812 2352 0579](https://wa.me/6281223520579)\nEmail: [secarikalatu@gmail.com](mailto:secarikalatu@gmail.com)\nLokasi: Kabupaten Jombang, Jawa Timur, Indonesia', 3);

insert into public.settings (key, value)
values
  ('whatsapp', '"6281223520579"'::jsonb),
  ('wa_template', '"hai kak! aku tertarik dengan {product} varian {variant}, masih available kah? thank you!"'::jsonb),
  ('email', '"secarikalatu@gmail.com"'::jsonb),
  ('tiktok', '"https://www.tiktok.com/@secarik.kalatu"'::jsonb),
  ('instagram', '"https://www.instagram.com/secarik.kalatu/"'::jsonb)
on conflict (key) do update set value = excluded.value;

commit;
